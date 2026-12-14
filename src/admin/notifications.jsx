import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { collection, query, where, orderBy, limit, onSnapshot } from 'firebase/firestore';
import { Bell, BellRing, ShoppingBag, Star, PackageX, BellPlus, CreditCard, CheckCheck, Volume2, VolumeX, Smartphone, X } from 'lucide-react';
import { db } from '../lib/firebase';
import { useAuth } from '../context/AuthContext';
import { useStore } from '../context/StoreContext';
import { money, timeAgo, toDate } from '../lib/format';
import { toast } from '../store';
import {
  pushSupported, notificationPermission, enablePush, disablePush, currentPushSubscription,
  sendTestPush, showLocalNotification, registerServiceWorker,
} from '../lib/push';
import { cx, Drawer, Spinner } from '../components/ui';

/*
 * Admin notification centre.
 *  - Live counts (Firestore listeners) drive the red badges in the sidebar and top bar.
 *  - A feed of recent events (orders, payments, reviews, restock requests, low stock),
 *    with unread tracking per staff member on this device.
 *  - New events while the panel is open: toast + chime, and a system notification
 *    when the tab is in the background.
 *  - Web Push (lib/push.js + functions/api/push) reaches staff even when the admin
 *    panel is closed.
 */

const Ctx = createContext(null);
export const useAdminNotifications = () => useContext(Ctx) || { counts: {}, unread: 0, items: [] };

const ms = (v) => toDate(v)?.getTime() || 0;

const chime = () => {
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    const ctx = new AC();
    [880, 1320].forEach((f, i) => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = 'sine';
      o.frequency.value = f;
      const t = ctx.currentTime + i * 0.16;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.25, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.35);
      o.connect(g).connect(ctx.destination);
      o.start(t);
      o.stop(t + 0.4);
    });
    setTimeout(() => ctx.close(), 1000);
  } catch { /* audio blocked until the user interacts: fine */ }
};

const TYPES = {
  order: { icon: ShoppingBag, tone: 'bg-brand-50 text-brand-600' },
  payment: { icon: CreditCard, tone: 'bg-emerald-50 text-emerald-600' },
  review: { icon: Star, tone: 'bg-amber-50 text-amber-600' },
  restock: { icon: BellPlus, tone: 'bg-sky-50 text-sky-600' },
  stock: { icon: PackageX, tone: 'bg-rose-50 text-rose-600' },
};

