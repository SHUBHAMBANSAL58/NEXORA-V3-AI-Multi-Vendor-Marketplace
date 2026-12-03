# NEXORA V3 — AI Multi-Vendor Marketplace

**Recommended Repository Name**: `nexora-v3-ai-marketplace`  
**Short GitHub Description**: Indian multi-vendor e-commerce marketplace featuring NOVA AI shopping concierge, Cloud SQL PostgreSQL (`asia-southeast1`), Firebase RBAC portals, GST/HSN PDF invoicing, interactive Razorpay checkout simulation with voice commands, and BlueDart Express Leaflet tracking.  
**GitHub Topics**: `ecommerce`, `multi-vendor`, `react`, `typescript`, `tailwindcss`, `nodejs`, `express`, `postgresql`, `drizzle-orm`, `firebase`, `gemini-ai`, `razorpay`, `leaflet`, `jspdf`, `gst-invoicing`

**NEXORA V3** is a full-stack Indian multi-vendor commerce platform engineered with **React 19**, **TypeScript**, **Tailwind CSS v4**, **Express 4**, **Drizzle ORM** on **Cloud SQL PostgreSQL (`asia-southeast1`)**, **Firebase Auth & Firestore**, **Google Gemini (`@google/genai`)**, **D3.js**, **Leaflet**, and **jsPDF**. All pricing uses exact **Indian Rupee integer arithmetic (paise / `₹`)** with Indian statutory GST (CGST 9% + SGST 9% & HSN codes), Indian 6-digit PIN validation, and GSTIN checks.

---

## Live vs. Simulated Boundaries (Honest System Scope)

| Capability | Live Infrastructure Path | Preview / Sandbox Fallback |
| :--- | :--- | :--- |
| **PostgreSQL Persistence** | Cloud SQL PostgreSQL in `asia-southeast1` via `pg` + Drizzle ORM (`SQL_HOST`, `SQL_USER`, `SQL_PASSWORD`, `SQL_DB_NAME`) | Seeded in-memory repository (`DatabaseEngine`) transparently keeps catalog, coupons, sellers, and reviews interactive if DB credentials are omitted. |
| **Authentication & Profiles** | Firebase Authentication ID tokens (`Authorization: Bearer`) + `firebase-admin` verification + Cloud Firestore split user records | Client-side stakeholder preview mode lets reviewers preview Customer, Seller, and Admin UI workspaces locally while server mutations enforce Firebase RBAC claims. |
| **NOVA AI Concierge** | Server-side `/api/v1/nova/chat` calling Google Gemini (`@google/genai`) grounded against the live product catalog | Falls back cleanly to deterministic `offline-catalog-fallback` search recommendations when `GEMINI_API_KEY` is unset or rate-limited. |
| **Payments & Webhooks** | Live Razorpay HMAC-SHA256 verification (`/api/v1/payments/verify` & `/api/v1/webhooks/razorpay` when `RAZORPAY_KEY_SECRET` & `RAZORPAY_WEBHOOK_SECRET` are set) | Interactive Razorpay Sandbox test mode (`sandbox-demo`) supporting NexWallet, UPI, Cards, NetBanking, COD, Loyalty NexPoints, and Web Speech Voice Checkout. |
| **BlueDart Express Tracking** | Route interpolation engine mapped to order destination PIN codes & Leaflet map visualization (`CourierLiveMap`) | Simulated telemetry progression across *Placed → Packed → Shipped → Out for Delivery → Delivered* without external BlueDart carrier API keys. |

---

## Core Features Implemented

### Storefront & Discovery
- **60-Product Curated Indian Catalog**: Multi-facet filtering (department, brand, ₹ price range, minimum rating, *Top Sellers*, *New Releases*, *Studio Deals*), pagination, sort modes, and `/` keyboard search focus.
- **Resilient Media Pipeline (`SafeImage` + `imageLoader.ts`)**: Used across `FeaturedGrid`, `FeaturedProductCard`, `ProductCard`, `QuickViewModal`, `CartDrawer`, `WishlistDrawer`, `SellerDashboardModal`, and `AdminDashboardModal` with `referrerPolicy="no-referrer"`, multi-candidate retries, skeleton loading, and styled *Image Not Available* fallback states.
- **Wishlist, Price Alerts & Product Comparison**: Side-by-side 3-product spec comparison matrix (`ProductCompareModal`), persistent wishlist (`localStorage` + Firestore real-time sync), and price-drop targets.

