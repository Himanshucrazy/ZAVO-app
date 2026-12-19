# ZAVO

A mobile-first food ordering web app (PWA) built with plain HTML, CSS, JavaScript, Node.js, and built-in SQLite (`node:sqlite`). No third-party npm packages are used.

The UI adapts to a phone-sized frame on desktop and fills the screen on mobile browsers. It supports two runtime modes automatically:

- **Full-stack mode (`node server/server.js`)** — Connects to the local Node.js REST API and persists data in SQLite (`server/zavo.db`).
- **Static preview mode (GitHub Pages)** — When `/api/health` is unreachable, the frontend falls back to `localStorage` so the UI still works without a backend.

Restaurant data, ratings, offers, OTP verification, map preview, and payment labels are sample/simulated data. No real payments, SMS, email, or GPS services are connected.

## Screenshots

![ZAVO desktop view showing the LIVE API panel and Home screen](docs/screenshots/desktop-home.png)

| Splash | Home | Restaurant Menu | Cart | Track Order |
| :---: | :---: | :---: | :---: | :---: |
| ![Splash](docs/screenshots/mobile-splash.png) | ![Home](docs/screenshots/mobile-home.png) | ![Restaurant](docs/screenshots/mobile-restaurant.png) | ![Cart](docs/screenshots/mobile-cart.png) | ![Tracking](docs/screenshots/mobile-tracking.png) |

## What Works

**Customer app**
- Onboarding carousel, signup, login, logout, and guest browsing
- Home feed with location picker, categories, trending kitchens, and offers
- Client-side and API-backed search, category/veg/time/rating filters, and sorting
- Restaurant menus, dish customization (spice level and add-ons), and favorites
- Multi-item cart with single-restaurant enforcement, quantity controls, and coupon codes
- Delivery address management (add, edit, delete, set default)
- Checkout with server-side price recalculation, order confirmation, receipt view, reorder, and pre-dispatch cancellation
- Notifications inbox, profile editing, FAQ accordion, support ticket submission, and preference toggles
- Installable PWA manifest and service worker (`sw.js` caches static shell files only; `/api/` requests are never cached)

**Kitchen admin view (`#/kitchen`)**
- Accessible only to users with `role = 'kitchen'` (customers get `403`, guests get `401`)
- Shows active orders, delivered count, revenue, and order queue
- Advances orders through `Order received` → `Kitchen is preparing` → `Out for delivery` → `Delivered` and writes a notification for the customer

## Running Locally

Requires **Node.js 22.13+** (for unflagged `node:sqlite`). Tested locally on `v26.13.0`. No `npm install` is needed.

```bash
git clone https://github.com/<your-username>/<your-repo>.git
cd ZAVO
node server/server.js
```

On macOS/Linux (or Windows if `npm` scripts are allowed), you can also run `npm start` or `npm run dev` (uses `node --watch`).

Open `http://127.0.0.1:8123`.

For a full step-by-step walkthrough (prerequisites, ZIP/Git setup, troubleshooting, database reset, and end-to-end testing), see [SETUP.md](SETUP.md).

### Kitchen admin login

On first startup, the server creates a kitchen admin account (`kitchen@zavo.local` by default). If `ZAVO_ADMIN_PASSWORD` is not set, a random password is generated and printed once in the terminal.

To set your own password before starting:

```powershell
# Windows PowerShell
$env:ZAVO_ADMIN_PASSWORD="your-strong-password"
node server/server.js
```

```bash
# macOS / Linux
ZAVO_ADMIN_PASSWORD="your-strong-password" npm start
```

### Environment variables

See `.env.example`:

| Variable | Default | Notes |
|---|---|---|
| `PORT` | `8123` | HTTP listen port |
| `HOST` | `127.0.0.1` | Bind address (use `0.0.0.0` in containers/cloud hosts) |
| `ZAVO_DB_PATH` | `server/zavo.db` | SQLite database file path |
| `NODE_ENV` | `development` | Set to `production` to add the `Secure` flag on session cookies |
| `ZAVO_ADMIN_EMAIL` | `kitchen@zavo.local` | Seeded kitchen admin email |
| `ZAVO_ADMIN_PASSWORD` | random on first boot | Optional fixed password for initial kitchen account |

Note: Node reads these from the process environment; there is no `.env` parser dependency built in.

### Sample coupon codes

| Code | Effect | Minimum subtotal |
|---|---|---|
| `ZAVO50` | ₹50 off | ₹249 |
| `FREEDEL` | Free delivery (up to ₹39 off) | ₹199 |
| `WELCOME20` | 20% off (max ₹100) | ₹299 |

## Architecture

```mermaid
flowchart LR
  Browser["Browser SPA (HTML/CSS/JS)"] --> SW["sw.js (static shell cache)"]
  Browser -- "JSON + HttpOnly cookie" --> Server["server/server.js"]
  Server --> Security["server/security.js"]
  Security --> Auth["server/auth.js"]
  Auth --> Pricing["server/pricing.js"]
  Pricing --> DB[("SQLite (server/zavo.db)")]
```

The frontend lives in `index.html`, `css/`, `js/`, and `assets/`. The backend uses Node's built-in `node:http`, `node:sqlite`, and `node:crypto`.

### Database tables

`server/db.js` creates 13 tables with foreign keys, `CHECK` constraints, WAL mode, and indexes:

`users`, `sessions`, `categories`, `restaurants`, `dishes`, `coupons`, `favorites`, `addresses`, `orders`, `order_items`, `notifications`, `support_tickets`, `user_preferences`.

