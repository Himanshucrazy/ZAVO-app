'use strict';

const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { DatabaseSync } = require('node:sqlite');
const { hashPassword } = require('./auth');

const DEFAULT_DB_PATH = path.join(__dirname, 'zavo.db');

const SEED_CATEGORIES = [
  { id: 'pizza', label: 'Pizza', image: 'assets/images/pizza.jpg', sortOrder: 1 },
  { id: 'burgers', label: 'Burgers', image: 'assets/images/burger.jpg', sortOrder: 2 },
  { id: 'biryani', label: 'Biryani', image: 'assets/images/biryani.jpg', sortOrder: 3 },
  { id: 'indian', label: 'Indian', image: 'assets/images/paneer.jpg', sortOrder: 4 },
  { id: 'chinese', label: 'Chinese', image: 'assets/images/noodles.jpg', sortOrder: 5 },
  { id: 'south-indian', label: 'South Indian', image: 'assets/images/dosa.jpg', sortOrder: 6 },
  { id: 'desserts', label: 'Desserts', image: 'assets/images/dessert.jpg', sortOrder: 7 },
  { id: 'beverages', label: 'Beverages', image: 'assets/images/drink.jpg', sortOrder: 8 }
];

const SEED_RESTAURANTS = [
  {
    id: 'koramangala-kitchen',
    name: 'Koramangala Kitchen',
    area: 'KORAMANGALA, BENGALURU',
    cuisineLabel: 'North Indian • Bowls',
    description: 'North Indian bowls, made fresh to order.',
    categories: ['indian', 'biryani'],
    rating: 4.7,
    etaMin: 25,
    etaMax: 35,
    deliveryFee: 39,
    pureVeg: 0,
    image: 'assets/images/biryani.jpg',
    trending: 1,
    bestRated: 1,
    sectionTitle: 'Signature bowls'
  },
  {
    id: 'basil-and-brick',
    name: 'Basil & Brick',
    area: 'INDIRANAGAR, BENGALURU',
    cuisineLabel: 'Pizza • Italian',
    description: 'Wood-fired pizzas with homemade sauces and fresh toppings.',
    categories: ['pizza'],
    rating: 4.6,
    etaMin: 30,
    etaMax: 40,
    deliveryFee: 39,
    pureVeg: 1,
    image: 'assets/images/paneer-pizza.jpg',
    trending: 1,
    bestRated: 1,
    sectionTitle: 'Wood-fired pizza'
  },
  {
    id: 'stacked-social',
    name: 'Stacked Social',
    area: 'HSR LAYOUT, BENGALURU',
    cuisineLabel: 'Burgers • Sides',
    description: 'Smashed burgers, toasted buns and house-made sauces.',
    categories: ['burgers'],
    rating: 4.5,
    etaMin: 20,
    etaMax: 30,
    deliveryFee: 39,
    pureVeg: 0,
    image: 'assets/images/smash-burger.jpg',
    trending: 0,
    bestRated: 0,
    sectionTitle: 'Signature burgers'
  },
  {
    id: 'noodle-craft',
    name: 'Noodle Craft',
    area: 'INDIRANAGAR, BENGALURU',
    cuisineLabel: 'Chinese • Wok',
    description: 'High-flame wok noodles and crispy starters.',
    categories: ['chinese'],
    rating: 4.4,
    etaMin: 22,
    etaMax: 30,
    deliveryFee: 29,
    pureVeg: 1,
    image: 'assets/images/noodles.jpg',
    trending: 0,
    bestRated: 0,
    sectionTitle: 'Wok specials'
  },
  {
    id: 'dakshin-tiffin',
    name: 'Dakshin Tiffin',
    area: 'DOMLUR, BENGALURU',
    cuisineLabel: 'South Indian • Dosa',
    description: 'Crisp ghee roast dosas with coconut chutney and sambar.',
    categories: ['south-indian'],
    rating: 4.8,
    etaMin: 18,
    etaMax: 25,
    deliveryFee: 25,
    pureVeg: 1,
    image: 'assets/images/dosa.jpg',
    trending: 0,
    bestRated: 1,
    sectionTitle: 'Tiffin favourites'
  },
  {
    id: 'sweet-crumb',
    name: 'Sweet Crumb & Co.',
    area: 'ULSOOR, BENGALURU',
    cuisineLabel: 'Desserts • Beverages',
    description: 'Warm gulab jamun, seasonal desserts, and mango lassi.',
    categories: ['desserts', 'beverages'],
    rating: 4.6,
    etaMin: 20,
    etaMax: 28,
    deliveryFee: 29,
    pureVeg: 1,
    image: 'assets/images/dessert.jpg',
    trending: 0,
    bestRated: 0,
    sectionTitle: 'Sweets & chilled drinks'
  }
];