### Product Intelligence & Community (`QuickViewModal`)
- **Community Q&A & Safe JSON-LD**: Interactive Q&A tab emitting `Schema.org/FAQPage` structured data via `serializeJsonLdSafe`.
- **Reviews & Ratings**: Verified buyer feedback persisted to `POST /api/v1/reviews` with sort controls and helpful counters.
- **B2B Wholesale Negotiation**: `BulkOrderInquiryModal` for `stock >= 10` SKUs synced with `/api/v1/bulk-inquiries` and Seller Central.

### Checkout & Voice Accessibility (`RazorpayModal`)
- **Voice-Command Checkout Toggle**: Browser Web Speech API (`SpeechRecognition`) parser (`voiceCheckoutCommands.ts`) enabling hands-free address selection/confirmation, payment method switching (NexWallet, UPI, Card, NetBanking, COD), and checkout confirmation.
- **Business-Day Delivery DatePicker & Gift Receipts**: Enforces future Mon–Fri delivery slots (`commerceFeatures.ts`), supports custom courier instructions (`orderNotes`), Gift Receipt price masking, and active promo validation (`NEXORA10`, `STUDIO20`, `FESTIVE500`, `WELCOME100`).
- **NexWallet & NexPoints Loyalty**: Instant wallet top-ups (`POST /api/v1/wallet/deposit`), bounded wallet deductions, and loyalty redemption (`10 pts = ₹1.00`) across Silver, Gold, and Platinum tiers.

### Customer Account Portal, PDF Export & Tracking (`UserAccount`)
- **5-Step Dynamic Tracking Timeline Stepper**: Live progress across **Placed → Packed → Shipped → Out for Delivery → Delivered** (plus Cancelled/Return flows) in both `UserAccount` and `OrderTrackerModal`.
- **Interactive BlueDart Express Leaflet Map (`CourierLiveMap`)**: Mini interactive map visualizing shipment waypoints, hub distances (`haversineDistanceKm`), ETA, and air waybill telemetry in the Orders tab.
- **jsPDF Invoice & Order History Export (`pdfInvoiceExporter.ts`)**:
  - **Bulk Order History PDF (`Export PDF Invoice`)**: Multi-order tabular ledger with payment references and totals.
  - **Single-Order Tax Invoice PDF (`Download Invoice`)**: Itemized HSN codes, taxable values, 9% CGST + 9% SGST split, Place of Supply state code, and Gift Receipt masking (`GSTInvoiceModal` & `UserAccount`).
- **D3 Analytics & Achievement Manager**: Interactive D3 `OrderMilestoneGauge`, `SpendingTrendChart`, and `AchievementBadges`.

### Multi-Vendor Seller Central & Admin Governance
- **Seller Central (`SellerDashboardModal`)**: Vendor onboarding (GSTIN validation), SKU CRUD (`POST`/`PATCH`/`DELETE /api/v1/seller/products`), order stage advancement, and B2B bulk inquiry response desk.
- **Admin Governance (`AdminDashboardModal`)**: Vendor approval/suspension, commission adjustment, catalog publication moderation, coupon & category management, order fulfillment override, immutable audit log viewer, and 4-Agent Command Center orchestration.

---

## Project Architecture

```text
.
├── server.ts                         # Express REST API (/api/v1/*) + Vite SPA dev middleware (port 3000)
├── firestore.rules                   # Split-profile Firestore rules + field locks + default-deny net
├── firestore.rules.test.ts           # Adversarial rule & blueprint verification tests
├── docs/
│   ├── PRD.md                        # Product Requirements Document
│   ├── DESIGN_and_OPERATIONS.md      # Design tokens, WCAG 2.2 AA, Cloud SQL ops & error taxonomy
│   ├── LEARNING_GUIDE.md             # Full architecture guide + 6 hands-on coding exercises
│   └── INTERVIEW_PREP.md             # 80 technical Q&As + system/security design & live coding prep
├── src/
│   ├── App.tsx                       # Root client orchestration, theme state, cart, wishlist & modals
│   ├── db/                           # Drizzle schema, Cloud SQL config (asia-southeast1), users & orders repos
│   ├── middleware/auth.ts            # Firebase ID token auth, RBAC resolution & bounded rate limiter
│   ├── server/                       # In-memory engine, Gemini NOVA service, orchestrator, security & tests
│   ├── services/firestoreSync.ts     # Firestore least-privilege profile, wishlist & price alert sync
│   ├── components/                   # Storefront, checkout, maps, D3 charts, Seller/Admin & UserAccount modals
│   ├── styles/tokens.ts              # Shared design tokens
│   ├── types/index.ts                # End-to-end TypeScript domain types
│   └── utils/                        # Commerce math, GST/HSN, jsPDF export, Leaflet route telemetry, voice parser
└── walkthrough.md                    # Security summary & step-by-step verification traces
```

