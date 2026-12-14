import { sendPush } from './webpush.js';
import { sha256 } from './http.js';

// Subscriptions live in Workers KV under sub:<sha256(endpoint)>.

export const vapidFrom = (env) => {
  if (!env.VAPID_PUBLIC_KEY || !env.VAPID_PRIVATE_JWK) throw Object.assign(new Error('Push is not configured'), { status: 503 });
  return { publicKey: env.VAPID_PUBLIC_KEY, privateJwk: JSON.parse(env.VAPID_PRIVATE_JWK), subject: env.VAPID_SUBJECT || 'https://jatgadgets.pages.dev' };
};

export const subKey = async (endpoint) => `sub:${await sha256(endpoint)}`;

export async function listSubs(kv) {
  const out = [];
  let cursor;
  do {
    const page = await kv.list({ prefix: 'sub:', cursor });
    for (const k of page.keys) {
      const v = await kv.get(k.name, 'json');
      if (v) out.push({ key: k.name, ...v });
    }
    cursor = page.list_complete ? undefined : page.cursor;
  } while (cursor);
  return out;
}

/** Push to every subscription that passes `filter`; drops expired subscriptions. */
export async function broadcast(env, data, filter = () => true, opts) {
  const vapid = vapidFrom(env);
  const subs = (await listSubs(env.PUSH_KV)).filter(filter);
  const results = await Promise.allSettled(subs.map(async (s) => {
    const status = await sendPush(s.subscription, data, vapid, opts);
    if (status === 404 || status === 410) await env.PUSH_KV.delete(s.key);
    return status;
  }));
  return { sent: results.filter((r) => r.status === 'fulfilled' && r.value < 300).length, total: subs.length };
}