const SEED_DISHES = [
  {
    id: 'paneer-tikka-bowl',
    restaurantId: 'koramangala-kitchen',
    name: 'Paneer Tikka Bowl',
    description: 'Charred paneer, fragrant rice, pickled onions and mint chutney.',
    price: 249,
    veg: 1,
    serves: 'Serves 1',
    category: 'indian',
    image: 'assets/images/paneer.jpg',
    recommended: 1,
    popular: 1,
    addons: [
      { id: 'extra-paneer', label: 'Extra charred paneer', price: 69 },
      { id: 'garlic-raita', label: 'Mint garlic raita', price: 35 },
      { id: 'butter-naan', label: 'Mini butter naan', price: 45 }
    ]
  },
  {
    id: 'butter-chicken-bowl',
    restaurantId: 'koramangala-kitchen',
    name: 'Butter Chicken Bowl',
    description: 'Creamy tomato gravy, tender chicken tikka and jeera rice.',
    price: 319,
    veg: 0,
    serves: 'Serves 1',
    category: 'indian',
    image: 'assets/images/butter-chicken.jpg',
    recommended: 0,
    popular: 1,
    addons: [
      { id: 'extra-gravy', label: 'Extra makhani gravy', price: 49 },
      { id: 'laccha-paratha', label: 'Laccha paratha', price: 55 },
      { id: 'masala-chaas', label: 'Spiced buttermilk', price: 45 }
    ]
  },
  {
    id: 'hyderabadi-biryani',
    restaurantId: 'koramangala-kitchen',
    name: 'Dum Chicken Biryani',
    description: 'Slow-cooked saffron basmati rice layered with aromatic spices.',
    price: 299,
    veg: 0,
    serves: 'Serves 1-2',
    category: 'biryani',
    image: 'assets/images/biryani.jpg',
    recommended: 1,
    popular: 0,
    addons: [
      { id: 'salan', label: 'Mirchi ka salan', price: 29 },
      { id: 'egg-addon', label: 'Boiled masala egg', price: 25 }
    ]
  },
  {
    id: 'paneer-makhani-pizza',
    restaurantId: 'basil-and-brick',
    name: 'Paneer Makhani Pizza',
    description: 'Paneer, mozzarella, basil and smoky makhani sauce.',
    price: 339,
    veg: 1,
    serves: '10 inch medium',
    category: 'pizza',
    image: 'assets/images/paneer-pizza.jpg',
    recommended: 1,
    popular: 1,
    addons: [
      { id: 'cheese-burst', label: 'Extra mozzarella blend', price: 65 },
      { id: 'jalapenos', label: 'Pickled jalapenos', price: 30 },
      { id: 'garlic-dip', label: 'Roasted garlic dip', price: 39 }
    ]
  },
  {
    id: 'margherita-burrata',
    restaurantId: 'basil-and-brick',
    name: 'Classic Margherita',
    description: 'San Marzano tomato base, fresh mozzarella and sweet basil.',
    price: 279,
    veg: 1,
    serves: '10 inch medium',
    category: 'pizza',
    image: 'assets/images/pizza.jpg',
    recommended: 0,
    popular: 0,
    addons: [
      { id: 'chili-oil', label: 'House chili oil', price: 25 },
      { id: 'olives', label: 'Black olives', price: 35 }
    ]
  },
  {
    id: 'classic-smash-burger',
    restaurantId: 'stacked-social',
    name: 'Classic Smash Burger',
    description: 'Double chicken patty, melted cheddar and house sauce on brioche.',
    price: 289,
    veg: 0,
    serves: 'Serves 1',
    category: 'burgers',
    image: 'assets/images/smash-burger.jpg',
    recommended: 1,
    popular: 1,
    addons: [
      { id: 'extra-cheese', label: 'Extra cheddar slice', price: 35 },
      { id: 'peri-fries', label: 'Peri peri fries', price: 79 }
    ]
  },
  {
    id: 'crispy-cheeseburger',
    restaurantId: 'stacked-social',
    name: 'Double Cheddar Burger',
    description: 'Toasted bun, crispy patty, pickles and tangy mustard mayo.',
    price: 259,
    veg: 0,
    serves: 'Serves 1',
    category: 'burgers',
    image: 'assets/images/burger.jpg',
    recommended: 0,
    popular: 0,
    addons: [
      { id: 'iced-tea', label: 'Lemon iced tea', price: 59 },
      { id: 'dip-combo', label: 'Truffle mayo dip', price: 39 }
    ]
  },
  {
    id: 'hakka-noodles',
    restaurantId: 'noodle-craft',
    name: 'Veg Hakka Noodles',
    description: 'Wok-tossed noodles with crisp bell peppers, cabbage and soy garlic.',
    price: 219,
    veg: 1,
    serves: 'Serves 1-2',
    category: 'chinese',
    image: 'assets/images/noodles.jpg',
    recommended: 0,
    popular: 1,
    addons: [
      { id: 'chili-paneer-side', label: 'Crispy tofu side', price: 75 },
      { id: 'schezwan-dip', label: 'House schezwan dip', price: 29 }
    ]
  },
  {
    id: 'masala-dosa',
    restaurantId: 'dakshin-tiffin',
    name: 'Ghee Roast Masala Dosa',
    description: 'Golden crisp dosa filled with spiced potato masala, chutney & sambar.',
    price: 159,
    veg: 1,
    serves: 'Serves 1',
    category: 'south-indian',
    image: 'assets/images/dosa.jpg',
    recommended: 1,
    popular: 0,
    addons: [
      { id: 'extra-ghee', label: 'Extra pure ghee roast', price: 25 },
      { id: 'podi', label: 'Gunpowder podi sprinkle', price: 20 }
    ]
  },
  {
    id: 'gulab-jamun',
    restaurantId: 'sweet-crumb',
    name: 'Warm Gulab Jamun (4 pcs)',
    description: 'Soft khoya dumplings steeped in cardamom saffron syrup.',
    price: 139,
    veg: 1,
    serves: '4 pieces',
    category: 'desserts',
    image: 'assets/images/dessert.jpg',
    recommended: 0,
    popular: 1,
    addons: [{ id: 'rabri', label: 'Malai rabri scoop', price: 49 }]
  },
  {
    id: 'mango-lassi',
    restaurantId: 'sweet-crumb',
    name: 'Alphonso Mango Lassi',
    description: 'Chilled thick yogurt blended with sweet mango pulp and cardamom.',
    price: 129,
    veg: 1,
    serves: '300 ml',
    category: 'beverages',
    image: 'assets/images/drink.jpg',
    recommended: 0,
    popular: 0,
    addons: [{ id: 'pistachio', label: 'Crushed pistachio topping', price: 25 }]
  }
];

