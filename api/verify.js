import { createClient } from '@vercel/kv';
import { createHmac, createPrivateKey, sign, timingSafeEqual } from 'node:crypto';

const kvUrl = process.env.DB2_KV_REST_API_URL || process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
const kvToken = process.env.DB2_KV_REST_API_TOKEN || process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
const kv = kvUrl && kvToken ? createClient({ url: kvUrl, token: kvToken }) : null;

const PAID_PAYMENT_STATUSES = new Set(['succeeded', 'active', 'paid', 'captured']);

function getDodoBaseUrl(apiKey) {
  if (
    process.env.DODO_PAYMENTS_ENVIRONMENT === 'test' ||
    (apiKey && apiKey.startsWith('dodo_test_'))
  ) {
    return 'https://test.dodopayments.com';
  }
  return 'https://live.dodopayments.com';
}

async function dodoFetch(baseUrl, path, apiKey, options = {}) {
  const response = await fetch(`${baseUrl}${path}`, {
    ...options,
    headers: {
      'Authorization': `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
      ...(options.headers || {})
    }
  });

  let data = null;
  try {
    data = await response.json();
  } catch {
    data = null;
  }

  return { ok: response.ok, status: response.status, data };
}

async function claimLicenseForMachine(licenseKey, machineId) {
  if (!machineId) {
    return { allowed: true };
  }
  if (!kv) {
    console.warn('Vercel KV or Upstash is not configured. License sharing prevention is currently inactive.');
    return { allowed: true };
  }

  const claimedMachine = await kv.get(licenseKey);
  if (claimedMachine) {
    return { allowed: claimedMachine === machineId };
  }

  await kv.set(licenseKey, machineId);
  return { allowed: true };
}

async function findCustomersByEmail(baseUrl, apiKey, email) {
  const normalized = email.trim().toLowerCase();
  const candidates = [email.trim()];
  if (normalized !== email.trim()) {
    candidates.push(normalized);
  }

  const matched = new Map();
  for (const queryEmail of candidates) {
    const res = await dodoFetch(
      baseUrl,
      `/customers?email=${encodeURIComponent(queryEmail)}&page_size=20`,
      apiKey
    );
    if (!res.ok) {
      throw new Error(`Dodo customer lookup failed with status ${res.status}`);
    }
    const items = Array.isArray(res.data?.items) ? res.data.items : [];
    for (const customer of items) {
      if (customer?.customer_id && (!customer.email || customer.email.toLowerCase() === normalized)) {
        matched.set(customer.customer_id, customer);
      }
    }
    if (matched.size > 0) break;
  }

  return Array.from(matched.values());
}

async function findValidLicenseIdsForCustomer(baseUrl, apiKey, customerId) {
  const validIds = [];

  const paymentsRes = await dodoFetch(
    baseUrl,
    `/payments?customer_id=${encodeURIComponent(customerId)}&page_size=100`,
    apiKey
  );
  if (!paymentsRes.ok) {
    throw new Error(`Dodo payments lookup failed with status ${paymentsRes.status}`);
  }
  const payments = Array.isArray(paymentsRes.data?.items) ? paymentsRes.data.items : [];
  for (const payment of payments) {
    if (
      payment?.payment_id &&
      PAID_PAYMENT_STATUSES.has(payment.status) &&
      payment.refund_status !== 'full'
    ) {
      validIds.push(payment.payment_id);
    }
  }

  const subsRes = await dodoFetch(
    baseUrl,
    `/subscriptions?customer_id=${encodeURIComponent(customerId)}&page_size=100`,
    apiKey
  );
  if (!subsRes.ok) {
    throw new Error(`Dodo subscriptions lookup failed with status ${subsRes.status}`);
  }
  const subscriptions = Array.isArray(subsRes.data?.items) ? subsRes.data.items : [];
  for (const sub of subscriptions) {
    const subId = sub?.subscription_id || sub?.id;
    if (subId && sub.status === 'active') {
      validIds.push(subId);
    }
  }

  return validIds;
}

async function verifySingleRecord(baseUrl, apiKey, id, endpoint, machineId) {
  const res = await dodoFetch(baseUrl, `${endpoint}/${encodeURIComponent(id)}`, apiKey);
  if (res.status === 404) {
    return { statusCode: 404, body: { error: 'Transaction or Subscription not found in Dodo Payments.' } };
  }
  if (!res.ok || !res.data) {
    console.error('Dodo Payments verify error:', res.status, res.data);
    return { statusCode: 502, body: { error: 'Unable to verify payment with Dodo Payments.' } };
  }

  const { status, refund_status: refundStatus } = res.data;
  if (refundStatus === 'full') {
    return { statusCode: 400, body: { success: false, error: 'This order has been refunded.' } };
  }
  if (!PAID_PAYMENT_STATUSES.has(status)) {
    return {
      statusCode: 400,
      body: {
        success: false,
        error: `Payment status is: ${status}. It must be successfully paid to unlock Pro.`
      }
    };
  }

  const { allowed } = await claimLicenseForMachine(id, machineId);
  if (!allowed) {
    return {
      statusCode: 403,
      body: {
        success: false,
        error: 'This License Key has already been activated on another Mac. One license per machine.'
      }
    };
  }

  return {
    statusCode: 200,
    body: {
      success: true,
      message: 'Dodo Payments License verified.',
      status
    }
  };
}

async function verifyByEmail(baseUrl, apiKey, email, machineId) {
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { statusCode: 400, body: { success: false, error: 'Invalid email address format.' } };
  }

  const customers = await findCustomersByEmail(baseUrl, apiKey, email);
  if (customers.length === 0) {
    return {
      statusCode: 404,
      body: {
        success: false,
        error: 'No purchase found for this email. Please use the exact email from your checkout receipt.'
      }
    };
  }

  const validLicenseIds = [];
  for (const customer of customers) {
    const ids = await findValidLicenseIdsForCustomer(baseUrl, apiKey, customer.customer_id);
    validLicenseIds.push(...ids);
  }

  if (validLicenseIds.length === 0) {
    return {
      statusCode: 404,
      body: {
        success: false,
        error: 'No completed Mac Slice Pro purchase found for this email.'
      }
    };
  }

  if (!machineId || !kv) {
    if (machineId && !kv) {
      console.warn('Vercel KV or Upstash is not configured. License sharing prevention is currently inactive.');
    }
    return {
      statusCode: 200,
      body: {
        success: true,
        message: 'Mac Slice Pro verified via purchase email.'
      }
    };
  }

  let unclaimedId = null;
  for (const licenseId of validLicenseIds) {
    const claimedMachine = await kv.get(licenseId);
    if (claimedMachine === machineId) {
      return {
        statusCode: 200,
        body: {
          success: true,
          message: 'Mac Slice Pro verified via purchase email.'
        }
      };
    }
    if (!claimedMachine && !unclaimedId) {
      unclaimedId = licenseId;
    }
  }

  if (unclaimedId) {
    await kv.set(unclaimedId, machineId);
    return {
      statusCode: 200,
      body: {
        success: true,
        message: 'Mac Slice Pro verified via purchase email.'
      }
    };
  }

  return {
    statusCode: 403,
    body: {
      success: false,
      error: 'This License Key has already been activated on another Mac. One license per machine.'
    }
  };
}

async function verifyLicenseKey(baseUrl, apiKey, licenseKey, machineId) {
  const res = await dodoFetch(baseUrl, '/licenses/validate', apiKey, {
    method: 'POST',
    body: JSON.stringify({ license_key: licenseKey })
  });

  if (res.ok && res.data?.valid === true) {
    const { allowed } = await claimLicenseForMachine(`lic:${licenseKey}`, machineId);
    if (!allowed) {
      return {
        statusCode: 403,
        body: {
          success: false,
          error: 'This License Key has already been activated on another Mac. One license per machine.'
        }
      };
    }
    return {
      statusCode: 200,
      body: {
        success: true,
        message: 'Dodo License Key verified.'
      }
    };
  }

  return {
    statusCode: 400,
    body: {
      success: false,
      error: 'Invalid Order ID, License Key, or purchase email.'
    }
  };
}

// ---------------------------------------------------------------------------
// v2: Mac Slice 1.0.1+ gets a license signed for one Mac. The app only trusts
// the signature, so every check that matters happens here.
// ---------------------------------------------------------------------------

// Mac Slice products and how many Macs one purchase may activate (matched by prefix).
// Personal / Duo / Trio are the plans sold from Dec 2026; the older two are 1-Mac lifetime.
const PRODUCT_SEATS = {
  pdt_0NtZawFQTuYMrqO5rwkJT: 1, // Personal
  pdt_0NtZbCSvC1MzhLcWP8XqS: 2, // Duo
  pdt_0NtZbTDGdfCAFAi36efcv: 3, // Trio, sold as "Family" with 5 Macs before FAMILY_THREE_FROM
  pdt_0NoShJieL7BRFC3ClybQG: 1, // Lifetime ($11.99)
  pdt_0NoSiE9fo60nRBi: 1 // archived $24.99 lifetime
};
const PRODUCT_IDS = Object.keys(PRODUCT_SEATS);
// Family covered 5 Macs until it became a 3-Mac plan; earlier buyers keep their 5.
const FAMILY_PRODUCT = 'pdt_0NtZbTDGdfCAFAi36efcv';
const FAMILY_THREE_FROM = Date.parse('2026-12-07T21:30:00Z');
const MAX_SEATS = 25;
// A few early buyers were billed as a yearly subscription by mistake. They bought
// "Lifetime", so it stays valid after the renewal is cancelled.
const HONOURED_SUBSCRIPTION_STATUSES = new Set(['active', 'cancelled', 'expired']);

const fail = (statusCode, error) => ({ statusCode, body: { success: false, error } });

function loadSigningKey() {
  const encoded = process.env.LICENSE_SIGNING_KEY; // base64 PKCS8 Ed25519
  if (!encoded) return null;
  return createPrivateKey({ key: Buffer.from(encoded, 'base64'), format: 'der', type: 'pkcs8' });
}

function signLicense(signingKey, hardwareId, ref, seats) {
  const now = Math.floor(Date.now() / 1000);
  const claims = { v: 1, hw: hardwareId, ref, iat: now, seats };
  const payload = Buffer.from(JSON.stringify(claims)).toString('base64url');
  return `${payload}.${sign(null, Buffer.from(payload), signingKey).toString('base64url')}`;
}

function seatsFor(productId, boughtAt) {
  const known = PRODUCT_IDS.find((id) => productId && productId.startsWith(id));
  if (!known) return 0;
  if (known === FAMILY_PRODUCT && Date.parse(boughtAt) < FAMILY_THREE_FROM) return 5;
  return PRODUCT_SEATS[known];
}

// How many Macs a payment may activate: 0 when it is not a Mac Slice purchase.
// Records with no product information predate product checks and count as one Mac.
function seatsForRecord(record) {
  const cart = Array.isArray(record.product_cart) ? record.product_cart : [];
  if (!record.product_id && cart.length === 0) return 1;
  let seats = seatsFor(record.product_id, record.created_at);
  for (const item of cart) {
    seats = Math.max(seats, seatsFor(item?.product_id, record.created_at) * Math.max(1, Number(item?.quantity) || 1));
  }
  return Math.min(seats, MAX_SEATS);
}

// A purchase is bound to the Macs that activated it. The first Mac is stored as a plain
// string at `claimKey` (the format every earlier version used); further Macs go in the
// set `claimKey:macs`. `legacyId` is the random ID that 1.0 stored, so an existing
// activation can move to the hardware ID. Returns how many Macs are using it, or 0 when full.
async function bindToMac(claimKey, hardwareId, legacyId, seats = 1) {
  const owner = `hw:${hardwareId}`;
  const extra = `${claimKey}:macs`;
  if (await kv.set(claimKey, owner, { nx: true })) return 1 + (seats > 1 ? await kv.scard(extra) : 0);
  const current = await kv.get(claimKey);
  if (current === owner) return 1 + (seats > 1 ? await kv.scard(extra) : 0);
  if (legacyId && current === legacyId) {
    await kv.set(claimKey, owner);
    return 1 + (seats > 1 ? await kv.scard(extra) : 0);
  }
  if (seats <= 1) return 0;
  if (await kv.sismember(extra, owner)) return 1 + (await kv.scard(extra));
  if (legacyId && (await kv.sismember(extra, legacyId))) {
    await kv.srem(extra, legacyId);
    await kv.sadd(extra, owner);
    return 1 + (await kv.scard(extra));
  }
  await kv.sadd(extra, owner);
  const used = 1 + (await kv.scard(extra));
  if (used > seats) { // full, or another Mac took the last seat at the same moment
    await kv.srem(extra, owner);
    return 0;
  }
  return used;
}

async function isBoundTo(claimKey, hardwareId, legacyId) {
  const owner = `hw:${hardwareId}`;
  const current = await kv.get(claimKey);
  if (current && (current === owner || current === legacyId)) return true;
  const extra = `${claimKey}:macs`;
  return Boolean((await kv.sismember(extra, owner)) || (legacyId && (await kv.sismember(extra, legacyId))));
}

// AppSumo redemption codes: AS-BBBB-BBBB-TTTT-TTTT. The first 8 characters are random,
// the last 8 are an HMAC of them made with APPSUMO_CODE_SECRET, so a code can be checked
// without a list of codes. Each code is claimed by one Mac through the same KV store.
const APPSUMO_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const APPSUMO_CODE_PATTERN = /^AS-([A-Z2-9]{4})-([A-Z2-9]{4})-([A-Z2-9]{4})-([A-Z2-9]{4})$/;

function appSumoTag(secret, body) {
  const digest = createHmac('sha256', secret).update(`appsumo:${body}`).digest();
  let tag = '';
  for (let i = 0; i < 8; i += 1) tag += APPSUMO_ALPHABET[digest[i] & 31];
  return tag;
}

function isGenuineAppSumoCode(secret, code) {
  const match = APPSUMO_CODE_PATTERN.exec(code);
  if (!match) return false;
  const expected = Buffer.from(appSumoTag(secret, match[1] + match[2]));
  return timingSafeEqual(expected, Buffer.from(match[3] + match[4]));
}

// Stacked codes match the site's plans: 1 code is Personal (1 Mac), 2 is Duo (2 Macs),
// 3 is Trio (3 Macs). Codes join one group, keyed by the first code in it, so a buyer
// can paste them together or add more later; every Mac in the group shares its seats.
const APPSUMO_MAX_CODES = 3;
const APPSUMO_SEATS = { 1: 1, 2: 2, 3: 3 };

async function checkAppSumoCodes(input) {
  const tokens = input.toUpperCase().split(/[\s,;]+/).filter(Boolean);
  if (!tokens.length || !tokens.every((t) => t.startsWith('AS-'))) return null;
  const codes = [...new Set(tokens)];
  const secret = process.env.APPSUMO_CODE_SECRET;
  if (!secret || !kv) return fail(500, 'Activation is temporarily unavailable.');
  if (codes.length > APPSUMO_MAX_CODES) return fail(400, `Up to ${APPSUMO_MAX_CODES} AppSumo codes can be combined.`);
  if (!codes.every((code) => isGenuineAppSumoCode(secret, code))) return fail(400, 'Invalid Order ID, License Key or code.');

  const roots = await Promise.all(codes.map((code) => kv.get(`asroot:${code}`)));
  const existing = [...new Set(roots.filter(Boolean))];
  const fresh = codes.filter((_, i) => !roots[i]);
  const sizes = await Promise.all(existing.map((r) => kv.scard(`ascodes:${r}`)));
  if (sizes.reduce((sum, n) => sum + n, 0) + fresh.length > APPSUMO_MAX_CODES) {
    return fail(400, `Up to ${APPSUMO_MAX_CODES} AppSumo codes can be combined.`);
  }
  // Pasting codes from groups activated separately (say 1 code now, 2 more later) merges
  // them into the largest group, and its Macs keep their seats there.
  const root = existing.length
    ? existing[sizes.indexOf(Math.max(...sizes))]
    : codes[0];
  for (const other of existing.filter((r) => r !== root)) {
    for (const code of await kv.smembers(`ascodes:${other}`)) {
      await kv.set(`asroot:${code}`, root);
      await kv.sadd(`ascodes:${root}`, code);
    }
    const macs = [await kv.get(`as:${other}`), ...(await kv.smembers(`as:${other}:macs`))].filter(Boolean);
    for (const mac of macs) {
      let owner = await kv.get(`as:${root}`);
      if (!owner) {
        await kv.set(`as:${root}`, mac, { nx: true });
        owner = await kv.get(`as:${root}`);
      }
      if (mac !== owner) await kv.sadd(`as:${root}:macs`, mac);
    }
  }
  for (const code of fresh) {
    // nx: a code joins exactly one group, even if two Macs redeem it at the same moment.
    const claimed = await kv.set(`asroot:${code}`, root, { nx: true });
    if (!claimed && (await kv.get(`asroot:${code}`)) !== root) {
      return fail(409, 'This code was just activated elsewhere. Contact support if that was not you.');
    }
    await kv.sadd(`ascodes:${root}`, code);
  }
  const count = Math.min(await kv.scard(`ascodes:${root}`), APPSUMO_MAX_CODES);
  return { claimKey: `as:${root}`, seats: APPSUMO_SEATS[count] || 1 };
}

async function checkPurchase(baseUrl, apiKey, input) {
  const appSumo = await checkAppSumoCodes(input);
  if (appSumo) return appSumo;

  if (input.startsWith('pay_') || input.startsWith('sub_')) {
    const isSub = input.startsWith('sub_');
    const res = await dodoFetch(baseUrl, `${isSub ? '/subscriptions' : '/payments'}/${encodeURIComponent(input)}`, apiKey);
    if (res.status === 404) return fail(404, 'Order not found.');
    if (!res.ok || !res.data) return fail(502, 'Unable to verify payment with Dodo Payments.');
    if (res.data.refund_status === 'full') return fail(400, 'This order has been refunded.');
    const paid = isSub ? HONOURED_SUBSCRIPTION_STATUSES.has(res.data.status) : PAID_PAYMENT_STATUSES.has(res.data.status);
    if (!paid) return fail(400, 'This order is not paid.');
    const seats = seatsForRecord(res.data);
    if (!seats) return fail(400, 'This order is not for Mac Slice.');
    return { claimKey: input, seats };
  }

  const res = await dodoFetch(baseUrl, '/licenses/validate', apiKey, {
    method: 'POST',
    body: JSON.stringify({ license_key: input })
  });
  if (res.ok && res.data?.valid === true) return { claimKey: `lic:${input}`, seats: 1 };
  return fail(400, 'Invalid Order ID or License Key.');
}

// An email is not a secret, so it only re-activates a Mac that already owns the purchase.
async function findOwnedPurchase(baseUrl, apiKey, email, hardwareId, legacyId) {
  for (const customer of await findCustomersByEmail(baseUrl, apiKey, email)) {
    for (const id of await findValidLicenseIdsForCustomer(baseUrl, apiKey, customer.customer_id)) {
      if (await isBoundTo(id, hardwareId, legacyId)) {
        const seats = id.startsWith('pay_') ? await paymentSeats(baseUrl, apiKey, id) : 1;
        return { claimKey: id, seats };
      }
    }
  }
  return fail(403, 'To activate this Mac, enter the Order ID (pay_...) or License Key from your receipt.');
}

async function paymentSeats(baseUrl, apiKey, paymentId) {
  const res = await dodoFetch(baseUrl, `/payments/${encodeURIComponent(paymentId)}`, apiKey);
  return res.ok && res.data ? Math.max(1, seatsForRecord(res.data)) : 1;
}

async function verifyV2(baseUrl, apiKey, input, hardwareId, legacyId) {
  if (!/^[0-9a-f]{64}$/.test(hardwareId)) return fail(400, 'Invalid device ID.');
  const signingKey = loadSigningKey();
  // Fail closed: without these there is no way to enforce one Mac per purchase.
  if (!signingKey || !kv) return fail(500, 'Activation is temporarily unavailable.');

  const purchase = input.includes('@')
    ? await findOwnedPurchase(baseUrl, apiKey, input, hardwareId, legacyId)
    : await checkPurchase(baseUrl, apiKey, input);
  if (!purchase.claimKey) return purchase;

  const seats = purchase.seats || 1;
  const used = await bindToMac(purchase.claimKey, hardwareId, legacyId, seats);
  if (!used) {
    return fail(403, seats > 1
      ? `This purchase is already active on all ${seats} of its Macs. Contact support to move it.`
      : 'This purchase is already active on another Mac. Contact support to move it.');
  }
  const license = signLicense(signingKey, hardwareId, purchase.claimKey.replace(/^lic:/, ''), seats);
  return { statusCode: 200, body: { success: true, license, seats, used: Math.min(used, seats) } };
}

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const rawTxn = Array.isArray(req.query.txn) ? req.query.txn[0] : req.query.txn;
  const first = (value) => String((Array.isArray(value) ? value[0] : value) || '').trim();
  const rawMachineId = Array.isArray(req.query.machineId) ? req.query.machineId[0] : req.query.machineId;
  const input = String(rawTxn || '').trim();
  const machineId = rawMachineId ? String(rawMachineId).trim() : '';

  if (!input) {
    return res.status(400).json({ error: 'Invalid transaction ID format.' });
  }

  const DODO_KEY = process.env.DODO_PAYMENTS_API_KEY;
  if (!DODO_KEY) {
    return res.status(500).json({ error: 'Server misconfiguration: Missing Dodo Payments API Key.' });
  }

  const dodoBaseUrl = getDodoBaseUrl(DODO_KEY);

  try {
    let result;
    if (first(req.query.v) === '2') {
      result = await verifyV2(dodoBaseUrl, DODO_KEY, input, first(req.query.hw), first(req.query.legacyId));
    } else if (input.startsWith('pay_')) { // Everything below serves Mac Slice 1.0.
      result = await verifySingleRecord(dodoBaseUrl, DODO_KEY, input, '/payments', machineId);
    } else if (input.startsWith('sub_')) {
      result = await verifySingleRecord(dodoBaseUrl, DODO_KEY, input, '/subscriptions', machineId);
    } else if (input.includes('@')) {
      result = await verifyByEmail(dodoBaseUrl, DODO_KEY, input, machineId);
    } else {
      result = await verifyLicenseKey(dodoBaseUrl, DODO_KEY, input, machineId);
    }

    return res.status(result.statusCode).json(result.body);
  } catch (error) {
    console.error('Internal server error verifying Dodo Payments:', error);
    return res.status(500).json({ error: 'Internal server error verifying Dodo Payments.' });
  }
}
