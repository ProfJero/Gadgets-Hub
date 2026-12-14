// Web Push for staff. The browser subscription is stored by a Cloudflare Pages
// Function (functions/api/push/*), which sends a push to every subscribed admin
// device when an order comes in, even if the admin panel is closed.
import { auth } from './firebase';

const API = '/api/push';

export const pushSupported = () =>
  typeof window !== 'undefined' && 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;

export const notificationPermission = () => (typeof Notification === 'undefined' ? 'unsupported' : Notification.permission);

let swPromise;
/** Registers /sw.js once (it handles push messages and notification clicks). */
export const registerServiceWorker = () => {
  if (!('serviceWorker' in navigator)) return Promise.resolve(null);
  swPromise = swPromise || navigator.serviceWorker.register('/sw.js').then(() => navigator.serviceWorker.ready).catch(() => null);
  return swPromise;
};

const b64ToBytes = (b64) => {
  const pad = '='.repeat((4 - (b64.length % 4)) % 4);
  const raw = atob((b64 + pad).replace(/-/g, '+').replace(/_/g, '/'));
  return Uint8Array.from(raw, (c) => c.charCodeAt(0));
};

const authed = async (path, init = {}) => {
  const token = await auth.currentUser?.getIdToken();
  if (!token) throw new Error('Please sign in again');
  const res = await fetch(`${API}/${path}`, {
    ...init,
    headers: { 'content-type': 'application/json', authorization: `Bearer ${token}`, ...(init.headers || {}) },
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(body.error || `Request failed (${res.status})`);
  return body;
};

export const currentPushSubscription = async () => {
  if (!pushSupported()) return null;
  const reg = await registerServiceWorker();
  return reg ? reg.pushManager.getSubscription() : null;
};

/** Ask permission, subscribe this device and register it with the server. */
export const enablePush = async () => {
  if (!pushSupported()) throw new Error('This browser does not support push notifications. On iPhone, add the site to your Home Screen first.');
  const perm = await Notification.requestPermission();
  if (perm !== 'granted') throw new Error('Notifications are blocked. Allow them in your browser settings for this site.');
  const reg = await registerServiceWorker();
  if (!reg) throw new Error('Could not start the notification service');
  const { publicKey } = await (await fetch(`${API}/key`)).json();
  if (!publicKey) throw new Error('Push is not configured on the server yet');
  let sub = await reg.pushManager.getSubscription();
  if (!sub) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64ToBytes(publicKey) });
  await authed('subscribe', { method: 'POST', body: JSON.stringify({ subscription: sub.toJSON() }) });
  return sub;
};

export const disablePush = async () => {
  const sub = await currentPushSubscription();
  if (!sub) return;
  await authed('subscribe', { method: 'DELETE', body: JSON.stringify({ endpoint: sub.endpoint }) }).catch(() => {});
  await sub.unsubscribe();
};

export const sendTestPush = () => authed('test', { method: 'POST', body: '{}' });

/**
 * Tell the server about a storefront event so it can push it to staff devices.
 * Fire-and-forget: the server re-reads the order itself, so nothing here is trusted.
 */
export const announce = (type, orderId) => {
  try {
    fetch(`${API}/notify`, {
      method: 'POST',
      keepalive: true,
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ type, id: orderId }),
    }).catch(() => {});
  } catch { /* offline or blocked: in-app notifications still cover it */ }
};

/** Show a system notification from the open admin tab (used when the tab is in the background). */
export const showLocalNotification = async ({ title, body, url, tag }) => {
  if (notificationPermission() !== 'granted') return;
  const reg = await registerServiceWorker();
  const opts = { body, tag, icon: '/icon-192.png', badge: '/favicon.png', data: { url }, renotify: true };
  if (reg?.showNotification) reg.showNotification(title, opts);
  else new Notification(title, opts); // eslint-disable-line no-new
};
