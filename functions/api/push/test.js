import { json, fail, sameOrigin } from '../../../server/http.js';
import { requireStaff } from '../../../server/firebase.js';
import { broadcast } from '../../../server/subs.js';

// POST /api/push/test: sends a test notification to the caller's own devices.
export async function onRequestPost({ request, env }) {
  if (!sameOrigin(request)) return json({ error: 'Bad origin' }, 403);
  try {
    const staff = await requireStaff(request);
    const result = await broadcast(env, {
      type: 'test',
      title: '🔔 Notifications are on',
      body: `You'll be alerted here when new orders and payments come in, ${staff.name.split(' ')[0] || 'boss'}.`,
      url: '/admin',
      tag: 'test',
    }, (s) => s.uid === staff.uid);
    if (!result.total) return json({ error: 'This device is not subscribed yet' }, 404);
    return json({ ok: true, ...result });
  } catch (e) { return fail(e); }
}