export function NotificationsProvider({ children }) {
  const { user, can } = useAuth();
  const { settings } = useStore();
  const uid = user?.uid;
  const canOrders = can('orders');
  const canMarketing = can('marketing');
  const canProducts = can('products');
  const seenKey = `jat-admin-seen-${uid}`;
  const prefKey = `jat-admin-sound-${uid}`;

  const [orders, setOrders] = useState([]);
  const [pendingOrders, setPendingOrders] = useState(0);
  const [reviews, setReviews] = useState([]);
  const [restock, setRestock] = useState([]);
  const [lowStock, setLowStock] = useState([]);
  const [lastSeen, setLastSeen] = useState(() => Number(localStorage.getItem(seenKey)) || Date.now() - 3 * 86400000);
  const [sound, setSoundState] = useState(() => localStorage.getItem(prefKey) !== 'off');
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();
  const startedAt = useRef(Date.now());
  const announced = useRef(new Set());

  useEffect(() => { registerServiceWorker(); }, []);

  // ---- live listeners, each only if the staff member has that permission
  useEffect(() => {
    if (!canOrders) return undefined;
    const a = onSnapshot(query(collection(db, 'orders'), orderBy('createdAt', 'desc'), limit(40)), (s) => setOrders(s.docs.map((d) => ({ id: d.id, ...d.data() }))), () => {});
    const b = onSnapshot(query(collection(db, 'orders'), where('status', '==', 'pending')), (s) => setPendingOrders(s.size), () => {});
    return () => { a(); b(); };
  }, [canOrders]);

  useEffect(() => {
    if (!canMarketing) return undefined;
    return onSnapshot(query(collection(db, 'reviews'), where('status', '==', 'pending')), (s) => setReviews(s.docs.map((d) => ({ id: d.id, ...d.data() }))), () => {});
  }, [canMarketing]);

  const threshold = Number(settings.lowStockThreshold) || 3;
  useEffect(() => {
    if (!canProducts) return undefined;
    const a = onSnapshot(collection(db, 'restockAlerts'), (s) => setRestock(s.docs.map((d) => ({ id: d.id, ...d.data() }))), () => {});
    const b = onSnapshot(query(collection(db, 'products'), where('stock', '<=', threshold)), (s) => setLowStock(s.docs.map((d) => ({ id: d.id, ...d.data() })).filter((p) => p.active)), () => {});
    return () => { a(); b(); };
  }, [canProducts, threshold]);

  // ---- feed
  const items = useMemo(() => {
    const out = [];
    orders.forEach((o) => {
      out.push({
        id: `order-${o.id}`, type: 'order', at: ms(o.createdAt) || Date.now(), link: `/admin/orders/${o.id}`,
        title: `New order ${o.id}`,
        body: `${o.customer?.name || 'Customer'} · ${money(o.total)} · ${o.delivery?.method === 'pickup' ? 'Pickup' : o.delivery?.region || ''}`,
        done: o.status !== 'pending',
      });
      const p = o.payment || {};
      if ((p.method === 'paystack' && p.status === 'paid') || (p.customerReference && p.status !== 'paid')) {
        out.push({
          id: `payment-${o.id}-${p.reference || p.customerReference}`, type: 'payment', at: ms(p.paidAt || p.referenceAt || o.updatedAt), link: `/admin/orders/${o.id}`,
          title: p.status === 'paid' ? `Payment received · ${o.id}` : `MoMo reference submitted · ${o.id}`,
          body: `${money(o.total)} · ${p.status === 'paid' ? 'Verify in Paystack before dispatch' : `Ref ${p.customerReference}`}`,
        });
      }
    });
    reviews.forEach((r) => out.push({
      id: `review-${r.id}`, type: 'review', at: ms(r.createdAt), link: '/admin/reviews',
      title: `New ${r.rating}★ review to approve`, body: `${r.name || 'Customer'} on ${r.productName || 'a product'}`,
    }));
    restock.forEach((r) => out.push({
      id: `restock-${r.id}`, type: 'restock', at: ms(r.createdAt), link: '/admin/inventory',
      title: 'Customer wants an item restocked', body: `Contact: ${r.contact}`,
    }));
    lowStock.forEach((p) => out.push({
      id: `stock-${p.id}-${p.stock}`, type: 'stock', at: ms(p.updatedAt), link: `/admin/products/${p.id}`,
      title: p.stock <= 0 ? `Out of stock: ${p.name}` : `Low stock: ${p.name}`, body: p.stock <= 0 ? 'Hidden from buyers until restocked' : `Only ${p.stock} left`,
    }));
    return out.sort((a, b) => b.at - a.at).slice(0, 60);
  }, [orders, reviews, restock, lowStock]);

  const unreadItems = items.filter((i) => i.at > lastSeen);
  const unread = unreadItems.length;

  // ---- announce brand-new events (arrived after this page opened)
  useEffect(() => {
    const fresh = items.filter((i) => i.at > startedAt.current - 5000 && !announced.current.has(i.id) && ['order', 'payment', 'review', 'restock'].includes(i.type));
    items.forEach((i) => announced.current.add(i.id));
    if (!fresh.length) return;
    const top = fresh[0];
    if (sound) chime();
    toast(top.title, 'info', { label: 'Open', onClick: () => navigate(top.link) });
    // Background tab: raise a system notification (Web Push covers a closed tab).
    if (document.visibilityState === 'hidden') showLocalNotification({ title: top.title, body: top.body, url: top.link, tag: top.id });
  }, [items, sound, navigate]);

  // ---- counts for badges + tab title + installed-app icon badge
  const counts = useMemo(() => ({
    orders: pendingOrders,
    reviews: reviews.length,
    inventory: restock.length + lowStock.length,
  }), [pendingOrders, reviews.length, restock.length, lowStock.length]);

  useEffect(() => {
    const base = 'Admin · Jat Gadgets';
    document.title = unread ? `(${unread}) ${base}` : base;
    if ('setAppBadge' in navigator) (unread ? navigator.setAppBadge(unread) : navigator.clearAppBadge?.())?.catch?.(() => {});
  }, [unread]);
  useEffect(() => () => { document.title = 'Jat Gadgets · Where Tech Meets Trust'; }, []);

  const markAllRead = useCallback(() => {
    const now = Date.now();
    localStorage.setItem(seenKey, String(now));
    setLastSeen(now);
  }, [seenKey]);

  const setSound = (v) => { localStorage.setItem(prefKey, v ? 'on' : 'off'); setSoundState(v); if (v) chime(); };

  const value = { counts, items, unread, lastSeen, markAllRead, sound, setSound, open, setOpen };
  return (
    <Ctx.Provider value={value}>
      {children}
      <NotificationPanel />
    </Ctx.Provider>
  );
}

