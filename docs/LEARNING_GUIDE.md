# NEXORA V3 — Complete Beginner-to-Pro Learning & Architecture Guide

Welcome to the NEXORA V3 engineering study guide. Whether you are learning full-stack TypeScript for the first time or preparing to defend system design choices in a senior interview, this guide explains how every module in this repository fits together.

---

## 1. High-Level System Architecture (How Everything Connects)

NEXORA V3 runs as a unified Express + Vite TypeScript server on port **3000**:

```text
Browser (React 19 + Tailwind CSS v4)
  ├── Storefront UI & Modals (FeaturedGrid, QuickViewModal, CartDrawer, UserAccount)
  ├── Leaflet Map (CourierLiveMap) + D3 Charts (OrderMilestoneGauge, SpendingTrendChart)
  ├── Client PDF Generator (jsPDF -> pdfInvoiceExporter.ts)
  ├── Web Speech Voice Parser (voiceCheckoutCommands.ts -> RazorpayModal)
  ├── Firebase Auth SDK (ID Token -> Authorization: Bearer) + Cloud Firestore Sync
  │
  ▼ HTTPS / REST JSON (/api/v1/*)
Express Backend (server.ts)
  ├── Middleware: Scoped CORS, Security Headers, Raw-Body JSON Parser, Rate Limiter, requireAuth, requireRole
  ├── Security & Pricing Authority: validateAndResolveOrderItems, calculateAuthoritativeOrderPricing
  ├── NOVA AI Service (src/server/novaService.ts -> Google Gemini @google/genai + catalog fallback)
  ├── Drizzle ORM Repository (src/db/* -> Cloud SQL PostgreSQL in asia-southeast1)
  └── Seeded Store Repository (src/server/db.ts -> 60 products, 15 sellers, coupons, reviews, audit logs)
```

---

## 2. File-by-File Architectural Map

| Directory / File | Responsibility |
| :--- | :--- |
| `server.ts` | Single backend entrypoint mounting Vite dev middlewares (dev) or static `dist/` (prod), plus all `/api/v1/*` endpoints. |
| `src/middleware/auth.ts` | Verifies Firebase ID tokens with `firebase-admin`, resolves SQL user + seller IDs, enforces `requireRole`, and runs bounded `createRateLimiter`. |
| `src/db/config.ts` & `src/db/index.ts` | Reads `SQL_HOST`, `SQL_PORT`, `SQL_USER`, `SQL_PASSWORD`, `SQL_DB_NAME` for Cloud SQL `asia-southeast1` and initializes a lazy `pg.Pool` + Drizzle instance. |
| `src/db/schema.ts`, `users.ts`, `orders.ts` | PostgreSQL Drizzle tables (`users`, `orders`, `bulkInquiries`) and parameterized query helpers. |
| `src/server/db.ts` | Resilient catalog repository holding 60 Indian e-commerce products, categories, vendors, coupons, reviews, and audit logs. |
| `src/server/security.ts` | Constant-time Razorpay webhook HMAC verification, order ownership authorization, and catalog order-item validation. |
| `src/server/novaService.ts` | Calls `@google/genai` grounded on live products, with transparent `offline-catalog-fallback` when `GEMINI_API_KEY` is unavailable. |
| `src/utils/commerceFeatures.ts` | Pure business logic: INR paise totals, inclusive 18% GST, promo codes, Mon–Fri business-day validation, 5-step tracking timeline mapper, HSN mapping, `serializeJsonLdSafe`. |
| `src/utils/pdfInvoiceExporter.ts` | Generates multi-order summary PDFs and itemized HSN/CGST/SGST tax invoices using `jspdf`. |
| `src/utils/courierLiveMap.ts` | Interpolates BlueDart Express GPS coordinates between fulfillment hubs and Indian destination PINs using Haversine distance. |
| `src/utils/voiceCheckoutCommands.ts` | Parses natural voice transcripts ("confirm Mumbai address", "pay by UPI", "place order") into typed checkout actions. |
| `src/utils/imageLoader.ts` & `src/components/SafeImage.tsx` | Safe image URL sanitizer + multi-candidate loader displaying *Image Not Available* fallback cards on broken URLs. |
| `firestore.rules` & `src/services/firestoreSync.ts` | Split-profile Firestore security model (`public/profile`, `private/info`, `wishlist`, `priceAlerts`) preventing client privilege escalation. |

---

## 3. Deep-Dive Explanations of Key Engineering Decisions

### A. Why Integer Paise Arithmetic (`pricePaise`) Instead of Floating-Point Rupees?
Floating-point math (`0.1 + 0.2 === 0.30000000000000004`) causes rounding bugs on discounts and GST splits. Storing ₹1,499.00 as `149900` paise guarantees exact integer math across frontend totals (`calculateCartTotals`), backend verification (`calculateAuthoritativeOrderPricing`), PostgreSQL columns (`integer`), and PDF GST invoices (`Math.round(totalPaise / 1.18)`).

