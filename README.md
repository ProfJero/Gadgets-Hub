# Jat Gadgets · Where Tech Meets Trust

Live: **https://jatgadgets-8l4.pages.dev** (Cloudflare Pages project `jatgadgets`; the plain `jatgadgets.pages.dev` name belongs to another Cloudflare account)

A mobile-first e-commerce platform for laptops and accessories, built for Ghana.
**Stack:** React + Vite + Tailwind · Firebase (Auth, Firestore) · Cloudflare Pages + Pages Functions + KV (hosting, Web Push) · Cloudinary (images) · Paystack (MoMo & cards).

> The store was renamed from Gadgets Hub to **Jat Gadgets** (same slogan). The older static HTML prototype is kept in `Gadgets Hub/` for reference. The live app is everything at the repo root.

## What's inside

**Storefront (customers)**
- Fast, app-like mobile UI with a bottom tab bar, sticky "Buy now" bar and swipeable galleries.
- Instant search with typo tolerance ("lenevo" still finds Lenovo), plus recent and popular searches.
- Filters: price band, condition (Brand New / UK-Used / Refurbished), brand, RAM, SSD, processor, use-case and in-stock.
- **Laptop Finder** quiz (use, budget, condition, priority), **side-by-side compare**, wishlist and recently viewed items.
- Product pages show a delivery estimate for the chosen region, warranty, returns, verified reviews, "complete your setup" accessories and "notify me when back in stock".
- **One-page checkout** with guest checkout, Ghana phone validation and network detection (MTN/Telecel/AT), all 16 regions, GhanaPost GPS, saved addresses, store pickup and promo codes.
- Payments: **Paystack** (MoMo + cards), **manual MoMo transfer** (customer enters the transaction ID) and **pay on delivery** (with a configurable maximum).
- Order tracking by order number + phone, a printable receipt, WhatsApp support everywhere, and a data-saver mode for mobile data.
- Account area: orders, addresses, profile and wishlist. Installable as an app (PWA manifest); the offline cache keeps pages working on patchy data.

**What's new**
- **Scrolling announcement bar:** write one message per line in Admin → Settings → Store. The strip scrolls continuously so any amount of text can be read; it pauses on hover/tap focus or with the pause button, and is a static swipeable strip for people who turn on "reduce motion".
- **Laptop generation** is a spec field (e.g. *11th Gen Intel*, *Apple M2*, *Ryzen 7000 series*). If left blank it is detected from the processor model (i5-1135G7 → 11th Gen). Shown on cards, the product page, compare, and as a shop filter.
- **Admin notifications:** red badges on Orders (pending), Reviews (awaiting approval) and Inventory (low stock + restock requests); a bell with an unread feed; a chime and toast when something new arrives; a system notification when the admin tab is in the background; and **Web Push** to staff phones/computers even when the admin panel is closed (new orders and customer payments). Turn it on per device from the bell.
- Redesigned storefront (mobile-first): always-visible search, quick-action shortcuts, key-spec chips and "You save" amounts on cards, "key specs at a glance" on product pages, stacked sections instead of tabs, delivery cost shown before checkout, and an "inspect before you pay" assurance.

**Admin (`/admin`)**
- Dashboard: today and month revenue, a 7/30/90-day sales chart, top sellers, sales by region, low stock and recent orders.
- Orders: status tabs, search, CSV export, one-tap status progression, WhatsApp/call the customer with pre-written messages, payment controls, internal notes, timeline and a printable invoice. Confirming an order **deducts stock**; cancelling it **restores** stock.
- Products: Cloudinary drag-and-drop multi-upload, reorder images, specs, highlights, cost price → profit margin, inline stock edits, bulk publish/hide/delete, duplicate and CSV export.
- Also: categories, inventory (stock value, receive stock, restock requests), customers (registered + guest buyers, lifetime value, block), review moderation, coupons, homepage banners, flash sale with countdown, and featured brands.
- **Staff & roles:** the owner adds minor admins (Admin / Manager / Sales staff presets, or custom permissions: products, orders, customers, marketing, reports, settings, staff). Staff can be suspended or removed. An **activity log** records who did what.
- Settings: store info, delivery fee + ETA per region, free-delivery threshold, pickup, payment methods, Cloudinary and policies.

Permissions are enforced by **Firestore security rules** (`firestore.rules`), not only by the UI. They are covered by 63 automated tests (`tests/`).

## Setup (one time)

1. **Install:** `npm install`
2. **Firebase console** (project `gadgets-hub-c4fac`):
   - Authentication → Sign-in method → enable **Email/Password** and **Google**.
   - Authentication → Settings → Authorized domains → add your live domain.
   - Create a Firestore database (production mode).
3. **Deploy the security rules:** `npx firebase login` then `npm run deploy:rules`
4. **Cloudinary:** Settings → Upload → *Add upload preset* → **Signing mode: Unsigned**. You'll enter the cloud name and preset name in Admin → Settings → Integrations (or in `.env.local`, see `.env.example`).
5. **Run locally:** `npm run dev`
6. **Become the owner:** register on the site, then open **`/setup`** and click *Claim store ownership*. This works once only; the first claim wins.
7. In **Admin → Settings**, set your phone/WhatsApp, delivery fees, MoMo number, and Paystack **public** key (`pk_live_…`). Then add products, or click *Load demo catalogue* on the dashboard to try things out.
8. **Go live:** `npm run deploy` builds and deploys to Cloudflare Pages (`jatgadgets` project). Push notifications need the VAPID private key as a Pages secret, once: `npx wrangler pages secret put VAPID_PRIVATE_JWK --project-name jatgadgets` (the public key and the KV namespace are in `wrangler.toml`).
9. **Firebase → Authentication → Settings → Authorized domains:** add `jatgadgets-8l4.pages.dev` so sign-in works on the new domain.

## Notes & recommended next steps
- **Verifying Paystack payments:** online payments are marked paid from the browser callback, so staff should confirm the reference in the Paystack dashboard before dispatch (the order page prompts this). For automatic verification, add a Cloud Function webhook that calls Paystack's `/transaction/verify` with your **secret** key. This needs the Firebase Blaze plan.
- **Prices are re-checked against the live catalogue** at checkout. Staff confirm each order before stock is deducted, so a tampered total would be caught at confirmation. A server-side order function would make this airtight.
- Deleting a product doesn't delete its images from Cloudinary (that requires a signed API call). Clean up in the Cloudinary media library if needed.
- The demo catalogue uses Unsplash photos. Replace them with your own product photos before launch.

## Development
| Command | What it does |
| --- | --- |
| `npm run dev` | Dev server against the live Firebase project |
| `npm run emulators` + `npm run dev:emulators` | Fully local: Auth + Firestore emulators, no real data touched |
| `npm run test:rules` | Runs the security-rules test suite on the emulator |
| `npm run build` | Production build to `dist/` |
| `npm test` | Web Push crypto + generation-detection unit tests |
| `npm run deploy` | Build and deploy to Cloudflare Pages |
