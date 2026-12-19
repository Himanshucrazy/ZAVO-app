'use strict';

const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

const { initDatabase } = require('./db');
const {
  hashPassword,
  verifyPassword,
  createSession,
  revokeSession,
  extractToken,
  getAuthenticatedUser,
  buildSessionCookie,
  sanitizeUser
} = require('./auth');
const {
  applySecurityHeaders,
  sendJson,
  readJsonBody,
  checkRateLimit,
  getClientIp,
  isValidEmail,
  isValidPhone,
  isValidPincode,
  isValidUpi,
  cleanText,
  parseRequestUrl
} = require('./security');
const { STATUS_LABELS, calculateOrderQuote } = require('./pricing');

const PUBLIC_ROOT = path.resolve(__dirname, '..');
const ALLOWED_PUBLIC_PREFIXES = ['/css/', '/js/', '/assets/'];
const ALLOWED_PUBLIC_FILES = new Set(['/', '/index.html', '/manifest.json', '/sw.js']);

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon'
};

const formatRestaurant = (row) => ({
  id: row.id,
  name: row.name,
  area: row.area,
  cuisineLabel: row.cuisine_label,
  description: row.description,
  categories: JSON.parse(row.categories_json || '[]'),
  rating: Number(row.rating),
  etaMin: Number(row.eta_min),
  etaMax: Number(row.eta_max),
  deliveryFee: Number(row.delivery_fee),
  pureVeg: Boolean(row.pure_veg),
  image: row.image,
  trending: Boolean(row.trending),
  bestRated: Boolean(row.best_rated),
  sectionTitle: row.section_title
});

const formatDish = (row) => ({
  id: row.id,
  restaurantId: row.restaurant_id,
  name: row.name,
  description: row.description,
  price: Number(row.price),
  veg: Boolean(row.veg),
  serves: row.serves,
  category: row.category,
  image: row.image,
  recommended: Boolean(row.recommended),
  popular: Boolean(row.popular),
  addons: JSON.parse(row.addons_json || '[]')
});

const formatCoupon = (row) => ({
  code: row.code,
  title: row.title,
  subtitle: row.subtitle,
  minSubtotal: Number(row.min_subtotal),
  type: row.type,
  value: Number(row.value),
  maxDiscount: Number(row.max_discount)
});

const formatAddress = (row) => ({
  id: row.id,
  label: row.label,
  recipient: row.recipient,
  street: row.street,
  area: row.area,
  landmark: row.landmark || '',
  city: row.city,
  pincode: row.pincode,
  isDefault: Boolean(row.is_default)
});

const formatOrderWithItems = (db, row) => {
  const items = db
    .prepare('SELECT dish_id, dish_name, qty, spice, addons_json, unit_price, line_total FROM order_items WHERE order_id = ?')
    .all(row.id)
    .map((it) => ({
      dishId: it.dish_id,
      name: it.dish_name,
      qty: Number(it.qty),
      spice: it.spice,
      addonLabels: JSON.parse(it.addons_json || '[]').map((a) => a.label),
      unitPrice: Number(it.unit_price),
      lineTotal: Number(it.line_total)
    }));

  return {
    id: row.id,
    userId: row.user_id,
    isDemoSeed: false,
    restaurantId: row.restaurant_id,
    restaurantName: row.restaurant_name,
    items,
    subtotal: Number(row.subtotal),
    discount: Number(row.discount) + Number(row.delivery_discount),
    itemDiscount: Number(row.discount),
    deliveryDiscount: Number(row.delivery_discount),
    couponCode: row.coupon_code || null,
    deliveryFee: Number(row.delivery_fee),
    taxes: Number(row.taxes),
    total: Number(row.total),
    addressLabel: row.address_snapshot,
    paymentMethod: row.payment_method,
    notes: row.notes || '',
    statusIndex: Number(row.status_index),
    statusLabel: row.status_label,
    cancelled: Boolean(row.cancelled),
    placedAt: new Date(row.created_at).toLocaleString('en-IN', {
      day: 'numeric',
      month: 'short',
      hour: 'numeric',
      minute: '2-digit'
    }),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    etaLabel: row.eta_label
  };
};

