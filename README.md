# Bougainvillea Cloud Kitchen

> **"Good Food ❤️ Good Mood"** · **"Freshly Cooked Always"**  
> Homestyle cloud kitchen delivering along **Jorhat Bypass to Dergaon (Assam, NH-37 / AH-1)**  
> **Hours:** 9:00 AM – 9:00 PM IST (`Asia/Kolkata`) daily · **Free Delivery:** Orders above ₹350 · **WhatsApp:** `+91 6000828789`

[![Live Demo](https://img.shields.io/badge/Live%20Demo-Vercel-000000?style=flat-square&logo=vercel&logoColor=white)](https://bougainvillea-cloud-kitchen.vercel.app)
[![Next.js 16](https://img.shields.io/badge/Next.js-16-000000?style=flat-square&logo=nextdotjs&logoColor=white)](https://nextjs.org/)
[![React 19](https://img.shields.io/badge/React-19-149ECA?style=flat-square&logo=react&logoColor=white)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5%2B-3178C6?style=flat-square&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Tailwind CSS v4](https://img.shields.io/badge/Tailwind%20CSS-v4-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![Three.js / R3F](https://img.shields.io/badge/Three.js-R3F%20v9-0A3B2C?style=flat-square&logo=threedotjs&logoColor=white)](https://r3f.docs.pmnd.rs/)
[![Supabase](https://img.shields.io/badge/Supabase-Free%20Tier-3FCF8E?style=flat-square&logo=supabase&logoColor=white)](https://supabase.com/)
[![MIT License](https://img.shields.io/badge/License-MIT-DE1F7B?style=flat-square)](LICENSE)

A **₹0/month** 3D-enhanced food ordering storefront and mobile-first admin CMS — featuring a procedural React Three Fiber hero (with automatic 2D mobile fallback), live IST availability and Sunday Special rules, dynamic ₹350 free-delivery tracking, and zero-cost `wa.me` WhatsApp ordering.

### [Live Demo → bougainvillea-cloud-kitchen.vercel.app](https://bougainvillea-cloud-kitchen.vercel.app)

---

## Visual Previews

### Desktop 3D Hero (`1440×900`)
![Bougainvillea Cloud Kitchen Desktop 3D Hero](docs/qa/desktop-3d-hero.png)

### Mobile Storefront, Cart, WhatsApp Checkout & Admin Login (`375×812`)

| Mobile Storefront | Cart Drawer (`₹350` Free Delivery) | WhatsApp Checkout | Mobile Admin Login |
| :---: | :---: | :---: | :---: |
| ![Mobile Storefront](docs/qa/mobile-storefront.png) | ![Cart Drawer](docs/qa/cart-drawer.png) | ![WhatsApp Checkout Modal](docs/qa/checkout-modal.png) | ![Admin Login](docs/qa/admin-login.png) |

---

## Key Features

- **Procedural 3D Hero with Graceful Mobile Fallback:** Interactive floating brass thali, biryani handi, `InstancedMesh` drifting bougainvillea petals, and rising steam built purely with `@react-three/fiber` v9 + `@react-three/drei` v10 (zero external `.glb`/`.hdr` downloads). Loaded via `ssr: false` inside a client wrapper with `IntersectionObserver` pause, `webglcontextlost` recovery, and automatic fallback to layered 2D CSS/SVG parallax under `prefers-reduced-motion` or low-core mobile devices.
- **Tactile Menu & Dietary Filters:** GPU-accelerated CSS 3D tilt cards, sticky category jump bar, instant dish search, and Indian FSSAI-style dietary filters (`All | Veg | Egg | Non-Veg`).
- **22-Dish Menu Across 5 Categories:** **Snacks**, **Thali**, **Pulao & Fried Rice**, **Curry**, and **Sunday Special** — supporting both single-price items and animated **Half / Full** portion selectors with piece counts.
- **Pure IST (`Asia/Kolkata`) Operating Logic:** Automatic 9:00 AM – 9:00 PM IST open/closed status, after-hours pre-order tagging, master kitchen kill-switch (`force_closed` + custom notice), and automatic **Sunday Special** biryani unlock (+ manual admin override).
- **SSR-Safe Cart & Free Delivery Tracker:** Zustand v5 store persisted to `localStorage` with `skipHydration` + `useSyncExternalStore` hydration guard, composite `${itemId}::${variantLabel}` keying (so Half and Full coexist cleanly), and a live **₹350 Free Delivery** progress bar.
- **Zero-Cost WhatsApp Checkout:** Zod-validated checkout form (10-digit Indian mobile validation, 10 NH-37 delivery zones from Jorhat Bypass to Dergaon, COD / UPI selection, cooking instructions) generating safe `encodeURIComponent()` receipts targeting `https://wa.me/916000828789?text=...` with unique order reference IDs (`BCK-MMDD-XXXX`).
- **Mobile-First `/admin` Dashboard:** Touch-friendly kitchen owner CMS secured by Supabase Auth, `public.is_admin()` RLS, and Next.js 16 `src/proxy.ts` — featuring one-tap **Available / Sold Out** switches, inline Half/Full price editing, master open/close kill-switch, client-side Canvas WebP image compression, and instant on-demand cache revalidation (`revalidateTag` + `revalidatePath`).

---

## Tech Stack & ₹0/Month Architecture

| Layer | Technologies | Notes |
| --- | --- | --- |
| **Frontend** | Next.js 16 (App Router, Turbopack), React 19, TypeScript, Tailwind CSS v4, Framer Motion, Lucide React | CSS-first `@theme` tokens matching the brand flyer; `images: { unoptimized: true }` |
| **3D Layer** | Three.js, `@react-three/fiber` v9, `@react-three/drei` v10 | Procedural geometry & `<Lightformer>` lighting; single lazy `<Canvas>` |
| **State & Validation** | Zustand v5, Zod v3 | Persisted cart (`bck-cart-v1`), shared pricing math & checkout validation |
| **Database / Auth / Storage** | Supabase Free Tier (PostgreSQL + RLS + Auth + Storage `menu-images`) | Strict `anon` read-only / `is_admin()` write RLS; zero `service_role` key in runtime |
| **Hosting** | Vercel Hobby *(or Cloudflare Workers via `@opennextjs/cloudflare`)* | Vendor-neutral codebase; live at `bougainvillea-cloud-kitchen.vercel.app` |
| **Keep-Alive & QA** | GitHub Actions (`cron` every 3 days) + Playwright E2E (`tests/qa-verify.mjs`) | Pings `GET /api/health` to prevent Supabase Free Tier 7-day auto-pause |

---

## Local Setup

> **Windows PowerShell 5.1:** Use `npm.cmd` / `npx.cmd` if script execution policy blocks `npm.ps1`, and use `; if ($?) { ... }` instead of `&&`.

```powershell
# 1. Install dependencies
npm.cmd install

# 2. (Optional) Create local env file from template
Copy-Item .env.example .env.local

# 3. Start the dev server
npm.cmd run dev
```

**Offline / Seed Fallback:** If `.env.local` is missing or Supabase keys are empty, the storefront automatically loads the typed 22-item seed dataset (`src/lib/seed-data.ts`) so local builds, browsing, cart math, and Playwright QA run immediately. `/admin/login` displays a clear setup banner and a read-only `/admin?demo=1` preview link.

### Useful Scripts

| Command | Purpose |
| --- | --- |
| `npm.cmd run dev` | Start Next.js development server |
| `npx.cmd tsc --noEmit` | Run strict TypeScript typecheck |
| `npm.cmd run lint` | Run ESLint 9 checks |
| `npm.cmd run build` | Build production Turbopack bundle |
| `node tests/qa-verify.mjs` | Run Desktop (`1440×900`) & Mobile (`375×812`) Playwright E2E suite |

---

## Deployment Guide (Supabase + Vercel + Keep-Alive)

1. **Create a Free Supabase Project** (recommended region: **Mumbai `ap-south-1`**).
2. **Run Schema & Seed SQL** in **Supabase Dashboard → SQL Editor**:
   - `supabase/schema.sql` — tables (`categories`, `menu_items`, `store_settings`, `admin_users`), triggers, `public.is_admin()`, RLS policies, and `menu-images` storage bucket.
   - `supabase/seed.sql` — idempotent default `store_settings`, 5 categories, and all 22 menu items.
3. **Create the Kitchen Admin User:**
   - In **Authentication → Providers**, disable **Allow new users to sign up**.
   - Create the owner Email/Password user, copy its **User UID**, and run:
     ```sql
     INSERT INTO public.admin_users (user_id, email)
     VALUES ('<OWNER_USER_UID>', '<OWNER_EMAIL>');
     ```
4. **Deploy to Vercel** with **Framework Preset: Next.js** (default Build Command & Output Directory) and configure Environment Variables from `.env.example`:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` *(or legacy `NEXT_PUBLIC_SUPABASE_ANON_KEY`)*
   - `ADMIN_USER_IDS` *(optional comma-separated allowlist backup)*
   - `NEXT_PUBLIC_SITE_URL` *(e.g. `https://bougainvillea-cloud-kitchen.vercel.app`)*
5. **Enable the Supabase Keep-Alive Cron:** In GitHub **Settings → Secrets and variables → Actions**, add `SITE_URL` set to your deployed HTTPS origin so `.github/workflows/supabase-keepalive.yml` pings `/api/health` every 3 days.

---

## Architecture & Planning Docs

- [01 — System & Backend Architecture](docs/plan/01-system-architecture.md)
- [02 — 3D UI/UX & Visual Design Spec](docs/plan/02-3d-ui-design-spec.md)
- [03 — Commerce, WhatsApp Engine & Admin UX Spec](docs/plan/03-commerce-and-admin-spec.md)
- [04 — Master Roadmap, Compatibility Audit & Risk Register](docs/plan/04-master-roadmap-and-risks.md)

## Repository Layout

```text
src/
├── app/                   # Next.js App Router (/, /admin, /admin/login, /api/health, /api/revalidate)
├── components/
│   ├── admin/             # Mobile-first kitchen CMS (kill-switch, inline pricing, WebP uploader)
│   ├── storefront/        # Hero, sticky filter bar, menu grid, cart drawer, WhatsApp checkout
│   ├── three/             # Procedural R3F v9 hero diorama, 2D fallback & error boundary
│   └── ui/                # Tailwind v4 primitives (TiltCard, DietaryBadge, BrushRibbon, Toasts)
├── lib/
│   ├── actions/           # Authenticated Server Actions (menu, settings, auth)
│   ├── supabase/          # @supabase/ssr browser/server clients & cached storefront loader
│   ├── constants.ts       # Shared brand, IST, free delivery & NH-37 zone constants
│   ├── image-compress.ts  # Client-side Canvas WebP compressor
│   ├── pricing.ts         # Single-source subtotal & ₹350 free delivery math
│   ├── seed-data.ts       # Typed 22-item fallback catalog
│   ├── time-ist.ts        # Pure Asia/Kolkata clock & Sunday Special logic
│   └── whatsapp.ts        # Zod checkout schema & wa.me message formatter
├── store/cart-store.ts    # SSR-safe Zustand cart persisted to localStorage
├── types/database.ts      # Canonical TypeScript domain & Supabase row types
└── proxy.ts               # Next.js 16 route guard protecting /admin/*
supabase/
├── schema.sql             # Idempotent DDL, RLS policies & menu-images storage bucket
└── seed.sql               # Idempotent 5-category, 22-item seed script
tests/qa-verify.mjs        # Automated Desktop/Mobile Playwright verification
```

---

## License

Released under the [MIT License](LICENSE) © 2027 Syed Marjukur Rohman.