const SEED_COUPONS = [
  {
    code: 'ZAVO50',
    title: '₹50 off your order',
    subtitle: 'Orders of ₹249 or more',
    minSubtotal: 249,
    type: 'flat',
    value: 50,
    maxDiscount: 50
  },
  {
    code: 'FREEDEL',
    title: 'Free delivery',
    subtitle: 'Orders of ₹199 or more',
    minSubtotal: 199,
    type: 'delivery',
    value: 39,
    maxDiscount: 39
  },
  {
    code: 'WELCOME20',
    title: '20% off up to ₹100',
    subtitle: 'Orders of ₹299 or more',
    minSubtotal: 299,
    type: 'percent',
    value: 20,
    maxDiscount: 100
  }
];

function initDatabase(dbPath = process.env.ZAVO_DB_PATH || DEFAULT_DB_PATH, { logBootstrap = true } = {}) {
  if (dbPath !== ':memory:') {
    fs.mkdirSync(path.dirname(dbPath), { recursive: true });
  }
  const db = new DatabaseSync(dbPath);
  db.exec('PRAGMA foreign_keys = ON;');
  if (dbPath !== ':memory:') {
    db.exec('PRAGMA journal_mode = WAL;');
  }

  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE COLLATE NOCASE,
      phone TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'customer' CHECK(role IN ('customer', 'kitchen')),
      password_hash TEXT NOT NULL,
      password_salt TEXT NOT NULL,
      avatar TEXT DEFAULT '',
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS sessions (
      token_hash TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      expires_at INTEGER NOT NULL,
      created_at INTEGER NOT NULL,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS categories (
      id TEXT PRIMARY KEY,
      label TEXT NOT NULL,
      image TEXT NOT NULL,
      sort_order INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS restaurants (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      area TEXT NOT NULL,
      cuisine_label TEXT NOT NULL,
      description TEXT NOT NULL,
      categories_json TEXT NOT NULL,
      rating REAL NOT NULL,
      eta_min INTEGER NOT NULL,
      eta_max INTEGER NOT NULL,
      delivery_fee INTEGER NOT NULL,
      pure_veg INTEGER NOT NULL DEFAULT 0,
      image TEXT NOT NULL,
      trending INTEGER NOT NULL DEFAULT 0,
      best_rated INTEGER NOT NULL DEFAULT 0,
      section_title TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS dishes (
      id TEXT PRIMARY KEY,
      restaurant_id TEXT NOT NULL,
      name TEXT NOT NULL,
      description TEXT NOT NULL,
      price INTEGER NOT NULL,
      veg INTEGER NOT NULL DEFAULT 1,
      serves TEXT NOT NULL,
      category TEXT NOT NULL,
      image TEXT NOT NULL,
      recommended INTEGER NOT NULL DEFAULT 0,
      popular INTEGER NOT NULL DEFAULT 0,
      addons_json TEXT NOT NULL DEFAULT '[]',
      FOREIGN KEY (restaurant_id) REFERENCES restaurants(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS coupons (
      code TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      subtitle TEXT NOT NULL,
      min_subtotal INTEGER NOT NULL,
      type TEXT NOT NULL CHECK(type IN ('flat', 'percent', 'delivery')),
      value INTEGER NOT NULL,
      max_discount INTEGER NOT NULL,
      active INTEGER NOT NULL DEFAULT 1
    );

    CREATE TABLE IF NOT EXISTS favorites (
      user_id TEXT NOT NULL,
      item_type TEXT NOT NULL CHECK(item_type IN ('restaurant', 'dish')),
      item_id TEXT NOT NULL,
      created_at TEXT NOT NULL,
      PRIMARY KEY (user_id, item_type, item_id),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS addresses (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      label TEXT NOT NULL,
      recipient TEXT NOT NULL,
      street TEXT NOT NULL,
      area TEXT NOT NULL,
      landmark TEXT DEFAULT '',
      city TEXT NOT NULL,
      pincode TEXT NOT NULL,
      is_default INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS orders (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      restaurant_id TEXT NOT NULL,
      restaurant_name TEXT NOT NULL,
      subtotal INTEGER NOT NULL,
      discount INTEGER NOT NULL DEFAULT 0,
      delivery_discount INTEGER NOT NULL DEFAULT 0,
      coupon_code TEXT,
      delivery_fee INTEGER NOT NULL,
      taxes INTEGER NOT NULL,
      total INTEGER NOT NULL,
      address_snapshot TEXT NOT NULL,
      payment_method TEXT NOT NULL,
      notes TEXT DEFAULT '',
      status_index INTEGER NOT NULL DEFAULT 0,
      status_label TEXT NOT NULL,
      cancelled INTEGER NOT NULL DEFAULT 0,
      eta_label TEXT NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (restaurant_id) REFERENCES restaurants(id)
    );

    CREATE TABLE IF NOT EXISTS order_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_id TEXT NOT NULL,
      dish_id TEXT NOT NULL,
      dish_name TEXT NOT NULL,
      qty INTEGER NOT NULL,
      spice TEXT NOT NULL,
      addons_json TEXT NOT NULL DEFAULT '[]',
      unit_price INTEGER NOT NULL,
      line_total INTEGER NOT NULL,
      FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
      FOREIGN KEY (dish_id) REFERENCES dishes(id)
    );

    CREATE TABLE IF NOT EXISTS notifications (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      title TEXT NOT NULL,
      body TEXT NOT NULL,
      is_read INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS support_tickets (
      id TEXT PRIMARY KEY,
      user_id TEXT,
      topic TEXT NOT NULL,
      message TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'open',
      created_at TEXT NOT NULL,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
    );

    CREATE TABLE IF NOT EXISTS user_preferences (
      user_id TEXT PRIMARY KEY,
      payment_method TEXT NOT NULL DEFAULT 'upi',
      upi_id TEXT DEFAULT '',
      order_alerts INTEGER NOT NULL DEFAULT 1,
      offer_alerts INTEGER NOT NULL DEFAULT 1,
      veg_only_default INTEGER NOT NULL DEFAULT 0,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE INDEX IF NOT EXISTS idx_sessions_user ON sessions(user_id);
    CREATE INDEX IF NOT EXISTS idx_orders_user ON orders(user_id, created_at DESC);
    CREATE INDEX IF NOT EXISTS idx_addresses_user ON addresses(user_id);
    CREATE INDEX IF NOT EXISTS idx_notifications_user ON notifications(user_id, created_at DESC);
    CREATE INDEX IF NOT EXISTS idx_dishes_restaurant ON dishes(restaurant_id);
  `);

  // Idempotent catalog seeding
  const catStmt = db.prepare(
    'INSERT OR IGNORE INTO categories (id, label, image, sort_order) VALUES (?, ?, ?, ?)'
  );
  for (const c of SEED_CATEGORIES) {
    catStmt.run(c.id, c.label, c.image, c.sortOrder);
  }

  const restStmt = db.prepare(
    `INSERT OR IGNORE INTO restaurants
     (id, name, area, cuisine_label, description, categories_json, rating, eta_min, eta_max, delivery_fee, pure_veg, image, trending, best_rated, section_title)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  );
  for (const r of SEED_RESTAURANTS) {
    restStmt.run(
      r.id, r.name, r.area, r.cuisineLabel, r.description, JSON.stringify(r.categories),
      r.rating, r.etaMin, r.etaMax, r.deliveryFee, r.pureVeg, r.image, r.trending, r.bestRated, r.sectionTitle
    );
  }

  const dishStmt = db.prepare(
    `INSERT OR IGNORE INTO dishes
     (id, restaurant_id, name, description, price, veg, serves, category, image, recommended, popular, addons_json)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  );
  for (const d of SEED_DISHES) {
    dishStmt.run(
      d.id, d.restaurantId, d.name, d.description, d.price, d.veg, d.serves, d.category,
      d.image, d.recommended, d.popular, JSON.stringify(d.addons)
    );
  }

  const couponStmt = db.prepare(
    `INSERT OR IGNORE INTO coupons
     (code, title, subtitle, min_subtotal, type, value, max_discount, active)
     VALUES (?, ?, ?, ?, ?, ?, ?, 1)`
  );
  for (const c of SEED_COUPONS) {
    couponStmt.run(c.code, c.title, c.subtitle, c.minSubtotal, c.type, c.value, c.maxDiscount);
  }

  // Bootstrap Kitchen Admin account with env password or generated one-time password
  const adminEmail = (process.env.ZAVO_ADMIN_EMAIL || 'kitchen@zavo.local').trim().toLowerCase();
  const existingAdmin = db.prepare('SELECT id FROM users WHERE email = ?').get(adminEmail);
  let generatedAdminPassword = null;

  if (!existingAdmin) {
    const rawAdminPass = process.env.ZAVO_ADMIN_PASSWORD || crypto.randomBytes(12).toString('base64url');
    if (!process.env.ZAVO_ADMIN_PASSWORD) generatedAdminPassword = rawAdminPass;
    const { hash, salt } = hashPassword(rawAdminPass);
    const adminId = 'user-kitchen-admin';
    const nowIso = new Date().toISOString();
    db.prepare(
      `INSERT INTO users (id, name, email, phone, role, password_hash, password_salt, avatar, created_at)
       VALUES (?, ?, ?, ?, 'kitchen', ?, ?, '', ?)`
    ).run(adminId, 'ZAVO Kitchen Admin', adminEmail, '9000000000', hash, salt, nowIso);
    db.prepare(
      'INSERT OR IGNORE INTO user_preferences (user_id, payment_method, upi_id) VALUES (?, ?, ?)'
    ).run(adminId, 'upi', '');

    if (logBootstrap && generatedAdminPassword) {
      console.log('------------------------------------------------------------');
      console.log('[ZAVO] First-boot Kitchen Admin account created:');
      console.log(`  Email   : ${adminEmail}`);
      console.log(`  Password: ${generatedAdminPassword}`);
      console.log('  (Set ZAVO_ADMIN_PASSWORD in .env to manage this explicitly)');
      console.log('------------------------------------------------------------');
    }
  }

  return db;
}

module.exports = {
  initDatabase,
  DEFAULT_DB_PATH
};
