# NEXORA V3 — Product Requirements Document (PRD)

**Product**: NEXORA V3 — AI Multi-Vendor Marketplace  
**Market**: India (`₹ INR`, integer paise arithmetic, GST / HSN compliant, 6-digit Indian PIN codes)  
**Target Region**: Cloud SQL PostgreSQL (`asia-southeast1`) + Firebase Auth/Firestore  

---

## 1. Problem Statement & Goals

Independent Indian audio, smartphone hardware, mechanical keyboard, timepiece, and workspace brands lack a unified multi-vendor storefront combining instant GST-compliant invoicing, B2B wholesale negotiation, conversational AI product discovery, and accessible tracking experiences without leaking sensitive vendor/platform governance controls to unauthenticated callers.

**Primary Product Goals**:
1. Deliver a responsive, dark/light-aware curated storefront supporting 60+ multi-vendor SKUs across 6 specialized technology and lifestyle departments.
2. Provide trustworthy Indian checkout economics: server-recomputed paise totals, inclusive 18% GST (CGST 9% + SGST 9%), promo coupons, NexWallet/NexPoints redemptions, Mon–Fri business-day delivery scheduling, and accessible Web Speech voice confirmation.
3. Unify Customer, Seller, and Admin operations around role-based server verification and Cloud SQL + Firestore persistence with resilient storefront fallbacks.

---

## 2. User Personas

| Persona | Goals | Key Surfaces |
| :--- | :--- | :--- |
| **Retail Customer** | Discover authentic studio gear, compare specs, consult NOVA AI, pay via UPI/Card/Wallet/COD (or voice), track BlueDart Express shipments, download GST invoices, cancel/return eligible orders. | Storefront Grid, `QuickViewModal`, `CartDrawer`, `RazorpayModal`, `UserAccount`, `CourierLiveMap`, `GSTInvoiceModal`, `NovaModal` |
| **B2B Buyer** | Request volume discounts (`>= 10` units) with GSTIN details and monitor seller response status. | `BulkOrderInquiryModal`, `UserAccount` (B2B Inquiries tracker) |
| **Vendor / Seller Partner** | Onboard with a valid 15-character GSTIN, manage SKUs/stock/pricing, pack/ship store orders, and negotiate wholesale inquiries. | `SellerDashboardModal`, `/api/v1/seller/*` |
| **Platform Administrator** | Approve/suspend vendors, configure marketplace commission rates, moderate catalog visibility, publish coupons/categories, inspect audit logs, and advance order stages. | `AdminDashboardModal`, `CommandCenter`, `/api/v1/admin/*` |

---

## 3. Core User Journeys

1. **Product Discovery to Purchase**:
   - Filter by category, price bracket, brand, rating, or NOVA AI recommendation → inspect specs/FAQ/reviews in `QuickViewModal` → add to bag or compare up to 3 items → apply promo code (`NEXORA10` / `FESTIVE500`) in `CartDrawer` → schedule Mon–Fri delivery slot and pay via `RazorpayModal` (optionally using Voice Checkout Toggle) → receive order ID, Loyalty NexPoints, and GST invoice.
2. **Post-Purchase Tracking & Tax Compliance**:
   - Open `UserAccount` → *Orders* tab → inspect dynamic 5-step timeline (`Placed → Packed → Shipped → Out for Delivery → Delivered`) → interact with the Leaflet BlueDart Express route map (`CourierLiveMap`) → click **Download Invoice** (single order with HSN + CGST/SGST) or **Export PDF Invoice** (full history ledger) → or request pre-dispatch cancellation / post-delivery RMA return.
3. **Seller & Admin Governance**:
   - Seller submits GSTIN onboarding application (`POST /api/v1/seller/onboard`) → Admin reviews and approves vendor & commission rate (`PATCH /api/v1/admin/sellers/:id`) → Seller creates SKUs and progresses orders (`PATCH /api/v1/seller/orders/:id/status`) → Actions write to the platform audit log.

---

## 4. Functional Feature Specifications

| Feature Area | Key Requirements & Acceptance Criteria |
| :--- | :--- |
| **Resilient Product Media** | `FeaturedGrid`, `QuickViewModal`, `ProductCard`, `SellerDashboardModal`, `AdminDashboardModal`, drawers, and maps use `SafeImage` (`buildProductImageCandidates`) displaying a styled *Image Not Available* placeholder and icon when all URLs fail. |
| **Cloud SQL Persistence (`asia-southeast1`)** | Drizzle ORM connects via `SQL_HOST`, `SQL_USER`, `SQL_PASSWORD`, `SQL_DB_NAME`, and `SQL_PORT=5432`, using parameterized queries and lazy connection initialization so startup never stalls if DB is temporarily unreachable. |
| **Order Pricing & Stock Integrity** | Backend `POST /api/v1/orders` aggregates duplicate SKU lines before checking `catalogMatch.stock`, rejects unknown/unpublished items (`400`), enforces catalog prices, validates Indian PIN codes, and reconciles wallet/points server-side. |
| **PDF Invoicing (`jsPDF`)** | Bulk order history PDF and single-order HSN + CGST/SGST tax invoices support both regular and Gift Receipt (masked pricing) formats cleanly formatted in ASCII-safe `Rs.` notation. |
| **Leaflet BlueDart Mini Map** | `UserAccount` renders `CourierLiveMap` for BlueDart Express shipments showing hub-to-destination geodesic coordinates, distance metrics, active status badge, and order switcher. |
| **Voice Checkout Control** | `RazorpayModal` includes a toggleable microphone controller parsing natural voice commands for address selection/confirmation, payment selection/confirmation, and final pay trigger, with typed fallback feedback when `SpeechRecognition` is unavailable. |

---

## 5. Non-Functional Requirements

- **Security & Privacy**: Firebase ID token verification on protected mutations, strict RBAC (`customer`, `seller`, `admin`), field-locked Firestore profile rules, raw-buffer Razorpay webhook HMAC verification, escaped JSON-LD (`serializeJsonLdSafe`), and rate-limited AI/write routes.
- **Accessibility**: Semantic buttons/dialogs (`role="dialog"`, `aria-modal="true"`), keyboard navigation (`Escape`, `/` shortcut), visible focus indicators, and accessible color contrast in Light and Dark themes.
- **Performance & Resilience**: Memoized filtering/sorting, paginated catalog display, lazy DB pooling, and deterministic fallback modes when third-party credentials (`GEMINI_API_KEY`, `RAZORPAY_KEY_SECRET`, `SQL_HOST`) are unconfigured.

---

## 6. Out of Scope (Current Version)

- Live carrier webhook polling against external BlueDart/Delhivery production endpoints (simulated route telemetry is clearly scoped and documented).
- Production bank settlement or real-money UPI collect flows without live Razorpay merchant keys configured in `.env`.
