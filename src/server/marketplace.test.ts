import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { DatabaseEngine } from './db.js';
import { buildOfflineCatalogReply } from './novaService.js';
import {
  verifyRazorpayWebhookRequest,
  canUserAccessOrder,
  canSellerManageResource,
  hasTrustedVerifiedEmail,
  validateAndResolveOrderItems,
} from './security.js';
import {
  VALID_PROMO_CODES,
  validatePromoCode,
  calculateCategoryProductCounts,
  serializeJsonLdSafe,
  applyOrderWalletAndPoints,
} from '../utils/commerceFeatures.js';
import { escapeHtml } from '../utils/formatters.js';

test('DatabaseEngine supports seller onboarding, product CRUD, moderation, and category recount', async () => {
  const engine = new DatabaseEngine(false);
  const initialProducts = await engine.getProducts({ includeUnpublished: true });
  assert.ok(initialProducts.length >= 60);

  // Onboard new pending seller
  const pendingSeller = await engine.onboardSeller({
    storeName: 'Apex Studio Bengaluru',
    ownerName: 'Rohan Iyer',
    gstin: '29AABCA1234F1Z2',
    email: 'rohan@apexstudio.in',
    city: 'Bengaluru',
    state: 'Karnataka',
  });
  assert.equal(pendingSeller.status, 'pending');
  assert.equal(pendingSeller.isVerified, false);

  // Approve seller and adjust commission via Admin governance
  const approvedSeller = await engine.updateSellerGovernance(pendingSeller.id, {
    status: 'approved',
    commissionRate: 8,
  });
  assert.equal(approvedSeller?.status, 'approved');
  assert.equal(approvedSeller?.isVerified, true);
  assert.equal(approvedSeller?.commissionRate, 8);

  // Create product under seller
  const created = await engine.createSellerProduct({
    sellerId: pendingSeller.id,
    title: 'Apex Master Studio Monitor',
    brand: 'ApexAudio',
    categorySlug: 'audio',
    pricePaise: 3299900,
    stock: 12,
    description: 'Reference near-field studio monitor with ribbon tweeter.',
    image: '/assets/products/earphones.jpg',
  });
  assert.equal(created.seller.id, pendingSeller.id);
  assert.equal(created.hsnCode, '85183000');

  // Unpublish moderation hides product from public queries
  await engine.updateProduct(created.id, { isPublished: false });
  const publicProducts = await engine.getProducts({ includeUnpublished: false });
  assert.equal(publicProducts.some((p) => p.id === created.id), false);

  // Re-publish & delete
  await engine.updateProduct(created.id, { isPublished: true, stock: 20 });
  const refreshed = await engine.getProductById(created.id);
  assert.equal(refreshed?.stock, 20);
  const deleted = await engine.deleteProduct(created.id);
  assert.equal(deleted, true);
});

test('DatabaseEngine deducts stock on order creation and restores stock on pre-dispatch cancellation', async () => {
  const engine = new DatabaseEngine(false);
  const products = await engine.getProducts({ includeUnpublished: false });
  const sample = products[0];
  const startingStock = sample.stock;

  const createdOrder = await engine.createOrder({
    id: 'NEX-ORD-TEST-01',
    date: '15 Nov 2026',
    itemsCount: 1,
    totalPaise: sample.pricePaise * 2,
    status: 'Processing',
    trackingStage: 'Processing',
    courierPartner: 'BlueDart Express Air',
    trackingNumber: 'BLD-TEST-01',
    estimatedDeliveryDate: 'Tomorrow',
    paymentMethod: 'Razorpay Sandbox',
    promoCode: 'NEXORA10',
    items: [
      {
        title: sample.title,
        image: sample.image,
        pricePaise: sample.pricePaise,
        quantity: 2,
      },
    ],
  });

  const afterOrderProduct = await engine.getProductById(sample.id);
  assert.equal(afterOrderProduct?.stock, Math.max(0, startingStock - 2));

  // Cancel order restores stock
  const cancelRes = await engine.cancelOrder(createdOrder.id, 'Changed address');
  assert.equal(cancelRes.ok, true);
  assert.equal(cancelRes.order?.status, 'Cancelled');

  const afterCancelProduct = await engine.getProductById(sample.id);
  assert.equal(afterCancelProduct?.stock, startingStock);

  // Advancing cancelled order is rejected
  const advanceRes = await engine.updateOrderStage(createdOrder.id, 'Dispatched');
  assert.equal(advanceRes.ok, false);
});

