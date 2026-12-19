'use strict';

const ALLOWED_SPICE = new Set(['Mild', 'Medium', 'Spicy']);
const STATUS_LABELS = [
  'Order received',
  'Kitchen is preparing',
  'Out for delivery',
  'Delivered'
];

/**
 * Authoritative server-side cart pricing.
 * NEVER trusts client-sent prices, discounts, taxes, or totals.
 */
function calculateOrderQuote(db, items, couponCode = null) {
  if (!Array.isArray(items) || items.length === 0) {
    const err = new Error('Cart must contain at least one item.');
    err.statusCode = 400;
    throw err;
  }
  if (items.length > 25) {
    const err = new Error('Maximum 25 line items allowed per order.');
    err.statusCode = 400;
    throw err;
  }

  let restaurantId = null;
  let restaurant = null;
  let subtotal = 0;
  let itemCount = 0;
  const resolvedItems = [];

  const getDish = db.prepare('SELECT * FROM dishes WHERE id = ?');
  const getRest = db.prepare('SELECT * FROM restaurants WHERE id = ?');

  for (const raw of items) {
    const dishId = typeof raw?.dishId === 'string' ? raw.dishId.trim() : '';
    const qty = Number(raw?.qty);
    if (!dishId || !Number.isInteger(qty) || qty < 1 || qty > 20) {
      const err = new Error('Invalid dishId or quantity (must be integer 1–20).');
      err.statusCode = 400;
      throw err;
    }

    const dish = getDish.get(dishId);
    if (!dish) {
      const err = new Error(`Dish not found: ${dishId}`);
      err.statusCode = 404;
      throw err;
    }

    if (!restaurantId) {
      restaurantId = dish.restaurant_id;
      restaurant = getRest.get(restaurantId);
      if (!restaurant) {
        const err = new Error('Associated restaurant not found.');
        err.statusCode = 404;
        throw err;
      }
    } else if (dish.restaurant_id !== restaurantId) {
      const err = new Error('All items in a single order must come from the same restaurant.');
      err.statusCode = 400;
      throw err;
    }

    const spice = ALLOWED_SPICE.has(raw?.spice) ? raw.spice : 'Medium';
    const availableAddons = JSON.parse(dish.addons_json || '[]');
    const requestedAddonIds = Array.isArray(raw?.addons)
      ? [...new Set(raw.addons.filter((id) => typeof id === 'string'))]
      : [];

    const selectedAddons = [];
    let addonsSum = 0;
    for (const addonId of requestedAddonIds) {
      const found = availableAddons.find((a) => a.id === addonId);
      if (found) {
        selectedAddons.push({ id: found.id, label: found.label, price: found.price });
        addonsSum += Number(found.price);
      }
    }

    const unitPrice = Number(dish.price) + addonsSum;
    const lineTotal = unitPrice * qty;
    subtotal += lineTotal;
    itemCount += qty;

    resolvedItems.push({
      dishId: dish.id,
      dishName: dish.name,
      qty,
      spice,
      addons: selectedAddons,
      unitPrice,
      lineTotal
    });
  }

  const baseDeliveryFee = Number(restaurant.delivery_fee);
  let discount = 0;
  let deliveryDiscount = 0;
  let appliedCoupon = null;
  let couponError = null;

  if (couponCode && String(couponCode).trim()) {
    const normalized = String(couponCode).trim().toUpperCase();
    const coupon = db.prepare('SELECT * FROM coupons WHERE UPPER(code) = ? AND active = 1').get(normalized);
    if (!coupon) {
      couponError = 'Invalid or inactive coupon code.';
    } else if (subtotal < Number(coupon.min_subtotal)) {
      couponError = `${coupon.code} requires a minimum subtotal of ₹${coupon.min_subtotal}.`;
    } else {
      appliedCoupon = {
        code: coupon.code,
        title: coupon.title,
        type: coupon.type
      };
      if (coupon.type === 'flat') {
        discount = Math.min(Number(coupon.value), subtotal);
      } else if (coupon.type === 'percent') {
        discount = Math.min(Math.round((subtotal * Number(coupon.value)) / 100), Number(coupon.max_discount));
      } else if (coupon.type === 'delivery') {
        deliveryDiscount = Math.min(baseDeliveryFee, Number(coupon.value));
      }
    }
  }

  const deliveryFee = Math.max(0, baseDeliveryFee - deliveryDiscount);
  const taxes = Math.max(12, Math.round(subtotal * 0.05));
  const total = Math.max(0, subtotal - discount + deliveryFee + taxes);

  return {
    restaurant: {
      id: restaurant.id,
      name: restaurant.name,
      etaMin: restaurant.eta_min,
      etaMax: restaurant.eta_max,
      deliveryFee: baseDeliveryFee
    },
    items: resolvedItems,
    itemCount,
    subtotal,
    discount,
    deliveryDiscount,
    deliveryFee,
    taxes,
    total,
    appliedCoupon,
    couponError
  };
}

module.exports = {
  STATUS_LABELS,
  calculateOrderQuote
};
