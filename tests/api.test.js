'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');

const ADMIN_EMAIL = 'kitchen@zavo.local';
const ADMIN_PASS = 'TestKitchen#2026!';
process.env.ZAVO_ADMIN_EMAIL = ADMIN_EMAIL;
process.env.ZAVO_ADMIN_PASSWORD = ADMIN_PASS;

const { initDatabase } = require('../server/db');
const { createServer } = require('../server/server');
const { resetRateLimits } = require('../server/security');

async function startTestServer() {
  resetRateLimits();
  const db = initDatabase(':memory:', { logBootstrap: false });
  const server = createServer(db);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;
  return { db, server, baseUrl };
}

function makeReq(baseUrl, pathname, { method = 'GET', body, cookie, headers = {} } = {}) {
  return new Promise((resolve, reject) => {
    const url = new URL(pathname, baseUrl);
    const payload = body !== undefined ? JSON.stringify(body) : null;
    const reqHeaders = { ...headers };
    if (cookie) reqHeaders.Cookie = cookie;
    if (payload !== null) {
      reqHeaders['Content-Type'] = 'application/json';
      reqHeaders['Content-Length'] = Buffer.byteLength(payload);
    }
    const req = http.request(
      { hostname: url.hostname, port: url.port, path: url.pathname + url.search, method, headers: reqHeaders },
      (res) => {
        const chunks = [];
        res.on('data', (c) => chunks.push(c));
        res.on('end', () => {
          const text = Buffer.concat(chunks).toString('utf8');
          let json = null;
          try { json = JSON.parse(text); } catch (_e) {}
          const setCookie = res.headers['set-cookie'];
          const cookieVal = Array.isArray(setCookie) ? setCookie[0].split(';')[0] : null;
          resolve({ status: res.statusCode, headers: res.headers, text, json, cookie: cookieVal });
        });
      }
    );
    req.on('error', reject);
    if (payload !== null) req.write(payload);
    req.end();
  });
}

test('Health, catalog, search, and security headers', async (t) => {
  const { server, baseUrl } = await startTestServer();
  t.after(() => server.close());

  const health = await makeReq(baseUrl, '/api/health');
  assert.equal(health.status, 200);
  assert.equal(health.json.database, 'sqlite');
  assert.equal(health.json.restaurants, 6);
  assert.equal(health.json.dishes, 11);
  assert.equal(health.headers['x-content-type-options'], 'nosniff');
  assert.equal(health.headers['x-frame-options'], 'DENY');
  assert.ok(health.headers['content-security-policy']);

  const cat = await makeReq(baseUrl, '/api/catalog');
  assert.equal(cat.status, 200);
  assert.equal(cat.json.categories.length, 8);
  assert.equal(cat.json.coupons.length, 3);

  const search = await makeReq(baseUrl, '/api/search?q=biryani');
  assert.equal(search.status, 200);
  assert.ok(search.json.dishes.some((d) => d.id === 'hyderabadi-biryani'));
});

test('Static server blocks sensitive files and server source', async (t) => {
  const { server, baseUrl } = await startTestServer();
  t.after(() => server.close());

  for (const forbidden of ['/server/db.js', '/server/server.js', '/.env', '/package.json', '/tests/api.test.js']) {
    const res = await makeReq(baseUrl, forbidden);
    assert.equal(res.status, 403, `Expected 403 for ${forbidden}, got ${res.status}`);
  }
  const home = await makeReq(baseUrl, '/');
  assert.equal(home.status, 200);
  assert.ok(home.text.includes('ZAVO'));
});

test('Auth lifecycle: register, duplicate check, login, me, logout revokes session', async (t) => {
  const { server, baseUrl } = await startTestServer();
  t.after(() => server.close());

  const weak = await makeReq(baseUrl, '/api/auth/register', {
    method: 'POST',
    body: { name: 'Asha', email: 'asha@example.com', phone: '9876543211', password: '123' }
  });
  assert.equal(weak.status, 400);

  const reg = await makeReq(baseUrl, '/api/auth/register', {
    method: 'POST',
    body: { name: 'Asha', email: 'asha@example.com', phone: '9876543211', password: 'StrongPassword1!' }
  });
  assert.equal(reg.status, 201);
  assert.equal(reg.json.user.role, 'customer');
  assert.equal(reg.json.user.password_hash, undefined);
  assert.ok(reg.cookie);

  const dup = await makeReq(baseUrl, '/api/auth/register', {
    method: 'POST',
    body: { name: 'Asha 2', email: 'asha@example.com', phone: '9876543212', password: 'StrongPassword1!' }
  });
  assert.equal(dup.status, 409);

  const badLogin = await makeReq(baseUrl, '/api/auth/login', {
    method: 'POST',
    body: { email: 'asha@example.com', password: 'WrongPassword!' }
  });
  assert.equal(badLogin.status, 401);

  const me = await makeReq(baseUrl, '/api/auth/me', { cookie: reg.cookie });
  assert.equal(me.status, 200);
  assert.equal(me.json.user.email, 'asha@example.com');

  const out = await makeReq(baseUrl, '/api/auth/logout', { method: 'POST', cookie: reg.cookie });
  assert.equal(out.status, 200);

  const meAfter = await makeReq(baseUrl, '/api/auth/me', { cookie: reg.cookie });
  assert.equal(meAfter.status, 401);
});