function getUserPreferences(db, userId) {
  const row = db.prepare('SELECT * FROM user_preferences WHERE user_id = ?').get(userId);
  if (!row) {
    return { paymentMethod: 'upi', upiId: '', orderAlerts: true, offerAlerts: true, vegOnlyDefault: false };
  }
  return {
    paymentMethod: row.payment_method,
    upiId: row.upi_id || '',
    orderAlerts: Boolean(row.order_alerts),
    offerAlerts: Boolean(row.offer_alerts),
    vegOnlyDefault: Boolean(row.veg_only_default)
  };
}

function getUserFavorites(db, userId) {
  const rows = db.prepare('SELECT item_type, item_id FROM favorites WHERE user_id = ?').all(userId);
  return {
    restaurants: rows.filter((r) => r.item_type === 'restaurant').map((r) => r.item_id),
    dishes: rows.filter((r) => r.item_type === 'dish').map((r) => r.item_id)
  };
}

function createNotification(db, userId, title, body) {
  const prefs = getUserPreferences(db, userId);
  if (!prefs.orderAlerts && /order/i.test(title)) return;
  db.prepare(
    'INSERT INTO notifications (id, user_id, title, body, is_read, created_at) VALUES (?, ?, ?, ?, 0, ?)'
  ).run(`notif-${crypto.randomUUID().slice(0, 8)}`, userId, cleanText(title, 120), cleanText(body, 280), new Date().toISOString());
}

