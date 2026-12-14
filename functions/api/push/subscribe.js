import { json, readJson, fail, sameOrigin } from '../../../server/http.js';
import { requireStaff } from '../../../server/firebase.js';
import { subKey } from '../../../server/subs.js';

// Only real browser push services: the server will POST to this URL later, so it
// must never be an arbitrary address.
const PUSH_HOSTS = [/^fcm\.googleapis\.com$/, /^updates\.push\.services\.mozilla\.com$/, /^[a-z0-9.-]*\.notify\.windows\.com$/, /^web\.push\.apple\.com$/, /^[a-z0-9.-]*\.push\.apple\.com$/, /^android\.googleapis\.com$/];

const validSubscription = (s) => {
  try {
    const u = new URL(s.endpoint);
    return u.protocol === 'https:' && PUSH_HOSTS.some((re) => re.test(u.hostname))
      && typeof s.keys?.p256dh === 'string' && typeof s.keys?.auth === 'string'
      && s.keys.p256dh.length < 200 && s.keys.auth.length < 64 && s.endpoint.length < 1024;
  } catch { return false; }
};

// POST /api/push/subscribe  { subscription }: register this staff device
export async function onRequestPost({ request, env }) {
  if (!sameOrigin(request)) return json({ error: 'Bad origin' }, 403);
  try {
    const staff = await requireStaff(request);
    const { subscription } = await readJson(request);
    if (!subscription || !validSubscription(subscription)) return json({ error: 'Invalid subscription' }, 400);
    const clean = { endpoint: subscription.endpoint, keys: { p256dh: subscription.keys.p256dh, auth: subscription.keys.auth } };
    await env.PUSH_KV.put(await subKey(clean.endpoint), JSON.stringify({
      subscription: clean, uid: staff.uid, perms: staff.perms, role: staff.role, at: Date.now(),
      ua: (request.headers.get('user-agent') || '').slice(0, 160),
    }), { expirationTtl: 60 * 60 * 24 * 90 }); // re-registered on every admin visit
    return json({ ok: true });
  } catch (e) { return fail(e); }
}

// DELETE /api/push/subscribe  { endpoint }: remove this device
export async function onRequestDelete({ request, env }) {
  if (!sameOrigin(request)) return json({ error: 'Bad origin' }, 403);
  try {
    const staff = await requireStaff(request);
    const { endpoint } = await readJson(request);
    if (typeof endpoint !== 'string') return json({ error: 'Missing endpoint' }, 400);
    const key = await subKey(endpoint);
    const existing = await env.PUSH_KV.get(key, 'json');
    if (existing && existing.uid !== staff.uid && staff.role !== 'superadmin') return json({ error: 'Not your device' }, 403);
    await env.PUSH_KV.delete(key);
    return json({ ok: true });
  } catch (e) { return fail(e); }
}
