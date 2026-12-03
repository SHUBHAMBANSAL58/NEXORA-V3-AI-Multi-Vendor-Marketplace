# NEXORA V3 — Complete Engineering Interview Preparation Pack

Use this pack to prepare for full-stack, backend, frontend, database, AI integration, and security interviews grounded in **NEXORA V3**.

---

## Part 1: 30 Beginner Interview Questions & Answers

1. **What problem does NEXORA V3 solve?**  
   *Concise*: It unifies Indian multi-vendor retail shopping, B2B wholesale negotiation, GST/HSN PDF invoicing, NOVA AI assistance, and live route tracking in one full-stack TypeScript application.  
   *Deep*: Unlike basic single-vendor demos, NEXORA models separate RBAC workflows for Customers, Sellers (onboarding with 15-character GSTINs), and Admins (approvals, commissions, moderation, audit trails) backed by Cloud SQL PostgreSQL (`asia-southeast1`) and Firebase Auth/Firestore.

2. **Why store money in `pricePaise` (integers) instead of rupee floats?**  
   *Concise*: To prevent binary floating-point rounding drift in totals, discounts, and taxes.  
   *Deep*: JavaScript IEEE-754 floats lose precision on base-10 decimals (`19.99 * 100` quirks). Integer paise arithmetic across frontend, server pricing, PostgreSQL `integer` columns, and jsPDF invoices guarantees exact reconciliation down to 1 paise.

3. **How does `SafeImage` protect the UI when external product image URLs fail?**  
   *Concise*: It cycles through fallback candidate URLs and renders a styled *Image Not Available* placeholder card with an accessible `role="img"` label if all fail.  
   *Deep*: `buildProductImageCandidates` filters unsafe schemes, deduplicates URLs, tracks cached errors cleanly, adds `referrerPolicy="no-referrer"`, and falls back deterministically across `FeaturedGrid`, `QuickViewModal`, `ProductCard`, `SellerDashboardModal`, and `AdminDashboardModal`.

4. **How does Tailwind CSS v4 Dark Mode work across the app?**  
   *Concise*: Toggling `.dark` on the root `<html>` element switches CSS variants and notifies canvas/SVG charts.  
   *Deep*: Tailwind classes handle DOM elements declaratively while custom D3 charts (`SpendingTrendChart`, `OrderMilestoneGauge`) observe root class changes to re-bind stroke/fill contrast cleanly.

5. **Why does NEXORA run Express + Vite in the same process on port 3000?**  
   *Concise*: It simplifies same-origin API calls (`/api/v1/*`) and runs cleanly inside containerized iframe previews without extra reverse proxies.  
   *Deep*: In development, `server.ts` mounts `vite.middlewares`; in production (`NODE_ENV=production`), it serves `dist/` statically while sharing rate limiting, security headers, and API routing on port 3000.

6. **What is Zod and where is it used in NEXORA V3?**  
   *Concise*: Zod validates and narrows untrusted JSON request bodies at runtime before handlers touch business logic or databases.  
   *Deep*: Schemas in `server.ts` validate checkout orders, payment initiation, bulk inquiries, reviews, seller onboarding, product updates, coupons, categories, and admin governance mutations, returning structured `400` errors on bad payloads.

7. **How does promo code validation work?**  
   *Concise*: `validatePromoCode` checks active status, minimum spend thresholds (`minSpendPaise`), and computes percentage or fixed caps cleanly.  
   *Deep*: Both the Cart drawer and server order endpoint share pure `validatePromoCode` and `calculateAuthoritativeOrderPricing` logic so discounts never go negative and free shipping threshold checks (`₹999`) stay consistent.

8. **What happens during offline or sandbox fallback when `GEMINI_API_KEY` is missing?**  
   *Concise*: `novaService.ts` returns deterministic catalog-matched responses labeled `offline-catalog-fallback`.  
   *Deep*: Instead of crashing or exposing keys on the client, the server inspects catalog titles, categories, and budgets in INR to provide grounded product suggestions transparently.

9. **How is the 5-step Tracking Timeline Stepper built?**  
   *Concise*: `buildTrackingTimelineStepper` maps internal order `status` and `trackingStage` into **Placed → Packed → Shipped → Out for Delivery → Delivered** (plus Cancelled/Return).  
   *Deep*: Extracting this state machine into `commerceFeatures.ts` lets both `UserAccount` and `OrderTrackerModal` render identical milestones and makes state transitions trivially unit-testable.

