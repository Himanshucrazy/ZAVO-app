# Contributing to ZAVO

Thank you for checking out ZAVO!

## Local Setup

1. Ensure **Node.js >= 22.5** is installed (`node -v`).
2. Copy `.env.example` to `.env` if you want to customize `PORT`, `ZAVO_DB_PATH`, or `ZAVO_ADMIN_PASSWORD`.
3. Start the full-stack server:
   ```bash
   npm start
   ```

## Before Opening a Pull Request

- Keep changes focused and dependency-free (uses standard browser APIs and Node.js built-ins only).
- Escape any dynamic values inserted into HTML templates with `ZavoStore.escapeHtml()`.
- Never commit `.env`, `server/*.db`, or any secret credentials.
- Run checks and tests locally:
  ```bash
  npm run check
  npm test
  ```
