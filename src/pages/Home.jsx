import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ShieldCheck, Smartphone, Truck, BadgeCheck, ChevronLeft, ChevronRight, Sparkles, Zap, Store, MessageCircle, Wallet, PackageCheck, CheckCircle2, Flame, GitCompareArrows, Laptop, Eye, HandCoins } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { useAuth } from '../context/AuthContext';
import { useRecent } from '../store';
import { USE_CASES } from '../lib/constants';
import { PRICE_BANDS } from '../lib/search';
import { whatsappLink } from '../lib/ghana';
import { ProductRail, ProductGrid } from '../components/ProductCard';
import CategoryIcon from '../components/CategoryIcon';
import { WhatsAppIcon } from '../components/WhatsAppFab';
import { Img, Countdown, ProductCardSkeleton, cx } from '../components/ui';

function SectionHead({ title, sub, to, cta = 'See all', kicker }) {
  return (
    <div className="mb-4 flex items-end justify-between gap-4">
      <div>
        {kicker && <p className="mb-1 text-xs font-bold uppercase tracking-[.18em] text-brand-600">{kicker}</p>}
        <h2 className="section-title">{title}</h2>
        {sub && <p className="mt-1 text-sm text-ink-muted">{sub}</p>}
      </div>
      {to && <Link to={to} className="flex shrink-0 items-center gap-1 rounded-full bg-white px-3 py-1.5 text-sm font-semibold text-navy-700 ring-1 ring-slate-200 hover:ring-navy-300">{cta} <ArrowRight className="h-4 w-4" /></Link>}
    </div>
  );
}

function DefaultHero() {
  return (
    <div className="relative overflow-hidden rounded-[28px] bg-navy-900 text-white">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_85%_15%,rgba(249,145,6,.55),transparent_40%),radial-gradient(circle_at_0%_100%,rgba(36,89,184,.75),transparent_55%)]" />
      <svg className="absolute -right-20 -top-24 h-[420px] w-[420px] text-white/10" viewBox="0 0 200 200" fill="none" aria-hidden="true"><ellipse cx="100" cy="100" rx="96" ry="70" stroke="currentColor" strokeWidth="6" transform="rotate(-18 100 100)" /></svg>
      <div className="relative grid items-center gap-8 p-6 pb-8 sm:p-10 lg:grid-cols-[1.15fr_1fr] lg:p-14">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold ring-1 ring-white/20 backdrop-blur">
            <span className="kente-strip h-2.5 w-5 rounded-sm" aria-hidden="true" /> Akwaaba to Jat Gadgets
          </span>
          <h1 className="mt-4 font-display text-[40px] font-bold leading-[1.02] sm:text-5xl lg:text-[64px]">
            Genuine laptops.<br /><span className="text-brand-400">Honest prices.</span><br />Delivered to your door.
          </h1>
          <p className="mt-4 max-w-md text-[15px] text-slate-300 sm:text-lg">
            Brand new, UK-used and certified refurbished laptops with real warranty. Pay with MoMo, card or on delivery.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link to="/category/laptops" className="btn-primary btn-lg shadow-glow">Shop laptops <ArrowRight className="h-5 w-5" /></Link>
            <Link to="/finder" className="btn btn-lg bg-white/10 text-white ring-1 ring-white/25 backdrop-blur hover:bg-white/20"><Sparkles className="h-5 w-5" /> Help me choose</Link>
          </div>
          <ul className="mt-7 flex flex-wrap gap-x-5 gap-y-2 text-xs font-semibold text-slate-200 sm:text-sm">
            {['Inspect before you pay', 'Same-day delivery in Accra', 'Warranty on every laptop'].map((t) => (
              <li key={t} className="flex items-center gap-1.5"><CheckCircle2 className="h-4 w-4 text-emerald-400" />{t}</li>
            ))}
          </ul>
        </div>
        <div className="relative hidden lg:block">
          <div className="mx-auto w-[88%] rounded-[32px] bg-white p-6 shadow-2xl ring-1 ring-white/30">
            <img src="/logo.png" alt="Jat Gadgets" className="mx-auto w-full" />
          </div>
          <div className="absolute -left-2 bottom-6 flex items-center gap-2 rounded-2xl bg-white px-3 py-2 text-sm font-bold text-ink shadow-lift">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-amber-50 text-amber-600"><Smartphone className="h-4 w-4" /></span> Pay with MoMo
          </div>
          <div className="absolute -right-2 top-6 flex items-center gap-2 rounded-2xl bg-white px-3 py-2 text-sm font-bold text-ink shadow-lift">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600"><ShieldCheck className="h-4 w-4" /></span> Tested & warrantied
          </div>
        </div>
      </div>
    </div>
  );
}