### B. Why Server-Authoritative Order Validation (`validateAndResolveOrderItems`)?
A browser user controls everything sent inside a `fetch()` JSON body—meaning an attacker can change unit prices to `1` paise or submit `"Fake Product"`. On `POST /api/v1/orders`, the backend never trusts submitted prices:
1. It looks up every product against active published catalog items (rejecting unknown items with `400`).
2. It aggregates quantities across duplicate line items by SKU ID before checking stock (`409`).
3. It computes authoritative line prices, promo discounts, shipping, inclusive GST, and bounded loyalty/wallet redemptions strictly on the server.

### C. Why Raw Bytes (`req.rawBody`) Are Required for Webhook HMAC Signatures
When `express.json()` parses a request body, re-running `JSON.stringify(req.body)` strips whitespace and can alter property formatting, changing the SHA-256 HMAC digest. Capturing `buf` inside `express.json({ verify })` and checking `crypto.timingSafeEqual` against the HMAC of `req.rawBody` ensures bit-for-bit signature compatibility with Razorpay webhooks.

### D. Why Pure Logic Lives in `src/utils/*` & `src/server/security.ts`
Keeping business math, PDF builders, voice parsers, tracking mappers, and security validators in pure TypeScript modules lets `npm test` (`tsx --test`) run 74 deterministic automated tests across 12 suites in under 2 seconds without spinning up a browser or React DOM.

---

## 4. Hands-On Practice Exercises (With Solutions)

### Exercise 1 (Beginner): Format INR Prices Without Trailing `.00` Noise
**Prompt**: Write a TypeScript function taking `paise: number` and returning `₹1,299` for whole rupees and `₹1,299.50` when paise remain.  
**Solution**:
```ts
export function formatInrCompact(paise: number): string {
  const safe = Math.max(0, Math.round(paise));
  const rupees = safe / 100;
  const hasFraction = safe % 100 !== 0;
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: hasFraction ? 2 : 0,
    maximumFractionDigits: 2,
  }).format(rupees);
}
```

### Exercise 2 (Beginner): Safe Image Fallback Candidate Deduplication
**Prompt**: Write a helper that accepts a `primaryUrl` and optional `fallbacks: string[]`, filters out `javascript:` / unsafe URLs, and preserves unique `https:` or `/assets/` URLs in order.  
**Solution**: See `buildProductImageCandidates` in `src/utils/imageLoader.ts`: validate protocol (`http:`, `https:`, or safe relative `/assets/`), normalize strings, and deduplicate using a `Set`.

### Exercise 3 (Intermediate): Preventing Split-Line Cart Stock Bypasses
**Prompt**: Suppose a product has `stock: 3`, and an API caller submits `[{ title: "Studio Headphones", quantity: 2 }, { title: "studio headphones", quantity: 2 }]`. Why does a naive per-item check fail, and how do you fix it?  
**Solution**: A naive `if (item.quantity > stock)` passes both rows (`2 <= 3`). Fix it by normalizing product identity (`catalogMatch.id`) in a `Map<string, number>`, summing `nextQty = prevQty + item.quantity`, and rejecting as soon as `nextQty > catalogMatch.stock` (`HTTP 409`). Implemented in `src/server/security.ts`.

### Exercise 4 (Intermediate): Calculating CGST & SGST From GST-Inclusive Prices
**Prompt**: Given an 18% GST-inclusive line total of `totalPaise = 118000` (₹1,180.00), compute exact `taxablePaise`, `cgstPaise`, and `sgstPaise` such that `taxablePaise + cgstPaise + sgstPaise === totalPaise`.  
**Solution**:
```ts
const taxablePaise = Math.round(totalPaise / 1.18);
const totalGst = totalPaise - taxablePaise;
const cgstPaise = Math.floor(totalGst / 2);
const sgstPaise = totalGst - cgstPaise; // absorbs odd-paise remainder cleanly
```

### Exercise 5 (Advanced): Designing a Fail-Closed Webhook Middleware
**Prompt**: Explain the 4 states your webhook verifier must handle and what HTTP status code each should return.  
**Solution**:
1. Unconfigured `WEBHOOK_SECRET` -> **503 Service Unavailable** (never allow default bypass).
2. Missing signature header -> **401 Unauthorized**.
3. Invalid signature / length mismatch -> **401 Unauthorized** (checked via `crypto.timingSafeEqual` over raw `Buffer` bytes to avoid timing leaks and JSON re-serialization drift).
4. Matching signature -> **200 OK**.

### Exercise 6 (Advanced): Neutralizing `<script>` Breakout in JSON-LD React Injection
**Prompt**: A customer enters `Does this work?</script><script>fetch('//evil')</script>` in a product FAQ input. Why is `JSON.stringify` unsafe inside `<script type="application/ld+json">`, and how do you fix it?  
**Solution**: HTML parses `</script>` inside `<script>` elements before the JS/JSON parser runs. Replace `<`, `>`, `&`, `\u2028`, and `\u2029` with `\u003c`, `\u003e`, `\u0026`, etc. after `JSON.stringify` (`serializeJsonLdSafe` in `src/utils/commerceFeatures.ts`), so browsers never terminate the tag while `JSON.parse()` reconstructs the exact original string.
