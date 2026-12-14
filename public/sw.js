/* Jat Gadgets service worker: admin push notifications. */
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));

self.addEventListener('push', (event) => {
  let data = {};
  try { data = event.data ? event.data.json() : {}; } catch { data = { title: 'Jat Gadgets', body: event.data && event.data.text() }; }
  const title = data.title || 'Jat Gadgets';
  // Only same-origin paths are opened from a notification.
  const url = typeof data.url === 'string' && data.url.startsWith('/') && !data.url.startsWith('//') ? data.url : '/admin';
  event.waitUntil((async () => {
    await self.registration.showNotification(title, {
      body: data.body || '',
      tag: data.tag || undefined,
      renotify: !!data.tag,
      icon: '/icon-192.png',
      badge: '/favicon.png',
      data: { url },
      requireInteraction: data.type === 'order',
    });
    if (self.navigator && 'setAppBadge' in self.navigator && data.badge != null) {
      try { await self.navigator.setAppBadge(data.badge); } catch { /* unsupported */ }
    }
  })());
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const url = (event.notification.data && event.notification.data.url) || '/admin';
  event.waitUntil((async () => {
    const all = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const c of all) {
      if (new URL(c.url).pathname.startsWith('/admin') && 'focus' in c) {
        await c.focus();
        if ('navigate' in c) return c.navigate(url).catch(() => {});
        return undefined;
      }
    }
    return self.clients.openWindow(url);
  })());
});