function HeroCarousel({ banners }) {
  const [i, setI] = useState(0);
  const timer = useRef();
  const n = banners.length;
  useEffect(() => {
    if (n < 2) return undefined;
    timer.current = setInterval(() => setI((x) => (x + 1) % n), 6000);
    return () => clearInterval(timer.current);
  }, [n]);
  if (!n) return <DefaultHero />;
  const go = (d) => { clearInterval(timer.current); setI((x) => (x + d + n) % n); };
  return (
    <div className="relative overflow-hidden rounded-[28px] bg-navy-900">
      <div className="flex transition-transform duration-500 ease-out" style={{ transform: `translateX(-${i * 100}%)` }}>
        {banners.map((b, idx) => (
          <Link key={idx} to={b.link || '/shop'} className="relative block w-full shrink-0" aria-hidden={idx !== i} tabIndex={idx === i ? 0 : -1}>
            <Img src={b.image} alt={b.title} w={1400} h={560} eager={idx === 0} className="aspect-[16/10] w-full sm:aspect-[21/9] lg:aspect-[5/2]" />
            {(b.title || b.subtitle) && (
              <div className="absolute inset-0 flex items-end bg-gradient-to-t from-navy-950/85 via-navy-950/25 to-transparent p-5 sm:items-center sm:bg-gradient-to-r sm:p-12">
                <div className="max-w-lg text-white">
                  {b.title && <h2 className="font-display text-3xl font-bold leading-tight sm:text-5xl">{b.title}</h2>}
                  {b.subtitle && <p className="mt-2 text-sm text-slate-200 sm:text-lg">{b.subtitle}</p>}
                  {b.cta && <span className="btn-primary mt-4">{b.cta} <ArrowRight className="h-4 w-4" /></span>}
                </div>
              </div>
            )}
          </Link>
        ))}
      </div>
      {n > 1 && (
        <>
          <button onClick={() => go(-1)} className="absolute left-3 top-1/2 hidden -translate-y-1/2 rounded-full bg-white/80 p-2 shadow sm:block" aria-label="Previous slide"><ChevronLeft className="h-5 w-5" /></button>
          <button onClick={() => go(1)} className="absolute right-3 top-1/2 hidden -translate-y-1/2 rounded-full bg-white/80 p-2 shadow sm:block" aria-label="Next slide"><ChevronRight className="h-5 w-5" /></button>
          <div className="absolute bottom-3 left-1/2 flex -translate-x-1/2 gap-1.5">
            {banners.map((_, idx) => (
              <button key={idx} onClick={() => { clearInterval(timer.current); setI(idx); }} className={cx('h-1.5 rounded-full transition-all', idx === i ? 'w-6 bg-white' : 'w-1.5 bg-white/50')} aria-label={`Slide ${idx + 1}`} aria-current={idx === i} />
            ))}
          </div>
        </>
      )}
    </div>
  );
}

const TRUST = [
  { icon: ShieldCheck, title: 'Genuine & tested', text: 'Every laptop checked before dispatch', tone: 'bg-emerald-50 text-emerald-600' },
  { icon: BadgeCheck, title: 'Real warranty', text: 'Up to 1 year, honoured in-shop', tone: 'bg-navy-50 text-navy-600' },
  { icon: Smartphone, title: 'Pay with MoMo', text: 'MTN, Telecel, AT or on delivery', tone: 'bg-amber-50 text-amber-600' },
  { icon: Truck, title: 'Nationwide delivery', text: 'Same-day in Accra, all 16 regions', tone: 'bg-brand-50 text-brand-600' },
];

