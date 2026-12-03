# Security Summary

**Reviewed Files**: 28
**Issues Resolved**: 11

### Issues Resolved
| Area | File | Line | What Was Happening | Impact | Status | How It Was Fixed |
|---|---|---|---|---|---|---|
| Cross-Vendor Storefront & SKU Authorization Gaps | `server.ts`, `src/server/db.ts`, `src/server/security.ts` | `975–1165`, `560–566`, `88–103` | `/seller/dashboard` and `/seller/products` defaulted missing `sellerId` to `'s-tech-1'`, `PATCH`/`DELETE` on `/seller/products/:id` skipped ownership checks when `req.sellerId` was undefined, and `DatabaseEngine.createSellerProduct` fell back to `this.sellers[0]`. | Critical | Fixed | Added `canSellerManageResource`, removed `'s-tech-1'` and `this.sellers[0]` fallbacks, required approved seller status + matching `sellerId` across all `/seller/*` endpoints, and threw closed in `createSellerProduct`. |
| Unverified Email Role Resolution & Onboarding Spoofing | `src/middleware/auth.ts`, `server.ts`, `src/server/security.ts` | `18–48`, `942–980`, `79–86` | `resolveUserContext` matched `ADMIN_EMAILS` and vendor emails before checking `email_verified === true`, and `/seller/onboard` accepted an arbitrary email field in the request body. | High | Fixed | Added `hasTrustedVerifiedEmail` requiring `email_verified === true` before elevating roles or matching stores, and locked `/seller/onboard` strictly to the caller's verified Firebase account email. |
| Leaflet Marker & Popup HTML Injection Risk | `src/components/CourierLiveMap.tsx`, `src/utils/formatters.ts`, `src/utils/imageLoader.ts` | `30–68`, `265–355`, `51–63` | Courier labels, hub names, order IDs, and telemetry strings were interpolated directly into raw HTML passed to `L.divIcon`, `.bindPopup()`, and `.setPopupContent()`, and `isSafeImageUrl` allowed `data:image/svg+xml`. | High | Fixed | Added `escapeHtml` across all Leaflet HTML templates and restricted `data:image/` URLs strictly to safe base64 raster formats (`png`, `jpeg`, `jpg`, `webp`, `gif`, `avif`) while blocking protocol-relative URLs and control characters. |
| Broad `.run.app` CORS Wildcard & Error Message Disclosure | `server.ts`, `src/db/orders.ts` | `46–92`, `340–935`, `123–136` | CORS permitted any `.run.app` or `.googleusercontent.com` origin, rate limiters ran without `trust proxy`, `Permissions-Policy` was omitted, and internal exception strings were forwarded in HTTP `500` responses. | High | Fixed | Replaced wildcard suffixes with a request-aware same-host + explicit allowlist (`APP_URL`, `ALLOWED_ORIGINS`) CORS delegator, enabled `app.set('trust proxy', 1)`, added `Permissions-Policy`, and sanitized `500` responses. |
| Client-Controlled Order/Inquiry Initial Status & Live Wallet Top-Up | `server.ts`, `src/server/novaService.ts` | `600–690`, `840–915`, `114–160` | `POST /orders` and `POST /bulk-inquiries` accepted duplicate IDs or forced statuses (`Accepted` / `Delivered`), `POST /wallet/deposit` worked even when live payment keys were configured, and Gemini received system instructions and user chat turns in one string. | High | Fixed | Enforced `409` duplicate checks, server-forced initial statuses (`Processing` / `Pending Review`), server-computed bulk discount tiers, live-mode guard on `/wallet/deposit`, bounded NOVA history lengths, and separated `systemInstruction` from structured Gemini `contents` turns. |
| Unauthenticated Payment Routes & Unchecked Verification Payload | `server.ts` | 485–555 | `POST /api/v1/payments/create-order` and `POST /api/v1/payments/verify` previously accepted unauthenticated requests and compared signatures with `!==`. | High | Fixed | Enforced `requireAuth` and strict Zod schemas (`PaymentCreateOrderSchema`, `PaymentVerifySchema`), plus constant-time `crypto.timingSafeEqual` signature checks. |
| Raw Webhook Body Signature Drift | `server.ts`, `src/server/security.ts` | 88–95, 13–59 | `/api/v1/webhooks/razorpay` previously verified HMAC-SHA256 signatures against re-serialized JSON instead of exact wire bytes. | High | Fixed | Captured exact request bytes via `express.json({ verify })` into `req.rawBody` and verified the webhook HMAC directly over the raw `Buffer`. |
| Unrecognized Order Items & Split-Line Stock Bypass | `server.ts`, `src/server/security.ts` | 615–635, 120–173 | `POST /api/v1/orders` previously allowed unrecognized items or split duplicate rows to bypass stock checks. | High | Fixed | Added `validateAndResolveOrderItems`, rejecting unrecognized/unpublished products (`400`), aggregating duplicate SKUs per product before stock checks (`409`), and enforcing catalog/variant prices. |
| Client Profile Role & Points Self-Escalation | `firestore.rules`, `src/services/firestoreSync.ts`, `src/components/UserAccount.tsx` | `137–161`, `44–66`, `572–630` | Non-admin owners could modify `role`, `tier`, and `loyaltyPoints` in Firestore or self-select `'seller'` in local client registration preview. | High | Fixed | Locked Firestore non-admin creation/updates strictly, removed client-side `'seller'` registration toggle and spoofed password reset/placeholder, and made Sandbox Profile preview clearly distinct from verified Google Sign-In. |
| Inline JSON-LD Script Tag Breakout | `src/utils/commerceFeatures.ts`, `src/components/QuickViewModal.tsx` | 811–818, 453 | Product Community Q&A `FAQPage` JSON-LD previously risked closing the `<script type="application/ld+json">` tag. | Medium | Fixed | Added `serializeJsonLdSafe` escaping `<`, `>`, `&`, and Unicode line separators while preserving valid JSON-LD. |
| Loose Governance Inputs & Masked Frontend RBAC Errors | `server.ts`, `src/components/SellerDashboardModal.tsx`, `src/components/AdminDashboardModal.tsx` | `265–300`, `180–390`, `140–275` | Seller/Admin modals masked HTTP `401`/`403` errors behind optimistic success toasts when authenticated, and `POST /api/v1/reviews` lacked `optionalAuth` purchase verification. | Medium | Fixed | Surfaced real server error responses in Seller/Admin/App handlers when signed in, verified purchase status on `/api/v1/reviews` via `optionalAuth`, and added expired-key eviction in `createRateLimiter`. |