/** Red count pill used on nav items and icons. */
export function CountPill({ n, className }) {
  if (!n) return null;
  return (
    <span key={n} className={cx('inline-flex h-5 min-w-5 animate-pop-in items-center justify-center rounded-full bg-rose-500 px-1.5 text-[11px] font-bold leading-none text-white', className)} aria-label={`${n} new`}>
      {n > 99 ? '99+' : n}
    </span>
  );
}

export function BellButton({ className, dark }) {
  const { unread, setOpen } = useAdminNotifications();
  return (
    <button
      onClick={() => setOpen(true)}
      className={cx('relative rounded-full p-2 transition', dark ? 'text-slate-300 hover:bg-white/10 hover:text-white' : 'text-ink-soft hover:bg-slate-100', className)}
      aria-label={unread ? `Notifications, ${unread} unread` : 'Notifications'}
    >
      {unread ? <BellRing key={unread} className="h-6 w-6 animate-ring" /> : <Bell className="h-6 w-6" />}
      {unread > 0 && <CountPill n={unread} className={cx('absolute -right-0.5 -top-0.5 ring-2', dark ? 'ring-navy-950' : 'ring-white')} />}
    </button>
  );
}

function PushSettings() {
  const [state, setState] = useState('loading'); // loading | unsupported | off | on | blocked
  const [busy, setBusy] = useState(false);

  const refresh = useCallback(async () => {
    if (!pushSupported()) return setState('unsupported');
    if (notificationPermission() === 'denied') return setState('blocked');
    const sub = await currentPushSubscription().catch(() => null);
    setState(sub && notificationPermission() === 'granted' ? 'on' : 'off');
    // Keep the server copy fresh (permissions may have changed since last time).
    if (sub && notificationPermission() === 'granted') enablePush().catch(() => {});
  }, []);
  useEffect(() => { refresh(); }, [refresh]);

  const run = async (fn, ok) => {
    setBusy(true);
    try { await fn(); if (ok) toast(ok); } catch (e) { toast(e.message, 'error'); } finally { setBusy(false); refresh(); }
  };

  return (
    <div className="rounded-2xl bg-navy-50 p-4">
      <div className="flex items-start gap-3">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-navy-700 text-white"><Smartphone className="h-5 w-5" /></span>
        <div className="min-w-0 flex-1 text-sm">
          <p className="font-bold text-navy-900">Push notifications on this device</p>
          <p className="mt-0.5 text-xs text-navy-800/80">
            {state === 'on' && 'On. New orders and payments pop up on this device, even when the admin panel is closed.'}
            {state === 'off' && 'Get an alert on this phone or computer the moment an order comes in.'}
            {state === 'blocked' && 'Blocked in your browser. Open the site settings (padlock icon), allow Notifications, then reload.'}
            {state === 'unsupported' && 'Not supported in this browser. On iPhone, tap Share → Add to Home Screen, then open the app from there.'}
            {state === 'loading' && 'Checking…'}
          </p>
        </div>
      </div>
      {(state === 'on' || state === 'off') && (
        <div className="mt-3 flex flex-wrap gap-2">
          {state === 'off' ? (
            <button disabled={busy} onClick={() => run(async () => { await enablePush(); await sendTestPush().catch(() => {}); }, 'Push notifications turned on')} className="btn-navy btn-sm">
              {busy ? <Spinner className="h-4 w-4" /> : <BellRing className="h-4 w-4" />} Turn on
            </button>
          ) : (
            <>
              <button disabled={busy} onClick={() => run(sendTestPush, 'Test sent. It should appear in a few seconds.')} className="btn-outline btn-sm">Send test</button>
              <button disabled={busy} onClick={() => run(disablePush, 'Push notifications turned off')} className="btn-ghost btn-sm text-rose-600">Turn off</button>
            </>
          )}
        </div>
      )}
    </div>
  );
}

