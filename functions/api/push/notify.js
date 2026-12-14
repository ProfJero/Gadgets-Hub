import { json, readJson, sameOrigin } from '../../../server/http.js';
import { getDoc } from '../../../server/firebase.js';
import { broadcast } from '../../../server/subs.js';

const WINDOW_MS = 15 * 60 * 1000;
const money = (n) => `GH₵${Number(n || 0).toLocaleString('en-GH', { maximumFractionDigits: 2 })}`;
const clip = (s, n = 40) => String(s || '').replace(/\s+/g, ' ').trim().slice(0, n);

// POST /api/push/notify  { type: 'order' | 'payment', id }
// Called by the storefront after a customer places an order or submits a payment.
// Nothing in the request is trusted: the order is re-read from Firestore, must be
// recent, and each event is pushed at most once.
export async function onRequestPost({ request, env }) {
  if (!sameOrigin(request)) return json({ error: 'Bad origin' }, 403);
  let body;
  try { body = await readJson(request, 512); } catch (e) { return json({ error: e.message }, e.status || 400); }
  const { type, id } = body;
  if (!['order', 'payment'].includes(type) || typeof id !== 'string' || !/^GH-[A-Z2-9]{8}$/.test(id)) return json({ error: 'Bad request' }, 400);

  const dedupe = `notified:${type}:${id}`;
  if (await env.PUSH_KV.get(dedupe)) return json({ ok: true, duplicate: true });

  const order = await getDoc(`orders/${id}`);
  if (!order) return json({ error: 'Not found' }, 404);
  const now = Date.now();
  const created = Date.parse(order.createdAt || order._createTime);
  const updated = Date.parse(order._updateTime);

  let data;
  if (type === 'order') {
    if (!(now - created < WINDOW_MS)) return json({ ok: true, stale: true });
    const where = order.delivery?.method === 'pickup' ? 'Store pickup' : clip(order.delivery?.region, 30);
    const items = (order.items || []).reduce((n, i) => n + (Number(i.qty) || 0), 0);
    data = {
      type: 'order',
      title: `🛒 New order ${id}`,
      body: `${clip(order.customer?.name)} · ${money(order.total)} · ${items} item${items === 1 ? '' : 's'} · ${where}`,
      url: `/admin/orders/${id}`,
      tag: `order-${id}`,
    };
  } else {
    const p = order.payment || {};
    const paid = p.method === 'paystack' && p.status === 'paid';
    if (!(paid || p.customerReference) || !(now - updated < WINDOW_MS)) return json({ ok: true, stale: true });
    data = {
      type: 'payment',
      title: paid ? `💳 Payment received ${id}` : `📱 MoMo reference submitted ${id}`,
      body: `${clip(order.customer?.name)} · ${money(order.total)} · ${paid ? 'verify the reference in Paystack' : `Ref ${clip(p.customerReference, 30)}`}`,
      url: `/admin/orders/${id}`,
      tag: `payment-${id}`,
    };
  }

  await env.PUSH_KV.put(dedupe, '1', { expirationTtl: 60 * 60 * 24 * 2 });
  const result = await broadcast(env, data, (s) => s.perms?.includes('orders'), { topic: data.tag });
  return json({ ok: true, ...result });
}