### Safeguards Verified
| Area | File | How It's Protected |
|---|---|---|
| API Keys & Secrets | `server.ts`, `src/server/novaService.ts`, `src/db/config.ts` | Gemini (`GEMINI_API_KEY`), Cloud SQL (`SQL_*`), Firebase Admin, and Razorpay secrets stay exclusively in server-side `process.env` and are never bundled into `VITE_*` client variables. |
| Database Queries | `src/db/orders.ts`, `src/db/users.ts`, `src/db/schema.ts` | Cloud SQL PostgreSQL operations run through Drizzle ORM parameterized queries (`eq`, `desc`, typed `.values()` / `.set()`) with no string-concatenated SQL. |
| Access Control & CORS | `src/middleware/auth.ts`, `server.ts`, `firestore.rules` | Protected routes verify Firebase ID tokens via `adminAuth.verifyIdToken`, require `email_verified === true` before email-based role elevation, enforce `canUserAccessOrder` and `canSellerManageResource`, scope CORS strictly to same-host + explicit allowlist, and keep Firestore default-deny. |
| Fail-Closed Webhook Validation | `src/server/security.ts`, `server.ts` | Rejects Razorpay webhook calls with HTTP `503` if `RAZORPAY_WEBHOOK_SECRET` is unset and HTTP `401` on missing or invalid HMAC signatures. |

## PoC Verification

### Unrecognized Catalog Items & Tampered Pricing on Order Creation

#### Summary
| Field | Value |
|---|---|
| Issue Type | Order Price & Stock Validation Bypass |
| Impact | High |
| Affected File | `server.ts:525` & `src/server/security.ts:94` |
| Test Scenario | `POST /api/v1/orders` with `{ title: "Fake Unlisted Item", pricePaise: 100, quantity: 1 }` or split duplicate SKU lines exceeding available stock |

#### How It Was Fixed
Order line validation was extracted into `validateAndResolveOrderItems`, which resolves every item against active published catalog items, sums duplicate SKU quantities before enforcing stock availability, rejects unrecognized products with HTTP `400`, and computes authoritative line pricing server-side.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Order request reaches `POST /api/v1/orders` at `server.ts:512` after `requireAuth` | Request validated by `CreateOrderSchema` |
| 2 | `validateAndResolveOrderItems` (`src/server/security.ts:94`) looks up `"Fake Unlisted Item"` and checks `catalogMatch.stock < nextQty` | Returns `{ ok: false, status: 400 }` (unknown item) or `{ ok: false, status: 409 }` (insufficient stock) |
| 3 | For valid items, price is overridden from `catalogMatch` (`src/server/security.ts:127`) and passed to `calculateAuthoritativeOrderPricing` (`server.ts:539`) | **Handled Safely** |

