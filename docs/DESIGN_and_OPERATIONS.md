# NEXORA V3 — Design System & Engineering Operations Specification

## 1. Visual Design System & Tokens

NEXORA V3 implements a technical-luxe e-commerce visual system backed by Tailwind CSS v4 (`@import "tailwindcss";`) and shared design tokens (`src/styles/tokens.ts`).

### Color System (Light & Dark Themes)
- **Light Surface Hierarchy**: `#FFFFFF` (modal/surface), `#F8FAFC` (card canvas), `#F1F5F9` (subtle container), `#0F172A` (primary ink), `#475569` (secondary ink).
- **Dark Surface Hierarchy**: `#020617` (`slate-950` canvas), `#0F172A` (`slate-900` elevated surface), `#1E293B` (borders), `#F8FAFC` (primary ink), `#94A3B8` (muted ink).
- **Brand & Semantic Accents**:
  - **Primary Accent**: Cyan (`#0891B2` light buttons / `#06B6D4` highlights)
  - **Secondary Accent**: Indigo (`#4F46E5`)
  - **Semantic Status**: Emerald (`#059669` verified/completed), Amber (`#D97706` pending/Gold tier), Rose (`#E11D48` validation/destructive/discounts)

### Typography & Spacing Discipline
- **UI Sans**: Crisp geometric sans stack (`Inter`, system UI) for product copy, forms, and navigation.
- **Technical Monospace**: `font-mono` strictly for INR prices (`₹`), SKU codes, HSN codes, GSTINs, PIN codes, percentages, and order IDs (`NEX-ORD-*`).
- **Component Geometry**: Sharp `rounded-md` / `rounded-xl` cards and geometric status tags across checkout, B2B bulk modals, and admin/seller tables; circular geometry (`rounded-full`) reserved exclusively for avatars, indicator dots, circular icon badges, spinners, and progress bar tracks.

---

## 2. Accessibility Checklist (WCAG 2.2 AA Targets)

- Native `<button type="button">`, `<input>` with associated `<label>`/`aria-label`, and semantic headings (`<h1>`–`<h4>`).
- Modals use `role="dialog"` / `aria-modal="true"` with visible close buttons (`aria-label`) and `Escape` dismissal.
- Product thumbnails and status placeholders provide descriptive `alt` text or `role="img"` + `aria-label` (`Image Not Available`).
- Dark and light modes preserve readable ink-to-surface contrast across badges, price labels, and D3 SVG charts.
- Checkout Voice Command toggle provides visible status banners and never blocks keyboard/mouse checkout if microphone permissions or Web Speech API are absent.

---

## 3. Data Persistence, Cloud SQL (`asia-southeast1`) & Recovery Strategy

### Dual-Layer Architecture
1. **Primary Relational Store (`Cloud SQL PostgreSQL — asia-southeast1`)**:
   - Tables (`src/db/schema.ts`): `users`, `orders`, `bulk_inquiries`.
   - Connection (`src/db/config.ts`, `src/db/index.ts`): Parameterized Drizzle ORM over `pg.Pool` (`max: 10`, `idleTimeoutMillis: 30000`, `connectionTimeoutMillis: 10000`). Config resolves `SQL_HOST`, `SQL_PORT` (default `5432`), `SQL_USER`, `SQL_PASSWORD`, and `SQL_DB_NAME`.
   - Safety: Pool connects lazily on demand rather than eagerly blocking `server.ts` startup.
2. **Firebase Auth & Cloud Firestore (`firestore.rules`)**:
   - Split-document profile model (`users/{uid}/public/profile` and `users/{uid}/private/info`) plus per-user subcollections (`wishlist`, `priceAlerts`).
   - Non-admin profile mutations cannot escalate `role`, `tier`, or `loyaltyPoints`.
3. **Resilient Storefront Repository (`src/server/db.ts`)**:
   - Holds 60 seeded catalog products, 7 departments, 15 verified vendors, coupons, reviews, and platform audit logs, ensuring immediate preview responsiveness alongside Cloud SQL persistence.

### Privacy & Data Retention Guidelines
- Sensitive PII (`email`, `phone`, delivery PIN) resides in Firestore `private/info` (strict owner/admin read rules) and private Cloud SQL tables, never in public catalog APIs.
- Order cancellation restores catalog stock synchronously; return requests generate trackable `RMA-*` references without deleting financial invoice history.

---

## 4. API Contracts & Standard Error Taxonomy

All `/api/v1/*` routes return predictable JSON envelopes (`{ success: boolean, data?, error? }`):

| HTTP Status | Meaning | Typical Trigger |
| :--- | :--- | :--- |
| `200` / `201` | Success / Created | Validated read or write persisted |
| `400` | Validation / Business Rule Error | Zod failure, invalid GSTIN/PIN, unrecognized catalog product, or invalid stage transition |
| `401` | Unauthorized | Missing/expired Firebase Bearer token or invalid Razorpay webhook HMAC |
| `403` | Forbidden | Customer attempting Seller/Admin action or mutating another user's order |
| `404` | Not Found | Unknown API endpoint (`NOT_FOUND`), product ID, seller ID, or order ID |
| `409` | Conflict | Requested item quantity (including split duplicate cart rows) exceeds catalog stock |
| `429` | Rate Limit Exceeded | Client exceeded `aiLimiter` (`30/min`) or `writeLimiter` (`60/min`) |
| `503` | Upstream Unconfigured / Unavailable | `RAZORPAY_WEBHOOK_SECRET` unset or upstream AI service unavailable |

---

## 5. Observability, Health Checks & Release Readiness

- **Health Probe**: `GET /api/v1/health` reports server version, Cloud SQL `asia-southeast1` connection state + live table counts, Gemini key presence (`geminiConfigured`), and Razorpay mode (`live-hmac-ready` vs `sandbox-demo`).
- **Audit Logging**: Privileged mutations (`ORDER_CREATED`, `ORDER_CANCELLED`, `SELLER_ONBOARD_APPLICATION`, `SELLER_GOVERNANCE_UPDATED`, `PRODUCT_CREATED`, `PRODUCT_PUBLISHED`/`UNPUBLISHED`, `COUPON_UPSERTED`, `ORDER_STAGE_UPDATED`, `ORCHESTRATOR_RUN`) append timestamped records to `db.appendAuditLog`.
- **Pre-Release Verification Gate**:
  1. `npm test` (unit tests for DB, security, pricing, PDF export, map telemetry, voice parser)
  2. `npx --yes tsx --test firestore.rules.test.ts` & `npx eslint firestore.rules`
  3. `npm run lint` (`tsc --noEmit`) & `npm run build`
  4. Real headless Chromium verification via `playwright-cli` on port `3000`
- **Rollback Plan**: Because schema definitions live in `src/db/schema.ts` + `drizzle.config.ts` and API changes are backward-compatible under `/api/v1/*`, rolling back a deploy reverts `server.ts` + static `dist/` while leaving existing Cloud SQL `users`/`orders`/`bulk_inquiries` rows intact.
