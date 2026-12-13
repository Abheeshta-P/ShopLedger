## 1. What the app does

- **I am sure** — It is a browser based point of sale for creating orders from a product catalog.
- **I am sure** — It calculates discounts and GST, records cash or other payment modes, and can charge registered customers’ purchases to a Khata credit balance.
- **I am sure** — It tracks product stock and wholesale reservations, shows order history and reports, and renders printable invoices.
- **I am sure** — The app stores its data in a local JSON file rather than a database server.

## 2. Module map

- **I am sure** — `server.js`: configures Express, serves `public/`, mounts the API routers, and serves the printable invoice route.
- **I am sure** — `config.js`: holds the port, shop details, GST slabs, inventory settings, admin key, and coupons.
- **I am sure** — `routes/`: exposes product and coupon, order, customer settlement, pricing preview, dashboard, GST report, and export endpoints.
- **I am sure** — `lib/`: contains inventory, order, pricing, coupon, tax, ledger, date, file store, report, and invoice logic.
- **I am sure** — `public/`: contains the POS page, browser JavaScript, and CSS.
- **I am sure** — `data/db.json`: holds products, orders, customers, settlements, audit entries, and ID counters.

## 3. What happens when an order is placed

1. **I am sure** — In `public/js/app.js`, the Place button handler builds the payload from `getSelectedCartItems()` and posts it to `/api/orders`.
2. **I am sure** — `routes/orders.js` handles `POST /orders`. It reads the JSON file through `store.read()`, resolves each submitted item with `inventory.find()`, and copies product details into a line item.
3. **I am sure** — The route calls `inventory.check()` before calculating totals. If stock check fails, it returns an error without saving the order.
4. **I am sure** — It computes subtotal and totals with `pricing.subtotal()` and `pricing.computeTotals()`. If a coupon was submitted, it normalizes and validates it with `coupons.normalizeCode()` and `coupons.validate()`. `pricing.computeTotals()` uses tax logic from `lib/tax.js`.
5. **I am sure** — For `paymentMode === 'khata'`, the route finds the customer and calls `ledger.chargeOrderToKhata()`. A missing customer ID or exceeded credit limit rejects the order.
6. **I am sure** — The route calls `inventory.reserve()` to deduct quantities from product `stock`, then `orders.add()` to append the new order to `db.orders` and increment `nextOrderId`.
7. **I am sure** — Finally, it calls `store.appendAudit()` and `store.write()` to save the updated data to `data/db.json`, then returns the order with HTTP 201.

**Inventory behavior**

- **I am sure** — `lib/inventory.js` calculates sellable stock as `max(0, product.stock - product.reserved)` in `getSellableStock()`.
- **I am sure** — `check()` rejects an item when `qty >= sellable`. That means an order for exactly all remaining sellable units is rejected, even though the error says those units are available.
- **I am sure** — `reserve()` finds products using the line’s `id` and subtracts `qty` from physical `stock`. It does not increase or otherwise adjust `reserved`.
- **I am sure** — The actual product fields are `id`, `stock`, and `reserved`. The stored order line fields include `id`, `sku`, `name`, `hsn`, `price`, and `qty`. The line identifier is `id`, not `productId`.
- **I am sure** — `lib/orders.js` `cancel()` marks the order cancelled and then calls `inventory.release()`. But `release()` looks up each line using `items[i].productId`; the saved order lines use `id`. With those lines, the lookup finds no product and changes no inventory. Even if lookup succeeded, `release()` subtracts from `reserved`; it does not add units back to physical `stock`.
- **I am sure** — Cancellation also calls `ledger.reverseOrderDebit()` for Khata orders. The route then writes the JSON file. A second cancellation is rejected because the order is already marked cancelled.

## 4. Risks and outdated things

- **I am sure** — `lib/store.js` reads and rewrites the entire JSON file synchronously. There is no database transaction or concurrency protection in this code; overlapping writes could lose updates.
- **I am sure** — Order quantity parsing in `routes/orders.js` uses `parseInt()`, and invalid, zero, or negative quantities become `1`. The route does not validate integer formatting, maximum quantities, or aggregate duplicate lines for the same product.
- **I am sure** — `inventory.check()` checks each line independently. Duplicate lines for one product can each pass against the same sellable count, then `reserve()` deducts both.
- **I am sure** — `config.js` contains a hardcoded admin key. `routes/reports.js` uses it for `/admin/export`; no authentication appears on the other API routes in the inspected code. A config comment mentions `/api/admin/reset`, but I found no such route.
- **I am sure** — `config.inventory.allowBackorder` is defined, but I found no use of it in the inspected modules.
- **I am sure** — Order totals use `lib/pricing.js`, while invoice totals are recomputed in `lib/invoice.js`. The invoice calculation uses `gstRate` if present or the default tax rate, even though order lines created by `routes/orders.js` store `hsn` and not `gstRate`. It also calculates coupon discount differently from `lib/coupons.js`. `lib/reports.js` explicitly compares those calculations, so invoice discrepancies are possible.
- **I suspect** — The declared dependency ranges, `express` `^4.17.1` and `body-parser` `^1.19.0`, are old and should be reviewed against the team’s supported versions. I did not install or inspect resolved packages.
- **I am sure** — I verified names against the directory listings and searched route/function declarations with `rg`. I did not run the app or tests.
- **I am sure** — I created [docs/architecture.svg](/D:/ShopLedger-main/docs/architecture.svg), a hand-written 1200×800 SVG with the routers, library modules, config, data file, numbered order flow, and highlighted ticket modules. The repository’s Git status command could not run because Git reported a dubious-ownership warning; I did not change Git configuration.

**I suspect** — The remaining uncertainty is operational: I could inspect the checked-in code and sample JSON, but not whether deployment adds external authentication, backups, or other protections.

1. **I am sure — Question:** Should cancellation restore physical `stock`, reduce `reserved`, or follow a different inventory policy?
2. **I am sure — Question:** Is the hardcoded admin key and unauthenticated API behavior intentional, or handled by deployment infrastructure?
3. **I am sure — Question:** Which calculation is the source of truth for GST invoices: `lib/pricing.js` or `lib/invoice.js`?