function NotificationPanel() {
  const { items, open, setOpen, lastSeen, markAllRead, unread, sound, setSound } = useAdminNotifications();
  const [filter, setFilter] = useState('all');
  const close = useCallback(() => { setOpen(false); markAllRead(); }, [setOpen, markAllRead]);
  const list = filter === 'unread' ? items.filter((i) => i.at > lastSeen) : items;

  return (
    <Drawer open={open} onClose={close} title={<span className="flex items-center gap-2"><Bell className="h-5 w-5" /> Notifications {unread > 0 && <CountPill n={unread} />}</span>}>
      <div className="space-y-4 p-4">
        <PushSettings />
        <div className="flex items-center justify-between gap-2">
          <div className="flex rounded-lg bg-slate-100 p-0.5 text-xs font-semibold">
            {[['all', 'All'], ['unread', `Unread (${unread})`]].map(([k, l]) => (
              <button key={k} onClick={() => setFilter(k)} className={cx('rounded-md px-2.5 py-1', filter === k ? 'bg-white shadow-sm' : 'text-ink-muted')}>{l}</button>
            ))}
          </div>
          <div className="flex items-center gap-1">
            <button onClick={() => setSound(!sound)} className="btn-ghost btn-sm" aria-pressed={sound} aria-label={sound ? 'Mute alert sound' : 'Turn on alert sound'}>
              {sound ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
            </button>
            <button onClick={markAllRead} disabled={!unread} className="btn-ghost btn-sm"><CheckCheck className="h-4 w-4" /> Mark all read</button>
          </div>
        </div>
        {list.length === 0 ? (
          <div className="py-12 text-center text-sm text-ink-muted">
            <Bell className="mx-auto mb-2 h-8 w-8 text-slate-300" />
            {filter === 'unread' ? "You're all caught up 🎉" : 'No notifications yet'}
          </div>
        ) : (
          <ul className="-mx-2 space-y-1">
            {list.map((n) => {
              const t = TYPES[n.type] || TYPES.order;
              const Icon = t.icon;
              const isNew = n.at > lastSeen;
              return (
                <li key={n.id}>
                  <Link to={n.link} onClick={close} className={cx('flex gap-3 rounded-xl px-2 py-2.5 transition hover:bg-slate-50', isNew && 'bg-brand-50/60')}>
                    <span className={cx('flex h-10 w-10 shrink-0 items-center justify-center rounded-xl', t.tone)}><Icon className="h-5 w-5" /></span>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-start justify-between gap-2">
                        <span className={cx('text-sm leading-snug', isNew ? 'font-bold' : 'font-semibold')}>{n.title}</span>
                        {isNew && <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-brand-500" aria-label="Unread" />}
                      </span>
                      <span className="block truncate text-xs text-ink-muted">{n.body}</span>
                      <span className="mt-0.5 block text-[11px] text-ink-muted">{n.at ? timeAgo(new Date(n.at)) : ''}{n.done && n.type === 'order' ? ' · handled' : ''}</span>
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </Drawer>
  );
}

/** Thin banner prompting staff to switch on push once, dismissible. */
export function PushNudge() {
  const { user } = useAuth();
  const key = `jat-push-nudge-${user?.uid}`;
  const [hidden, setHidden] = useState(() => localStorage.getItem(key) === '1');
  const [show, setShow] = useState(false);
  const { setOpen } = useAdminNotifications();
  useEffect(() => {
    let alive = true;
    (async () => {
      if (!pushSupported() || notificationPermission() === 'denied') return;
      const sub = await currentPushSubscription().catch(() => null);
      if (alive) setShow(!sub || notificationPermission() !== 'granted');
    })();
    return () => { alive = false; };
  }, []);
  if (hidden || !show) return null;
  return (
    <div className="mb-4 flex items-center gap-3 rounded-2xl bg-gradient-to-r from-navy-700 to-navy-900 p-3 pl-4 text-white shadow-card">
      <BellRing className="h-5 w-5 shrink-0 text-brand-300" />
      <p className="min-w-0 flex-1 text-sm"><b>Never miss an order.</b> <span className="text-slate-300">Turn on push notifications for this device.</span></p>
      <button onClick={() => setOpen(true)} className="btn-primary btn-sm">Turn on</button>
      <button onClick={() => { localStorage.setItem(key, '1'); setHidden(true); }} className="rounded-full p-1.5 text-slate-300 hover:bg-white/10" aria-label="Dismiss"><X className="h-4 w-4" /></button>
    </div>
  );
}