test('DatabaseEngine handles dynamic coupons, categories, newsletter deduplication, and audit logs', async () => {
  const engine = new DatabaseEngine(false);

  const newCat = await engine.createCategory({
    name: 'Studio Lighting',
    slug: 'studio-lighting',
    hsnDefault: '94054200',
    gstRate: 18,
  });
  assert.equal(newCat.slug, 'studio-lighting');

  const coupon = await engine.upsertCoupon({
    code: 'PRO15',
    type: 'percentage',
    value: 15,
    minSpendPaise: 100000,
    description: '15% Admin Promo',
    isActive: true,
  });
  assert.equal(coupon.code, 'PRO15');

  const sub1 = await engine.addNewsletterSubscriber('User@Example.IN');
  assert.equal(sub1.alreadySubscribed, false);
  const sub2 = await engine.addNewsletterSubscriber('user@example.in');
  assert.equal(sub2.alreadySubscribed, true);

  await engine.appendAuditLog({
    actorEmail: 'admin@nexora.shop',
    actorRole: 'admin',
    action: 'COUPON_CREATED',
    targetType: 'coupon',
    targetId: 'PRO15',
    details: 'Created PRO15 campaign',
  });
  const logs = await engine.getAuditLogs();
  assert.equal(logs[0]?.targetId, 'PRO15');
});

test('buildOfflineCatalogReply recommends matching live catalog product transparently', async () => {
  const engine = new DatabaseEngine(false);
  const products = await engine.getProducts({ includeUnpublished: false });

  const reply = buildOfflineCatalogReply('Looking for wireless ANC headphones', products);
  assert.equal(reply.ok, true);
  assert.equal(reply.mode, 'offline-catalog-fallback');
  assert.ok(reply.reply.includes('₹'));
  assert.ok(reply.recommendedProductTitle);
});

test('verifyRazorpayWebhookRequest enforces fail-closed HMAC-SHA256 verification', () => {
  const payload = JSON.stringify({ event: 'payment.captured', id: 'pay_123' });

  // 503 when webhook secret is not configured
  const missingSecret = verifyRazorpayWebhookRequest(payload, 'any-sig', '');
  assert.equal(missingSecret.ok, false);
  assert.equal(missingSecret.status, 503);

  // 401 when signature header is missing
  const missingHeader = verifyRazorpayWebhookRequest(payload, undefined, 'top-secret-key');
  assert.equal(missingHeader.ok, false);
  assert.equal(missingHeader.status, 401);

  // 401 when signature is invalid
  const invalidSig = verifyRazorpayWebhookRequest(payload, '0000deadbeef', 'top-secret-key');
  assert.equal(invalidSig.ok, false);
  assert.equal(invalidSig.status, 401);

  // 200 when valid HMAC-SHA256 signature matches
  const validHex = crypto.createHmac('sha256', 'top-secret-key').update(payload).digest('hex');
  const validRes = verifyRazorpayWebhookRequest(payload, validHex, 'top-secret-key');
  assert.equal(validRes.ok, true);
  assert.equal(validRes.status, 200);
});

test('canUserAccessOrder permits owner or admin role and denies unrelated callers', () => {
  assert.equal(
    canUserAccessOrder({
      callerUid: 'admin-1',
      callerRole: 'admin',
      sqlOwnerUid: 'cust-1',
      callerSqlOrderIds: [],
      orderId: 'NEX-ORD-1',
    }),
    true
  );

  assert.equal(
    canUserAccessOrder({
      callerUid: 'cust-1',
      callerRole: 'customer',
      sqlOwnerUid: 'cust-1',
      callerSqlOrderIds: [],
      orderId: 'NEX-ORD-1',
    }),
    true
  );

  assert.equal(
    canUserAccessOrder({
      callerUid: 'cust-2',
      callerRole: 'customer',
      sqlOwnerUid: 'cust-1',
      callerSqlOrderIds: ['NEX-ORD-1'],
      orderId: 'NEX-ORD-1',
    }),
    false
  );

  assert.equal(
    canUserAccessOrder({
      callerUid: 'cust-2',
      callerRole: 'customer',
      sqlOwnerUid: null,
      callerSqlOrderIds: ['NEX-ORD-99'],
      orderId: 'NEX-ORD-1',
    }),
    false
  );
});