10. **What Indian compliance formats are validated?**  
    *Concise*: 6-digit Indian PIN codes (never starting with `0`), 15-character GSTINs, HSN product codes, and Place of Supply state codes.  
    *Deep*: Validators `validateIndianPinCode` and `validateGstin` run on UI forms and again server-side (`server.ts`) before persisting addresses, orders, or vendor registrations.

11. **How does `BulkOrderInquiryModal` differ from normal cart checkout?**  
    *Concise*: It only unlocks on high-stock SKUs (`stock >= 10`) and submits tiered B2B wholesale quotes directly to Seller Central and `/api/v1/bulk-inquiries`.

12. **What library powers PDF generation in NEXORA V3?**  
    *Concise*: `jspdf`, wrapped by `src/utils/pdfInvoiceExporter.ts` for both full Order History exports and itemized single-order HSN/GST invoices.

13. **Why does the PDF exporter format currency as `Rs.` instead of `₹`?**  
    *Concise*: Standard built-in PDF Helvetica fonts lack the Unicode `₹` glyph and would render garbled characters (`formatPdfCurrencyINR` uses ASCII-safe `Rs.`).

14. **How does Gift Receipt masking work?**  
    *Concise*: When `isGiftReceipt` is true on an order, `GSTInvoiceModal` and PDF exports conceal line item prices and payment totals while keeping delivery/HSN verification intact.

15. **What renders the BlueDart Express live tracking map?**  
    *Concise*: `CourierLiveMap` using Leaflet + `buildCourierRouteTelemetry` (interpolating latitude/longitude along hub-to-PIN coordinates).

16. **Why does checkout enforce future Monday–Friday business days?**  
    *Concise*: `isValidBusinessDeliveryDate` and `getAvailableBusinessDays` prevent selecting past dates or weekends for scheduled courier dispatch.

17. **What triggers NexPoints Loyalty progression?**  
    *Concise*: Customers earn 1 NexPoint per ₹100 spent (`Math.floor(totalPaise / 10000)`), moving across Silver (`0+`), Gold (`500+`), and Platinum (`1,500+`).

18. **How does Voice Checkout Toggle assist shoppers?**  
    *Concise*: Using browser Web Speech API + `parseCheckoutVoiceCommand`, shoppers can confirm addresses, switch payment methods, or submit orders hands-free.

19. **Where are product comparison selections stored?**  
    *Concise*: In browser `localStorage` (`nexora_compared_ids`) supporting up to 3 products side-by-side in `ProductCompareModal`.

20. **What does the `/` keyboard shortcut do?**  
    *Concise*: Focuses the main catalog search bar smoothly unless an input/textarea is already focused (`App.tsx`).

21. **How are `Stock` counts kept accurate across checkout and cancellation?**  
    *Concise*: `POST /api/v1/orders` reserves stock via `validateAndResolveOrderItems` + `db.createOrder`, and pre-dispatch cancellation (`POST /api/v1/orders/:id/cancel`) restores exact item quantities.

22. **What is `HMR` and why is dev server restart required here?**  
    *Concise*: Hot Module Replacement is disabled in this environment (`DISABLE_HMR=true`), so backend or frontend edits need a build + `restart_dev_server` before browser verification.

23. **Why are `useMemo` and pagination used on the product grid?**  
    *Concise*: Filtering 60+ items and sorting by rating/price stays responsive without re-rendering off-page DOM cards on every keystroke.

24. **What roles exist in `MarketplaceRole`?**  
    *Concise*: `'customer'`, `'seller'`, and `'admin'`, resolved server-side inside `src/middleware/auth.ts`.

25. **How does `SellerDashboardModal` protect store inventory?**  
    *Concise*: Sellers can only edit, restock, or delete products matching their `req.sellerId`; only Admins can act across all vendors.

26. **What is stored in `AdminAuditLog`?**  
    *Concise*: Actor email/role, action code (`ORDER_CREATED`, `SELLER_GOVERNANCE_UPDATED`, `PRODUCT_PUBLISHED`, etc.), target entity, and timestamp.

