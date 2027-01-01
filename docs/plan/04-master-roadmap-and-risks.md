# 04 — Master Implementation Roadmap, Compatibility Audit & Risk Register

**Project:** Bougainvillea Cloud Kitchen  
**Workspace:** `c:\Users\KIIT\Downloads\Bogenvolia`  
**Status:** Planning Complete — Ready for User Sign-Off (Strict Planning Mode: zero app code or scaffolding created)  
**Document Owner:** `reviewer`  
**Reviewed Documents:**
- [01-system-architecture.md](file:///c:/Users/KIIT/Downloads/Bogenvolia/docs/plan/01-system-architecture.md)
- [02-3d-ui-design-spec.md](file:///c:/Users/KIIT/Downloads/Bogenvolia/docs/plan/02-3d-ui-design-spec.md)
- [03-commerce-and-admin-spec.md](file:///c:/Users/KIIT/Downloads/Bogenvolia/docs/plan/03-commerce-and-admin-spec.md)

---

## Executive Summary

All three Wave 1 specifications are cohesive, well-scoped, and strictly aligned with the **₹0/month** architecture for **Bougainvillea Cloud Kitchen** (Jorhat Bypass to Dergaon, `+91 6000828789`, 9:00 AM–9:00 PM IST). The cross-document audit verified **100% agreement** across all **4 PostgreSQL tables**, all **5 categories**, and all **22 seed menu items**, caught **3 concrete defects** (now all **Resolved** in place by `@architect` and `@ui-director`) plus synced minor gaps (image upload path, Zod v3/v4 note, and canonical module paths).

> [!IMPORTANT]
> **Key Pre-Build Flag — Vercel Hobby Commercial Terms:**  
> Vercel's Hobby plan explicitly prohibits **commercial/business storefronts** under its Terms of Service. Although this architecture runs technically at **₹0/month** on Vercel Hobby + Supabase Free + GitHub Actions Free, a live revenue-generating cloud kitchen carries a **ToS enforcement risk**. Section 3.4 & Section 4 document the **Cloudflare Workers / Pages (`@opennextjs/cloudflare`) ₹0 commercial-permitted fallback** and upgrade path so the owner can choose intentionally before launch.

---

## 1. Cross-Document Consistency Audit

### 1.1 Overall Audit Verdict Table

| Audit Area | Status | Findings Across Docs 01 / 02 / 03 | Resolution / Action |
| :--- | :---: | :--- | :--- |
| **Brand, Taglines, Phone, Hours, Corridor** | **Pass** | Exact match: `Bougainvillea Cloud Kitchen`, all 6 taglines, `+91 6000828789` (`916000828789`), `9:00 AM – 9:00 PM IST` (`Asia/Kolkata`), `Jorhat Bypass to Dergaon`. | No action needed. |
| **Core DB Tables & Columns** (`categories`, `menu_items`, `store_settings`, `admin_users`) | **Pass** | Doc 01 PostgreSQL DDL matches Doc 03 TypeScript interfaces 1:1 and Doc 02 field references. `store_settings` enforces singleton `id = 1 CHECK (id = 1)`. `admin_users` references `auth.users(id) ON DELETE CASCADE` and backs `public.is_admin()` `SECURITY DEFINER`. | No action needed. |
| **Cart Composite Key & `::` Restriction** | **Pass** | Doc 01 SQL `is_valid_variants()` rejects `%::%` in `label`. Doc 03 `makeCartKey()` uses `${itemId}::${variantLabel}` and Admin Zod rejects `::`. | No action needed. |
| **All 22 Seed Menu Items, Prices & Dietary Types** | **Pass** | All 22 items verified line-by-line across Docs 01, 02, and 03 (details in §1.2). Zero price or `dietary_type` discrepancies. *(Minor editorial note: Doc 03 summary table omits flyer descriptions for Thali/Pulao; Doc 01 SQL includes them verbatim.)* | Use Doc 01 `0003_seed_menu.sql` as canonical seed source. |
| **Category Slugs, Themes & Sunday Flag** | **Pass** | `snacks` (`saffron`), `thali` (`magenta`), `pulao-fried-rice` (`forest`), `curry` (`saffron`), `sunday-special` (`purple`, `is_sunday_only: true`). Exact match in all 3 docs. | No action needed. |
| **IST (`Asia/Kolkata`) Rules & Sunday Logic** | **Pass** | Pure `Intl.DateTimeFormat(..., { timeZone: 'Asia/Kolkata' })` clock; `force_closed` > `open_hour_ist`/`close_hour_ist` > `allow_after_hours_preorder`; Sunday Special unlocked on `dayOfWeek === 0` OR `force_show_sunday_special`. Doc 03 §2.4 calendar dates verified (`2026-01-03` = Sat, `04` = Sun, `05` = Mon, `07` = Wed). | Enforce Doc 03 §2.3 Sunday-night (`21:00–23:59 IST`) pre-order guard when building. |
| **Free Delivery Boundary & Fee Default** | **Pass** | All 3 docs default `free_delivery_threshold = 350`, `delivery_fee_below_threshold = 30` (editable to `0`), and explicitly flag `subtotal >= 350` *(recommended)* vs `> 350` for user sign-off via single switch `FREE_DELIVERY_INCLUSIVE`. | Awaits user sign-off (§5.6). |
| **Delivery Zones Exact Strings (`OTHER_ZONE_LABEL`)** | **Resolved** *(was Conflict)* | Doc 01 `0003_seed_menu.sql` previously seeded `"Choladhara / Tarajan edge"` and `"Other within Jorhat Bypass–Dergaon"`, mismatching Doc 03 `OTHER_ZONE_LABEL = 'Other (within Jorhat Bypass - Dergaon)'`. | **Fixed & verified** in Doc 01 (`0003_seed_menu.sql` lines 820 & 828 now match Doc 03 verbatim; board #10). |
| **`POST /api/revalidate` Request Payload** | **Resolved** *(was Conflict)* | Doc 01 §1.5 sequence diagram previously sent `{ tags: ["menu", "store"] }`, which would have failed Doc 01 §3.2/§3.3 Zod whitelist (`"store-settings"`). | **Fixed & verified** in Doc 01 §1.5 line 128 (`["menu", "store-settings"]`; board #10). |
| **Cart Drawer Wireframe Arithmetic (Doc 02 §5.7)** | **Resolved** *(was Conflict)* | Wireframe listed 2 items (`₹140 + ₹150 = ₹290`) but showed `Your Bag (3 items)` and `Add ₹70 more` (80%). | **Fixed & verified** in Doc 02 §5.7 lines 695 & 698 (`(2 items)`, `Add ₹60 more for Free Delivery`, `82% filled`; board #11). |
| **Image Compression, Path & MIME Limits** | **Resolved** *(was Minor Gap)* | Both target **≤80 KB, ≤800×800 px WebP**. Doc 03 previously used `<category-slug>/<item-slug>-<timestamp>.webp`. | **Fixed & verified** in Doc 03 §4.5 C line 1023 (now `dishes/{menu_item_slug}/{timestamp}-{short_id}.webp`, `webp\|jpeg\|png`, optional `heic` if browser decodes; board #12). |
| **Validation Bounds (`variants`, `name`, `delivery_zones`)** | **Minor Gap** | Doc 01 SQL allows `1–6` variants, `label` `1–40`, `price` `>0..50000` (numeric, could allow decimals), `0..1` defaults, `name` `1–120`, `zones` `1–40`. Doc 03 Zod allows `1–4` variants, `label` `1–24`, integer `1..5000`, exactly `1` default, `name` `2–80`, `zones` `1–25`. | Safe (UI/Zod is a strict subset of SQL). Share constants in `src/lib/constants.ts` and optionally check `trunc(price) = price` in SQL. |
| **Folder / Module File Paths** | **Minor Gap** | Doc 01 uses `src/lib/{ist-time,pricing,whatsapp,validators}.ts` & `src/components/storefront/*`; Doc 02 uses `src/components/{hero,menu,cart,checkout,layout}/*`; Doc 03 uses `lib/commerce/*` & `hooks/*`. | Reconciled in **§1.3 Canonical Module Path Map** below. |
| **Zod v3 vs v4 Option Key** | **Resolved** *(was Minor Gap)* | Doc 03 `z.enum(..., { message: '...' })` works in Zod 3.23+; Zod v4 standardizes on `{ error: '...' }` (and removes `errorMap`/`required_error`/`invalid_type_error`). | **Fixed & verified** in Doc 03 §3.2 lines 731 & 755 (annotated v3 vs v4; lock choice in Phase 0 §2.1; board #12). |
| **Worked Pricing & SQL Security Checks** | **Pass** | Verified Doc 01 (`200+150=350`) and all 5 rows of Doc 03 §1.4 pricing matrix (`110`, `300`, `350`, `430`, `130`), plus Doc 03 Templates A (`300+30=330`) & B (`430+0=430`). Verified `is_admin()` grant (`authenticated`, `service_role`) is never invoked by `anon` policies. | No action needed. |

### 1.2 Complete 22-Item Seed Menu Verification Table

| # | Category (`slug`, `accent_theme`) | Item Name (`slug`) | `dietary_type` | Variants & Exact Price (₹) | Portion Note / Description Check | Doc 01 / 02 / 03 |
| :-: | :--- | :--- | :---: | :--- | :--- | :---: |
| 1 | Snacks (`snacks`, `saffron`) | Egg roll (`egg-roll`) | `egg` | Regular: **₹60** | Single price | Pass / Pass / Pass |
| 2 | Snacks (`snacks`, `saffron`) | Veg roll (`veg-roll`) | `veg` | Regular: **₹50** | Single price | Pass / Pass / Pass |
| 3 | Snacks (`snacks`, `saffron`) | Chicken roll (`chicken-roll`) | `non_veg` | Regular: **₹80** | Single price (`is_featured: true` in Doc 01) | Pass / Pass / Pass |
| 4 | Snacks (`snacks`, `saffron`) | Egg bhurji + 2 paratha (`egg-bhurji-2-paratha`) | `egg` | Regular: **₹80** | Single price | Pass / Pass / Pass |
| 5 | Snacks (`snacks`, `saffron`) | Aloo paratha + pickle (1 piece) (`aloo-paratha-pickle`) | `veg` | Regular: **₹50** | `portion_note`: `"1 piece"` | Pass / Pass / Pass |
| 6 | Snacks (`snacks`, `saffron`) | Chole bhatura (2 big bhatura) (`chole-bhatura`) | `veg` | Regular: **₹130** | `portion_note`: `"2 big bhatura"`, featured | Pass / Pass / Pass |
| 7 | Thali (`thali`, `magenta`) | Veg thali (`veg-thali`) | `veg` | Regular: **₹100** | `rice + dal + sabji + papad + pickle + salad` | Pass / Pass / Pass* |
| 8 | Thali (`thali`, `magenta`) | Egg thali (`egg-thali`) | `egg` | Regular: **₹130** | `Egg curry (2 eggs) + rice + dal + sabji + papad + pickle` | Pass / Pass / Pass* |
| 9 | Thali (`thali`, `magenta`) | Chicken thali (`chicken-thali`) | `non_veg` | Regular: **₹160** | `Chicken curry (2 pieces) + rice + sabji + dal, salad, pickle`, featured | Pass / Pass / Pass* |
| 10 | Thali (`thali`, `magenta`) | Fish thali (`fish-thali`) | `non_veg` | Regular: **₹160** | `fish curry (2 pieces) + rice + dal + sabji + papad + salad` | Pass / Pass / Pass* |
| 11 | Pulao & Fried Rice (`pulao-fried-rice`, `forest`) | Kabsa Pulao (Chicken) (`kabsa-pulao-chicken`) | `non_veg` | Half: **₹140** / Full: **₹220** | `2 big pieces` / `4 big pieces`; Arabian herbs desc verbatim, featured | Pass / Pass / Pass* |
| 12 | Pulao & Fried Rice (`pulao-fried-rice`, `forest`) | Kabuli Pulao (Chicken) (`kabuli-pulao-chicken`) | `non_veg` | Half: **₹140** / Full: **₹220** | `2 big pieces` / `4 big pieces`; Afghan-style raisins desc verbatim, featured | Pass / Pass / Pass* |
| 13 | Pulao & Fried Rice (`pulao-fried-rice`, `forest`) | Chicken fried rice (`chicken-fried-rice`) | `non_veg` | Half: **₹100** / Full: **₹160** | `Half plate` / `Full plate` | Pass / Pass / Pass |
| 14 | Pulao & Fried Rice (`pulao-fried-rice`, `forest`) | Egg fried rice (`egg-fried-rice`) | `egg` | Half: **₹80** / Full: **₹140** | `Half plate` / `Full plate` | Pass / Pass / Pass |
| 15 | Pulao & Fried Rice (`pulao-fried-rice`, `forest`) | Veg fried rice (`veg-fried-rice`) | `veg` | Half: **₹60** / Full: **₹100** | `Half plate` / `Full plate` | Pass / Pass / Pass |
| 16 | Pulao & Fried Rice (`pulao-fried-rice`, `forest`) | Chilli garlic chicken fried rice (`chilli-garlic-chicken-fried-rice`) | `non_veg` | Half: **₹120** / Full: **₹200** | `Half plate` / `Full plate` | Pass / Pass / Pass |
| 17 | Curry (`curry`, `saffron`) | Chicken curry (`chicken-curry`) | `non_veg` | Half: **₹140** / Full: **₹200** | `2 big pieces` / `4 big pieces` | Pass / Pass / Pass |
| 18 | Curry (`curry`, `saffron`) | Chicken bhuna (`chicken-bhuna`) | `non_veg` | Half: **₹140** / Full: **₹200** | `2 big pieces` / `4 big pieces` | Pass / Pass / Pass |
| 19 | Curry (`curry`, `saffron`) | Chicken korma (`chicken-korma`) | `non_veg` | Half: **₹150** / Full: **₹220** | `2 big pieces` / `4 big pieces`, featured | Pass / Pass / Pass |
| 20 | Curry (`curry`, `saffron`) | Fish curry (`fish-curry`) | `non_veg` | Half: **₹120** / Full: **₹180** | `1 big piece` / `2 big pieces` | Pass / Pass / Pass |
| 21 | Sunday Special (`sunday-special`, `purple`, `is_sunday_only`) | Hyderabadi chicken biryani (`hyderabadi-chicken-biryani`) | `non_veg` | Half: **₹150** / Full: **₹280** | `2 big pieces` / `4 big pieces`, featured | Pass / Pass / Pass |
| 22 | Sunday Special (`sunday-special`, `purple`, `is_sunday_only`) | Muradabadi chicken biryani (`muradabadi-chicken-biryani`) | `non_veg` | Half: **₹150** / Full: **₹280** | `2 big pieces` / `4 big pieces`, featured | Pass / Pass / Pass |

*\*Doc 03's reference table summarizes names/prices only; Doc 01 `0003_seed_menu.sql` carries the complete verbatim flyer descriptions.*

### 1.3 Canonical Implementation Path Map (Single Source of Truth)

To prevent duplicate folders during implementation, **adopt Doc 01's `src/` layout** with Doc 03's hook:

| Concern | Canonical Path | Replaces Variants From |
| :--- | :--- | :--- |
| Commerce Pure Modules | `src/lib/ist-time.ts`, `src/lib/pricing.ts`, `src/lib/whatsapp.ts`, `src/lib/validators.ts`, `src/lib/image-compress.ts`, `src/lib/constants.ts` | `lib/commerce/*` (Doc 03) |
| Hydration Hook | `src/hooks/use-has-hydrated.ts` | `hooks/use-has-hydrated.ts` (Doc 03) |
| Storefront Components | `src/components/three/*`, `src/components/storefront/*`, `src/components/admin/*`, `src/components/ui/*` | `src/components/{hero,menu,cart,checkout,layout}/*` (Doc 02) |
| Storage Upload Path | `dishes/{menu_item_slug}/{timestamp}-{short_id}.webp` in bucket `menu-images` | `menu-images/<category-slug>/<item-slug>-<ts>.webp` (Doc 03) |
| Cache Revalidation Tags | `["menu-items", "categories", "store-settings", "menu"]` | `"store"` (Doc 01 §1.5 diagram) |

---

## 2. Dependency & Compatibility Matrix (Versions & Peer-Dep Audit)

> **Important Version Note:** Exact patch versions shift frequently on npm; always run `npm view <pkg> version` during Phase 0 and lock via `package-lock.json`. The ranges below reflect verified React 19 / Next.js 15–16 compatibility lines.

### 2.1 Recommended Dependency Matrix

| Package | Role | Recommended Spec | Peer-Dep & Compatibility Notes |
| :--- | :--- | :--- | :--- |
| **Node.js** (runtime) | Local dev + Vercel/CI | `>=20.9.0` (recommend **22 LTS**) | Next.js 16 drops Node 18 entirely. Pin `.nvmrc` to `22`. |
| `next` | App Router framework | **Choose one:** `^15.5.0` *(conservative)* **OR** `^16.x` *(latest stable)* | See §2.2 for `middleware.ts` vs `proxy.ts` & `revalidateTag()` signature differences! |
| `react` / `react-dom` | UI runtime | `^19.0.0` (align with `create-next-app` output) | React 19 required for R3F v9 + drei v10. |
| `typescript` | Static typing | `^5.6.0` (min `>=5.1`) | Strict mode (`"strict": true`). |
| `@types/react` / `@types/react-dom` / `@types/node` | Type defs | Match `react@19` & `@types/node@^22` | Avoid React 18 `@types/react` mismatch. |
| `tailwindcss` + `@tailwindcss/postcss` | Styling (CSS-first v4) | `^4.x` (exact matching minor!) | **No `tailwind.config.js` needed** — use `@import "tailwindcss";` + `@theme {}` in `src/app/globals.css`. |
| `three` + `@types/three` | WebGL 3D engine | `^0.17x`–`^0.18x` (**match `@types/three` minor to `three`**) | R3F v9 pairs smoothly with modern Three.js WebGL; do not jump to R3F v10 WebGPU-first yet. |
| `@react-three/fiber` | React renderer for Three | **`^9.x`** (NOT v8, NOT v10 alpha/WebGPU-first) | v8 requires React 18 (throws `ERESOLVE` on React 19). v9 is purpose-built for React 19 WebGL. |
| `@react-three/drei` | R3F helpers (`Lightformer`, etc.) | **`^10.x`** (NOT v9) | v10 satisfies React 19 + R3F v9 peer deps. Import only what you use for tree-shaking. |
| `motion` *(rebranded `framer-motion`)* | Springs, `layoutId`, drawer | **`motion@^12+` (latest stable; import `motion/react`)** *(or pin `framer-motion@^12`)* | **Pick ONE — never install both.** `motion` is the actively maintained package; `framer-motion` remains a compatibility alias wrapper. Check React 19 peer range on install. |
| `lucide-react` | Crisp tree-shakeable icons | Latest stable (`^0.47x+` / `^1.x` compatible with React 19) | Import named icons only (`import { Phone, ShoppingBag } from 'lucide-react'`). |
| `zustand` | Cart state + `localStorage` | **`^5.x`** | Use `skipHydration: true` + `useHasHydrated()` hook for SSR safety. |
| `zod` | Checkout, Admin & API validation | **`^3.24.x`** *(drop-in with Doc 03 `{ message }`)* **OR** **`^4.x`** *(latest)* | **Breaking change in Zod v4:** `errorMap`, `required_error`, `invalid_type_error` removed in favor of unified `error:` param (`{ error: '...' }`). Choose consciously in Phase 0! |
| `@supabase/supabase-js` | Cookie-free public reads & Storage | **`^2.x` (latest)** | Used by `src/lib/supabase/anon.ts`. |
| `@supabase/ssr` | HTTP-only cookie auth for `/admin` | **`latest` (`^0.6+` / `0.x`)** | **Keep updated alongside `@supabase/supabase-js`.** Always use `auth.getUser()` server-side, never `getSession()`. |
| `clsx` + `tailwind-merge` | Conditional class helper `cn()` | Latest stable | Zero peer conflicts (~2 KB combined). |
| **Dev:** `eslint` + `eslint-config-next` | Linting | Matched to `next` major | Included by `create-next-app`. |
| **Dev:** `@playwright/test` | E2E & mobile viewport tests | Latest stable (`^1.5x`) | Only install Chromium (`npx playwright install chromium`) to save disk space on Windows. |
| **Dev (optional):** `tsx` or `vitest` | Unit tests for IST/pricing math | Latest stable (`vitest@^3`) | Ideal for executing all 13 IST test-matrix rows (Doc 03 §2.4) in <1s! |

### 2.2 Critical SSR, Build & Framework Pitfalls Checklist

| Pitfall | Trigger / Symptom | Mandatory Fix / Guardrail |
| :--- | :--- | :--- |
| **`next/dynamic(..., { ssr: false })` inside a Server Component** | **Build Error** in Next.js 15 & 16: *"`ssr: false` is not allowed with `next/dynamic` in Server Components."* | Put `dynamic(() => import('./HeroScene3D'), { ssr: false })` **inside a `'use client'` wrapper** (`src/components/three/HeroCanvas.tsx` / `HeroVisualStage.tsx`). |
| **Next.js 15 vs 16: `middleware.ts` vs `proxy.ts`** | Deprecation warning or wrong runtime on Next.js 16 | Keep all auth logic in `src/lib/supabase/middleware.ts`. On **Next.js 15**, export from `src/middleware.ts` (Edge runtime, `matcher: ['/admin/:path*']`). On **Next.js 16**, use `src/proxy.ts` exporting `proxy()` (Node.js runtime — even better for `@supabase/ssr` compatibility!). |
| **Next.js 16 `revalidateTag()` signature** | TypeScript error if only 1 argument passed on Next.js 16 | Wrap in a 1-line helper in `src/app/api/revalidate/route.ts`: Next.js 15 uses `revalidateTag(tag)`; Next.js 16 requires a 2nd argument (`revalidateTag(tag, 'max')` or `{ expire: 0 }` for immediate expiry). |
| **Async Request APIs (`cookies()`, `params`, `searchParams`)** | Runtime/type error if accessed synchronously | Always `await cookies()`, `await params`, `await searchParams` in Next.js 15/16. |
| **React 19 Hydration Mismatches (#418 / #425)** | Flashing cart count or console error when `localStorage` has items or IST time differs from server UTC | 1. Zustand `persist` uses `skipHydration: true` + `useHasHydrated()`.<br>2. IST open/closed badge & Sunday lock render a neutral skeleton/label until mounted (`useEffect`), never baking live `new Date()` into SSR HTML. |
| **Tailwind v4 vs Legacy Config** | Styles not applying / ignored `theme.extend` | Use **zero** `tailwind.config.js`. Use `@tailwindcss/postcss` in `postcss.config.mjs`, `@import "tailwindcss";`, and `@theme { ... }` directly in `src/app/globals.css`. |
| **`three` / `@react-three/drei` Peer Dep or ESM Bundling** | `ERESOLVE` on `npm install`, or rare transpilation errors | Install `react@19 react-dom@19 @react-three/fiber@9 @react-three/drei@10 three` together. Avoid `--legacy-peer-deps` unless strictly diagnosed. Add `transpilePackages: ['three']` in `next.config.ts` **only** if Next.js emits a transpilation error (generally unnecessary with Next 15/16 + Turbopack). |
| **Vercel Image Optimization Quota** | Exceeding 5,000 transformations/mo or slow cold transforms | Set `images: { unoptimized: true }` in `next.config.ts` (all uploaded dish images are already client-compressed to **≤80 KB WebP, ≤800×800 px**!). |
| **`window` / `navigator` / `matchMedia` during SSR** | `ReferenceError: window is not defined` | Gate capability checks (`hardwareConcurrency`, `deviceMemory`, `prefers-reduced-motion`, `localStorage`, `crypto.getRandomValues`) inside `useEffect` or `typeof window !== 'undefined'` guards. |
| **WebGL Multiple Contexts / Stuck Loop** | Mid-range Android crash or hot battery | Render **at most 1** `<Canvas>` on the entire site (Hero only). Menu tilt cards are pure CSS 3D transforms. |

### 2.3 Windows PowerShell 5.1 & Git Bash Caveats

This workspace runs **Windows PowerShell 5.1** (not PowerShell 7+ and not bash):

| Caveat | Avoid (Breaks in PS 5.1) | Use Instead (PS 5.1 Safe) |
| :--- | :--- | :--- |
| **Command chaining** | `npm install && npm run dev` | `npm install; if ($?) { npm run dev }` (or check `$LASTEXITCODE -eq 0`) |
| **Env var inline in npm scripts** | `"test:utc": "TZ=UTC vitest run"` | Install `cross-env` (`"test:utc": "cross-env TZ=UTC vitest run"`) so tests work identically on Windows, macOS, and Linux CI! |
| **File copy / cleanup** | `cp .env.example .env.local` / `rm -rf .next` | `Copy-Item .env.example .env.local` / `Remove-Item -Recurse -Force .next` |
| **Line endings (CRLF vs LF)** | Default Windows CRLF in `.sql` / `.yml` / `.sh` | Commit `.gitattributes` enforcing `eol=lf` for `*.sql`, `*.yml`, `*.ts`, `*.tsx`, `*.css`, `*.md`. |
| **Quoting JSON / curl arguments** | `curl -X POST -d '{"tags":["menu"]}'` | Use `curl.exe` (not PS `Invoke-WebRequest` alias `curl`) or `Invoke-RestMethod -Method Post -ContentType 'application/json' -Body '{"tags":["menu"]}'`. |
| **Supabase migrations** | Requiring Docker Desktop for `supabase start` | Apply `0001` → `0002` → `0003` directly in **Supabase Dashboard → SQL Editor** (zero local Docker needed!). |

---

## 3. ₹0/Month Free-Tier Ceiling Audit

### 3.1 Platform Quotas vs. Projected Usage

*(Baseline projection: **local Assam cloud kitchen** along Jorhat Bypass – Dergaon receiving ~150 visits/day = **4,500 visits/month** and ~15–25 orders/day = **450–750 orders/month**, scaling up to a busy scenario of **15,000 visits/month**.)*

| Platform / Resource | Hard Free-Tier Ceiling | Projected Usage (4,500 visits/mo) | Busy Scenario (15,000 visits/mo) | Headroom & Notes |
| :--- | :--- | :--- | :--- | :--- |
| **Vercel Hobby — Fast Data Transfer (Bandwidth)** | **100 GB / mo** | ~1.2–2.2 GB / mo *(~150–400 KB HTML+JS+fonts per cold visit; cached after)* | ~4–6 GB / mo | **>94% headroom.** 3D chunk (~190 KB gz) skipped on low-RAM phones. |
| **Vercel Hobby — Fast Origin Transfer** | **10 GB / mo** | <0.2 GB / mo | <0.5 GB / mo | **>95% headroom.** |
| **Vercel Hobby — Function Invocations** | **1,000,000 / mo** | ~2,500–6,000 / mo *(5-min ISR + `/admin` + 10 health pings)* | ~10,000–20,000 / mo | **>98% headroom.** Middleware/proxy scoped **strictly** to `/admin/:path*`. |
| **Vercel Hobby — CDN Requests** | **1,000,000 / mo** | ~25,000–45,000 / mo | ~80,000–140,000 / mo | **>86% headroom.** |
| **Vercel Hobby — Active CPU** | **4 CPU-hrs / mo** | <0.1 CPU-hr / mo | <0.3 CPU-hr / mo | **>92% headroom.** |
| **Vercel Hobby — Image Transformations** | **5,000 / mo** | **0 / mo** | **0 / mo** | Enforced via `images: { unoptimized: true }`. |
| **Vercel Hobby — Max Function Duration** | **300 s** | <0.5 s typical | <0.5 s typical | `/api/health` aborts after 8 s. |
| **Vercel Hobby — Build Minutes** | Fair-use generous (~6,000 min/mo) | ~10–30 min / mo *(~1–2 min/build)* | ~30 min / mo | Vast headroom. |
| **Supabase Free — PostgreSQL DB** | **500 MB** | **<2 MB** *(22 items + 5 cats + 1 settings + 1 admin)* | <5 MB *(even with 200 items)* | **>99% headroom.** No order/PII rows stored. |
| **Supabase Free — Storage** | **1 GB** *(50 MB max/file)* | **~1.8 MB** *(22 × ≤80 KB WebP)* | ~10 MB *(with photo history)* | **>99% headroom.** Bucket hard-capped at `512 KB`; old images deleted on replace. |
| **Supabase Free — Uncached + Cached Egress** | **5 GB** uncached + **5 GB** cached / mo | **DB:** ~15 MB/mo<br>**Photos:** ~0.6–1.4 GB/mo *(if all 22 have photos & cold browser cache)* | **DB:** ~40 MB/mo<br>**Photos:** ~2.0–4.5 GB/mo | **First ceiling to watch!** Keep photos ≤55–80 KB WebP & `cacheControl: '31536000'` so repeat local diners hit browser cache. |
| **Supabase Free — Auth MAU** | **50,000 MAU** | **1–2 MAU** (kitchen owner only) | 1–5 MAU | **>99.99% headroom.** Public signups disabled. |
| **Supabase Free — Backups** | **None included** | Manual SQL dump / Git seed | Manual monthly export | `0003_seed_menu.sql` acts as reproducible menu backup; export CSV of edits quarterly. |
| **Supabase Free — Inactivity Pause** | **Pauses after 7 days low activity** | Prevented by GitHub Actions cron every **3 days** | Always active organically | Restorable for 1 yr in dashboard if missed. |
| **GitHub Actions — Public Repo** | **Unlimited** free minutes *(Linux)* | **~3 min / mo** *(10 runs × ~15 s)* | ~3 min / mo | **60-day pause rule!** Auto-disables scheduled workflows after 60 days with **no commits** (cron runs themselves do NOT reset the timer). |
| **GitHub Actions — Private Repo** | **2,000 min / mo** *(Linux 1:1)* | **~3 min / mo** | ~3 min / mo | **>99.8% headroom.** Private repos do **not** hit the 60-day public-repo cron pause (but check billing/quota email). |
| **GitHub Actions Cron Drift** | Best-effort scheduler | ±15–60 min drift | ±15–60 min drift | Harmless for a 3-day ping vs 7-day pause window. |

### 3.2 Realistic Monthly Capacity Supported Comfortably at ₹0/Month

- **Daily Visitors:** **~300–500 unique visitors / day** (`9,000–15,000 / month`) comfortably — limited primarily by **Supabase Storage egress** if every dish has an uncached 80 KB photo.
- **Monthly Orders (WhatsApp deep link):** **Effectively unlimited by infra** (orders go directly client → WhatsApp, costing **0** server/DB writes!). At a typical 8–12% visit-to-order conversion, **~750–1,800 orders/month** (`25–60 orders/day`) run comfortably at ₹0/month.
- **Practical Operational Bottleneck:** Before hitting *any* ₹0 hosting ceiling, the kitchen owner will hit the **human WhatsApp triage bottleneck** (~35–50 orders/day manually verified), which is the natural trigger for Phase-2 optional `orders` DB logging.

### 3.3 Keep-Alive Reliability Notes

1. Set `SITE_HEALTH_URL` as a **GitHub Repository Variable** (under *Settings → Secrets and variables → Actions → Variables*, NOT Secrets, since `/api/health` is public).
2. Cron expression `0 4 */3 * *` (04:00 UTC = 09:30 AM IST) fires days `1, 4, 7, 10, 13, 16, 19, 22, 25, 28, 31` — max gap is **3 days** (well under 7-day pause).
3. On a **public repo**, set a calendar reminder every **55 days** (or enable Dependabot) so commits prevent GitHub from disabling the scheduled workflow.
4. Keep-alive caveat: Supabase's internal inactivity heuristic can evolve; verify after the first 2 weeks in Supabase Dashboard that project status stays `Healthy / Active`.

### 3.4 Commercial Terms Awareness & Zero-Cost Fallback

| Hosting Option | Monthly Cost | Commercial Use Allowed? | Key Trade-off |
| :--- | :---: | :---: | :--- |
| **Vercel Hobby** *(current plan spec)* | ₹0 | **No — personal/non-commercial only** | Easiest Next.js DX & ISR, but violates Hobby ToS for a revenue-generating cloud kitchen; risk of suspension/forced upgrade to Pro ($20/mo). |
| **Cloudflare Workers / Pages (`@opennextjs/cloudflare`)** | ₹0 *(Paid $5/mo if >100k req/day)* | **Yes — explicitly permitted** | 100k req/day free, unlimited static assets, 10 ms CPU/invocation on Free (watch SSR cold CPU). Zero DB schema changes required! |
| **Vercel Pro** *(upgrade path)* | $20/mo/seat | **Yes** | Upgrade once kitchen order revenue comfortably justifies ~₹1,700/mo hosting. |

---

## 4. Security, Privacy & Abuse Risk Register

Ranked by **Risk Score = Likelihood (1–5) × Impact (1–5)**: **Critical (16–25)** · **High (10–15)** · **Medium (5–9)** · **Low (1–4)**.

| Rank | Risk | L × I | Severity | Mitigation Strategy | Owner |
| :-: | :--- | :---: | :---: | :--- | :--- |
| 1 | **WhatsApp `wa.me` client-side message tampering** (customer edits price, claims free delivery, fakes zone, or sends Sunday item on Tuesday before pressing Send) | `4 × 3 = 12` | **High** | Honest zero-cost control: **no fake client-side HMAC**. Execute Doc 03 §5.2 **10-second Kitchen Owner Verification SOP** (check time/zone/price against `/admin/menu`, use free WhatsApp Business Quick Replies `/ok`, `/pre`, `/fix`, `/out`, verify incoming UPI UTR on owner's bank app — never trust screenshots). Optional Phase-2 `orders` table + server pricing if >35 orders/day. | Kitchen Owner / Ops |
| 2 | **Vendor Terms Risk (Vercel Hobby commercial policy)** | `3 × 4 = 12` | **High** | Flag explicitly for user sign-off before go-live. Keep Next.js code vendor-neutral (standard Web APIs, `images.unoptimized: true`, no Vercel KV/Blob lock-in) so migrating to **Cloudflare Workers (`@opennextjs/cloudflare`, ₹0 commercial-OK)** takes <1 hour if desired. | User / Owner |
| 3 | **RLS misconfiguration / missing `is_admin()` check** (allowing public writes or hiding sold-out items unintentionally) | `2 × 5 = 10` | **High** | Enable RLS on all 4 tables in `0002_rls_and_storage.sql`. Gate every write policy with `public.is_admin()` (`SECURITY DEFINER`, `SET search_path = ''`). Revoke `PUBLIC` execute on `is_admin()`. Run negative tests in Phase 1 (verify `anon` `INSERT`/`UPDATE`/`DELETE` fails with `401`/`403` and non-admin JWT fails!). | Dev / Reviewer |
| 4 | **Weak admin password / stolen owner session / public signups left ON** | `2 × 5 = 10` | **High** | **Disable "Allow new users to sign up"** & anonymous sign-ins in Supabase Auth immediately. Use 16+ char unique password manager password + **enable TOTP MFA** if supported on owner flow (or strong passphrase + regular rotation). Verify `auth.getUser()` server-side in middleware + layout + `/api/revalidate`. | User / Owner |
| 5 | **Storage upload abuse** (MIME spoofing, SVG XSS, oversized files, orphan accumulation) | `2 × 4 = 8` | **Medium** | Bucket `menu-images` strictly restricts `allowed_mime_types = ['image/webp','image/jpeg','image/png']` (**no `image/svg+xml`!**), `file_size_limit = 524288` (512 KB), and write policies require `public.is_admin()`. Client compresses to ≤80 KB WebP; `next.config.ts` sets `X-Content-Type-Options: nosniff`. Best-effort cleanup deletes replaced/deleted images. Optional hardening: verify `image_url` starts with project's Supabase Storage origin. | Dev |
| 6 | **`/api/revalidate` auth bypass or spam abuse** | `2 × 3 = 6` | **Medium** | Require authenticated Supabase session + `supabase.rpc('is_admin')` (401/403 otherwise). Zod-validate `tags` strictly against whitelist (`menu-items`, `categories`, `store-settings`, `menu`). Never leak stack traces. Optional `REVALIDATE_SECRET` stored server-only in Vercel env vars. | Dev |
| 7 | **Zero `service_role` key leakage** | `1 × 5 = 5` | **Medium** | **Architecture confirms ZERO usage of `SUPABASE_SERVICE_ROLE_KEY`** anywhere in app code, `.env.local`, or Vercel env vars. All admin actions run via owner JWT + RLS. Add `.env*` (except `.env.example`) to `.gitignore` and scan repo before every push. | Dev |
| 8 | **Next.js API / Route Handler rate-limit gaps on free tier** (bot hammering `/api/health` or `/admin/login`) | `2 × 2 = 4` | **Low** | `/api/health` is read-only PK lookup (`WHERE id = 1`, <150 bytes) with 8 s timeout; no unauthenticated mutating `POST` routes exist. Supabase Auth applies built-in rate limits (`429`) on `/admin/login`. If bot spam ever hits `/api/health`, put Cloudflare free WAF rate-limit rule in front or require lightweight header check. | Dev |
| 9 | **Customer PII exposure** (name, phone, address leaked from database/logs) | `1 × 4 = 4` | **Low** | **Zero customer PII is transmitted to or stored on Vercel/Supabase servers.** Checkout form builds the `wa.me` deep link purely client-side and hands off directly to WhatsApp. Do **not** log form payloads to console/analytics. | Architecture (Verified) |

---

## 5. Phased Implementation Roadmap (Phase 0 → Phase 5)

> All shell commands below are **Windows PowerShell 5.1 safe** (no `&&` chaining, no POSIX-only commands). Execute phases strictly in order; do not start the next phase until the current phase's Exit Criteria pass.

### Phase 0 — Repo, Git, Tooling & Environment Setup (Windows)

**Goal:** Clean Next.js App Router TypeScript workspace with pinned compatible dependencies, Tailwind v4, lint/typecheck scripts, and Windows LF discipline.

- **Deliverables / Files to Create:**
  - Next.js App Router project in `c:\Users\KIIT\Downloads\Bogenvolia` (`src/`, TypeScript, ESLint, Tailwind CSS v4, App Router).
  - `.gitattributes` (enforce `eol=lf` on `*.sql`, `*.yml`, `*.ts`, `*.tsx`, `*.css`, `*.md`).
  - `.nvmrc` (`22`) and `.env.example` (matching Doc 01 §7.1 — zero secrets, zero `SUPABASE_SERVICE_ROLE_KEY`).
  - Updated `.gitignore` verifying `.env.local` is ignored.
  - `next.config.ts` (`images: { unoptimized: true }`, security headers from Doc 01 §5.3 keeping `camera=(self)`).
  - Install dependencies: `three`, `@types/three`, `@react-three/fiber@^9`, `@react-three/drei@^10`, `motion` (or `framer-motion`), `lucide-react`, `zustand@^5`, `zod` (version chosen in §5.6), `@supabase/supabase-js`, `@supabase/ssr`, `clsx`, `tailwind-merge`; dev: `vitest`, `cross-env`, `@playwright/test`.
- **PowerShell 5.1 Verification Commands:**
  ```powershell
  node -v; npm -v
  npm run typecheck; if ($?) { npm run lint }; if ($?) { npm run build }
  git check-ignore .env.local
  ```
- **Exit Criteria:**
  - Zero `ERESOLVE` peer-dependency errors in `npm install`.
  - Clean `typecheck`, `lint`, and `build` succeed with React 19 + Next.js + Tailwind v4.
  - `.env.local` confirmed git-ignored; zero secrets committed.

---

### Phase 1 — Supabase Project, SQL Migrations, RLS, Storage Bucket & 22-Item Seed

**Goal:** Live Supabase project in **Mumbai (`ap-south-1`)** with verified schema, airtight RLS, `menu-images` bucket, owner admin account, and exact 22-item seed.

- **Deliverables / Files to Create:**
  - `supabase/migrations/0001_initial_schema.sql` (from Doc 01 §4.1).
  - `supabase/migrations/0002_rls_and_storage.sql` (from Doc 01 §4.2).
  - `supabase/migrations/0003_seed_menu.sql` (from Doc 01 §4.3, **with aligned `delivery_zones` strings**!).
  - `supabase/README.md` (SQL Editor runbook + owner onboarding SQL).
  - `src/types/database.ts`, `src/types/domain.ts`, `src/lib/constants.ts`.
  - `src/lib/supabase/{anon,browser,server,middleware}.ts`.
  - `.env.local` populated locally with `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `NEXT_PUBLIC_SITE_URL`.
- **PowerShell 5.1 / SQL Verification Commands:**
  - Run `0001` → `0002` → `0003` in Supabase Dashboard → SQL Editor; re-run `0003` once more to verify idempotency.
  - Verify item counts via SQL: `snacks=6, thali=4, pulao-fried-rice=6, curry=4, sunday-special=2` (**total = 22**).
  - Disable public signups & anonymous sign-ins in Supabase Auth Dashboard; create owner user; insert UUID into `public.admin_users`.
  - Test RLS negative case from PowerShell (expect `401`/`403` error):
    ```powershell
    $envUrl = "https://<YOUR_REF>.supabase.co/rest/v1/menu_items"
    $anonKey = "<YOUR_ANON_KEY>"
    try {
      Invoke-RestMethod -Method Post -Uri $envUrl -Headers @{ apikey = $anonKey; Authorization = "Bearer $anonKey"; "Content-Type" = "application/json" } -Body '{"name":"Hack"}'
    } catch { Write-Host "RLS Blocked as expected: $($_.Exception.Response.StatusCode)" }
    ```
- **Exit Criteria:**
  - All 5 categories & 22 items read cleanly via `anon` key.
  - `anon` write blocked (`401`/`403`); `admin_users` unreadable by `anon`.
  - `menu-images` bucket shows `public = true`, `file_size_limit = 524288`, MIME allowlist = `webp, jpeg, png` (**no SVG**).
  - Zero `SUPABASE_SERVICE_ROLE_KEY` in `.env.local` or codebase.

---

### Phase 2 — Design System, Public Storefront & Procedural 3D Hero (with 2D Fallback)

**Goal:** Lush *Sunlit Botanical Kitchen Board* storefront matching flyer tokens, instant SSR HTML, cookie-free cached reads, WCAG AA contrast, and GPU-safe 3D hero with automatic 2D fallback.

- **Deliverables / Files to Create:**
  - `src/app/globals.css` (Tailwind v4 `@theme` tokens from Doc 02 §1.3 + `.bg-parchment-grain` + `.tabular-price`).
  - `src/app/layout.tsx` (`Pacifico` + `Plus Jakarta Sans` via `next/font/google`, `MotionConfig reducedMotion="user"`), `not-found.tsx`, `error.tsx`, `robots.ts`, `sitemap.ts`.
  - `src/lib/data/storefront.ts` (cookie-free cached loaders with `CACHE_TAGS` + `revalidate = 300`).
  - `src/components/ui/{DietaryBadge,BrushRibbon,BotanicalFlourishes,ToastProvider,Skeletons}.tsx`.
  - `src/components/three/{HeroCanvas,HeroScene,HeroFallback2D,WebGLErrorBoundary}.tsx` (`'use client'` dynamic `ssr: false` wrapper, `dpr={[1, 1.5]}`, `IntersectionObserver` pause, `hardwareConcurrency <= 4` / `deviceMemory <= 4` / `saveData` / `prefers-reduced-motion` fallback gate, `webglcontextlost` recovery).
  - `src/components/storefront/{HeroSection,StatusInfoStrip,CategoryStickyBar,SundaySpecialBanner,MenuGrid,DishCard,Footer}.tsx`.
  - `src/app/(storefront)/{layout,page}.tsx`.
- **PowerShell 5.1 Verification Commands:**
  ```powershell
  npm run typecheck; if ($?) { npm run lint }; if ($?) { npm run build }
  # Verify no direct ssr:false in Server Components and no service_role references
  Select-String -Path "src\app\**\*.tsx" -Pattern "ssr:\s*false"
  Select-String -Path "src\**\*.ts","src\**\*.tsx" -Pattern "SERVICE_ROLE"
  ```
- **Exit Criteria:**
  - All 5 categories & 22 items render accurately at `375px` mobile and `1440px` desktop with zero horizontal overflow.
  - Dietary filter (`All | Veg | Egg | Non-Veg`) and quick search filter instantaneously client-side.
  - 3D hero pauses when scrolled off-screen; forcing `prefers-reduced-motion: reduce` swaps cleanly to 2D fallback without errors.
  - Zero console errors, zero WCAG contrast regressions (`#FFFFFF` on `#DE1F7B`, `#B81462` for small magenta text on parchment).

---

### Phase 3 — Zustand Cart Engine, IST Availability State Machine & WhatsApp Checkout

**Goal:** Bulletproof client-side commerce logic with SSR-safe hydration, exact IST timezone handling, dynamic ₹350 progress bar, catalog reconciliation, and clean `wa.me` deep-link checkout.

- **Deliverables / Files to Create:**
  - `src/lib/{ist-time,pricing,whatsapp,validators,utils}.ts`.
  - `src/store/cart-store.ts` (`skipHydration: true`, `safeStorage` try/catch, `${itemId}::${variantLabel}` composite key, quantity caps, `reconcileWithCatalog()`).
  - `src/hooks/use-has-hydrated.ts`.
  - `src/components/storefront/{FloatingCartBar,CartDrawer,CheckoutModal}.tsx`.
  - Unit tests: `tests/unit/ist-time.test.ts` (all 13 rows from Doc 03 §2.4!) and `tests/unit/pricing-whatsapp.test.ts` (boundary `349`/`350`/`351`, fee `0`, Half+Full coexistence, `BCK-MMDD-XXXX` format, ≤2000-char compact fallback, phone normalization).
- **PowerShell 5.1 Verification Commands:**
  ```powershell
  npx cross-env TZ=UTC vitest run
  if ($?) { npx cross-env TZ=America/New_York vitest run }
  if ($?) { npx cross-env TZ=Asia/Kolkata vitest run }
  npm run typecheck; if ($?) { npm run build }
  ```
- **Exit Criteria:**
  - All 13 IST test rows pass identically under `UTC`, `America/New_York`, and `Asia/Kolkata`.
  - Zero React 19 hydration warnings (#418/#425) when refreshing `/` with items already in `localStorage` (`bck-cart-v1`).
  - Adding Half & Full of the same biryani produces 2 separate lines.
  - Exact ₹350 boundary updates progress bar, cart summary, checkout modal, and WhatsApp message consistently via `calculatePricing()`.
  - WhatsApp handoff generates valid `https://wa.me/916000828789?text=...` URL, includes Copy Order Message backup, and never auto-clears cart before user confirms.

---

### Phase 4 — Mobile-First Admin Dashboard (`/admin/login`, `/admin`) & On-Demand Revalidation

**Goal:** Single-hand portrait-phone kitchen CMS protected by 3 auth layers + RLS, client WebP compression (≤80 KB, ≤800×800 px), orphan cleanup, and instant cache revalidation.

- **Deliverables / Files to Create:**
  - `src/middleware.ts` *(Next.js 15)* OR `src/proxy.ts` *(Next.js 16)* matching `/admin/:path*` only.
  - `src/app/api/health/route.ts` (`force-dynamic`, `no-store`, `store_settings` PK ping, 8 s abort timeout).
  - `src/app/api/revalidate/route.ts` (verifies `auth.getUser()` + `rpc('is_admin')`, Zod tag whitelist, `revalidateTag` + `revalidatePath('/')`).
  - `src/lib/{image-compress,revalidate-client}.ts`.
  - `src/app/admin/layout.tsx` (`noindex`), `src/app/admin/login/page.tsx`.
  - `src/app/admin/(protected)/{layout,page}.tsx`, `menu/page.tsx`, `categories/page.tsx`, `settings/page.tsx`.
  - `src/components/admin/{AdminHeader,KitchenStatusCard,MenuItemRow,MenuItemModal,ImageUploader,SettingsForm}.tsx`.
- **PowerShell 5.1 Verification Commands:**
  ```powershell
  npm run typecheck; if ($?) { npm run lint }; if ($?) { npm run build }
  # Smoke-test health & unauthenticated revalidate rejection against running server
  Invoke-RestMethod -Uri "http://localhost:3000/api/health"
  try {
    Invoke-RestMethod -Method Post -Uri "http://localhost:3000/api/revalidate" -ContentType "application/json" -Body '{"tags":["menu"]}'
  } catch { Write-Host "Revalidate blocked as expected: $($_.Exception.Response.StatusCode)" }
  ```
- **Exit Criteria:**
  - Unauthenticated `/admin` redirects to `/admin/login`; `POST /api/revalidate` returns `401`.
  - Toggle Sold Out / edit Half & Full price / toggle `force_closed` → live `/` reflects change within **~1–2 seconds**.
  - Uploading a 2–4 MB phone photo compresses to **≤80 KB WebP, ≤800×800 px** under `dishes/{slug}/{ts}-{shortId}.webp`; replacing/deleting cleans up old file in `menu-images`.
  - All `/admin` interactive elements meet **≥44×44 px** tap targets at `375px` width with `inputMode="numeric"` on ₹ fields.

---

### Phase 5 — Mobile Performance Audit, E2E Verification, Keep-Alive Cron & Deployment

**Goal:** Production launch verified on mid-range Android 4G simulation, Playwright E2E green, GitHub Actions keep-alive active, and owner handoff complete.

- **Deliverables / Files to Create:**
  - `.github/workflows/keep-alive.yml` (`0 4 */3 * *` UTC = 09:30 AM IST + `workflow_dispatch`, reads `vars.SITE_HEALTH_URL`).
  - `tests/e2e/storefront.spec.ts` (Chromium desktop + 375×812 mobile emulation: browse, filter Veg/Egg/Non-Veg, Half+Full cart, ₹350 progress bar, checkout Zod errors, WhatsApp URL assertion, Sold Out UI, `/admin` auth redirect).
  - Production Vercel deployment (or Cloudflare Workers via `@opennextjs/cloudflare` if chosen in §5.6) with env vars configured.
  - Owner quick-reference card (WhatsApp Business Quick Replies `/ok`, `/pre`, `/fix`, `/out` + 10-second verification SOP + Supabase 14-day active check).
- **PowerShell 5.1 Verification Commands:**
  ```powershell
  npx playwright test --project=chromium
  Invoke-RestMethod -Uri "https://<DEPLOYED_DOMAIN>/api/health"
  ```
- **Exit Criteria:**
  - Lighthouse Mobile (Slow 4G / 4× CPU throttle) meets Doc 02 §4.1 targets: **LCP ≤ 2.5s**, **INP ≤ 200ms**, **CLS ≤ 0.05**, core JS **≤ 180 KB gz**, lazy 3D chunk **≤ 230 KB gz**.
  - Playwright E2E suite passes 100% locally and against production smoke URL.
  - `Keep Supabase Awake` GitHub Actions workflow passes manual `workflow_dispatch` with HTTP `200`.
  - Real phone test: owner logs into `/admin` on 4G, toggles one item Sold Out, verifies live menu updates, toggles back Available, and places one end-to-end test WhatsApp order to `+91 6000828789`.
  - Calendar reminder set every **55 days** (if public repo) to keep GitHub Actions cron active.

---

### 5.6 Open Decisions Checklist for User Sign-Off (Complete Before Phase 0)

Please confirm each item below before scaffolding begins:

- [ ] **1. Free Delivery Boundary:** `subtotal >= 350` *(Recommended — ₹350 flat qualifies for free delivery)* vs `subtotal > 350` *(strictly ₹351+)*
- [ ] **2. Default Delivery Fee Below ₹350:** `₹30` *(Recommended)* vs another INR value (or `₹0` always free)
- [ ] **3. NH-37 Delivery Zones List:** Confirm the 10 default corridor areas (`Jorhat Bypass`, `Choladhara / Tarajan Edge`, `Pulibor`, `Kenduguri`, `Kokilamukh Rd Jn`, `Dhekorgorah`, `Kakodonga`, `Dergaon Chariali`, `Dergaon Town / PTC`, `Other (within Jorhat Bypass - Dergaon)`)
- [ ] **4. Display Script Font:** `Pacifico` *(Recommended — rounder, crisp on mobile)* vs `Shrikhand` *(bolder vintage poster feel)*
- [ ] **5. Egg Dietary Badge Style:** `'cloud_kitchen'` *(Recommended — amber circle-in-square for fast egg vs meat scanning)* vs `'strict_fssai'` *(red triangle-in-square + "Egg" micro-label)*
- [ ] **6. Hero 3D Centerpiece (v1):** Procedural R3F brass thali + biryani handi *(Recommended — 0 KB `.glb` risk)* vs future custom `.glb` / photo cutout
- [ ] **7. Framework Versions:** **Next.js 16** (`proxy.ts`, Node.js runtime, Turbopack default, `revalidateTag(tag, profile)`) vs **Next.js 15.5** (`middleware.ts`, Edge runtime) — and **Zod v3.24** vs **Zod v4**
- [ ] **8. Hosting Terms Decision:** **Vercel Hobby** *(₹0, note non-commercial ToS restriction!)* vs **Cloudflare Workers / Pages (`@opennextjs/cloudflare`)** *(₹0, commercial use explicitly permitted)* vs **Vercel Pro** *($20/mo)*
- [ ] **9. GitHub Repository Visibility:** Public *(unlimited free Actions minutes; requires 1 commit/60 days to keep cron alive)* vs Private *(2,000 free min/mo; no 60-day cron pause)*
- [ ] **10. Admin Owner Email & Password Setup:** Confirm which email will be created in Supabase Auth for `/admin/login` *(do NOT share the password in chat — enter it directly in Supabase Dashboard during Phase 1)*.
