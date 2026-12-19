/* ZAVO Client-side Store (localStorage persistence, XSS escaping, demo auth helper) */
(function () {
  const STORAGE_KEY = 'zavo_demo_state_v1';

  const escapeHtml = (value) =>
    String(value ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');

  const formatINR = (amount) => `₹${Math.round(Number(amount) || 0)}`;

  const nowTimeLabel = () =>
    new Date().toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' });

  const createDefaultState = () => ({
    hasSeenOnboarding: false,
    user: {
      name: 'Ananya',
      email: 'ananya@example.com',
      phone: '9876543210',
      avatar: 'assets/images/avatar-ananya.jpg',
      loggedIn: false,
      isGuest: true,
      passwordHash: ''
    },
    favorites: {
      restaurants: ['koramangala-kitchen'],
      dishes: ['paneer-tikka-bowl']
    },
    recentSearches: ['Biryani', 'Paneer', 'Pizza'],
    addresses: [
      {
        id: 'addr-home',
        label: 'Home',
        recipient: 'Ananya Sharma',
        street: '12th Main Road, HAL 2nd Stage',
        area: 'Indiranagar',
        landmark: 'Near Metro Station',
        city: 'Bengaluru',
        pincode: '560038'
      },
      {
        id: 'addr-work',
        label: 'Work',
        recipient: 'Ananya Sharma',
        street: '80 Feet Road, 4th Block',
        area: 'Koramangala',
        landmark: 'Opposite City Park',
        city: 'Bengaluru',
        pincode: '560034'
      }
    ],
    activeAddressId: 'addr-home',
    payment: {
      method: 'upi',
      upiId: 'ananya@demo'
    },
    cart: [
      {
        cartKey: 'paneer-tikka-bowl::Medium::',
        dishId: 'paneer-tikka-bowl',
        restaurantId: 'koramangala-kitchen',
        qty: 1,
        spice: 'Medium',
        addons: []
      }
    ],
    appliedCoupon: null,
    orders: [
      {
        id: 'ZAVO-1042',
        isDemoSeed: true,
        restaurantId: 'koramangala-kitchen',
        restaurantName: 'Koramangala Kitchen',
        items: [
          {
            dishId: 'paneer-tikka-bowl',
            name: 'Paneer Tikka Bowl',
            qty: 1,
            unitPrice: 249,
            spice: 'Medium',
            addonLabels: []
          }
        ],
        subtotal: 249,
        discount: 0,
        couponCode: null,
        deliveryFee: 39,
        taxes: 18,
        total: 306,
        addressLabel: 'Home — Indiranagar, Bengaluru',
        paymentMethod: 'UPI (Demo)',
        statusIndex: 1, // 0 Received, 1 Preparing, 2 Out for delivery, 3 Delivered
        cancelled: false,
        placedAt: 'Today, 7:12 PM',
        etaLabel: '25-35 min (demo)'
      }
    ],
    notifications: [
      {
        id: 'notif-seed-1',
        title: 'Demo order #ZAVO-1042 is preparing',
        body: 'Koramangala Kitchen received your seeded demo order.',
        time: '7:12 PM',
        read: false
      },
      {
        id: 'notif-seed-2',
        title: 'Demo offer unlocked: ZAVO50',
        body: 'Apply ZAVO50 in your cart to save ₹50 on orders of ₹249+.',
        time: 'Today',
        read: false
      }
    ],
    supportTickets: [],
    settings: {
      orderAlerts: true,
      offerAlerts: true,
      vegOnlyDefault: false
    },
    filters: {
      category: 'all',
      vegOnly: false,
      fastOnly: false,
      topRated: false,
      sort: 'recommended'
    }
  });

  let state = loadState();

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return createDefaultState();
      const parsed = JSON.parse(raw);
      return {
        ...createDefaultState(),
        ...parsed,
        user: { ...createDefaultState().user, ...(parsed.user || {}) },
        favorites: {
          restaurants: Array.isArray(parsed.favorites?.restaurants) ? parsed.favorites.restaurants : [],
          dishes: Array.isArray(parsed.favorites?.dishes) ? parsed.favorites.dishes : []
        },
        payment: { ...createDefaultState().payment, ...(parsed.payment || {}) },
        settings: { ...createDefaultState().settings, ...(parsed.settings || {}) },
        filters: { ...createDefaultState().filters, ...(parsed.filters || {}) }
      };
    } catch (_err) {
      return createDefaultState();
    }
  }

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (_err) {
      // Gracefully continue in-memory when storage is blocked
    }
  }

  function getTotals() {
    let subtotal = 0;
    let itemCount = 0;
    let restaurantId = null;

    for (const item of state.cart) {
      const dish = window.ZavoData.getDishById(item.dishId);
      if (!dish) continue;
      restaurantId = restaurantId || dish.restaurantId;
      const addonsTotal = (item.addons || []).reduce((sum, id) => {
        const addon = (dish.addons || []).find((a) => a.id === id);
        return sum + (addon ? addon.price : 0);
      }, 0);
      subtotal += (dish.price + addonsTotal) * item.qty;
      itemCount += item.qty;
    }

    const restaurant = restaurantId ? window.ZavoData.getRestaurantById(restaurantId) : null;
    const baseDelivery = itemCount > 0 ? (restaurant ? restaurant.deliveryFee : 39) : 0;

    let discount = 0;
    let deliveryDiscount = 0;
    let activeCouponObj = null;

    if (state.appliedCoupon && itemCount > 0) {
      const coupon = window.ZavoData.getCouponByCode(state.appliedCoupon);
      if (coupon && subtotal >= coupon.minSubtotal) {
        activeCouponObj = coupon;
        if (coupon.type === 'flat') {
          discount = Math.min(coupon.value, subtotal);
        } else if (coupon.type === 'percent') {
          discount = Math.min(Math.round((subtotal * coupon.value) / 100), coupon.maxDiscount);
        } else if (coupon.type === 'delivery') {
          deliveryDiscount = Math.min(baseDelivery, coupon.value);
        }
      }
    }

    const deliveryFee = Math.max(0, baseDelivery - deliveryDiscount);
    const taxes = itemCount > 0 ? Math.max(12, Math.round(subtotal * 0.05)) : 0;
    const total = Math.max(0, subtotal - discount + deliveryFee + taxes);

    return {
      restaurant,
      itemCount,
      subtotal,
      discount,
      deliveryDiscount,
      deliveryFee,
      taxes,
      total,
      activeCouponObj
    };
  }

  async function hashDemoPassword(password) {
    const salt = 'zavo-local-demo-salt-v1';
    const text = `${salt}:${password}`;
    if (window.crypto && window.crypto.subtle) {
      const buf = await window.crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
      return Array.from(new Uint8Array(buf))
        .map((b) => b.toString(16).padStart(2, '0'))
        .join('');
    }
    return `fallback:${text.length}`;
  }

  function addNotification(title, body) {
    if (!state.settings.orderAlerts && /order/i.test(title)) return;
    state.notifications.unshift({
      id: `notif-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      title,
      body,
      time: nowTimeLabel(),
      read: false
    });
    state.notifications = state.notifications.slice(0, 25);
  }

  window.ZavoStore = {
    getState: () => state,
    save: saveState,
    reset: () => {
      state = createDefaultState();
      saveState();
      return state;
    },
    getTotals,
    escapeHtml,
    formatINR,
    nowTimeLabel,
    hashDemoPassword,
    addNotification,
    getActiveAddress: () =>
      state.addresses.find((a) => a.id === state.activeAddressId) || state.addresses[0] || null,
    getUnreadCount: () => state.notifications.filter((n) => !n.read).length
  };
})();
