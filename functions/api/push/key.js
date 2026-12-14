import { json } from '../../../server/http.js';

// GET /api/push/key: the public VAPID key browsers need to subscribe.
export const onRequestGet = ({ env }) =>
  json({ publicKey: env.VAPID_PUBLIC_KEY || null }, 200, { 'cache-control': 'public, max-age=3600' });
