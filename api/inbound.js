// Forwards mail sent to support@macslice.online (or any address on the domain) to a private
// inbox. Resend receives the mail and calls this webhook; the forward keeps the body and
// attachments and sets Reply-To to the customer, so hitting Reply answers them directly.
//
// Env: RESEND_API_KEY, RESEND_WEBHOOK_SECRET, SUPPORT_FORWARD_TO (the private inbox).
import { Resend } from 'resend';
import PostalMime from 'postal-mime';

export const config = { api: { bodyParser: false } };

const FROM = 'Mac Slice Support <support@macslice.online>';

async function readRaw(req) {
  const chunks = [];
  for await (const chunk of req) chunks.push(typeof chunk === 'string' ? Buffer.from(chunk) : chunk);
  return Buffer.concat(chunks).toString('utf8');
}

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  const { RESEND_API_KEY, RESEND_WEBHOOK_SECRET, SUPPORT_FORWARD_TO } = process.env;
  if (!RESEND_API_KEY || !RESEND_WEBHOOK_SECRET || !SUPPORT_FORWARD_TO) {
    return res.status(500).json({ error: 'Not configured' });
  }
  const resend = new Resend(RESEND_API_KEY);

  // Only Resend can call this: the signature covers the exact raw body.
  let event;
  try {
    const payload = await readRaw(req);
    event = resend.webhooks.verify({
      payload,
      headers: {
        id: req.headers['svix-id'] || req.headers['webhook-id'],
        timestamp: req.headers['svix-timestamp'] || req.headers['webhook-timestamp'],
        signature: req.headers['svix-signature'] || req.headers['webhook-signature'],
      },
      webhookSecret: RESEND_WEBHOOK_SECRET,
    });
  } catch {
    return res.status(401).json({ error: 'Invalid signature' });
  }

  if (event?.type !== 'email.received') return res.status(200).json({ ignored: true });
  const emailId = event.data?.email_id;
  if (!emailId) return res.status(400).json({ error: 'No email id' });

  const { data: email, error } = await resend.emails.receiving.get(emailId);
  if (error) return res.status(502).json({ error: error.message });

  // Never forward our own forwards back to ourselves.
  const sender = String(email.from || '');
  if (/@macslice\.online>?$/i.test(sender.trim()) || sender.toLowerCase().includes(SUPPORT_FORWARD_TO.toLowerCase())) {
    return res.status(200).json({ ignored: 'loop' });
  }

  let parsed = { text: email.text, html: email.html, attachments: [] };
  if (email.raw?.download_url) {
    const raw = await fetch(email.raw.download_url);
    if (raw.ok) parsed = await PostalMime.parse(await raw.arrayBuffer(), { attachmentEncoding: 'base64' });
  }

  const to = Array.isArray(email.to) ? email.to.join(', ') : email.to;
  const note = `From ${sender} to ${to}. Reply to answer them directly.`;
  const { error: sendError } = await resend.emails.send(
    {
      from: FROM,
      to: SUPPORT_FORWARD_TO,
      replyTo: sender,
      subject: `[Support] ${email.subject || '(no subject)'}`,
      text: `${note}\n\n${parsed.text || ''}`,
      html: parsed.html
        ? `<p style="font:13px -apple-system,sans-serif;color:#666">${note.replace(/</g, '&lt;')}</p><hr>${parsed.html}`
        : undefined,
      attachments: (parsed.attachments || []).map((a) => ({
        filename: a.filename || 'attachment',
        content: a.content,
        contentType: a.mimeType,
      })),
    },
    { idempotencyKey: `inbound-${emailId}` },
  );
  if (sendError) return res.status(502).json({ error: sendError.message });
  return res.status(200).json({ forwarded: true });
}
