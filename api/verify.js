import { createClient } from '@vercel/kv';

const kvUrl = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
const kvToken = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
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

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const rawTxn = Array.isArray(req.query.txn) ? req.query.txn[0] : req.query.txn;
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
    if (input.startsWith('pay_')) {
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