27. **What happens if a user requests a return on an already-cancelled order?**  
    *Concise*: `POST /api/v1/orders/:id/return` explicitly rejects `Cancelled`, `Return Requested`, and `Returned` orders with `HTTP 400`.

28. **How does `NewsletterSubscribe` avoid duplicate entries?**  
    *Concise*: Normalizes email casing (`trim().toLowerCase()`) and tracks subscription status in `db.addNewsletterSubscriber`.

29. **Why is `express.static` only enabled in production in `server.ts`?**  
    *Concise*: During local development Vite serves transformed TypeScript/TSX modules dynamically via `vite.middlewares`.

30. **How do you run the full automated unit suite?**  
    *Concise*: `npm test` executes `tsx --test` across all 12 test suites (`src/**/*.test.ts` and `firestore.rules.test.ts`), covering 74 passing assertions.

---

## Part 2: 30 Intermediate Interview Questions & Answers

1. **Explain the dual persistence strategy between Cloud SQL PostgreSQL (`asia-southeast1`) and `DatabaseEngine`.**  
   *Answer*: `src/db/*` persists `users`, `orders`, and `bulk_inquiries` in relational PostgreSQL via Drizzle ORM parameterized queries, while `DatabaseEngine` maintains fast storefront catalog, vendor, coupon, review, and audit records (hydrated/merged on authenticated order reads). Lazy pooling in `src/db/index.ts` ensures a misconfigured or cold database doesn't hang server boot.

2. **Why is Cloud SQL connection configured lazily instead of `await pool.connect()` at startup?**  
   *Answer*: Eager startup DB connections cause container startup timeouts (`ECONNREFUSED` / cloud proxy delays) before Express can bind port `3000`. Lazy queries let `/api/v1/health` respond immediately and surface clear DB readiness telemetry.

3. **Walk through how Firebase Auth connects React frontend state with Express API routes.**  
   *Answer*: After sign-in, `AuthContext` retrieves fresh ID tokens via `user.getIdToken()`, passing `Authorization: Bearer <token>` headers. Express middleware (`requireAuth`) verifies tokens via `adminAuth.verifyIdToken(token)` and maps UID/email to SQL user IDs and verified Seller roles.

4. **How does `firestore.rules` enforce the split-collection user profile pattern?**  
   *Answer*: Public/display fields sit in `/users/{uid}/public/profile` while sensitive contact info (`email`, `phone`, `defaultPinCode`) sits in `/users/{uid}/private/info`. Non-admin owners cannot alter `role`, `tier`, or `loyaltyPoints` on `public/profile`, eliminating client-side self-promotion.

5. **Why capture `req.rawBody` via `express.json({ verify })` for Razorpay webhooks?**  
   *Answer*: Razorpay calculates HMAC-SHA256 over the exact HTTP payload string transmitted. Calling `JSON.stringify(req.body)` later alters spacing/key order and causes false HMAC mismatches on valid production webhooks.

6. **How does `verifyRazorpayWebhookRequest` avoid timing side-channel leaks?**  
   *Answer*: It checks buffer lengths explicitly and uses `crypto.timingSafeEqual(providedBuf, expectedBuf)` instead of `===`, and fails closed (`503`) if `RAZORPAY_WEBHOOK_SECRET` is missing.

7. **How does NEXORA stop price tampering during checkout?**  
   *Answer*: Even though the browser sends item titles and prices, `POST /api/v1/orders` runs `validateAndResolveOrderItems` to fetch each live catalog SKU, reject unknown/unpublished SKUs (`400`), enforce catalog/variant prices, and recompute discounts, shipping, and 18% GST via `calculateAuthoritativeOrderPricing`.

8. **What was the subtle split-line stock bug, and how did we fix it?**  
   *Answer*: Sending two separate line items for the same SKU (`qty 2` + `qty 2` when `stock === 3`) could bypass per-line checks. `validateAndResolveOrderItems` accumulates quantities in a `Map<skuId, totalQty>` before checking `stock < nextQty`.

9. **Why limit `pointsRedeemed` and `walletDeductionPaise` inside `applyOrderWalletAndPoints`?**  
   *Answer*: Without clamping (`Math.floor(orderTotalPaise / 10)` and `Math.min(walletBalance, orderTotalPaise)`), malformed requests could drive wallet balances negative or grant bonus point conversions beyond payable value.