## API Overview

| Method | Path | Access | Notes |
|---|---|---|---|
| `GET` | `/api/health` | Public | Server mode and catalog row counts |
| `GET` | `/api/catalog` | Public | Categories, restaurants, dishes, active coupons |
| `GET` | `/api/search?q=` | Public | Search kitchens and dishes |
| `POST` | `/api/cart/quote` | Public | Server-side subtotal, coupon, delivery, tax, total |
| `POST` | `/api/auth/register` | Public | Creates customer account (`scrypt` hash + cookie) |
| `POST` | `/api/auth/login` | Public | Verifies password and creates session |
| `POST` | `/api/auth/logout` | Session | Deletes session row and clears cookie |
| `GET` | `/api/auth/me` | Auth | Current user and saved preferences |
| `PATCH` | `/api/profile` | Auth | Update name, email, phone |
| `PATCH` | `/api/preferences` | Auth | Payment label, UPI ID, alert/filter flags |
| `GET`, `POST` | `/api/favorites`, `/api/favorites/toggle` | Auth | Read or toggle saved kitchens and dishes |
| `GET`, `POST` | `/api/addresses` | Auth | List or create address |
| `PATCH`, `DELETE` | `/api/addresses/:id` | Owner | Update or delete own address |
| `GET`, `POST` | `/api/orders` | Auth | List own orders or place order inside a transaction |
| `GET` | `/api/orders/:id` | Owner / kitchen | Order detail and line items |
| `POST` | `/api/orders/:id/cancel` | Owner / kitchen | Cancel while status is received or preparing |
| `GET` | `/api/kitchen/orders` | `kitchen` role | All orders plus summary stats |
| `PATCH` | `/api/kitchen/orders/:id/status` | `kitchen` role | Advance status and notify customer |
| `GET`, `POST`, `DELETE` | `/api/notifications` | Auth | List, mark read (`POST /read-all`), clear |
| `GET`, `POST` | `/api/support` | Public (`POST`) / Auth (`GET`) | Store and list support tickets |

## Project Layout

```text
.
├── assets/
│   ├── icons/z-symbol.svg
│   └── images/              # Compressed food photos and illustrative map SVG
├── css/styles.css
├── js/
│   ├── api.js               # Fetch wrapper + backend detection
│   ├── app.js               # Hash router, forms, event delegation
│   ├── data.js              # Fallback catalog for static preview mode
│   ├── icons.js             # Inline SVG icons
│   ├── store.js             # App state, localStorage fallback, HTML escaping
│   └── views.js             # Screen renderers including #/kitchen
├── server/
│   ├── auth.js              # scrypt hashing and SHA-256 session tokens
│   ├── db.js                # SQLite schema and initial seed
│   ├── pricing.js           # Authoritative order calculation
│   ├── security.js          # Headers, rate limiting, body limit, validators
│   └── server.js            # REST API and static file server
├── tests/api.test.js        # Integration tests using node:test
├── .github/workflows/ci.yml
├── index.html
├── manifest.json
├── sw.js
└── package.json
```

## Testing

```bash
npm run check
npm test
```

On Windows PowerShell (if `npm.ps1` is blocked by execution policy):

```powershell
npm.cmd run check
npm.cmd test
# or directly:
node --test tests/api.test.js
```

`tests/api.test.js` covers health/catalog/search, security headers, blocked static paths (`403` on `/server/*`, `/tests/*`, `/.env`, `/package.json`), registration/login/logout session revocation, tampered-price rejection during order placement, cross-restaurant validation, IDOR checks (`403`), kitchen RBAC (`403`/`200`), notification creation, support tickets, and oversized JSON bodies (`413`).

## Security Notes

- Passwords are hashed with `crypto.scryptSync` (16-byte random salt per user) and verified with `crypto.timingSafeEqual`.
- Session tokens are random 32-byte strings stored as SHA-256 hashes in SQLite and sent via `HttpOnly; SameSite=Lax` cookies (`Secure` when `NODE_ENV=production`).
- All SQL queries use prepared statements.
- Order totals are always recomputed from SQLite inside a `BEGIN IMMEDIATE` transaction; client-sent totals are ignored.
- Dynamic template values are escaped via `ZavoStore.escapeHtml()`.
- Responses include `CSP`, `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, and `Referrer-Policy`.
- Static serving only exposes `index.html`, `manifest.json`, `sw.js`, `/css/`, `/js/`, and `/assets/`; everything else returns `403`.
- JSON bodies over 64 KB return `413`.

## Deployment

- **GitHub Pages (static preview):** Push to `main`, then enable **Settings → Pages → Deploy from a branch (`main`, `/ (root)`)**. The app automatically switches to `localStorage` fallback mode.
- **Node host (Render, Railway, Fly.io, VPS):** Start with `node server/server.js`, set `NODE_ENV=production`, `HOST=0.0.0.0`, a strong `ZAVO_ADMIN_PASSWORD`, and point `ZAVO_DB_PATH` to a persistent volume.

## Current Limitations

- Rate limiting is in-memory and single-process; multi-instance hosting would need shared storage (for example Redis) and a client-server database (PostgreSQL).
- Payments, OTP (`1234`), forgot-password reset, and delivery map tracking are simulated rather than backed by external providers.
- On the Help page, the saved ticket count shown in the UI comes from local client state and does not refetch `GET /api/support` on reload (tickets are still saved in SQLite in full-stack mode).
- If you run behind a reverse proxy with cross-site requests, add CSRF token validation and ensure HTTPS termination.

## License

[MIT](LICENSE)