test('Server-authoritative pricing, favorites, addresses, orders, IDOR protection, and Kitchen RBAC', async (t) => {
  const { server, baseUrl } = await startTestServer();
  t.after(() => server.close());

  // Register Customer A
  const regA = await makeReq(baseUrl, '/api/auth/register', {
    method: 'POST',
    body: { name: 'Customer A', email: 'custA@example.com', phone: '9111111111', password: 'PasswordA1!' }
  });
  const cookieA = regA.cookie;

  // Register Customer B
  const regB = await makeReq(baseUrl, '/api/auth/register', {
    method: 'POST',
    body: { name: 'Customer B', email: 'custB@example.com', phone: '9222222222', password: 'PasswordB1!' }
  });
  const cookieB = regB.cookie;

  // Login Kitchen Admin
  const adminLogin = await makeReq(baseUrl, '/api/auth/login', {
    method: 'POST',
    body: { email: ADMIN_EMAIL, password: ADMIN_PASS }
  });
  assert.equal(adminLogin.status, 200);
  assert.equal(adminLogin.json.user.role, 'kitchen');
  const cookieAdmin = adminLogin.cookie;

  // Favorites toggle
  const fav1 = await makeReq(baseUrl, '/api/favorites/toggle', {
    method: 'POST',
    cookie: cookieA,
    body: { itemType: 'dish', itemId: 'paneer-tikka-bowl' }
  });
  assert.equal(fav1.status, 200);
  assert.equal(fav1.json.saved, true);

  // Add address
  const addrRes = await makeReq(baseUrl, '/api/addresses', {
    method: 'POST',
    cookie: cookieA,
    body: {
      label: 'Home',
      recipient: 'Customer A',
      street: '12th Main Road',
      area: 'Indiranagar',
      city: 'Bengaluru',
      pincode: '560038'
    }
  });
  assert.equal(addrRes.status, 201);
  const addressId = addrRes.json.address.id;

  // Reject cross-restaurant order
  const cross = await makeReq(baseUrl, '/api/orders', {
    method: 'POST',
    cookie: cookieA,
    body: {
      addressId,
      items: [
        { dishId: 'paneer-tikka-bowl', qty: 1 },
        { dishId: 'paneer-makhani-pizza', qty: 1 }
      ]
    }
  });
  assert.equal(cross.status, 400);

  // Tampered client price/total is IGNORED by server!
  const orderRes = await makeReq(baseUrl, '/api/orders', {
    method: 'POST',
    cookie: cookieA,
    body: {
      addressId,
      items: [{ dishId: 'paneer-tikka-bowl', qty: 1, spice: 'Spicy', addons: ['extra-paneer'] }],
      couponCode: 'ZAVO50',
      paymentMethod: 'upi',
      total: 1,
      price: 1
    }
  });
  assert.equal(orderRes.status, 201);
  const order = orderRes.json.order;
  assert.equal(order.subtotal, 318); // 249 + 69
  assert.equal(order.discount, 50); // ZAVO50
  assert.equal(order.deliveryFee, 39);
  assert.equal(order.taxes, 16); // Math.round(318 * 0.05)
  assert.equal(order.total, 323); // 318 - 50 + 39 + 16

  // IDOR check: Customer B CANNOT view or cancel Customer A's order
  const idorView = await makeReq(baseUrl, `/api/orders/${order.id}`, { cookie: cookieB });
  assert.equal(idorView.status, 403);
  const idorCancel = await makeReq(baseUrl, `/api/orders/${order.id}/cancel`, { method: 'POST', cookie: cookieB });
  assert.equal(idorCancel.status, 403);

  // RBAC check: Customer A CANNOT access kitchen endpoints
  const rbacCust = await makeReq(baseUrl, '/api/kitchen/orders', { cookie: cookieA });
  assert.equal(rbacCust.status, 403);

  // Kitchen Admin CAN list & advance order status
  const kList = await makeReq(baseUrl, '/api/kitchen/orders', { cookie: cookieAdmin });
  assert.equal(kList.status, 200);
  assert.equal(kList.json.stats.activeOrders, 1);

  const kAdv = await makeReq(baseUrl, `/api/kitchen/orders/${order.id}/status`, {
    method: 'PATCH',
    cookie: cookieAdmin,
    body: { advance: true }
  });
  assert.equal(kAdv.status, 200);
  assert.equal(kAdv.json.order.statusIndex, 1);
  assert.equal(kAdv.json.order.statusLabel, 'Kitchen is preparing');

  // Verify customer received notification in SQLite
  const notifs = await makeReq(baseUrl, '/api/notifications', { cookie: cookieA });
  assert.equal(notifs.status, 200);
  assert.ok(notifs.json.notifications.some((n) => n.title.includes('Kitchen is preparing')));

  // Support ticket
  const ticket = await makeReq(baseUrl, '/api/support', {
    method: 'POST',
    cookie: cookieA,
    body: { topic: 'Order issue', message: 'Testing support ticket persistence in SQLite.' }
  });
  assert.equal(ticket.status, 201);
});

test('Rejects oversized JSON payload (>64KB) with 413', async (t) => {
  const { server, baseUrl } = await startTestServer();
  t.after(() => server.close());

  const big = await makeReq(baseUrl, '/api/support', {
    method: 'POST',
    body: { topic: 'Test', message: 'A'.repeat(70_000) }
  });
  assert.equal(big.status, 413);
});