10. **How does `createRateLimiter` prevent long-running memory exhaustion?**  
    *Answer*: It enforces a `maxKeys` cap (`5000`); when capacity fills, it sweeps expired timestamp buckets outside `windowMs` and evicts the oldest key if still full.

11. **Why is `serializeJsonLdSafe` necessary in `QuickViewModal`?**  
    *Answer*: Embedding user-contributed FAQ questions inside `<script type="application/ld+json">` via raw `JSON.stringify` lets `</script><script>...` break out of the script element in HTML5 parsing. Escaping `<`, `>`, and `&` to Unicode sequences neutralizes tag closure safely.

12. **Explain how `canUserAccessOrder` enforces authorization across dual storage.**  
    *Answer*: Admins pass immediately (`callerRole === 'admin'`). If SQL ownership resolves (`sqlOwnerUid !== null`), it requires strict UID equality—even overriding stale ID matches—before falling back to verified caller SQL order IDs.

13. **How does `CORS` work safely inside embedded iframe previews?**  
    *Answer*: `server.ts` validates request origins dynamically against `localhost`/`127.0.0.1`, explicit `APP_URL`/`ALLOWED_ORIGINS` env allowlists, and exact same-host equality (`origin === https://${reqHost}` or `http://${reqHost}`) while allowing credentials, avoiding insecure `*` or broad domain wildcards.

14. **How does Leaflet render inside modal tabs cleanly without layout distortion?**  
    *Answer*: `CourierLiveMap` runs in the `UserAccount` Orders tab using dynamic map initialization, route bounding, and deterministic telemetry waypoints from `buildCourierRouteTelemetry`.

15. **Why does `SpendingTrendChart` watch `<html>` theme changes?**  
    *Answer*: D3 renders explicit `<text>` fills and `<line>` strokes in SVG. Observing theme attribute mutations keeps axis labels readable in both Dark (`#94A3B8`) and Light (`#475569`) views.

16. **Explain how `pdfInvoiceExporter` splits IGST/CGST/SGST logically.**  
    *Answer*: Given inclusive 18% pricing, `taxablePaise = Math.round(grossPaise / 1.18)`, `tax = grossPaise - taxablePaise`, split evenly (`cgstPaise = Math.floor(tax / 2)`, `sgstPaise = tax - cgstPaise`) so totals always sum identically to `grossPaise`.

17. **What safeguards wrap `voiceCheckoutCommands.ts`?**  
    *Answer*: Recognition runs strictly behind a user toggle, gracefully disables on unsupported browsers with helpful manual guidance, and strictly parses deterministic intents (no unsafe `eval` or arbitrary DOM execution).

18. **How does `buildProductFaqSchema` improve search discoverability?**  
    *Answer*: Emits structured `Schema.org/FAQPage` `mainEntity` Q&A arrays bound to each product's live questions and answers.

19. **How do category product counts avoid counting hidden admin-moderated SKUs?**  
    *Answer*: `calculateCategoryProductCounts` filters out `p.isPublished === false`, ensuring category pills match visible grid totals.

20. **How does `updateOrderStage` prevent illegal backward fulfillment jumps?**  
    *Answer*: `canTransitionOrderStage` enforces a forward DAG (`Processing → Dispatched → Out for Delivery → Delivered → Return Requested → Returned`) and blocks updates on `Cancelled` orders.

21. **Why is `Admin` role assignment tied to verified email / server allowlist?**  
    *Answer*: Client profile switches (`Stakeholder Preview Mode`) only preview UI chrome; all `/api/v1/admin/*` routes verify the Firebase ID token server-side (`ADMIN_EMAILS` / SQL role).

22. **How does `GET /api/v1/orders` merge SQL and repository updates?**  
    *Answer*: Loads persistent orders owned by `req.user!.uid` from PostgreSQL and overlays any live in-session fulfillment stage changes tracked in `db.getOrders()`.

23. **Why check `productId` existence in `POST /api/v1/reviews`?**  
    *Answer*: Prevents orphaned/polluted review records for nonexistent SKU IDs (`404 Product not found`).

24. **Why validate `commissionRate` strictly (`0..50`) with Zod?**  
    *Answer*: Rejects `NaN`, negative numbers, or `>100%` vendor fees that raw destructuring + `Number()` allowed previously.