---

## Environment Setup & Commands

1. **Install dependencies**:
   ```bash
   npm install
   ```
2. **Configure `.env` from `.env.example`**:
   - **Cloud SQL (`asia-southeast1`)**: `SQL_HOST`, `SQL_PORT=5432`, `SQL_USER`, `SQL_PASSWORD`, `SQL_DB_NAME`
   - **Gemini AI**: `GEMINI_API_KEY`
   - **Firebase Web Client**: `VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_AUTH_DOMAIN`, `VITE_FIREBASE_PROJECT_ID`, `VITE_FIREBASE_STORAGE_BUCKET`, `VITE_FIREBASE_MESSAGING_SENDER_ID`, `VITE_FIREBASE_APP_ID`
   - **Razorpay (optional for live mode)**: `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`
3. **Run & Verify**:
   ```bash
   npm run dev                                  # Starts Express + Vite on http://localhost:3000
   npm test                                     # Runs 74 automated tests across 12 suites (backend, DB, PDF, voice, catalog, security & Firestore rules)
   npx eslint firestore.rules                   # Static security rules validation
   npm run lint                                 # TypeScript type-check (tsc --noEmit)
   npm run build                                # Production Vite bundle
   ```

---

## Key Backend API Endpoints (`/api/v1`)

| Route | Auth | Purpose |
| :--- | :--- | :--- |
| `GET /api/v1/health` | Public | Returns service version, Cloud SQL `asia-southeast1` connection telemetry, and Razorpay/Gemini readiness |
| `GET /api/v1/products`, `GET /api/v1/categories`, `GET /api/v1/sellers` | Public | Multi-filter storefront catalog, category counts, and seller directory |
| `POST /api/v1/nova/chat` | Public (Rate-limited) | Grounded Gemini AI concierge with catalog fallback |
| `POST /api/v1/reviews`, `POST /api/v1/newsletter` | Public (Rate-limited) | Verified catalog product review creation and duplicate-safe voucher subscription |
| `POST /api/v1/payments/create-order`, `POST /api/v1/payments/verify` | Firebase Auth | Authenticated Razorpay order initiation and signature verification |
| `POST /api/v1/webhooks/razorpay` | HMAC Raw Body | Fail-closed Razorpay webhook listener verifying exact wire bytes |
| `GET`/`POST /api/v1/orders`, `POST /api/v1/orders/:id/cancel`, `POST /api/v1/orders/:id/return` | Firebase Auth + Owner/Admin | Server-priced Cloud SQL order persistence, stock reservation, cancellation & RMA returns |
| `GET`/`POST /api/v1/bulk-inquiries`, `POST /api/v1/wallet/deposit`, `GET /api/v1/auth/me` | Firebase Auth | User profile context, B2B inquiry persistence, and bounded NexWallet top-ups |
| `/api/v1/seller/*` | Role: `seller` / `admin` | Vendor onboarding, SKU management, order stage updates & bulk inquiry responses |
| `/api/v1/admin/*`, `POST /api/v1/orchestrator/run` | Role: `admin` | Platform governance, seller approvals, product moderation, coupons & 4-agent workflows |

---

## Recommended Commit History Conventions

Use clean Conventional Commits across modules:
- `feat(checkout): add Web Speech voice command toggle for address and payment selection`
- `feat(orders): integrate jsPDF HSN/GST invoice export and Leaflet BlueDart live route map`
- `fix(security): capture raw webhook body for HMAC check and lock non-admin Firestore profile fields`
- `docs(engineering): add PRD, architecture learning guide, operations spec, and interview prep`