test('validatePromoCode rejects inactive coupons and calculateCategoryProductCounts excludes unpublished SKUs', () => {
  const inactiveCatalog = {
    ...VALID_PROMO_CODES,
    PAUSED25: {
      code: 'PAUSED25',
      type: 'percentage' as const,
      value: 25,
      minSpendPaise: 10000,
      description: 'Paused promo',
      isActive: false,
    },
  };

  const res = validatePromoCode('PAUSED25', 500000, inactiveCatalog);
  assert.equal(res.valid, false);

  const counts = calculateCategoryProductCounts([
    { categorySlug: 'audio', isPublished: true },
    { categorySlug: 'audio', isPublished: false },
    { categorySlug: 'smartphones', isPublished: true },
    { categorySlug: 'keyboards', isPublished: false },
  ]);
  assert.equal(counts.all, 2);
  assert.equal(counts.audio, 1);
  assert.equal(counts.smartphones, 1);
  assert.equal(counts.keyboards, undefined);
});

test('verifyRazorpayWebhookRequest verifies raw Buffer bytes strictly', () => {
  const secret = 'razorpay_webhook_secret_42';
  const rawPayload = Buffer.from('{\n  "event": "order.paid",\n  "amount": 99900\n}', 'utf8');
  const sig = crypto.createHmac('sha256', secret).update(rawPayload).digest('hex');

  const okRes = verifyRazorpayWebhookRequest(rawPayload, sig, secret);
  assert.equal(okRes.ok, true);
  assert.equal(okRes.status, 200);

  // Compact JSON string has identical object values but different bytes -> must fail
  const alteredRes = verifyRazorpayWebhookRequest('{"event":"order.paid","amount":99900}', sig, secret);
  assert.equal(alteredRes.ok, false);
  assert.equal(alteredRes.status, 401);
});

test('validateAndResolveOrderItems rejects fabricated SKUs, aggregates split-line stock, and overrides tampered prices', async () => {
  const catalog = new Map([
    [
      'studio headphones',
      {
        id: 'sku-1',
        title: 'Studio Headphones',
        image: '/assets/products/headphones.jpg',
        pricePaise: 1499900,
        stock: 3,
        isPublished: true,
      },
    ],
  ]);
  const finder = (title: string) => catalog.get(title.trim().toLowerCase());

  // 1. Unknown/fabricated SKU must be rejected with 400
  const unknownRes = await validateAndResolveOrderItems(
    [{ title: 'Fake Unlisted Item', image: 'x.jpg', pricePaise: 100, quantity: 1 }],
    finder
  );
  assert.equal(unknownRes.ok, false);
  if (unknownRes.ok === false) {
    assert.equal(unknownRes.status, 400);
  }

  // 2. Split duplicate rows exceeding stock (2 + 2 > 3) must be rejected with 409
  const splitStockRes = await validateAndResolveOrderItems(
    [
      { title: 'Studio Headphones', image: 'x.jpg', pricePaise: 1499900, quantity: 2 },
      { title: 'studio headphones', image: 'x.jpg', pricePaise: 1499900, quantity: 2 },
    ],
    finder
  );
  assert.equal(splitStockRes.ok, false);
  if (splitStockRes.ok === false) {
    assert.equal(splitStockRes.status, 409);
  }

  // 3. Tampered price is overridden with authoritative catalog price
  const tamperedRes = await validateAndResolveOrderItems(
    [{ title: 'Studio Headphones', image: 'x.jpg', pricePaise: 100, quantity: 2 }],
    finder
  );
  assert.equal(tamperedRes.ok, true);
  if (tamperedRes.ok === true) {
    assert.equal(tamperedRes.items[0].pricePaise, 1499900);
    assert.equal(tamperedRes.items[0].title, 'Studio Headphones');
  }
});

