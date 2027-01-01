# Bougainvillea Cloud Kitchen

> **"Good Food ❤️ Good Mood"** · **"Freshly Cooked Always"**  
> Homestyle cloud kitchen delivering along **Jorhat Bypass to Dergaon (Assam, NH-37 / AH-1)**  
> **Hours:** 9:00 AM – 9:00 PM IST (`Asia/Kolkata`) daily · **Free Delivery:** Orders above ₹350 · **WhatsApp:** `+91 6000828789`

A **₹0/month** full-stack storefront with an interactive procedural 3D hero (plus automatic 2D mobile fallback), live IST availability and Sunday Special rules, WhatsApp deep-link ordering, and a mobile-first Kitchen Admin CMS.

---

## Tech Stack

- **Framework:** Next.js 16 (App Router, TypeScript, Turbopack), React 19
- **Styling & Motion:** Tailwind CSS v4 (CSS-first `@theme`), Framer Motion, Lucide React
- **3D Layer:** Three.js + `@react-three/fiber` v9 + `@react-three/drei` v10 (zero external `.glb`/`.hdr` dependencies; `ssr: false` with `IntersectionObserver` pause and `prefers-reduced-motion`/low-core 2D fallback)
- **State & Validation:** Zustand v5 (`persist` + SSR-safe `useSyncExternalStore` hydration), Zod v3
- **Backend & Hosting (₹0/month):** Supabase Free Tier (PostgreSQL + RLS + Auth + Storage `menu-images`), Vercel Hobby (or Cloudflare Workers via `@opennextjs/cloudflare` for commercial ToS compliance), GitHub Actions keep-alive cron every 3 days

---

## Local Development

> **Windows PowerShell 5.1:** Use `npm.cmd` / `npx.cmd` if script execution policy blocks `npm.ps1`, and avoid `&&` chaining (use `; if ($?) { ... }`).

```powershell
# 1. Install dependencies
npm.cmd install

# 2. (Optional) Copy env template for live Supabase connection
Copy-Item .env.example .env.local

# 3. Start local dev server
npm.cmd run dev
```

**Offline / Seed Fallback:** If `.env.local` is missing or Supabase keys are empty, the storefront automatically loads the typed 22-item seed dataset (`src/lib/seed-data.ts`) across all 5 categories (**Snacks**, **Thali**, **Pulao & Fried Rice**, **Curry**, **Sunday Special**) so local builds, browsing, cart math, and Playwright QA work immediately. `/admin/login` displays a clear setup banner and a read-only `/admin?demo=1` preview link.

### Useful Scripts

| Command | Purpose |
| --- | --- |
| `npm.cmd run dev` | Start Next.js dev server |
| `npx.cmd tsc --noEmit` | Run strict TypeScript typecheck |
| `npm.cmd run lint` | Run ESLint 9 checks |
| `npm.cmd run build` | Create production Turbopack build |
| `node tests/qa-verify.mjs` | Run Desktop (`1440x900`) & Mobile (`375x812`) Playwright QA suite |

---

## 5-Minute Live Setup Checklist (₹0/month)

1. **Create Supabase Project:** Provision a free project in **Mumbai (`ap-south-1`)**.
2. **Apply Database & Seed:** In **Supabase Dashboard → SQL Editor**, run:
   - `supabase/schema.sql` (tables, constraints, triggers, `public.is_admin()`, RLS policies, `menu-images` bucket)
   - `supabase/seed.sql` (idempotent default `store_settings`, 5 categories, all 22 menu items)
3. **Create Admin Account:**
   - In **Authentication → Providers**, disable **Allow new users to sign up**.
   - Create the kitchen owner Email/Password user, copy the generated **User UID**, and run:
     ```sql
     INSERT INTO public.admin_users (user_id, email)
     VALUES ('<OWNER_USER_UID>', '<OWNER_EMAIL>');
     ```
4. **Configure Environment Variables:** Paste your Supabase credentials into `.env.local` (never commit!) and your hosting dashboard:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (or legacy `NEXT_PUBLIC_SUPABASE_ANON_KEY`)
   - `ADMIN_USER_IDS` (optional comma-separated allowlist matching the owner UID)
   - `NEXT_PUBLIC_SITE_URL` (your production HTTPS URL)
5. **Enable Keep-Alive Cron:** In GitHub **Settings → Secrets and variables → Actions**, add `SITE_URL` pointing to your deployed origin so `.github/workflows/supabase-keepalive.yml` pings `/api/health` every 3 days and prevents Supabase Free Tier auto-pause.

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