25. **How does `tsconfig.json` / module resolution bridge `.ts` server files and `.js` ESM imports?**  
    *Answer*: `tsx` resolves TypeScript source cleanly across extensionless or `.js`-aliased ESM imports used for Vite browser compatibility.

26. **What happens if `body` is malformed JSON on `/api/v1/*`?**  
    *Answer*: Express error handler catches `entity.parse.failed` and returns a clean JSON `400` `{ code: 'INVALID_JSON' }` instead of an HTML stack trace.

27. **How does `OrderMilestoneGauge` compute ring arc geometry?**  
    *Answer*: Uses `d3.arc()` / percentage-driven circumference offsets synchronized with `Processing (15%)`, `Dispatched (45%)`, `Out for Delivery (75%)`, and `Delivered (100%)`.

28. **Why do unit tests target `src/utils/*` and `src/server/security.ts` directly?**  
    *Answer*: Fast `node:test` suites verify math, state transitions, HMAC verification, and edge cases in ~1.7s without flaky UI waits.

29. **How does `SellerProductUpdateSchema` enforce least-privilege partial updates?**  
    *Answer*: Only whitelisted editable fields (`title`, `pricePaise`, `stock`, `isPublished`, `tagline`, `description`, `hsnCode`) pass Zod; `sellerId` cannot be reassigned by a seller.

30. **What distinguishes a healthy Cloud SQL check in `/api/v1/health`?**  
    *Answer*: Reports engine region (`Cloud SQL PostgreSQL (asia-southeast1)`), live counts, Gemini key status, and Razorpay operational mode cleanly without exposing secrets.

---

## Part 3: 20 Advanced Interview Questions & Answers

1. **Design the end-to-end zero-trust order checkout pipeline so neither client tampering nor network retries corrupt inventory or money.**  
   *Key Points*: Server-authoritative item lookup + SKU quantity aggregation (`validateAndResolveOrderItems`), atomic SQL transaction + optimistic/pessimistic stock row locking (`SELECT ... FOR UPDATE` when scaled to multi-instance Pods), idempotency keys (`order_nxr_*` / unique order code), server-computed GST/promo/loyalty math, and webhook-driven eventual reconciliation.

2. **How would you migrate `DatabaseEngine`'s in-memory catalog & audit logs fully into PostgreSQL without downtime?**  
   *Key Points*: Add `products`, `categories`, `sellers`, `coupons`, `reviews`, and `audit_logs` Drizzle tables, run a seed migration script, put repository methods behind an async interface, enable dual-write + shadow read verification, then switch reads cleanly.

3. **How do you guarantee atomic inventory deduction across multiple Cloud Run replicas?**  
   *Key Points*: Replace in-memory `stock` mutation with a single conditional SQL `UPDATE products SET stock = stock - $qty WHERE id = $id AND stock >= $qty` inside a PostgreSQL transaction (`BEGIN ... COMMIT`), rolling back all items if any SKU fails.

4. **Walk through why Firestore rules prohibit querying or reading `resource` inside blueprint helper functions cleanly (`Anti-Update-Gap`).**  
   *Key Points*: Splitting static schema validators (`isValidPublicProfile(data, userId)`) from stateful diff checks (`incoming().diff(existing()).affectedKeys().hasOnly(...)`) ensures both `create` and `update` evaluate deterministically without runtime undefined property errors.

5. **Compare HMAC-SHA256 verification for Razorpay `payment/verify` vs `/webhooks/razorpay`.**  
   *Key Points*: `payment/verify` signs `order_id + "|" + payment_id` with `RAZORPAY_KEY_SECRET` (synchronous client return flow), whereas webhooks sign exact raw HTTP request bytes with `RAZORPAY_WEBHOOK_SECRET` (asynchronous server-to-server truth source).

6. **If a webhook delivers `payment.captured` twice, how do you prevent double-crediting loyalty points or duplicate orders?**  
   *Key Points*: Store a unique `razorpay_event_id` / `payment_id` table constraint (`ON CONFLICT DO NOTHING`) and make status/loyalty updates idempotent transitions.

7. **How would you scale `createRateLimiter` beyond a single Node instance?**  
   *Key Points*: Swap the in-memory `Map` for a sliding-window counter or token bucket in Redis (`INCR` + `PEXPIRE` via Lua script) keyed by IP + authenticated `uid`.