export default function Home() {
  const { products, categories, home, settings, loading, byId } = useStore();
  const { isStaff } = useAuth();
  const recentIds = useRecent((s) => s.ids);

  const s = useMemo(() => {
    const inStock = products.filter((p) => p.stock > 0);
    const laptops = inStock.filter((p) => p.category === 'laptops');
    const flashIds = home.flashSale?.productIds || [];
    return {
      featured: inStock.filter((p) => p.featured).slice(0, 12),
      best: [...inStock].sort((a, b) => (b.soldCount || 0) - (a.soldCount || 0)).slice(0, 12),
      newest: [...products].sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0)).slice(0, 10),
      deals: inStock.filter((p) => p.compareAtPrice > p.price).sort((a, b) => (b.compareAtPrice - b.price) / b.compareAtPrice - (a.compareAtPrice - a.price) / a.compareAtPrice).slice(0, 12),
      accessories: inStock.filter((p) => p.category !== 'laptops').slice(0, 12),
      flash: flashIds.map((id) => byId[id]).filter(Boolean),
      laptops,
    };
  }, [products, home, byId]);

  const recent = recentIds.map((id) => byId[id]).filter(Boolean);
  const flashLive = home.flashSale?.enabled && s.flash.length > 0 && (!home.flashSale.endsAt || (home.flashSale.endsAt.toDate?.() || new Date(home.flashSale.endsAt)) > new Date());
  const brands = (home.featuredBrands || []).filter(Boolean);
  const visibleCats = categories.filter((c) => !c.hidden);

  return (
    <div className="space-y-10 pb-6 pt-4 sm:space-y-14 sm:pt-6">
      <section className="container-x">
        <HeroCarousel banners={home.banners || []} />
      </section>

      <section className="container-x">
        <nav aria-label="Quick links" className="no-scrollbar -mx-4 flex gap-4 overflow-x-auto px-4 sm:mx-0 sm:grid sm:grid-cols-6 sm:px-0">
          {[
            { to: '/category/laptops', icon: Laptop, label: 'Laptops', tone: 'bg-navy-700 text-white' },
            { to: '/deals', icon: Flame, label: 'Hot deals', tone: 'bg-brand-500 text-white' },
            { to: '/finder', icon: Sparkles, label: 'Help me choose', tone: 'bg-violet-600 text-white' },
            { to: '/compare', icon: GitCompareArrows, label: 'Compare', tone: 'bg-sky-600 text-white' },
            { to: '/track', icon: Truck, label: 'Track order', tone: 'bg-emerald-600 text-white' },
            { href: whatsappLink(settings.whatsapp, 'Hello Jat Gadgets 👋'), icon: MessageCircle, label: 'WhatsApp us', tone: 'bg-[#25D366] text-white' },
          ].map(({ to, href, icon: Icon, label, tone }) => {
            const inner = (
              <>
                <span className={cx('flex h-14 w-14 items-center justify-center rounded-2xl shadow-sm transition group-hover:-translate-y-0.5 group-hover:shadow-lift sm:h-16 sm:w-16', tone)}><Icon className="h-6 w-6 sm:h-7 sm:w-7" /></span>
                <span className="text-center text-xs font-semibold leading-tight text-ink-soft sm:text-sm">{label}</span>
              </>
            );
            const cls = 'group flex w-[72px] shrink-0 flex-col items-center gap-2 sm:w-auto';
            return href
              ? <a key={label} href={href} target="_blank" rel="noreferrer" className={cls}>{inner}</a>
              : <Link key={label} to={to} className={cls}>{inner}</Link>;
          })}
        </nav>
      </section>

      <section className="container-x">
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {TRUST.map(({ icon: Icon, title, text, tone }) => (
            <div key={title} className="flex items-center gap-3 rounded-2xl bg-white p-3 ring-1 ring-slate-900/5 sm:p-4">
              <div className={cx('flex h-10 w-10 shrink-0 items-center justify-center rounded-xl sm:h-12 sm:w-12', tone)}><Icon className="h-5 w-5 sm:h-6 sm:w-6" /></div>
              <div className="min-w-0">
                <div className="text-sm font-bold leading-tight">{title}</div>
                <div className="hidden text-xs text-ink-muted sm:block">{text}</div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {visibleCats.length > 0 && (
        <section className="container-x">
          <SectionHead kicker="Browse" title="Shop by category" to="/categories" />
          <div className="no-scrollbar -mx-4 flex gap-3 overflow-x-auto px-4 sm:mx-0 sm:grid sm:grid-cols-4 sm:px-0 lg:grid-cols-8">
            {visibleCats.map((c) => (
              <Link key={c.id} to={`/category/${c.slug}`} className="group flex w-24 shrink-0 flex-col items-center gap-2 sm:w-auto">
                <div className="flex aspect-square w-full items-center justify-center overflow-hidden rounded-2xl bg-white text-navy-600 ring-1 ring-slate-900/5 transition group-hover:-translate-y-0.5 group-hover:shadow-card group-hover:ring-brand-300">
                  {c.image ? <Img src={c.image} w={200} h={200} className="h-full w-full" alt={c.name} /> : <CategoryIcon slug={c.slug} className="h-9 w-9" />}
                </div>
                <span className="text-center text-xs font-semibold leading-tight sm:text-sm">{c.name}</span>
              </Link>
            ))}
          </div>
        </section>
      )}

      {flashLive && (
        <section className="container-x">
          <div className="overflow-hidden rounded-3xl bg-gradient-to-br from-brand-500 to-brand-700 p-4 sm:p-6">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3 text-white">
              <h2 className="flex items-center gap-2 font-display text-2xl font-bold sm:text-3xl"><Zap className="h-7 w-7 fill-current" /> {home.flashSale.title || 'Flash Sale'}</h2>
              {home.flashSale.endsAt && <div className="flex items-center gap-2 text-sm font-semibold">Ends in <Countdown to={home.flashSale.endsAt} /></div>}
            </div>
            <ProductRail products={s.flash} />
          </div>
        </section>
      )}

      <section className="container-x">
        <SectionHead title="What will you use it for?" sub="Tell us your need. We'll show laptops that fit." to="/finder" cta="Laptop finder" />
        <div className="no-scrollbar -mx-4 flex gap-3 overflow-x-auto px-4 sm:mx-0 sm:grid sm:grid-cols-5 sm:px-0">
          {USE_CASES.map((u) => (
            <Link key={u.key} to={`/shop?use=${u.key}`} className="card w-40 shrink-0 p-4 transition hover:-translate-y-0.5 hover:ring-brand-300 sm:w-auto">
              <div className="text-3xl">{u.emoji}</div>
              <div className="mt-2 font-bold">{u.label}</div>
              <div className="text-xs text-ink-muted">{u.desc}</div>
            </Link>
          ))}
        </div>
      </section>

      {loading ? (
        <section className="container-x">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">{Array.from({ length: 5 }).map((_, i) => <ProductCardSkeleton key={i} />)}</div>
        </section>
      ) : products.length === 0 ? (
        <section className="container-x">
          <div className="card p-10 text-center">
            <h2 className="text-xl font-bold">Our shelves are being stocked 📦</h2>
            <p className="mt-2 text-ink-muted">New laptops and accessories are arriving soon. Chat with us on WhatsApp for what's available today.</p>
            {isStaff && <Link to="/admin/products" className="btn-primary mt-5">Add products in admin</Link>}
          </div>
        </section>
      ) : (
        <>
          {(s.featured.length ? s.featured : s.best).length > 0 && (
            <section className="container-x">
              <SectionHead kicker="Hand-picked" title={s.featured.length ? 'Top picks for you' : 'Best sellers'} sub="Chosen by our tech team for value and reliability" to="/shop?sort=popular" />
              <ProductRail products={s.featured.length ? s.featured : s.best} />
            </section>
          )}

          {s.deals.length > 0 && !flashLive && (
            <section className="container-x">
              <SectionHead kicker="Save more" title="Hot deals 🔥" sub="Big savings on top brands, while stock lasts" to="/deals" />
              <ProductRail products={s.deals} />
            </section>
          )}

          {brands.length > 0 && (
            <section className="container-x">
              <SectionHead title="Shop by brand" />
              <div className="grid grid-cols-4 gap-2 sm:grid-cols-8 sm:gap-3">
                {brands.map((b) => (
                  <Link key={b} to={`/brand/${encodeURIComponent(b)}`} className="flex h-16 items-center justify-center rounded-2xl bg-white px-2 text-center font-display text-base font-bold tracking-wide text-ink-soft ring-1 ring-slate-900/5 transition hover:text-navy-700 hover:ring-navy-300 sm:h-20 sm:text-lg">
                    {b}
                  </Link>
                ))}
              </div>
            </section>
          )}

          <section className="container-x">
            <SectionHead title="Shop by budget" sub="Great laptops at every price" />
            <div className="no-scrollbar -mx-4 flex gap-3 overflow-x-auto px-4 sm:mx-0 sm:grid sm:grid-cols-5 sm:px-0">
              {PRICE_BANDS.map((b, i) => (
                <Link key={b.value} to={`/category/laptops?price=${b.value}`}
                  className={cx('flex w-44 shrink-0 flex-col justify-between rounded-2xl p-4 text-white transition hover:-translate-y-0.5 sm:w-auto',
                    ['bg-navy-600', 'bg-navy-700', 'bg-navy-800', 'bg-brand-600', 'bg-brand-700'][i])}>
                  <Wallet className="h-6 w-6 opacity-80" />
                  <span className="mt-6 text-lg font-bold leading-tight">{b.label}</span>
                </Link>
              ))}
            </div>
          </section>

          {s.newest.length > 0 && (
            <section className="container-x">
              <SectionHead title="New arrivals" sub="Fresh stock just landed" to="/shop?sort=newest" />
              <ProductGrid products={s.newest} />
            </section>
          )}

          {s.accessories.length > 0 && (
            <section className="container-x">
              <SectionHead title="Accessories you'll need" sub="Chargers, bags, mice and more" to="/shop?cat=accessories" />
              <ProductRail products={s.accessories} />
            </section>
          )}

          {recent.length > 0 && (
            <section className="container-x">
              <SectionHead title="Recently viewed" />
              <ProductRail products={recent} />
            </section>
          )}
        </>
      )}

      <section className="container-x">
        <div className="relative overflow-hidden rounded-[28px] bg-gradient-to-br from-emerald-600 to-emerald-800 p-6 text-white sm:p-8">
          <div className="absolute -right-10 -top-10 h-48 w-48 rounded-full bg-white/10" aria-hidden="true" />
          <div className="relative grid items-center gap-6 lg:grid-cols-[1fr_auto]">
            <div>
              <p className="text-xs font-bold uppercase tracking-[.18em] text-emerald-200">Shop with peace of mind</p>
              <h2 className="mt-1 font-display text-3xl font-bold leading-tight sm:text-4xl">See it. Test it. Then pay.</h2>
              <p className="mt-2 max-w-xl text-sm text-emerald-50 sm:text-base">Choose pay on delivery and inspect your laptop before you hand over a pesewa. Not happy? Don't take it. Every order also comes with a written warranty and a receipt.</p>
            </div>
            <div className="grid grid-cols-3 gap-3 text-center text-xs font-semibold sm:text-sm">
              {[{ i: Eye, t: 'Inspect first' }, { i: HandCoins, t: 'Pay on delivery' }, { i: BadgeCheck, t: 'Warranty' }].map(({ i: I, t }) => (
                <div key={t} className="rounded-2xl bg-white/10 p-3 ring-1 ring-white/20 backdrop-blur"><I className="mx-auto mb-1.5 h-6 w-6" />{t}</div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="container-x">
        <div className="grid gap-4 lg:grid-cols-3">
          <div className="card p-6 lg:col-span-2">
            <h2 className="section-title">How buying works</h2>
            <div className="mt-5 grid gap-5 sm:grid-cols-3">
              {[
                { icon: Store, t: '1. Choose', d: 'Browse, compare and add to cart, or ask us on WhatsApp.' },
                { icon: Wallet, t: '2. Pay your way', d: 'MoMo, card, manual MoMo transfer or pay on delivery.' },
                { icon: PackageCheck, t: '3. Receive & enjoy', d: 'Track your order. Inspect it on arrival. Warranty included.' },
              ].map(({ icon: Icon, t, d }) => (
                <div key={t}>
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-navy-50 text-navy-700"><Icon className="h-5 w-5" /></div>
                  <div className="mt-3 font-bold">{t}</div>
                  <p className="mt-1 text-sm text-ink-muted">{d}</p>
                </div>
              ))}
            </div>
          </div>
          <div className="flex flex-col justify-between rounded-2xl bg-[#075E54] p-6 text-white">
            <div>
              <MessageCircle className="h-8 w-8 text-[#25D366]" />
              <h3 className="mt-3 text-xl font-bold">Not sure what to buy?</h3>
              <p className="mt-1 text-sm text-emerald-100">Chat with a real person. We'll recommend the right laptop for your budget in minutes.</p>
            </div>
            <a href={whatsappLink(settings.whatsapp, 'Hello Jat Gadgets 👋, please help me choose a laptop. My budget is GH₵')} target="_blank" rel="noreferrer" className="btn-wa mt-5 w-full">
              <WhatsAppIcon className="h-5 w-5" /> Chat on WhatsApp
            </a>
          </div>
        </div>
      </section>
    </div>
  );
}
