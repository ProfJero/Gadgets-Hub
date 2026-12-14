import { NavLink, useLocation } from 'react-router-dom';
import { Home, LayoutGrid, Flame, ShoppingCart, User } from 'lucide-react';
import { useCart, useUI } from '../store';
import { useAuth } from '../context/AuthContext';
import { cx } from './ui';

const Tab = ({ to, end, icon: Icon, label }) => (
  <NavLink to={to} end={end} className={({ isActive }) => cx('relative flex flex-1 flex-col items-center gap-0.5 pb-1.5 pt-2 text-[11px] font-semibold transition', isActive ? 'text-navy-700' : 'text-ink-muted')}>
    {({ isActive }) => (
      <>
        <span className={cx('absolute top-0 h-[3px] w-8 rounded-b-full transition', isActive ? 'bg-brand-500' : 'bg-transparent')} />
        <span className={cx('flex h-7 w-12 items-center justify-center rounded-full transition', isActive && 'bg-navy-50')}>
          <Icon className={cx('h-[22px] w-[22px]', isActive && 'stroke-[2.4]')} />
        </span>
        {label}
      </>
    )}
  </NavLink>
);

export default function MobileNav() {
  const count = useCart((s) => s.items.reduce((n, i) => n + i.qty, 0));
  const openCart = useUI((s) => s.openCart);
  const { user } = useAuth();
  const { pathname } = useLocation();
  if (pathname.startsWith('/checkout')) return null;
  return (
    <nav aria-label="Main" className="no-print fixed inset-x-0 bottom-0 z-40 border-t border-slate-200 bg-white/95 pb-safe shadow-[0_-4px_16px_rgba(16,24,40,.06)] backdrop-blur lg:hidden">
      <div className="flex">
        <Tab to="/" end icon={Home} label="Home" />
        <Tab to="/categories" icon={LayoutGrid} label="Categories" />
        <Tab to="/deals" icon={Flame} label="Deals" />
        <button onClick={openCart} className="relative flex flex-1 flex-col items-center gap-0.5 pb-1.5 pt-2 text-[11px] font-semibold text-ink-muted" aria-label={`Cart${count ? `, ${count} items` : ''}`}>
          <span className="relative flex h-7 w-12 items-center justify-center">
            <ShoppingCart className="h-[22px] w-[22px]" />
            {count > 0 && <span key={count} className="absolute -top-1 right-1.5 flex h-4 min-w-4 animate-pop-in items-center justify-center rounded-full bg-brand-500 px-1 text-[10px] font-bold text-white ring-2 ring-white">{count}</span>}
          </span>
          Cart
        </button>
        <Tab to={user ? '/account' : '/login'} icon={User} label={user ? 'Account' : 'Sign in'} />
      </div>
    </nav>
  );
}