function createServer(db) {
  const serveStatic = (req, res, pathname) => {
    const isAllowedFile = ALLOWED_PUBLIC_FILES.has(pathname);
    const isAllowedPrefix = ALLOWED_PUBLIC_PREFIXES.some((p) => pathname.startsWith(p));
    if (!isAllowedFile && !isAllowedPrefix) {
      applySecurityHeaders(res);
      res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' });
      return res.end('Forbidden');
    }

    const relative = pathname === '/' ? 'index.html' : pathname.replace(/^\/+/, '');
    const resolved = path.resolve(PUBLIC_ROOT, relative);
    if (!resolved.startsWith(PUBLIC_ROOT + path.sep)) {
      applySecurityHeaders(res);
      res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' });
      return res.end('Forbidden');
    }

    fs.readFile(resolved, (err, data) => {
      if (err) {
        applySecurityHeaders(res);
        res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
        return res.end('Not found');
      }
      applySecurityHeaders(res);
      const ext = path.extname(resolved).toLowerCase();
      res.writeHead(200, {
        'Content-Type': MIME_TYPES[ext] || 'application/octet-stream',
        'Cache-Control': ext === '.jpg' || ext === '.svg' ? 'public, max-age=86400' : 'no-cache'
      });
      res.end(data);
    });
  };

  const requireAuth = (req, res) => {
    const user = getAuthenticatedUser(db, req);
    if (!user) {
      sendJson(res, 401, { error: 'Authentication required. Please sign in.' });
      return null;
    }
    return user;
  };

  const requireKitchen = (req, res) => {
    const user = requireAuth(req, res);
    if (!user) return null;
    if (user.role !== 'kitchen') {
      sendJson(res, 403, { error: 'Kitchen admin role required.' });
      return null;
    }
    return user;
  };

  const handleApi = async (req, res, url) => {
    const { pathname, searchParams } = url;
    const method = req.method || 'GET';
    const ip = getClientIp(req);

    // Rate limiting (stricter on auth endpoints)
    const isAuthPath = pathname.startsWith('/api/auth/login') || pathname.startsWith('/api/auth/register');
    const rl = checkRateLimit(isAuthPath ? `auth:${ip}` : `api:${ip}`, {
      maxRequests: isAuthPath ? 30 : 240,
      windowMs: 60_000
    });
    if (!rl.allowed) {
      return sendJson(
        res,
        429,
        { error: 'Too many requests. Please try again shortly.' },
        { 'Retry-After': String(rl.retryAfterSec) }
      );
    }

    // ---- Health ----
    if (method === 'GET' && pathname === '/api/health') {
      const restCount = db.prepare('SELECT COUNT(*) AS c FROM restaurants').get().c;
      const dishCount = db.prepare('SELECT COUNT(*) AS c FROM dishes').get().c;
      return sendJson(res, 200, {
        status: 'ok',
        mode: 'live-api',
        database: 'sqlite',
        restaurants: restCount,
        dishes: dishCount
      });
    }

    // ---- Catalog ----
    if (method === 'GET' && pathname === '/api/catalog') {
      const categories = db.prepare('SELECT id, label, image FROM categories ORDER BY sort_order ASC').all();
      const restaurants = db.prepare('SELECT * FROM restaurants').all().map(formatRestaurant);
      const dishes = db.prepare('SELECT * FROM dishes').all().map(formatDish);
      const coupons = db.prepare('SELECT * FROM coupons WHERE active = 1').all().map(formatCoupon);
      return sendJson(res, 200, { categories, restaurants, dishes, coupons });
    }

    if (method === 'GET' && pathname === '/api/search') {
      const q = cleanText(searchParams.get('q') || '', 80).toLowerCase();
      if (!q) return sendJson(res, 200, { restaurants: [], dishes: [] });
      const like = `%${q}%`;
      const restaurants = db
        .prepare(
          'SELECT * FROM restaurants WHERE LOWER(name) LIKE ? OR LOWER(cuisine_label) LIKE ? OR LOWER(categories_json) LIKE ?'
        )
        .all(like, like, like)
        .map(formatRestaurant);
      const dishes = db
        .prepare(
          'SELECT * FROM dishes WHERE LOWER(name) LIKE ? OR LOWER(description) LIKE ? OR LOWER(category) LIKE ?'
        )
        .all(like, like, like)
        .map(formatDish);
      return sendJson(res, 200, { restaurants, dishes });
    }

    // ---- Auth ----
    if (method === 'POST' && pathname === '/api/auth/register') {
      const body = await readJsonBody(req);
      const name = cleanText(body.name, 80);
      const email = cleanText(body.email, 160).toLowerCase();
      const phone = cleanText(body.phone, 20);
      const password = typeof body.password === 'string' ? body.password : '';

      if (name.length < 2) return sendJson(res, 400, { error: 'Name must be at least 2 characters.' });
      if (!isValidEmail(email)) return sendJson(res, 400, { error: 'Enter a valid email address.' });
      if (!isValidPhone(phone)) return sendJson(res, 400, { error: 'Enter a valid 10-digit phone number.' });
      if (password.length < 6 || password.length > 128) {
        return sendJson(res, 400, { error: 'Password must be between 6 and 128 characters.' });
      }

      const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
      if (existing) {
        return sendJson(res, 409, { error: 'An account with this email already exists.' });
      }

      const userId = `usr-${crypto.randomUUID().slice(0, 12)}`;
      const { hash, salt } = hashPassword(password);
      const nowIso = new Date().toISOString();

      db.exec('BEGIN IMMEDIATE');
      try {
        db.prepare(
          `INSERT INTO users (id, name, email, phone, role, password_hash, password_salt, avatar, created_at)
           VALUES (?, ?, ?, ?, 'customer', ?, ?, '', ?)`
        ).run(userId, name, email, phone, hash, salt, nowIso);
        db.prepare(
          'INSERT INTO user_preferences (user_id, payment_method, upi_id) VALUES (?, ?, ?)'
        ).run(userId, 'upi', '');
        createNotification(db, userId, 'Welcome to ZAVO', 'Try coupon ZAVO50 for ₹50 off on orders of ₹249+.');
        db.exec('COMMIT');
      } catch (err) {
        db.exec('ROLLBACK');
        throw err;
      }

      const { rawToken } = createSession(db, userId);
      const user = { id: userId, name, email, phone, role: 'customer', avatar: '', createdAt: nowIso };
      return sendJson(
        res,
        201,
        { user: sanitizeUser(user), preferences: getUserPreferences(db, userId) },
        { 'Set-Cookie': buildSessionCookie(rawToken) }
      );
    }

    if (method === 'POST' && pathname === '/api/auth/login') {
      const body = await readJsonBody(req);
      const identifier = cleanText(body.email, 160).toLowerCase();
      const password = typeof body.password === 'string' ? body.password : '';
      if (!identifier || !password) {
        return sendJson(res, 400, { error: 'Email/phone and password are required.' });
      }

      const userRow = isValidPhone(identifier)
        ? db.prepare('SELECT * FROM users WHERE phone = ?').get(identifier)
        : db.prepare('SELECT * FROM users WHERE email = ?').get(identifier);

      if (!userRow || !verifyPassword(password, userRow.password_hash, userRow.password_salt)) {
        return sendJson(res, 401, { error: 'Invalid credentials.' });
      }

      const { rawToken } = createSession(db, userRow.id);
      return sendJson(
        res,
        200,
        {
          user: sanitizeUser(userRow),
          preferences: getUserPreferences(db, userRow.id)
        },
        { 'Set-Cookie': buildSessionCookie(rawToken) }
      );
    }

    if (method === 'POST' && pathname === '/api/auth/logout') {
      const token = extractToken(req);
      revokeSession(db, token);
      return sendJson(res, 200, { ok: true }, { 'Set-Cookie': buildSessionCookie('', { clear: true }) });
    }

    if (method === 'GET' && pathname === '/api/auth/me') {
      const user = requireAuth(req, res);
      if (!user) return;
      return sendJson(res, 200, {
        user: sanitizeUser(user),
        preferences: getUserPreferences(db, user.id)
      });
    }

    // ---- Profile & Preferences ----
    if (method === 'PATCH' && pathname === '/api/profile') {
      const user = requireAuth(req, res);
      if (!user) return;
      const body = await readJsonBody(req);
      const name = body.name !== undefined ? cleanText(body.name, 80) : user.name;
      const email = body.email !== undefined ? cleanText(body.email, 160).toLowerCase() : user.email;
      const phone = body.phone !== undefined ? cleanText(body.phone, 20) : user.phone;

      if (name.length < 2) return sendJson(res, 400, { error: 'Name must be at least 2 characters.' });
      if (!isValidEmail(email)) return sendJson(res, 400, { error: 'Invalid email address.' });
      if (!isValidPhone(phone)) return sendJson(res, 400, { error: 'Invalid 10-digit phone number.' });

      const conflict = db.prepare('SELECT id FROM users WHERE email = ? AND id != ?').get(email, user.id);
      if (conflict) return sendJson(res, 409, { error: 'Email already used by another account.' });

      db.prepare('UPDATE users SET name = ?, email = ?, phone = ? WHERE id = ?').run(name, email, phone, user.id);
      return sendJson(res, 200, { user: sanitizeUser({ ...user, name, email, phone }) });
    }

    if (method === 'PATCH' && pathname === '/api/preferences') {
      const user = requireAuth(req, res);
      if (!user) return;
      const body = await readJsonBody(req);
      const current = getUserPreferences(db, user.id);
      const paymentMethod = ['upi', 'card', 'cod'].includes(body.paymentMethod)
        ? body.paymentMethod
        : current.paymentMethod;
      const upiId = body.upiId !== undefined ? cleanText(body.upiId, 80) : current.upiId;
      if (upiId && !isValidUpi(upiId)) {
        return sendJson(res, 400, { error: 'Invalid UPI ID format (e.g., name@upi).' });
      }
      const orderAlerts = body.orderAlerts !== undefined ? (body.orderAlerts ? 1 : 0) : (current.orderAlerts ? 1 : 0);
      const offerAlerts = body.offerAlerts !== undefined ? (body.offerAlerts ? 1 : 0) : (current.offerAlerts ? 1 : 0);
      const vegOnlyDefault = body.vegOnlyDefault !== undefined ? (body.vegOnlyDefault ? 1 : 0) : (current.vegOnlyDefault ? 1 : 0);

      db.prepare(
        `INSERT INTO user_preferences (user_id, payment_method, upi_id, order_alerts, offer_alerts, veg_only_default)
         VALUES (?, ?, ?, ?, ?, ?)
         ON CONFLICT(user_id) DO UPDATE SET
           payment_method = excluded.payment_method,
           upi_id = excluded.upi_id,
           order_alerts = excluded.order_alerts,
           offer_alerts = excluded.offer_alerts,
           veg_only_default = excluded.veg_only_default`
      ).run(user.id, paymentMethod, upiId, orderAlerts, offerAlerts, vegOnlyDefault);

      return sendJson(res, 200, { preferences: getUserPreferences(db, user.id) });
    }

    // ---- Server-authoritative Cart Quote ----
    if (method === 'POST' && pathname === '/api/cart/quote') {
      const body = await readJsonBody(req);
      const quote = calculateOrderQuote(db, body.items, body.couponCode);
      return sendJson(res, 200, quote);
    }

    // ---- Favorites ----
    if (method === 'GET' && pathname === '/api/favorites') {
      const user = requireAuth(req, res);
      if (!user) return;
      return sendJson(res, 200, getUserFavorites(db, user.id));
    }

    if (method === 'POST' && pathname === '/api/favorites/toggle') {
      const user = requireAuth(req, res);
      if (!user) return;
      const body = await readJsonBody(req);
      const itemType = body.itemType;
      const itemId = cleanText(body.itemId, 80);
      if (!['restaurant', 'dish'].includes(itemType) || !itemId) {
        return sendJson(res, 400, { error: 'Valid itemType and itemId required.' });
      }
      const existsInCatalog =
        itemType === 'restaurant'
          ? db.prepare('SELECT id FROM restaurants WHERE id = ?').get(itemId)
          : db.prepare('SELECT id FROM dishes WHERE id = ?').get(itemId);
      if (!existsInCatalog) return sendJson(res, 404, { error: 'Item not found.' });

      const existing = db
        .prepare('SELECT item_id FROM favorites WHERE user_id = ? AND item_type = ? AND item_id = ?')
        .get(user.id, itemType, itemId);
      if (existing) {
        db.prepare('DELETE FROM favorites WHERE user_id = ? AND item_type = ? AND item_id = ?').run(
          user.id, itemType, itemId
        );
      } else {
        db.prepare(
          'INSERT INTO favorites (user_id, item_type, item_id, created_at) VALUES (?, ?, ?, ?)'
        ).run(user.id, itemType, itemId, new Date().toISOString());
      }
      return sendJson(res, 200, { saved: !existing, favorites: getUserFavorites(db, user.id) });
    }

    // ---- Addresses ----
    if (method === 'GET' && pathname === '/api/addresses') {
      const user = requireAuth(req, res);
      if (!user) return;
      const rows = db
        .prepare('SELECT * FROM addresses WHERE user_id = ? ORDER BY is_default DESC, created_at DESC')
        .all(user.id);
      return sendJson(res, 200, { addresses: rows.map(formatAddress) });
    }

    if (method === 'POST' && pathname === '/api/addresses') {
      const user = requireAuth(req, res);
      if (!user) return;
      const body = await readJsonBody(req);
      const label = ['Home', 'Work', 'Other'].includes(body.label) ? body.label : 'Home';
      const recipient = cleanText(body.recipient, 80);
      const street = cleanText(body.street, 180);
      const area = cleanText(body.area, 100);
      const landmark = cleanText(body.landmark || '', 120);
      const city = cleanText(body.city, 80);
      const pincode = cleanText(body.pincode, 10);

      if (recipient.length < 2 || street.length < 4 || area.length < 2 || city.length < 2) {
        return sendJson(res, 400, { error: 'Complete recipient, street, area, and city fields.' });
      }
      if (!isValidPincode(pincode)) return sendJson(res, 400, { error: 'Enter a valid 6-digit pincode.' });

      const id = `addr-${crypto.randomUUID().slice(0, 8)}`;
      db.exec('BEGIN IMMEDIATE');
      try {
        db.prepare('UPDATE addresses SET is_default = 0 WHERE user_id = ?').run(user.id);
        db.prepare(
          `INSERT INTO addresses (id, user_id, label, recipient, street, area, landmark, city, pincode, is_default, created_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?)`
        ).run(id, user.id, label, recipient, street, area, landmark, city, pincode, new Date().toISOString());
        db.exec('COMMIT');
      } catch (err) {
        db.exec('ROLLBACK');
        throw err;
      }
      const created = db.prepare('SELECT * FROM addresses WHERE id = ?').get(id);
      return sendJson(res, 201, { address: formatAddress(created) });
    }

    const addrMatch = pathname.match(/^\/api\/addresses\/([^/]+)$/);
    if (addrMatch) {
      const user = requireAuth(req, res);
      if (!user) return;
      const addrId = decodeURIComponent(addrMatch[1]);
      const existing = db.prepare('SELECT * FROM addresses WHERE id = ? AND user_id = ?').get(addrId, user.id);
      if (!existing) return sendJson(res, 404, { error: 'Address not found.' });

      if (method === 'PATCH') {
        const body = await readJsonBody(req);
        const label = ['Home', 'Work', 'Other'].includes(body.label) ? body.label : existing.label;
        const recipient = body.recipient !== undefined ? cleanText(body.recipient, 80) : existing.recipient;
        const street = body.street !== undefined ? cleanText(body.street, 180) : existing.street;
        const area = body.area !== undefined ? cleanText(body.area, 100) : existing.area;
        const landmark = body.landmark !== undefined ? cleanText(body.landmark, 120) : existing.landmark;
        const city = body.city !== undefined ? cleanText(body.city, 80) : existing.city;
        const pincode = body.pincode !== undefined ? cleanText(body.pincode, 10) : existing.pincode;
        if (!isValidPincode(pincode)) return sendJson(res, 400, { error: 'Enter a valid 6-digit pincode.' });

        db.exec('BEGIN IMMEDIATE');
        try {
          if (body.isDefault) {
            db.prepare('UPDATE addresses SET is_default = 0 WHERE user_id = ?').run(user.id);
          }
          db.prepare(
            `UPDATE addresses SET label=?, recipient=?, street=?, area=?, landmark=?, city=?, pincode=?, is_default=?
             WHERE id=? AND user_id=?`
          ).run(label, recipient, street, area, landmark, city, pincode, body.isDefault ? 1 : existing.is_default, addrId, user.id);
          db.exec('COMMIT');
        } catch (err) {
          db.exec('ROLLBACK');
          throw err;
        }
        return sendJson(res, 200, { address: formatAddress(db.prepare('SELECT * FROM addresses WHERE id = ?').get(addrId)) });
      }

      if (method === 'DELETE') {
        db.prepare('DELETE FROM addresses WHERE id = ? AND user_id = ?').run(addrId, user.id);
        return sendJson(res, 200, { ok: true });
      }
    }

    // ---- Orders (Transactional, server-priced) ----
    if (method === 'GET' && pathname === '/api/orders') {
      const user = requireAuth(req, res);
      if (!user) return;
      const rows = db
        .prepare('SELECT * FROM orders WHERE user_id = ? ORDER BY created_at DESC')
        .all(user.id);
      return sendJson(res, 200, { orders: rows.map((r) => formatOrderWithItems(db, r)) });
    }

    if (method === 'POST' && pathname === '/api/orders') {
      const user = requireAuth(req, res);
      if (!user) return;
      const body = await readJsonBody(req);
      const quote = calculateOrderQuote(db, body.items, body.couponCode);
      if (body.couponCode && quote.couponError) {
        return sendJson(res, 400, { error: quote.couponError });
      }

      const addressId = cleanText(body.addressId, 80);
      const addrRow = addressId
        ? db.prepare('SELECT * FROM addresses WHERE id = ? AND user_id = ?').get(addressId, user.id)
        : db.prepare('SELECT * FROM addresses WHERE user_id = ? ORDER BY is_default DESC LIMIT 1').get(user.id);
      if (!addrRow) {
        return sendJson(res, 400, { error: 'Please add/select a valid delivery address first.' });
      }

      const paymentMethod = ['upi', 'card', 'cod'].includes(body.paymentMethod) ? body.paymentMethod : 'cod';
      const payLabel =
        paymentMethod === 'upi'
          ? 'UPI (Simulated — no real charge)'
          : paymentMethod === 'card'
          ? 'Card (Simulated — no real charge)'
          : 'Cash on Delivery';
      const notes = cleanText(body.notes || '', 140);
      const addressSnapshot = `${addrRow.label} — ${addrRow.street}, ${addrRow.area}, ${addrRow.city} ${addrRow.pincode}`;
      const orderId = `ZAVO-${Math.floor(1000 + crypto.randomInt(0, 8999))}`;
      const nowIso = new Date().toISOString();
      const etaLabel = `${quote.restaurant.etaMin}–${quote.restaurant.etaMax} min`;

      db.exec('BEGIN IMMEDIATE');
      try {
        db.prepare(
          `INSERT INTO orders
           (id, user_id, restaurant_id, restaurant_name, subtotal, discount, delivery_discount, coupon_code, delivery_fee, taxes, total,
            address_snapshot, payment_method, notes, status_index, status_label, cancelled, eta_label, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, 0, ?, ?, ?)`
        ).run(
          orderId,
          user.id,
          quote.restaurant.id,
          quote.restaurant.name,
          quote.subtotal,
          quote.discount,
          quote.deliveryDiscount,
          quote.appliedCoupon ? quote.appliedCoupon.code : null,
          quote.deliveryFee,
          quote.taxes,
          quote.total,
          addressSnapshot,
          payLabel,
          notes,
          STATUS_LABELS[0],
          etaLabel,
          nowIso,
          nowIso
        );

        const itemStmt = db.prepare(
          `INSERT INTO order_items (order_id, dish_id, dish_name, qty, spice, addons_json, unit_price, line_total)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
        );
        for (const it of quote.items) {
          itemStmt.run(
            orderId,
            it.dishId,
            it.dishName,
            it.qty,
            it.spice,
            JSON.stringify(it.addons),
            it.unitPrice,
            it.lineTotal
          );
        }

        createNotification(
          db,
          user.id,
          `Order #${orderId} received`,
          `${quote.restaurant.name} confirmed your order of ₹${quote.total}.`
        );
        db.exec('COMMIT');
      } catch (err) {
        db.exec('ROLLBACK');
        throw err;
      }

      const created = db.prepare('SELECT * FROM orders WHERE id = ?').get(orderId);
      return sendJson(res, 201, { order: formatOrderWithItems(db, created) });
    }

    const orderCancelMatch = pathname.match(/^\/api\/orders\/([^/]+)\/cancel$/);
    if (method === 'POST' && orderCancelMatch) {
      const user = requireAuth(req, res);
      if (!user) return;
      const orderId = decodeURIComponent(orderCancelMatch[1]);
      const order = db.prepare('SELECT * FROM orders WHERE id = ?').get(orderId);
      if (!order) return sendJson(res, 404, { error: 'Order not found.' });
      if (order.user_id !== user.id && user.role !== 'kitchen') {
        return sendJson(res, 403, { error: 'Forbidden.' });
      }
      if (order.cancelled) return sendJson(res, 400, { error: 'Order is already cancelled.' });
      if (Number(order.status_index) > 1) {
        return sendJson(res, 400, { error: 'Order cannot be cancelled after dispatch.' });
      }
      db.prepare('UPDATE orders SET cancelled = 1, status_label = ?, updated_at = ? WHERE id = ?').run(
        'Cancelled',
        new Date().toISOString(),
        orderId
      );
      createNotification(db, order.user_id, `Order #${orderId} cancelled`, 'Order was cancelled before dispatch.');
      return sendJson(res, 200, { order: formatOrderWithItems(db, db.prepare('SELECT * FROM orders WHERE id = ?').get(orderId)) });
    }

    const orderDetailMatch = pathname.match(/^\/api\/orders\/([^/]+)$/);
    if (method === 'GET' && orderDetailMatch) {
      const user = requireAuth(req, res);
      if (!user) return;
      const orderId = decodeURIComponent(orderDetailMatch[1]);
      const order = db.prepare('SELECT * FROM orders WHERE id = ?').get(orderId);
      if (!order) return sendJson(res, 404, { error: 'Order not found.' });
      if (order.user_id !== user.id && user.role !== 'kitchen') {
        return sendJson(res, 403, { error: 'Forbidden.' });
      }
      return sendJson(res, 200, { order: formatOrderWithItems(db, order) });
    }

    // ---- Kitchen / Admin Dashboard (RBAC protected) ----
    if (method === 'GET' && pathname === '/api/kitchen/orders') {
      const admin = requireKitchen(req, res);
      if (!admin) return;
      const rows = db.prepare('SELECT * FROM orders ORDER BY created_at DESC LIMIT 100').all();
      const revenue = rows
        .filter((r) => !r.cancelled)
        .reduce((sum, r) => sum + Number(r.total), 0);
      return sendJson(res, 200, {
        stats: {
          totalOrders: rows.length,
          activeOrders: rows.filter((r) => !r.cancelled && Number(r.status_index) < 3).length,
          deliveredOrders: rows.filter((r) => !r.cancelled && Number(r.status_index) === 3).length,
          revenue
        },
        orders: rows.map((r) => formatOrderWithItems(db, r))
      });
    }

    const kitchenStatusMatch = pathname.match(/^\/api\/kitchen\/orders\/([^/]+)\/status$/);
    if (method === 'PATCH' && kitchenStatusMatch) {
      const admin = requireKitchen(req, res);
      if (!admin) return;
      const orderId = decodeURIComponent(kitchenStatusMatch[1]);
      const order = db.prepare('SELECT * FROM orders WHERE id = ?').get(orderId);
      if (!order) return sendJson(res, 404, { error: 'Order not found.' });
      if (order.cancelled) return sendJson(res, 400, { error: 'Cannot update a cancelled order.' });

      const body = await readJsonBody(req);
      let nextIdx = Number(order.status_index) + 1;
      if (body.statusIndex !== undefined) nextIdx = Number(body.statusIndex);
      if (!Number.isInteger(nextIdx) || nextIdx < 0 || nextIdx >= STATUS_LABELS.length) {
        return sendJson(res, 400, { error: 'Invalid statusIndex (0–3).' });
      }
      const label = STATUS_LABELS[nextIdx];
      db.prepare('UPDATE orders SET status_index = ?, status_label = ?, updated_at = ? WHERE id = ?').run(
        nextIdx,
        label,
        new Date().toISOString(),
        orderId
      );
      createNotification(db, order.user_id, `Order #${orderId}: ${label}`, `Updated by kitchen dashboard.`);
      return sendJson(res, 200, { order: formatOrderWithItems(db, db.prepare('SELECT * FROM orders WHERE id = ?').get(orderId)) });
    }

    // ---- Notifications ----
    if (method === 'GET' && pathname === '/api/notifications') {
      const user = requireAuth(req, res);
      if (!user) return;
      const rows = db
        .prepare('SELECT id, title, body, is_read, created_at FROM notifications WHERE user_id = ? ORDER BY created_at DESC LIMIT 30')
        .all(user.id)
        .map((n) => ({
          id: n.id,
          title: n.title,
          body: n.body,
          read: Boolean(n.is_read),
          time: new Date(n.created_at).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' })
        }));
      return sendJson(res, 200, { notifications: rows });
    }

    if (method === 'POST' && pathname === '/api/notifications/read-all') {
      const user = requireAuth(req, res);
      if (!user) return;
      db.prepare('UPDATE notifications SET is_read = 1 WHERE user_id = ?').run(user.id);
      return sendJson(res, 200, { ok: true });
    }

    if (method === 'DELETE' && pathname === '/api/notifications') {
      const user = requireAuth(req, res);
      if (!user) return;
      db.prepare('DELETE FROM notifications WHERE user_id = ?').run(user.id);
      return sendJson(res, 200, { ok: true });
    }

    // ---- Support ----
    if (method === 'POST' && pathname === '/api/support') {
      const user = getAuthenticatedUser(db, req);
      const body = await readJsonBody(req);
      const topic = cleanText(body.topic || 'General feedback', 80);
      const message = cleanText(body.message || '', 1000);
      if (message.length < 10) {
        return sendJson(res, 400, { error: 'Message must be at least 10 characters.' });
      }
      const id = `TKT-${crypto.randomInt(1000, 9999)}`;
      db.prepare(
        'INSERT INTO support_tickets (id, user_id, topic, message, status, created_at) VALUES (?, ?, ?, ?, ?, ?)'
      ).run(id, user ? user.id : null, topic, message, 'open', new Date().toISOString());
      return sendJson(res, 201, { ticket: { id, topic, message, status: 'open' } });
    }

    if (method === 'GET' && pathname === '/api/support') {
      const user = requireAuth(req, res);
      if (!user) return;
      const rows =
        user.role === 'kitchen'
          ? db.prepare('SELECT id, topic, message, status, created_at FROM support_tickets ORDER BY created_at DESC LIMIT 50').all()
          : db.prepare('SELECT id, topic, message, status, created_at FROM support_tickets WHERE user_id = ? ORDER BY created_at DESC LIMIT 25').all(user.id);
      return sendJson(res, 200, { tickets: rows });
    }

    return sendJson(res, 404, { error: `API endpoint not found: ${method} ${pathname}` });
  };

  return http.createServer(async (req, res) => {
    try {
      const url = parseRequestUrl(req);
      if (url.pathname.startsWith('/api/')) {
        await handleApi(req, res, url);
      } else {
        serveStatic(req, res, url.pathname);
      }
    } catch (err) {
      const status = err.statusCode || 500;
      if (status >= 500) {
        console.error('[ZAVO Server Error]', err);
      }
      sendJson(res, status, { error: status >= 500 ? 'Internal server error.' : err.message });
    }
  });
}

if (require.main === module) {
  const port = Number(process.env.PORT) || 8123;
  const host = process.env.HOST || '127.0.0.1';
  const db = initDatabase();
  const server = createServer(db);
  server.listen(port, host, () => {
    console.log(`ZAVO full-stack server running at http://${host}:${port}`);
  });
}

module.exports = { createServer };
