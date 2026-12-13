# Repository Guidelines

## Project Structure & Module Organization

This is a small Node.js/Express POS application. `server.js` configures Express and mounts the routers in `routes/`. Business logic lives in `lib/` (inventory, orders, pricing, tax, coupons, ledger, reports, invoices, dates, and JSON storage). The browser interface and assets are in `public/`; `config.js` holds shop, tax, inventory, and coupon settings. `data/db.json` is the local application store. There is no test directory in the repository.

## Build, Test, and Development Commands

- `npm start` — start the app with Node; open `http://localhost:3000` unless `PORT` is set.
- `npm test` — currently a placeholder that exits with “no test specified”; do not treat it as a passing test suite.

There is no build, lint, or formatter script configured. Dependencies must be installed before running the app; do not install them as part of a read-only review.

## Coding Style & Naming Conventions

Follow the existing CommonJS style (`require`/`module.exports`), two-space indentation, single-quoted strings, semicolons, and `var` declarations. Use camelCase for functions and variables, and keep route files organized by API area (for example, `routes/orders.js`). Put reusable business behavior in `lib/` rather than duplicating it in route handlers. Keep browser changes in `public/`.

## Testing Guidelines

No test framework, test files, or coverage requirements are configured. For a behavior change, add focused automated tests if introducing a test setup is in scope; otherwise document the manual verification performed. Do not claim `npm test` validates behavior until the placeholder is replaced.

## Commit & Pull Request Guidelines

Recent history uses short, direct summaries, often lowercase (for example, `customer khata credit ledger and order cancellation`). Use an imperative, descriptive subject such as `validate order quantities`. Pull requests should explain the user-visible change, link the relevant ticket, note verification steps, and include screenshots for browser UI changes. Call out data-file changes explicitly.

## Security & Data Handling

Do not commit secrets or real customer data. `config.js` contains shop settings and an admin key; move sensitive values to environment configuration when changing deployment behavior. `data/db.json` is written directly by the application, so preserve existing records and avoid editing it for unrelated changes.
