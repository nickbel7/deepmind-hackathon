/**
 * Human Touch apply gate.
 * POST { token } with a reCAPTCHA response token -> { url } (the application form) if Google confirms it.
 * The form URL lives only in the Worker's secrets (FORM_URL), never in the site or the repo.
 *
 * Secrets: RECAPTCHA_SECRET, FORM_URL   (wrangler secret put <NAME>)
 */
const ALLOWED_ORIGINS = [
  'https://humantouch.media.mit.edu',
  'https://rliu34.github.io',
  'https://nickbel7.github.io',
  'http://localhost:8123',
];

const json = (body, status, headers) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', ...headers } });

export default {
  async fetch(request, env) {
    const origin = request.headers.get('Origin') || '';
    const known = ALLOWED_ORIGINS.includes(origin);
    const cors = {
      'Access-Control-Allow-Origin': known ? origin : ALLOWED_ORIGINS[0],
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
      Vary: 'Origin',
    };

    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
    if (request.method !== 'POST' || !known) return json({ error: 'forbidden' }, 403, cors);

    let token;
    try { ({ token } = await request.json()); } catch { /* falls through to 400 */ }
    if (typeof token !== 'string' || !token || token.length > 4096) return json({ error: 'bad_request' }, 400, cors);

    const form = new URLSearchParams({ secret: env.RECAPTCHA_SECRET, response: token });
    const ip = request.headers.get('CF-Connecting-IP');
    if (ip) form.set('remoteip', ip);

    let verdict;
    try {
      const res = await fetch('https://www.google.com/recaptcha/api/siteverify', { method: 'POST', body: form });
      verdict = await res.json();
    } catch {
      return json({ error: 'verify_unavailable' }, 502, cors);
    }
    if (!verdict.success) return json({ error: 'failed' }, 400, cors);

    return json({ url: env.FORM_URL }, 200, cors);
  },
};
