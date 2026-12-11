/* Password gate (same as the add-ons flow). Every request goes through this Worker first: without a valid session cookie the visitor
   only ever receives the password screen; the prototype (dist/, the ASSETS binding) is served after the password is
   checked here, on the server. The password is the GATE_PASSWORD secret: it is not in the code or the repository.
   Without that secret the link is open (search engines still blocked); setting it turns the gate on.
   The cookie is signed with a key derived from the password, so changing the password signs everyone out. */
import GATE_HTML from './gate.html';

const COOKIE = 'xy_gate';
const DAYS = 7; // how long a device stays unlocked
const enc = new TextEncoder();
const hex = buf => [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');

async function sign(text, password) {
  const key = await crypto.subtle.importKey('raw', enc.encode('service-menu-prototype gate v1:' + password), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return hex(await crypto.subtle.sign('HMAC', key, enc.encode(text)));
}
/** Compares without leaking where two strings differ: both are hashed first, then every byte is compared. */
async function same(a, b) {
  const [x, y] = await Promise.all([a, b].map(v => crypto.subtle.digest('SHA-256', enc.encode(v))));
  const p = new Uint8Array(x), q = new Uint8Array(y); let diff = 0;
  for (let i = 0; i < p.length; i++) diff |= p[i] ^ q[i];
  return diff === 0;
}
async function unlocked(request, password) {
  const m = (request.headers.get('cookie') || '').match(new RegExp('(?:^|;\\s*)' + COOKIE + '=(\\d+)\\.([0-9a-f]{64})(?:;|$)'));
  if (!m || Number(m[1]) < Date.now()) return false;
  return same(m[2], await sign(m[1], password));
}
function gate(status, error) {
  const html = GATE_HTML.replace('<!-- @error -->', error ? '<p class="error" id="error" role="alert">' + error + '</p>' : '').replace('data-invalid', error ? 'aria-invalid="true" aria-describedby="error"' : '');
  return new Response(html, { status, headers: {
    'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', 'x-robots-tag': 'noindex, nofollow', 'x-content-type-options': 'nosniff',
    'x-frame-options': 'DENY', 'referrer-policy': 'same-origin', /* not no-referrer: that makes the browser post the form with "Origin: null" */ 'content-security-policy': "default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'" } });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url), password = env.GATE_PASSWORD;
    if (url.pathname === '/robots.txt') return env.ASSETS.fetch(request);
    if (!password) { // no GATE_PASSWORD secret: the link is open (still not indexed). Set the secret to turn the gate on.
      const res = await env.ASSETS.fetch(request); const out = new Response(res.body, res);
      out.headers.set('x-robots-tag', 'noindex, nofollow'); out.headers.set('cache-control', 'no-cache');
      return out;
    }

    if (request.method === 'POST' && url.pathname === '/unlock') {
      const origin = request.headers.get('origin');
      if (origin && origin !== url.origin) return gate(403);
      let given = '';
      try { given = String((await request.formData()).get('password') || ''); } catch (e) { /* not a form post */ }
      if (given.length > 200 || !(await same(given, password))) {
        await new Promise(r => setTimeout(r, 600)); // slows down guessing
        return gate(401, 'Incorrect password. Please try again.');
      }
      const exp = String(Date.now() + DAYS * 864e5);
      return new Response(null, { status: 303, headers: {
        location: '/', 'cache-control': 'no-store',
        'set-cookie': `${COOKIE}=${exp}.${await sign(exp, password)}; Path=/; Max-Age=${DAYS * 86400}; HttpOnly; Secure; SameSite=Lax` } });
    }

    if (!(await unlocked(request, password))) return gate(401);
    if (url.pathname === '/unlock') return Response.redirect(url.origin + '/', 303);
    const res = await env.ASSETS.fetch(request);
    const out = new Response(res.body, res);
    out.headers.set('cache-control', 'private, no-store'); // the prototype must not be kept by shared caches or shown after the session ends
    return out;
  }
};
