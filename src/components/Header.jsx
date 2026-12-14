import { useEffect, useMemo, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import {
  ShoppingCart, Heart, User, Menu, Phone, LayoutDashboard, Truck, ShieldCheck, Smartphone,
  Pause, Play, Megaphone, Flame, Sparkles, GitCompareArrows, HelpCircle, MessageCircle, ChevronRight,
} from 'lucide-react';
import { useCart, useUI } from '../store';
import { useAuth, useWishlistIds } from '../context/AuthContext';
import { useStore } from '../context/StoreContext';
import { formatPhone } from '../lib/ghana';
import { BRAND } from '../lib/constants';
import SearchBox from './SearchBox';
import CategoryIcon from './CategoryIcon';
import { cx, Drawer } from './ui';

export function Logo({ className = 'h-10', slogan = true, dark = false }) {
  return (
    <Link to="/" className="flex shrink-0 items-center gap-2.5" aria-label={`${BRAND.name} home`}>
      <img src={BRAND.logo} alt={BRAND.name} width="136" height="100" className={cx('w-auto', className, dark && 'rounded-xl bg-white p-1')} />
      {slogan && (
        <span className={cx('hidden border-l pl-2.5 text-[10px] font-bold uppercase leading-tight tracking-[.18em] xl:block', dark ? 'border-white/20 text-slate-300' : 'border-slate-200 text-navy-700')}>
          Where tech<br />meets trust
        </span>
      )}
    </Link>
  );
}

function CountBadge({ n }) {
  if (!n) return null;
  return (
    <span key={n} className="absolute -right-1 -top-1 flex h-5 min-w-5 animate-pop-in items-center justify-center rounded-full bg-brand-500 px-1 text-[11px] font-bold text-white ring-2 ring-white">
      {n > 99 ? '99+' : n}
    </span>
  );
}

/** Announcement messages: the admin writes one per line (or separates them with “|”). */
export const splitAnnouncements = (text = '') =>
  String(text).split(/\n|\|/).map((s) => s.trim()).filter(Boolean);

/**
 * Continuously scrolling announcement strip. However much text the admin writes,
 * shoppers can read all of it as it scrolls past. Hover, keyboard focus or the pause
 * button stops it; prefers-reduced-motion turns it into a swipeable static strip.
 */
export function AnnouncementBar({ text, phone }) {
  const items = useMemo(() => splitAnnouncements(text), [text]);
  const [paused, setPaused] = useState(false);
  if (!items.length) return null;
  const chars = items.join('   ').length;
  // ~ 70px of travel per second regardless of how long the message is.
  const duration = Math.max(18, Math.round(chars * 0.22));
  const Group = ({ hidden }) => (
    <ul className="flex shrink-0 items-center" aria-hidden={hidden || undefined}>
      {items.map((m, i) => (
        <li key={i} className="flex items-center whitespace-nowrap px-6">
          <span className="mr-6 h-1.5 w-1.5 rounded-full bg-brand-400" aria-hidden="true" />
          {m}
        </li>
      ))}
    </ul>
  );
  return (
    <div className="no-print bg-navy-950 text-white">
      <div className="container-x flex h-9 items-center gap-3 text-xs sm:text-[13px]">
        <Megaphone className="h-4 w-4 shrink-0 text-brand-400" aria-hidden="true" />
        <div
          className="marquee relative min-w-0 flex-1 overflow-hidden font-medium"
          data-paused={paused}
          role="marquee"
          aria-label="Store announcements"
          tabIndex={0}
          style={{ '--marquee-duration': `${duration}s` }}
        >
          <div className="marquee-track">
            <Group />
            <Group hidden />
          </div>
        </div>
        <button
          type="button"
          onClick={() => setPaused((v) => !v)}
          className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-slate-300 hover:bg-white/10 hover:text-white"
          aria-label={paused ? 'Play announcements' : 'Pause announcements'}
          aria-pressed={paused}
        >
          {paused ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
        </button>
        <div className="hidden shrink-0 items-center gap-5 border-l border-white/15 pl-4 md:flex">
          <a href={`tel:${phone}`} className="flex items-center gap-1.5 hover:text-brand-300"><Phone className="h-3.5 w-3.5" /> {formatPhone(phone)}</a>
          <Link to="/track" className="flex items-center gap-1.5 hover:text-brand-300"><Truck className="h-3.5 w-3.5" /> Track order</Link>
        </div>
      </div>
    </div>
  );
}

const DrawerLink = ({ to, icon: Icon, children, tone }) => (
  <Link to={to} className={cx('flex items-center gap-3 rounded-xl px-3 py-3 font-semibold hover:bg-slate-50', tone)}>
    {Icon && <Icon className="h-5 w-5 shrink-0 text-ink-muted" />}
    <span className="flex-1">{children}</span>
    <ChevronRight className="h-4 w-4 text-slate-300" />
  </Link>
);

export default function Header() {
  const { settings, categories } = useStore();
  const { user, isStaff, profile } = useAuth();
  const count = useCart((s) => s.items.reduce((n, i) => n + i.qty, 0));
  const wish = useWishlistIds().length;
  const openCart = useUI((s) => s.openCart);
  const [menu, setMenu] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const { pathname } = useLocation();

  useEffect(() => {
    const h = () => setScrolled(window.scrollY > 8);
    window.addEventListener('scroll', h, { passive: true });
    return () => window.removeEventListener('scroll', h);
  }, []);
  useEffect(() => { setMenu(false); }, [pathname]);

  const visibleCats = categories.filter((c) => !c.hidden);
  const navCats = visibleCats.slice(0, 6);
  const firstName = (profile?.name || '').split(' ')[0];

  return (
    <>
      <AnnouncementBar text={settings.announcement} phone={settings.phone} />
      <header className={cx('no-print sticky top-0 z-40 bg-white/95 backdrop-blur-md transition-shadow', scrolled ? 'shadow-card' : 'border-b border-slate-100')}>
        <div className="container-x flex h-16 items-center gap-2 sm:gap-3 lg:h-[76px] lg:gap-8">
          <button className="btn-ghost -ml-2 p-2 lg:hidden" onClick={() => setMenu(true)} aria-label="Open menu"><Menu className="h-6 w-6" /></button>
          <Logo className="h-11 lg:h-14" />
          <SearchBox className="hidden max-w-2xl flex-1 lg:block" />
          <div className="ml-auto flex items-center gap-0.5 sm:gap-1.5">
            {isStaff && (
              <Link to="/admin" className="btn-outline hidden px-3 lg:inline-flex"><LayoutDashboard className="h-4 w-4" /> Admin</Link>
            )}
            <Link to={user ? '/account' : '/login'} className="btn-ghost hidden gap-2 p-2 lg:inline-flex">
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-navy-50 text-navy-700">
                {user ? <span className="text-sm font-bold">{(firstName || 'A')[0].toUpperCase()}</span> : <User className="h-5 w-5" />}
              </span>
              <span className="text-left text-xs leading-tight">
                <span className="block text-ink-muted">{user ? 'Akwaaba,' : 'Sign in'}</span>
                <span className="block font-bold text-ink">{user ? firstName || 'Account' : 'Account'}</span>
              </span>
            </Link>
            <Link to="/wishlist" className="btn-ghost relative p-2" aria-label={`Wishlist${wish ? `, ${wish} items` : ''}`}>
              <Heart className="h-6 w-6" /><CountBadge n={wish} />
            </Link>
            <button onClick={openCart} className="btn-ghost relative p-2" aria-label={`Cart${count ? `, ${count} items` : ''}`}>
              <ShoppingCart className="h-6 w-6" /><CountBadge n={count} />
            </button>
          </div>
        </div>
        {/* Search is always visible on mobile: it is the main way shoppers find things. */}
        <div className="container-x pb-3 lg:hidden"><SearchBox /></div>
        <nav className="hidden border-t border-slate-100 lg:block" aria-label="Categories">
          <div className="container-x flex h-12 items-center gap-1 text-sm font-semibold">
            <NavLink to="/shop" end className={({ isActive }) => cx('rounded-lg px-3 py-2 hover:bg-slate-100', isActive && 'bg-navy-50 text-navy-700')}>All products</NavLink>
            {navCats.map((c) => (
              <NavLink key={c.id} to={`/category/${c.slug}`} className={({ isActive }) => cx('rounded-lg px-3 py-2 hover:bg-slate-100', isActive && 'bg-navy-50 text-navy-700')}>{c.name}</NavLink>
            ))}
            <NavLink to="/deals" className="flex items-center gap-1 rounded-lg px-3 py-2 text-brand-600 hover:bg-brand-50"><Flame className="h-4 w-4" /> Deals</NavLink>
            <NavLink to="/finder" className="flex items-center gap-1 rounded-lg px-3 py-2 hover:bg-slate-100"><Sparkles className="h-4 w-4 text-navy-500" /> Laptop finder</NavLink>
            <div className="ml-auto flex items-center gap-4 text-xs font-medium text-ink-muted">
              <span className="flex items-center gap-1.5"><ShieldCheck className="h-4 w-4 text-emerald-600" /> Genuine & warrantied</span>
              <span className="flex items-center gap-1.5"><Smartphone className="h-4 w-4 text-brand-500" /> Pay with MoMo</span>
            </div>
          </div>
        </nav>
      </header>

      <Drawer open={menu} onClose={() => setMenu(false)} title={<Logo className="h-10" slogan={false} />} side="left" width="max-w-xs">
        <div className="p-3">
          {user ? (
            <Link to="/account" className="mb-3 flex items-center gap-3 rounded-2xl bg-gradient-to-br from-navy-700 to-navy-900 p-4 text-white">
              <span className="flex h-11 w-11 items-center justify-center rounded-full bg-brand-500 text-lg font-bold">{(profile?.name || user.email || '?')[0].toUpperCase()}</span>
              <span><span className="block text-sm font-bold">Akwaaba, {firstName || 'friend'}</span><span className="text-xs text-slate-300">Orders, addresses & profile</span></span>
            </Link>
          ) : (
            <div className="mb-3 rounded-2xl bg-navy-50 p-4">
              <p className="text-sm font-bold text-navy-900">Akwaaba! 👋</p>
              <p className="mt-0.5 text-xs text-navy-800/80">Sign in to track orders and save your address.</p>
              <div className="mt-3 grid grid-cols-2 gap-2">
                <Link to="/login" className="btn-navy">Sign in</Link>
                <Link to="/register" className="btn-outline">Register</Link>
              </div>
            </div>
          )}
          {isStaff && <Link to="/admin" className="btn-outline mb-3 w-full"><LayoutDashboard className="h-4 w-4" /> Admin dashboard</Link>}
          <p className="px-3 pb-1 pt-2 text-xs font-bold uppercase tracking-wider text-ink-muted">Shop</p>
          <div className="grid grid-cols-3 gap-2 px-1 pb-2">
            {visibleCats.slice(0, 9).map((c) => (
              <Link key={c.id} to={`/category/${c.slug}`} className="flex flex-col items-center gap-1.5 rounded-xl bg-slate-50 p-2 text-center text-[11px] font-semibold leading-tight hover:bg-navy-50">
                <CategoryIcon slug={c.slug} className="h-6 w-6 text-navy-600" />{c.name}
              </Link>
            ))}
          </div>
          <DrawerLink to="/shop">All products</DrawerLink>
          <DrawerLink to="/deals" icon={Flame} tone="text-brand-600">Hot deals</DrawerLink>
          <DrawerLink to="/finder" icon={Sparkles}>Laptop finder</DrawerLink>
          <DrawerLink to="/compare" icon={GitCompareArrows}>Compare laptops</DrawerLink>
          <p className="px-3 pb-1 pt-4 text-xs font-bold uppercase tracking-wider text-ink-muted">Help</p>
          <DrawerLink to="/track" icon={Truck}>Track my order</DrawerLink>
          <DrawerLink to="/help" icon={HelpCircle}>Help & FAQs</DrawerLink>
          <DrawerLink to="/contact" icon={MessageCircle}>Contact us</DrawerLink>
          <a href={`tel:${settings.phone}`} className="mt-3 flex items-center gap-3 rounded-xl bg-slate-50 px-3 py-3 text-sm font-semibold">
            <Phone className="h-5 w-5 text-navy-600" /> Call {formatPhone(settings.phone)}
          </a>
        </div>
      </Drawer>
    </>
  );
}