8. **Why is client-side `"Stakeholder Preview Mode"` dangerous if not paired with strict backend RBAC?**  
   *Key Points*: Any user can toggle client React state to `role: 'admin'`. That's why every `/api/v1/admin/*` and `/api/v1/seller/*` endpoint validates the cryptographic Firebase ID token and resolves permissions solely from server state (`ADMIN_EMAILS`, SQL user role, verified Seller email).

9. **Discuss accessibility trade-offs of Voice Checkout (`Web Speech API`) across mobile/desktop browsers.**  
   *Key Points*: `SpeechRecognition` lacks uniform support across Firefox/headless Chromium and requires mic permissions. Making it strictly opt-in behind a toggle with clear status messages ensures 100% keyboard/pointer parity.

10. **How do you prevent GST invoice rounding discrepancies across multi-item invoices?**  
    *Key Points*: Compute GST per order or per line consistently, store rounded taxable + tax integers, and always derive `sgst = totalGst - cgst` so line items never drift by 1 paise against Razorpay settlement totals.

11. **What subtle issue arises when `ADMIN_EMAILS` is hardcoded in code vs configurable per environment?**  
    *Key Points*: Keeps bootstrap predictable in a single-tenant app (`bansalshubham662@gmail.com`), while multi-environment deployments should load a comma-separated `ADMIN_EMAILS` env var plus SQL/Firestore `admins` collection claims.

12. **Explain how Cloud SQL `asia-southeast1` connection pooling behaves under serverless autoscaling.**  
    *Key Points*: High concurrency with many Node containers exhausts PostgreSQL `max_connections`. Keep `pg.Pool` `max` small (e.g., `5–10`), enable Cloud SQL Auth Proxy / PgBouncer transaction pooling, and keep queries short with indexed `firebase_uid` and `order_code` lookups.

13. **How do you ensure NOVA AI doesn't hallucinate non-existent SKUs or fake prices?**  
    *Key Points*: Ground the system prompt in `novaService.ts` using live `PRODUCTS_CATALOG` metadata (exact titles, INR prices, stock counts) and match returned recommendations against verified catalog items.

14. **How does `drizzle-kit push` / schema migration fit into CI/CD safely?**  
    *Key Points*: Generate explicit SQL migrations (`drizzle-kit generate`), review additive vs destructive DDL in PRs, backup Cloud SQL before applying, and avoid blind auto-pushes in production.

15. **What happens in `SafeImage` if an image loads a `200 OK` tracking pixel (`0x0` or empty) or slow broken CDN?**  
    *Key Points*: Checking `el.complete && el.naturalWidth > 0` in both `onLoad` and `useEffect` detects zero-dimension broken images and advances immediately to the next candidate or the `Image Not Available` fallback.

16. **Why sanitize `faqSchema` with `\u003c` / `\u003e` instead of HTML-entity escaping (`&lt;`) inside JSON-LD?**  
    *Answer*: `&lt;` inside a `<script type="application/ld+json">` tag is NOT decoded by JSON parsers—it corrupts the displayed question string (`Q &amp; A`). JSON Unicode escapes (`\u003c`) are valid JSON syntax decoded back cleanly by `JSON.parse()` without matching HTML's `</script>` scanner.

17. **Design automated observability alerts for NEXORA V3 in production.**  
    *Key Points*: Alert on `/api/v1/health` non-200 or `database.connected === false`, spike in `401` on `/webhooks/razorpay` (key rotation mismatch), spike in `409` stock conflicts (flash sale oversell), and Gemini `5xx` fallback ratio >20%.

18. **How would you handle multi-currency expansion beyond `INR`?**  
    *Key Points*: Replace scalar `pricePaise` assumptions with `{ amountMinor: number, currency: 'INR' | 'USD', fxSnapshotRate }` and separate statutory tax calculators by jurisdiction (GST India vs VAT).

19. **Evaluate `ts` extension imports in `server.ts` (`./src/middleware/auth.ts`) vs compiled Node production builds.**  
    *Key Points*: Works seamlessly via `tsx server.ts` (including `"start": "tsx server.ts"` or `node` loader), whereas bare `tsc` output requires matching `.js` emit extensions or bundling `server.ts` with `esbuild`/`tsup` for zero-dependency Docker images.

