import crypto from 'node:crypto';

export interface WebhookVerificationResult {
  ok: boolean;
  status: number;
  error?: string;
}

/**
 * Verifies a Razorpay webhook HMAC-SHA256 signature with fail-closed behavior.
 * Never succeeds when secret or signature is missing.
 */
export function verifyRazorpayWebhookRequest(
  rawBody: unknown,
  signatureHeader: string | string[] | undefined,
  webhookSecret?: string
): WebhookVerificationResult {
  const secret = (webhookSecret || '').trim();
  if (!secret) {
    return {
      ok: false,
      status: 503,
      error: 'Razorpay webhook secret not configured.',
    };
  }

  const providedSig = Array.isArray(signatureHeader)
    ? signatureHeader[0] || ''
    : signatureHeader || '';
  if (!providedSig) {
    return {
      ok: false,
      status: 401,
      error: 'Missing webhook signature header.',
    };
  }

  const payload: Buffer | string = Buffer.isBuffer(rawBody)
    ? rawBody
    : typeof rawBody === 'string'
    ? rawBody
    : JSON.stringify(rawBody || {});
  const expected = crypto.createHmac('sha256', secret).update(payload).digest('hex');

  const providedBuf = Buffer.from(providedSig, 'utf8');
  const expectedBuf = Buffer.from(expected, 'utf8');
  if (
    providedBuf.length !== expectedBuf.length ||
    !crypto.timingSafeEqual(providedBuf, expectedBuf)
  ) {
    return {
      ok: false,
      status: 401,
      error: 'Invalid webhook signature.',
    };
  }

  return { ok: true, status: 200 };
}

/**
 * Checks whether an authenticated caller may mutate a customer order.
 */
export function canUserAccessOrder(params: {
  callerUid: string;
  callerRole?: string;
  sqlOwnerUid: string | null;
  callerSqlOrderIds: string[];
  orderId: string;
}): boolean {
  if (params.callerRole === 'admin') return true;
  if (params.sqlOwnerUid !== null) {
    return params.sqlOwnerUid === params.callerUid;
  }
  return params.callerSqlOrderIds.includes(params.orderId);
}

/**
 * Only trust token email for admin allowlist or seller-store matching when Firebase marks it verified.
 */
export function hasTrustedVerifiedEmail(params: {
  email?: string | null;
  emailVerified?: boolean;
}): boolean {
  return Boolean(params.email && params.email.trim().length > 0 && params.emailVerified === true);
}

/**
 * Enforces strict seller-store ownership & approval status on seller portal mutations.
 * Admins may manage any vendor resource; sellers must hold an approved store matching targetSellerId.
 */
export function canSellerManageResource(params: {
  callerRole?: string;
  callerSellerId?: string;
  callerSellerStatus?: 'approved' | 'pending' | 'suspended' | string;
  targetSellerId?: string;
}): boolean {
  if (params.callerRole === 'admin') return true;
  if (params.callerRole !== 'seller') return false;
  if (!params.callerSellerId || !params.targetSellerId) return false;
  if (params.callerSellerStatus && params.callerSellerStatus !== 'approved') return false;
  return params.callerSellerId === params.targetSellerId;
}

export interface IncomingOrderItemInput {
  title: string;
  image: string;
  pricePaise: number;
  quantity: number;
}

export interface CatalogItemMatch {
  id: string;
  title: string;
  image: string;
  pricePaise: number;
  stock: number;
  isPublished?: boolean;
  variants?: Array<{ pricePaise: number }>;
}

/**
 * Validates incoming order line items against live catalog products, aggregates duplicate SKUs
 * to prevent split-quantity stock bypasses, and recomputes authoritative unit prices.
 */
export async function validateAndResolveOrderItems(
  items: IncomingOrderItemInput[],
  findProductByTitle: (title: string) => Promise<CatalogItemMatch | null | undefined> | CatalogItemMatch | null | undefined
): Promise<
  | { ok: true; items: IncomingOrderItemInput[] }
  | { ok: false; status: number; error: string }
> {
  if (!items || items.length === 0) {
    return { ok: false, status: 400, error: 'Order must contain at least one item.' };
  }

  const verifiedItems: IncomingOrderItemInput[] = [];
  const requestedQtyBySku = new Map<string, { product: CatalogItemMatch; totalQty: number }>();

  for (const item of items) {
    const catalogMatch = await findProductByTitle(item.title);
    if (!catalogMatch || catalogMatch.isPublished === false) {
      return {
        ok: false,
        status: 400,
        error: `Catalog product unavailable or unrecognized: "${item.title}".`,
      };
    }

    const existingAgg = requestedQtyBySku.get(catalogMatch.id);
    const nextQty = (existingAgg?.totalQty ?? 0) + item.quantity;
    if (catalogMatch.stock < nextQty) {
      return {
        ok: false,
        status: 409,
        error: `Insufficient stock for ${catalogMatch.title} (${catalogMatch.stock} left).`,
      };
    }
    requestedQtyBySku.set(catalogMatch.id, { product: catalogMatch, totalQty: nextQty });

    const authoritativePrice = catalogMatch.variants?.some((v) => v.pricePaise === item.pricePaise)
      ? item.pricePaise
      : catalogMatch.pricePaise;

    verifiedItems.push({
      ...item,
      title: catalogMatch.title,
      pricePaise: authoritativePrice,
    });
  }

  return { ok: true, items: verifiedItems };
}