#### Conclusion
**Fix Verified** - Neither unrecognized SKUs, split-line stock bypasses, nor client-tampered prices can alter saved order totals.

---

### Raw Webhook Signature Verification & Payment Route Auth

#### Summary
| Field | Value |
|---|---|
| Issue Type | Signature Integrity & Unauthenticated Payment Endpoint |
| Impact | High |
| Affected File | `server.ts:77`, `server.ts:424`, `src/server/security.ts:38` |
| Test Scenario | Unauthenticated `POST /api/v1/payments/create-order` or `POST /api/v1/webhooks/razorpay` with formatting mismatch |

#### How It Was Fixed
Payment order creation and signature verification endpoints now enforce `requireAuth` + Zod validation, and `express.json({ verify })` preserves raw request bytes in `req.rawBody` so `verifyRazorpayWebhookRequest` checks the HMAC-SHA256 digest over exact wire bytes using `crypto.timingSafeEqual`.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Unauthenticated request hits `POST /api/v1/payments/create-order` (`server.ts:424`) | `requireAuth` returns HTTP `401` |
| 2 | Webhook request hits `express.json({ verify })` (`server.ts:77`) then `/api/v1/webhooks/razorpay` (`server.ts:495`) | `req.rawBody` Buffer passed to `verifyRazorpayWebhookRequest` |
| 3 | Constant-time `crypto.timingSafeEqual` compares provided header against HMAC over `Buffer` (`src/server/security.ts:38`) | **Handled Safely** |

#### Conclusion
**Fix Verified** - Payment endpoints require authenticated sessions and webhook verification hashes exact raw wire payloads.

---

### Firestore Public Profile Role & Loyalty Escalation Guard

#### Summary
| Field | Value |
|---|---|
| Issue Type | Client-Side Role / Loyalty Points Escalation |
| Impact | High |
| Affected File | `firestore.rules:137-161` & `src/services/firestoreSync.ts:44-66` |
| Test Scenario | Authenticated owner updates `users/{uid}/public/profile` setting `role: 'seller'`, `tier: 'Platinum'`, or `loyaltyPoints: 999999` |

#### How It Was Fixed
Firestore rules now enforce `role == 'customer' && tier == 'Silver' && loyaltyPoints == 0` for non-admin profile creation and allow owners to update only `['displayName', 'updatedAt']`, matching the updated `syncUserRecordsToFirestore` client sync.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Client sends `updateDoc` with modified `role` or `loyaltyPoints` on `/users/{uid}/public/profile` | Hits `allow update` at `firestore.rules:149` |
| 2 | Rule checks `isAdmin()` (false for customer) and `affectedKeys().hasOnly(['displayName', 'updatedAt'])` | Rule evaluates to `false` |
| 3 | Firestore rejects write with `PERMISSION_DENIED` | **Handled Safely** |

#### Conclusion
**Fix Verified** - Privileged marketplace roles, loyalty tiers, and points remain protected by backend authority.

---

### JSON-LD Script Tag Breakout Prevention

#### Summary
| Field | Value |
|---|---|
| Issue Type | Inline Script Tag Breakout via Q&A Input |
| Impact | Medium |
| Affected File | `src/utils/commerceFeatures.ts:811` & `src/components/QuickViewModal.tsx:453` |
| Test Scenario | User submits a product question containing `</script><script>alert("xss")</script>` |

#### How It Was Fixed
`QuickViewModal.tsx` serializes `faqSchema` with `serializeJsonLdSafe`, which replaces `<`, `>`, `&`, and Unicode separators with JSON Unicode escape sequences so the closing `</script>` sequence cannot appear in the rendered DOM.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Question `"</script><script>..."` enters `buildProductFaqSchema` (`src/utils/commerceFeatures.ts:782`) | Included inside JSON object |
| 2 | `serializeJsonLdSafe(faqSchema)` replaces `<` with `\u003c` and `>` with `\u003e` | `</script>` neutralized in serialized JSON |
| 3 | `QuickViewModal` writes safe string into `<script type="application/ld+json">` (`src/components/QuickViewModal.tsx:453`) | **Handled Safely** |

#### Conclusion
**Fix Verified** - Valid `JSON.parse()` compatibility is preserved while script-tag breakout sequences are neutralized.