20. **How would you run multi-vendor payout settlements in Razorpay Route?**  
    *Key Points*: Compute per-order `sellerNet = gross - platformCommission(seller.commissionRate) - tds`, record a double-entry ledger per vendor (`pending` → `settled` after return window closes), and trigger idempotent Razorpay Transfers.

---

## Part 4: System Design, API, DB, Security & Live Coding Prompts

- **System Design Prompt**: *Design real-time inventory locking + BlueDart webhook ingestion for 10,000 concurrent flash-sale checkouts in India.* (Discuss Redis stock pre-reservation, PostgreSQL row locks, idempotent order creation, and async SQS/PubSub BlueDart tracking consumers.)
- **API Design Prompt**: *Design `PATCH /api/v1/seller/orders/:id/status` with optimistic concurrency.* (Include `expectedCurrentStage` / `If-Match` version check returning `409 Conflict` if admin/customer cancelled concurrently.)
- **Database Design Prompt**: *Normalize `orders.items_json` into `order_items` for per-seller revenue analytics.* (Add `order_items (id, order_id, product_id, seller_id, unit_price_paise, quantity, hsn_code)` with composite indexes on `(seller_id, created_at)`.)
- **Debugging Scenario**: *A valid Razorpay webhook passes local Node tests with `JSON.stringify` but fails with `401 Invalid webhook signature` in staging.* (Diagnose `express.json()` whitespace normalization vs `req.rawBody` raw bytes.)
- **Live Coding Challenge**: *Implement `validateAndResolveOrderItems` in 15 minutes handling case-insensitive catalog lookup, unpublished SKUs, duplicate cart lines exceeding stock, and variant price whitelisting.*

---

## Part 5: 60-Second Project Pitch & Real Engineering Bugs Resolved

### 60-Second Pitch
> *"NEXORA V3 is a full-stack Indian multi-vendor e-commerce platform I engineered with React 19, TypeScript, Tailwind CSS v4, Express, Drizzle ORM on Cloud SQL PostgreSQL in `asia-southeast1`, Firebase Auth/Firestore, and Google Gemini. It brings together three role-verified portals—Customer, Seller Central, and Admin Governance—around exact integer paise INR pricing, Indian GST/HSN PDF invoicing via jsPDF, BlueDart Express Leaflet live route mapping, and an accessible Web Speech voice checkout flow. On the backend, I hardened the entire checkout and governance pipeline with raw-buffer Razorpay webhook HMAC verification, server-authoritative order pricing and duplicate-SKU stock aggregation, field-locked Firestore security rules, and 74 automated tests."*

### Real Bugs & Hardening Items Resolved During Engineering
1. Eliminated client-price trust & split-line cart stock bypasses on `POST /api/v1/orders` via `validateAndResolveOrderItems`.
2. Fixed Razorpay webhook verification drift by capturing wire bytes (`req.rawBody`) instead of re-serializing parsed JSON.
3. Closed client-side `role` / `tier` / `loyaltyPoints` escalation in `firestore.rules` & `firestoreSync.ts`.
4. Prevented inline JSON-LD `<script>` breakout in `QuickViewModal` using `serializeJsonLdSafe`.
5. Unified `SafeImage` broken-image fallback coverage into `SellerDashboardModal` and `AdminDashboardModal`.

---

## Part 6: Live Demo Script (5-Minute Walkthrough)
1. **Storefront & Discovery** (`1m`): Show category filtering, Light/Dark toggle, search (`/`), and `QuickViewModal` Community Q&A + Spec Comparison.
2. **Checkout & Voice Control** (`1.5m`): Add item → apply `NEXORA10` in Cart → open `RazorpayModal`, toggle Voice Checkout, pick a Mon–Fri delivery date, add Order Note, and complete checkout.
3. **Orders, Tracking & GST PDFs** (`1.5m`): Open `UserAccount` → Orders tab → inspect 5-step timeline, Leaflet BlueDart map, **Download Invoice** (HSN + CGST/SGST), and **Export PDF Invoice**.
4. **Seller / Admin & NOVA AI** (`1m`): Open NOVA AI assistant + Seller/Admin governance dashboard + confirm `/api/v1/health` shows Cloud SQL `asia-southeast1` connected.