test('serializeJsonLdSafe neutralizes closing script breakout tags while preserving valid JSON', () => {
  const hostile = {
    question: '</script><script>alert("xss")</script> & more',
    answer: 'Tested safely',
  };
  const serialized = serializeJsonLdSafe(hostile);
  assert.equal(serialized.includes('</script>'), false);
  assert.equal(serialized.includes('<script>'), false);
  assert.deepEqual(JSON.parse(serialized), hostile);
});

test('applyOrderWalletAndPoints clamps point redemption and wallet deductions safely', () => {
  const result = applyOrderWalletAndPoints({
    currentWalletPaise: 50000,
    currentPoints: 5000,
    orderTotalPaise: 20000, // max 2000 points redeemable (₹200)
    walletDeductionPaise: 999999,
    pointsRedeemed: 5000,
  });

  assert.equal(result.nextWalletPaise, 30000);
  assert.equal(result.redeemedPoints, 2000);
  assert.equal(result.earnedPoints, 2);
  assert.equal(result.nextPoints, 3002);

  const depleted = applyOrderWalletAndPoints({
    currentWalletPaise: 50000,
    currentPoints: 100,
    orderTotalPaise: 60000,
    walletDeductionPaise: 999999,
    pointsRedeemed: 50,
  });
  assert.equal(depleted.nextWalletPaise, 0);
  assert.equal(depleted.redeemedPoints, 50);
});

test('canSellerManageResource denies cross-store, missing sellerId, and unapproved stores while allowing approved owners and admins', () => {
  assert.equal(
    canSellerManageResource({
      callerRole: 'admin',
      callerSellerId: undefined,
      callerSellerStatus: undefined,
      targetSellerId: 's-tech-1',
    }),
    true
  );

  assert.equal(
    canSellerManageResource({
      callerRole: 'seller',
      callerSellerId: undefined,
      callerSellerStatus: 'approved',
      targetSellerId: 's-tech-1',
    }),
    false
  );

  assert.equal(
    canSellerManageResource({
      callerRole: 'seller',
      callerSellerId: 's-tech-1',
      callerSellerStatus: 'pending',
      targetSellerId: 's-tech-1',
    }),
    false
  );

  assert.equal(
    canSellerManageResource({
      callerRole: 'seller',
      callerSellerId: 's-tech-1',
      callerSellerStatus: 'approved',
      targetSellerId: 's-other-2',
    }),
    false
  );

  assert.equal(
    canSellerManageResource({
      callerRole: 'seller',
      callerSellerId: 's-tech-1',
      callerSellerStatus: 'approved',
      targetSellerId: 's-tech-1',
    }),
    true
  );
});

test('hasTrustedVerifiedEmail rejects unverified or empty email claims', () => {
  assert.equal(hasTrustedVerifiedEmail({ email: 'bansalshubham662@gmail.com', emailVerified: false }), false);
  assert.equal(hasTrustedVerifiedEmail({ email: 'bansalshubham662@gmail.com', emailVerified: undefined }), false);
  assert.equal(hasTrustedVerifiedEmail({ email: '', emailVerified: true }), false);
  assert.equal(hasTrustedVerifiedEmail({ email: 'bansalshubham662@gmail.com', emailVerified: true }), true);
});

test('DatabaseEngine.createSellerProduct fails closed when sellerId does not exist', async () => {
  const engine = new DatabaseEngine(false);
  await assert.rejects(
    () =>
      engine.createSellerProduct({
        sellerId: 'nonexistent-seller',
        title: 'Unauthorized SKU',
        brand: 'Rogue',
        categorySlug: 'audio',
        pricePaise: 50000,
        stock: 5,
        description: 'Should not silently attach to another vendor store.',
        image: '/assets/products/earphones.jpg',
      }),
    /Unknown or unauthorized seller storefront/
  );
});

test('escapeHtml neutralizes HTML and attribute payloads in map popups', () => {
  const dirty = `<img src=x onerror="alert('xss')"> & \`test\``;
  const escaped = escapeHtml(dirty);
  assert.equal(escaped.includes('<'), false);
  assert.equal(escaped.includes('>'), false);
  assert.equal(escaped.includes('"'), false);
  assert.equal(escaped.includes("'"), false);
  assert.equal(escaped.includes('`'), false);
  assert.ok(escaped.includes('&lt;img'));
});

