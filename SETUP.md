# How to Run ZAVO on Your Computer

Follow these simple steps to run ZAVO on Windows, macOS, or Linux.

You do **not** need to run `npm install`. This project has no extra packages to download.

---

## Step 1: Install Node.js

You need **Node.js 22.13 or newer**.

1. Open your terminal (PowerShell on Windows, Terminal on Mac/Linux).
2. Type this command and press Enter:
   ```bash
   node -v
   ```
3. Check the number:
   - If you see `v22.13.0` or higher (for example `v24.x` or `v26.x`), go to Step 2.
   - If you see an error or an older version, go to https://nodejs.org, download the latest LTS version, install it, and restart your terminal.

---

## Step 2: Download the Project

Choose **one** option:

### Option A: Download ZIP (easiest)
1. On the GitHub page, click the green **Code** button.
2. Click **Download ZIP**.
3. Right-click the downloaded file and extract it.
4. Open the extracted folder (you should see `index.html` and `package.json` inside).
5. Open a terminal inside that folder.

### Option B: Clone with Git
```bash
git clone https://github.com/<owner>/<repo>.git
cd ZAVO
```

---

## Step 3: Start the App

Run this command in your terminal:

```bash
node server/server.js
```

*(On Mac/Linux, `npm start` also works.)*

**What you should see:**
- On the first run, the server automatically creates the database file (`server/zavo.db`) and adds sample restaurants, dishes, and coupons.
- It also creates a Kitchen Admin login and prints a password once in the terminal:

```text
------------------------------------------------------------
[ZAVO] First-boot Kitchen Admin account created:
  Email   : kitchen@zavo.local
  Password: <your-generated-password>
------------------------------------------------------------
ZAVO full-stack server running at http://127.0.0.1:8123
```

Write down that password if you want to test the Kitchen Admin page.

Keep this terminal window **open** while using the app. Press `Ctrl + C` when you want to stop the server.

---

## Step 4: Open ZAVO in Your Browser

1. Open Chrome, Edge, Firefox, or Safari.
2. Go to: **http://127.0.0.1:8123**
3. On a desktop screen, the left panel will say **`LIVE API`**. That means the backend and database are working.

To double-check, you can also open **http://127.0.0.1:8123/api/health** and confirm it says `"status":"ok"`.

---

## Step 5: Test the App (Customer + Kitchen)

### As a Customer
1. Click **Get started**, then go through onboarding (or click **Skip**).
2. Click **Profile** → **Sign in** → **Create account** and make a test account.
3. Pick a restaurant, add a dish to the cart, and try coupon code **`ZAVO50`** (minimum ₹249).
4. Add a delivery address and click **Place demo order**.
5. Remember your order ID (like `#ZAVO-1234`).

### As Kitchen Admin (optional)
1. Open a new **Incognito / Private** browser window.
2. Go to **http://127.0.0.1:8123/#/login**.
3. Sign in with `kitchen@zavo.local` and the password printed in Step 3.
4. Open **`#/kitchen`** to see the order queue and click **Advance** to update an order status.
5. Go back to your normal tab and click **Refresh live status** on the order tracking page to see the update.

---

## Optional: Use Your Own Admin Password or Port

If you want to choose your own port or Kitchen Admin password, set them before starting the server:

**Windows (PowerShell):**
```powershell
$env:ZAVO_ADMIN_PASSWORD="MyPassword123!"
$env:PORT="8124"
node server/server.js
```

**macOS / Linux:**
```bash
ZAVO_ADMIN_PASSWORD="MyPassword123!" PORT=8124 node server/server.js
```

*(Note: this project does not auto-load `.env` files, so set variables in the terminal like above.)*

---

## Optional: Run the Tests

Open a second terminal inside the project folder and run:

```bash
node --test tests/api.test.js
```

All tests use a temporary in-memory database, so your saved data will not be deleted.

---

## Reset Your Local Data

If you want to clear all test accounts and orders and start fresh:

1. Stop the server (`Ctrl + C`).
2. Delete the local database files:
   - **Windows (PowerShell):**
     ```powershell
     Remove-Item server\zavo.db, server\zavo.db-wal, server\zavo.db-shm -ErrorAction SilentlyContinue
     ```
   - **macOS / Linux:**
     ```bash
     rm -f server/zavo.db server/zavo.db-wal server/zavo.db-shm
     ```
3. Run `node server/server.js` again.

---

## View Without Node.js (UI Only)

If you do not want to install Node.js, just double-click **`index.html`** to open the app in your browser. It will automatically run in **`STATIC DEMO`** mode using browser storage. (The Kitchen Admin panel and SQLite database only work when the Node.js server is running.)

---

## Common Problems & Fixes

- **`Cannot find module 'node:sqlite'`**
  Your Node.js version is too old. Install Node.js **22.13+** from https://nodejs.org and try again.

- **`EADDRINUSE` / port `8123` is already in use**
  Close the other program using port `8123`, or start ZAVO on another port (see the Optional section above).

- **`npm.ps1 cannot be loaded` on Windows**
  Just run `node server/server.js` directly instead of `npm start`, or use `npm.cmd`.

- **The left panel says `STATIC DEMO` instead of `LIVE API`**
  Make sure you opened **http://127.0.0.1:8123** in the browser (do not double-click `index.html` when running the server).

- **Old screen or changes not showing up**
  Press `Ctrl + Shift + R` (`Cmd + Shift + R` on Mac) to hard refresh the browser.