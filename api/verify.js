import { createClient } from '@vercel/kv';
import { createPrivateKey, sign } from 'node:crypto';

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

// Current Mac Slice Lifetime product, then the archived $24.99 one (matched by prefix).
const PRODUCT_IDS = ['pdt_0NoShJieL7BRFC3ClybQG', 'pdt_0NoSiE9fo60nRBi'];
// A few early buyers were billed as a yearly subscription by mistake. They bought
// "Lifetime", so it stays valid after the renewal is cancelled.
const HONOURED_SUBSCRIPTION_STATUSES = new Set(['active', 'cancelled', 'expired']);

const fail = (statusCode, error) => ({ statusCode, body: { success: false, error } });

function loadSigningKey() {
  const encoded = process.env.LICENSE_SIGNING_KEY; // base64 PKCS8 Ed25519
  if (!encoded) return null;
  return createPrivateKey({ key: Buffer.from(encoded, 'base64'), format: 'der', type: 'pkcs8' });
}

function signLicense(signingKey, hardwareId, ref) {
  const now = Math.floor(Date.now() / 1000);
  const claims = { v: 1, hw: hardwareId, ref, iat: now };
  const payload = Buffer.from(JSON.stringify(claims)).toString('base64url');
  return `${payload}.${sign(null, Buffer.from(payload), signingKey).toString('base64url')}`;
}

function isForThisProduct(record) {
  const ids = [record.product_id, ...(record.product_cart || []).map((item) => item?.product_id)].filter(Boolean);
  return ids.length === 0 || ids.some((id) => PRODUCT_IDS.some((known) => id.startsWith(known)));
}

// Binds a purchase to one Mac. `legacyId` is the random ID that 1.0 stored, so
// an existing activation can move to the hardware ID.
async function bindToMac(claimKey, hardwareId, legacyId) {
  const owner = `hw:${hardwareId}`;
  if (await kv.set(claimKey, owner, { nx: true })) return true;
  const current = await kv.get(claimKey);
  if (current === owner) return true;
  if (legacyId && current === legacyId) {
    await kv.set(claimKey, owner);
    return true;
  }
  return false;
}

async function checkPurchase(baseUrl, apiKey, input) {
  if (input.startsWith('pay_') || input.startsWith('sub_')) {
    const isSub = input.startsWith('sub_');
    const res = await dodoFetch(baseUrl, `${isSub ? '/subscriptions' : '/payments'}/${encodeURIComponent(input)}`, apiKey);
    if (res.status === 404) return fail(404, 'Order not found.');
    if (!res.ok || !res.data) return fail(502, 'Unable to verify payment with Dodo Payments.');
    if (res.data.refund_status === 'full') return fail(400, 'This order has been refunded.');
    const paid = isSub ? HONOURED_SUBSCRIPTION_STATUSES.has(res.data.status) : PAID_PAYMENT_STATUSES.has(res.data.status);
    if (!paid) return fail(400, 'This order is not paid.');
    if (!isForThisProduct(res.data)) return fail(400, 'This order is not for Mac Slice Pro.');
    return { claimKey: input };
  }

  const res = await dodoFetch(baseUrl, '/licenses/validate', apiKey, {
    method: 'POST',
    body: JSON.stringify({ license_key: input })
  });
  if (res.ok && res.data?.valid === true) return { claimKey: `lic:${input}` };
  return fail(400, 'Invalid Order ID or License Key.');
}

// An email is not a secret, so it only re-activates a Mac that already owns the purchase.
async function findOwnedPurchase(baseUrl, apiKey, email, hardwareId, legacyId) {
  for (const customer of await findCustomersByEmail(baseUrl, apiKey, email)) {
    for (const id of await findValidLicenseIdsForCustomer(baseUrl, apiKey, customer.customer_id)) {
      const owner = await kv.get(id);
      if (owner && (owner === `hw:${hardwareId}` || owner === legacyId)) return { claimKey: id };
    }
  }
  return fail(403, 'To activate this Mac, enter the Order ID (pay_...) or License Key from your receipt.');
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

  if (!(await bindToMac(purchase.claimKey, hardwareId, legacyId))) {
    return fail(403, 'This purchase is already active on another Mac. Contact support to move it.');
  }
  const license = signLicense(signingKey, hardwareId, purchase.claimKey.replace(/^lic:/, ''));
  return { statusCode: 200, body: { success: true, license } };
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
