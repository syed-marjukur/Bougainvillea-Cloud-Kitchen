# 01 — System & Backend Architecture Specification

**Project:** Bougainvillea Cloud Kitchen  
**Workspace:** `c:\Users\KIIT\Downloads\Bogenvolia`  
**Status:** Planning Specification (Strict Planning Mode — no code or scaffolding created)  
**Operating Budget:** Strictly **₹0 / month** (Vercel Hobby + Supabase Free Tier + GitHub Actions Free)  
**Owner Contact (WhatsApp):** `+91 6000828789` → `https://wa.me/916000828789?text=...`  
**Service Area:** Jorhat Bypass to Dergaon (Assam, NH-37 / AH-1 corridor)  
**Operating Hours:** 9:00 AM – 9:00 PM IST (`Asia/Kolkata`) daily  
**Free Delivery Offer:** Free delivery on orders above ₹350 *(see boundary decision flag in §1.3 & §4.3)*

---

## Table of Contents

1. [Executive Architecture Overview & System Diagram](#1-executive-architecture-overview--system-diagram)
2. [Complete Next.js App Router Directory Tree](#2-complete-nextjs-app-router-directory-tree)
3. [Data Fetching & Caching Strategy](#3-data-fetching--caching-strategy)
4. [PostgreSQL Schema DDL & Complete Idempotent Seed Blueprint](#4-postgresql-schema-ddl--complete-idempotent-seed-blueprint)
5. [Security & Supabase Row Level Security (RLS) Matrix](#5-security--supabase-row-level-security-rls-matrix)
6. [Image Pipeline Plan (Client-Side WebP Compression & Cleanup)](#6-image-pipeline-plan-client-side-webp-compression--cleanup)
7. [Zero-Cost Deployment Architecture & Operations](#7-zero-cost-deployment-architecture--operations)
8. [Cross-Document Alignment Checklist](#8-cross-document-alignment-checklist)

---

## 1. Executive Architecture Overview & System Diagram

### 1.1 Architectural Philosophy

Bougainvillea Cloud Kitchen is a hyper-local, single-kitchen food ordering storefront operating along the **Jorhat Bypass – Dergaon** corridor on a strict **₹0/month** infrastructure budget. Instead of running a heavy e-commerce backend, payment gateway, or paid WhatsApp Business API, the system adopts a **Cache-First Storefront + WhatsApp Deep-Link Checkout + Mobile Admin CMS** architecture:

- **Public Storefront (`/`)** is statically/incrementally cached at the Vercel Edge/Data Cache layer with on-demand revalidation. Customers experience instant menu loads on 4G Android devices even if Supabase is cold, while DB query count stays near zero.
- **No Customer Accounts or Order Tables in Phase 1:** Ordering happens via a structured, pre-filled `https://wa.me/916000828789?text=...` deep link generated deterministically from the client cart (Zustand + `localStorage`). This eliminates PCI/UPI webhook complexity, SMS OTP cost, and PII storage liability.
- **Zero-Exposure Admin CMS (`/admin`)** uses Supabase Auth (Email/Password, public signups disabled) with `@supabase/ssr` HTTP-only session cookies, verified server-side against `public.admin_users` via `public.is_admin()`. Every mutation writes to Supabase under strict RLS, then triggers `POST /api/revalidate` so customers see updated prices, Sold Out toggles, or emergency closures within ~1–2 seconds.
- **Proactive Keep-Alive:** Supabase Free Tier pauses inactive projects after 7 days. A GitHub Actions cron runs every 3 days (`0 4 */3 * *` UTC = 09:30 AM IST) calling `GET /api/health`, which executes a lightweight `SELECT` against `public.store_settings`.

### 1.2 Shared Canonical Brand & Contract Registry

| Contract Key | Canonical Value |
| :--- | :--- |
| **Brand Name** | `Bougainvillea Cloud Kitchen` |
| **Taglines** | `"Good Food ❤️ Good Mood"` · `"Freshly Cooked Always"` · `"Real Ingredients, Homemade Taste With Love"` · `"Quality Ingredients • Homemade Taste • Hygienic & Fresh"` · `"Rice • Spices • Happiness"` · `"Wholesome Meals"` |
| **WhatsApp Number** | `+91 6000828789` (digits only in DB/URL: `916000828789`) |
| **Operating Hours** | `9:00 AM – 9:00 PM IST` (`open_hour_ist: 9`, `close_hour_ist: 21`, timezone: `Asia/Kolkata`) |
| **Delivery Corridor** | `Jorhat Bypass to Dergaon` (Assam, NH-37 / AH-1 corridor) |
| **Free Delivery Threshold** | Configurable default `350` (₹350); fee below threshold default `30` (editable to `0`) |
| **Stack** | Next.js App Router (TypeScript), React 19, Tailwind CSS v4, Framer Motion, Lucide React, `@react-three/fiber` v9, `@react-three/drei` v10, `three`, Zustand (`localStorage`), Supabase (PostgreSQL + RLS + Auth + Storage), Zod |
| **Accent Themes** | `'saffron' \| 'magenta' \| 'forest' \| 'purple'` |
| **Dietary Types** | `'veg' \| 'egg' \| 'non_veg'` |

### 1.3 Open Decision Flag — Free Delivery Boundary (`>= 350` vs `> 350`)

> **Sign-off Required Before Implementation:**  
> Marketing copy states **"Free delivery on orders above ₹350"**.
> - Option A (**Recommended — Customer Goodwill**): `subtotal >= free_delivery_threshold` (`₹350` qualifies for free delivery). Avoids frustrating complaints when an order lands on exactly ₹350 (e.g., Chicken Curry Full ₹200 + Hyderabadi Biryani Half ₹150 = ₹350).
> - Option B (**Literal Copy**): `subtotal > free_delivery_threshold` (`₹351+` qualifies).
>
> Schema stores only the numeric threshold (`free_delivery_threshold = 350`). Both `01-system-architecture.md` and `03-commerce-and-admin-spec.md` isolate the comparison inside a single pure helper (`lib/pricing.ts` → `isFreeDeliveryUnlocked`) controlled by one boolean constant (`FREE_DELIVERY_INCLUSIVE = true` pending sign-off).

### 1.4 High-Level System Architecture Diagram

```mermaid
flowchart TB
    subgraph ClientLayer["Customer Browser (Mobile 4G / Desktop)"]
        UI["Storefront UI + R3F 3D Hero (lazy dynamic)"]
        CART["Zustand Cart Store (localStorage)"]
        WA_LINK["wa.me/916000828789 Deep Link"]
        UI --> CART --> WA_LINK
    end

    subgraph AdminLayer["Kitchen Owner Phone / Browser"]
        ADMIN_UI["/admin Dashboard (Touch-First CMS)"]
        COMPRESS["Client-Side WebP Compressor (<=80KB, <=800x800)"]
        ADMIN_UI --> COMPRESS
    end

    subgraph Vercel["Vercel Hobby (Rs 0 / month)"]
        EDGE["Edge CDN / Next.js Full-Route & Data Cache"]
        SSR_PUB["Public Server Components (cookie-free anon client)"]
        SSR_ADM["/admin Server Components + middleware/proxy (@supabase/ssr)"]
        API_REV["POST /api/revalidate (auth + is_admin check)"]
        API_HLTH["GET /api/health (no-store DB ping)"]
    end

    subgraph Supabase["Supabase Free Tier (Rs 0 / month)"]
        PG[("PostgreSQL + RLS: categories, menu_items, store_settings, admin_users")]
        AUTH["Supabase Auth (Email/Password, signups disabled)"]
        STOR["Storage Bucket: menu-images (public read, admin write)"]
    end

    subgraph External["External & Automation"]
        WA_APP["WhatsApp App / WhatsApp Web"]
        GHA["GitHub Actions Cron (every 3 days, 09:30 IST)"]
    end

    UI -- "HTTPS GET /" --> EDGE --> SSR_PUB
    SSR_PUB -- "Cached read (anon, no cookies)" --> PG
    UI -- "Public WebP image GET" --> STOR
    WA_LINK -- "Opens pre-filled order" --> WA_APP

    ADMIN_UI -- "Sign in / session refresh" --> AUTH
    ADMIN_UI -- "CRUD via @supabase/ssr" --> SSR_ADM
    SSR_ADM -- "Authenticated JWT" --> PG
    COMPRESS -- "PUT compressed .webp (admin RLS)" --> STOR
    ADMIN_UI -- "After mutation" --> API_REV
    API_REV -- "Verify JWT + is_admin(), revalidateTag()" --> EDGE

    GHA -- "GET /api/health (every 72h)" --> API_HLTH
    API_HLTH -- "SELECT id FROM store_settings LIMIT 1" --> PG
```

### 1.5 Write & Cache Revalidation Sequence (Admin Price / Sold-Out Update)

```mermaid
sequenceDiagram
    actor Owner as Kitchen Owner (/admin)
    participant AdminUI as Admin Client Component
    participant Supa as Supabase PG (RLS)
    participant RevAPI as POST /api/revalidate
    participant Cache as Vercel Data/Route Cache
    actor Cust as Customer (/)

    Owner->>AdminUI: Toggle Chicken Thali -> Sold Out (or edit price)
    AdminUI->>Supa: UPDATE menu_items SET is_available=false WHERE id=...
    Supa->>Supa: Evaluate RLS: public.is_admin() === true
    Supa-->>AdminUI: 200 OK (updated row)
    AdminUI->>RevAPI: POST /api/revalidate { tags: ["menu", "store-settings"] }
    RevAPI->>Supa: Verify session cookie + RPC public.is_admin()
    Supa-->>RevAPI: true
    RevAPI->>Cache: revalidateTag("menu"), revalidatePath("/")
    RevAPI-->>AdminUI: 200 { revalidated: true, at: ISO }
    Cust->>Cache: GET / (next request)
    Cache-->>Cust: Fresh HTML with Sold Out badge & updated timestamp
```

---

## 2. Complete Next.js App Router Directory Tree

> **Next.js Version Compatibility Note:** When scaffolding, verify whether `create-next-app` installs Next.js 15 (`src/middleware.ts`) or Next.js 16 (`src/proxy.ts` replacing `middleware.ts`, and `revalidateTag(tag, profile)`). The architecture below keeps auth logic inside `src/lib/supabase/middleware.ts` so the route-guard entry file stays a thin 5-line wrapper either way.

```text
bougainvillea-cloud-kitchen/
├── .github/
│   └── workflows/
│       └── keep-alive.yml                 # Cron every 3 days pinging /api/health
├── docs/
│   └── plan/
│       ├── 01-system-architecture.md      # This document
│       ├── 02-3d-ui-design-spec.md        # 3D UI/UX, flyer tokens, wireframes
│       └── 03-commerce-and-admin-spec.md  # Cart, IST rules, WhatsApp, Admin UX
├── supabase/
│   ├── migrations/
│   │   ├── 0001_initial_schema.sql        # Tables, triggers, constraints, indexes
│   │   ├── 0002_rls_and_storage.sql       # is_admin(), RLS policies, menu-images bucket
│   │   └── 0003_seed_menu.sql             # Idempotent seed: settings + 5 categories + 22 items
│   └── README.md                          # SQL Editor / CLI apply instructions
├── public/
│   ├── icons/                             # Favicon, apple-touch-icon, OG fallback
│   ├── images/                            # Static hero fallback / brand emblem WebP
│   └── manifest.webmanifest               # Optional PWA metadata (name, theme #0A3B2C)
├── src/
│   ├── app/
│   │   ├── layout.tsx                     # Root layout, Google Fonts (next/font), metadata, ToastProvider
│   │   ├── globals.css                    # Tailwind v4 @import + @theme brand tokens
│   │   ├── not-found.tsx                  # Branded 404 page
│   │   ├── error.tsx                      # Storefront error boundary
│   │   ├── robots.ts                      # Allow /, disallow /admin and /api
│   │   ├── sitemap.ts                     # Dynamic sitemap for /
│   │   ├── (storefront)/
│   │   │   ├── layout.tsx                 # Storefront shell (header strip, footer, floating cart bar)
│   │   │   └── page.tsx                   # Main single-page menu storefront (ISR cached)
│   │   ├── admin/
│   │   │   ├── layout.tsx                 # Admin shell (mobile-first, noindex metadata)
│   │   │   ├── login/
│   │   │   │   └── page.tsx               # Public login page (redirects to /admin if valid admin)
│   │   │   └── (protected)/
│   │   │       ├── layout.tsx             # Server Component auth gate: verifies session + is_admin()
│   │   │       ├── page.tsx               # Admin Overview: Kitchen kill-switch + quick Sold Out toggles
│   │   │       ├── menu/
│   │   │       │   └── page.tsx           # Full Menu Manager (search, inline price edit, add/edit/delete)
│   │   │       ├── categories/
│   │   │       │   └── page.tsx           # Category order, active toggle, Sunday-only flag
│   │   │       └── settings/
│   │   │           └── page.tsx           # Store settings (hours, threshold, delivery fee, zones, notices)
│   │   └── api/
│   │       ├── health/
│   │       │   └── route.ts               # GET /api/health (force-dynamic, DB SELECT ping)
│   │       └── revalidate/
│   │           └── route.ts               # POST /api/revalidate (admin-verified on-demand cache bust)
│   ├── components/
│   │   ├── three/
│   │   │   ├── HeroCanvas.tsx             # R3F Canvas wrapper (next/dynamic ssr:false)
│   │   │   ├── HeroScene.tsx              # Brass thali/handi + InstancedMesh petals + steam
│   │   │   ├── HeroFallback2D.tsx         # Zero-WebGL CSS parallax + SVG fallback
│   │   │   └── WebGLErrorBoundary.tsx     # Catches context loss / GPU errors gracefully
│   │   ├── storefront/
│   │   │   ├── HeroSection.tsx            # Hero wrapper + IntersectionObserver pause gate
│   │   │   ├── StatusInfoStrip.tsx        # Open/Closed IST pill, hours, phone, corridor
│   │   │   ├── CategoryStickyBar.tsx      # Category jump pills + dietary filter + search
│   │   │   ├── SundaySpecialBanner.tsx    # Active Sunday showcase vs locked Mon–Sat teaser
│   │   │   ├── MenuGrid.tsx               # Category sections & responsive card grid
│   │   │   ├── DishCard.tsx               # 3D tilt card, dietary badge, Half/Full toggle, Sold Out
│   │   │   ├── FloatingCartBar.tsx        # Sticky bottom summary bar when cart > 0
│   │   │   ├── CartDrawer.tsx             # Slide-up drawer + Rs 350 free delivery progress bar
│   │   │   ├── CheckoutModal.tsx          # Zod-validated WhatsApp checkout form
│   │   │   └── Footer.tsx                 # Forest green trust footer
│   │   ├── admin/
│   │   │   ├── AdminHeader.tsx            # Compact top bar + View Storefront + Sign Out
│   │   │   ├── KitchenStatusCard.tsx      # Force open/close toggle + notice presets
│   │   │   ├── MenuItemRow.tsx            # Touch-friendly inline price edit + Sold Out switch
│   │   │   ├── MenuItemModal.tsx          # Add/Edit dish modal + dynamic variant builder
│   │   │   ├── ImageUploader.tsx          # Camera/gallery picker + client WebP compressor preview
│   │   │   └── SettingsForm.tsx           # Store settings editor + delivery zones chips
│   │   └── ui/
│   │       ├── DietaryBadge.tsx           # Veg / Egg / Non-Veg FSSAI-style indicator
│   │       ├── ToastProvider.tsx          # Lightweight toast feedback
│   │       └── Skeletons.tsx              # Loading skeletons for admin & modals
│   ├── lib/
│   │   ├── constants.ts                   # Brand defaults, cache tag names, image limits
│   │   ├── data/
│   │   │   └── storefront.ts              # Cached public read functions (cookie-free client)
│   │   ├── supabase/
│   │   │   ├── anon.ts                    # Cookie-free @supabase/supabase-js client (for cache)
│   │   │   ├── browser.ts                 # createBrowserClient (@supabase/ssr) for /admin client UI
│   │   │   ├── server.ts                  # createServerClient (@supabase/ssr) using async cookies()
│   │   │   └── middleware.ts              # Session refresh helper for /admin routes
│   │   ├── ist-time.ts                    # Pure Asia/Kolkata clock, open/closed, Sunday logic
│   │   ├── pricing.ts                     # Subtotal, threshold boundary helper, delivery fee, total
│   │   ├── whatsapp.ts                    # Order ref generator + URL-safe message formatter
│   │   ├── validators.ts                  # Zod schemas (checkout, menu_item, category, settings)
│   │   ├── image-compress.ts              # Client Canvas/WebP compressor (<=80KB, <=800x800px)
│   │   ├── revalidate-client.ts           # Client helper calling POST /api/revalidate with retry
│   │   └── utils.ts                       # cn() helper, slugify, formatINR()
│   ├── store/
│   │   └── cart-store.ts                  # Zustand persist store (skipHydration + useHasHydrated)
│   ├── types/
│   │   ├── database.ts                    # Generated/canonical Supabase row types
│   │   └── domain.ts                      # MenuVariant, MenuItem, Category, StoreSettings, CartItem
│   └── middleware.ts                      # (or proxy.ts on Next.js 16) Guards /admin/* only
├── .env.example                           # Safe committed template (no secrets)
├── .gitattributes                         # Enforce LF line endings for SQL/TS/YML on Windows
├── next.config.ts                         # images.unoptimized / remotePatterns for Supabase Storage
├── package.json
└── tsconfig.json
```

**Why `src/middleware.ts` matches ONLY `/admin/:path*`:**  
Running auth middleware on `/` adds latency on every customer visit and refreshes cookies unnecessarily. Scoping `export const config = { matcher: ['/admin/:path*'] }` guarantees zero middleware invocation cost on public traffic (critical on Vercel Hobby limits).

---

## 3. Data Fetching & Caching Strategy

### 3.1 Core Rule: Cookie-Free Public Reads

In Next.js App Router, calling `cookies()` anywhere in a Server Component opts the entire route out of static/ISR caching. Therefore:

| Context | Supabase Client | Uses `cookies()`? | Cache Behavior |
| :--- | :--- | :--- | :--- |
| Public storefront (`src/lib/data/storefront.ts`) | `@supabase/supabase-js` (`src/lib/supabase/anon.ts`) | **No** | Cached via Data Cache + Route ISR |
| `/admin/**` Server Components | `@supabase/ssr` (`src/lib/supabase/server.ts`) | **Yes** | `dynamic = 'force-dynamic'`, never cached |
| `/admin/**` Client Components | `@supabase/ssr` (`src/lib/supabase/browser.ts`) | Browser cookie jar | Live mutations + optimistic UI |
| `POST /api/revalidate` | `@supabase/ssr` (`src/lib/supabase/server.ts`) | **Yes** | Verifies auth + `is_admin()`, then invalidates |
| `GET /api/health` | `@supabase/supabase-js` (`src/lib/supabase/anon.ts`) with `cache: 'no-store'` | **No** | `dynamic = 'force-dynamic'`, always hits DB |

### 3.2 Cache Tags & TTL Matrix

All cache tag constants live in `src/lib/constants.ts`:

```ts
export const CACHE_TAGS = {
  STORE_SETTINGS: 'store-settings',
  CATEGORIES: 'categories',
  MENU_ITEMS: 'menu-items',
  MENU_ALL: 'menu',
} as const;
```

| Loader Function | Table(s) Queried | Cache Tag(s) | Fallback `revalidate` | Typical Payload Size |
| :--- | :--- | :--- | :--- | :--- |
| `getStoreSettings()` | `store_settings` (`WHERE id = 1`) | `store-settings` | `300s` (5 min) | ~0.5 KB |
| `getActiveCategories()` | `categories` (`WHERE is_active = true ORDER BY sort_order`) | `categories`, `menu` | `300s` (5 min) | ~0.8 KB |
| `getMenuItems()` | `menu_items` joined/filtered by active categories | `menu-items`, `menu` | `300s` (5 min) | ~6–10 KB |

### 3.3 On-Demand Revalidation Contract (`POST /api/revalidate`)

- **Who can call it:** Authenticated admin session cookie **OR** server-side emergency curl with `Authorization: Bearer <REVALIDATE_SECRET>` (optional break-glass secret stored only in Vercel env vars).
- **Authorization flow:**
  1. Read Supabase session via `@supabase/ssr` server client.
  2. Call `const { data: isAdmin } = await supabase.rpc('is_admin')`.
  3. Reject with `401 Unauthorized` (no session) or `403 Forbidden` (not in `admin_users`).
- **Allowed request body (Zod-validated whitelist):**
  ```json
  { "tags": ["menu-items", "categories", "store-settings", "menu"] }
  ```
- **Execution:** Calls `revalidateTag(tag)` for each validated tag plus `revalidatePath('/', 'page')`.
  - *Next.js 16 note:* Use `revalidateTag(tag, 'max')` if using Next.js 16's updated two-argument signature, or wrap in a one-line helper so upgrading Next.js touches one file.
- **Response:** `200 OK` `{ "revalidated": true, "tags": [...], "timestamp": "2027-01-01T..." }` with `Cache-Control: no-store`.
- **Resilience rule:** Even if a flaky 4G mobile connection causes `POST /api/revalidate` to fail after a DB write succeeds, the 300-second fallback TTL ensures storefront data heals automatically within 5 minutes. The admin UI shows a non-blocking warning toast with a **Retry Refresh** button.

### 3.4 IST Time Freshness vs. Cached HTML

Because the storefront HTML is cached for up to 5 minutes, **never bake a permanent "OPEN NOW" or "CLOSED" server badge into static HTML without client hydration**. Instead:
1. Server fetches `store_settings` (`open_hour_ist`, `close_hour_ist`, `force_closed`, `closed_notice`, `force_show_sunday_special`, `allow_after_hours_preorder`).
2. Client evaluates `getKitchenStatus(settings, now)` using `Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Kolkata', ... })` on mount and ticks every 60 seconds (details in `03-commerce-and-admin-spec.md`).
3. Result: HTML stays 100% cacheable at the CDN edge while the Open/Closed badge and Sunday Special unlock accurately to the exact IST minute — even across UTC midnight!

### 3.5 Free-Tier Egress & Query Math

- 22 menu items + 5 categories + 1 settings row ≈ **8–10 KB uncompressed JSON**.
- Even with **10,000 storefront visits/month**:
  - Worst-case cold cache misses (at 5-min TTL = max ~8,640/month if traffic is non-stop; realistically <1,500/month for a local kitchen): `1,500 × 10 KB ≈ 15 MB/month` DB egress (**<0.3%** of Supabase Free Tier 5 GB egress).
  - Optimized WebP dish photos (≤80 KB avg × 22 items; browser-cached aggressively via `cacheControl: '31536000'`): 10,000 visits loading ~10 images each ≈ ~1–2 GB uncached, dramatically lower with repeat local customers and browser cache. *(If traffic ever spikes, put Cloudflare free proxy or disable unused image uploads/keep images ≤60 KB.)*
  - Database size: <1 MB (**<0.2%** of 500 MB free cap).

---

## 4. PostgreSQL Schema DDL & Complete Idempotent Seed Blueprint

Split cleanly into 3 SQL migration files so schema, security policies, and seed data can be re-run safely in the Supabase SQL Editor or via `supabase db push`.

### 4.1 Migration 1 — `supabase/migrations/0001_initial_schema.sql`

```sql
-- ============================================================================
-- Bougainvillea Cloud Kitchen — Initial PostgreSQL Schema
-- File: supabase/migrations/0001_initial_schema.sql
-- Idempotent: Safe to re-run
-- ============================================================================

-- Ensure pgcrypto is available for gen_random_uuid() (enabled by default on Supabase)
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- ----------------------------------------------------------------------------
-- 1. Helper Trigger Function: Auto-update updated_at timestamp
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  NEW.updated_at := timezone('utc', now());
  RETURN NEW;
END;
$$;

-- ----------------------------------------------------------------------------
-- 2. Immutable Validator: JSONB variants array shape & uniqueness
--    Canonical element shape:
--    { label: string, portion_note?: string, price: number (>0), is_default?: boolean }
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.is_valid_variants(v jsonb)
RETURNS boolean
LANGUAGE plpgsql
IMMUTABLE
SET search_path = ''
AS $$
DECLARE
  el jsonb;
  seen_labels text[] := ARRAY[]::text[];
  lbl text;
  default_count int := 0;
BEGIN
  IF v IS NULL OR jsonb_typeof(v) <> 'array' THEN
    RETURN false;
  END IF;

  IF jsonb_array_length(v) < 1 OR jsonb_array_length(v) > 6 THEN
    RETURN false;
  END IF;

  FOR el IN SELECT value FROM jsonb_array_elements(v) LOOP
    IF jsonb_typeof(el) <> 'object' THEN
      RETURN false;
    END IF;

    -- Required: label (non-empty string)
    IF jsonb_typeof(el -> 'label') <> 'string'
       OR length(btrim(el ->> 'label')) = 0
       OR length(btrim(el ->> 'label')) > 40 THEN
      RETURN false;
    END IF;

    -- Disallow '::' in label because Zustand cart key uses `${itemId}::${variantLabel}`
    IF (el ->> 'label') LIKE '%::%' THEN
      RETURN false;
    END IF;

    lbl := lower(btrim(el ->> 'label'));
    IF lbl = ANY(seen_labels) THEN
      RETURN false;
    END IF;
    seen_labels := array_append(seen_labels, lbl);

    -- Required: price (positive finite number, <= 50000 INR sanity bound)
    IF jsonb_typeof(el -> 'price') <> 'number'
       OR (el ->> 'price')::numeric <= 0
       OR (el ->> 'price')::numeric > 50000 THEN
      RETURN false;
    END IF;

    -- Optional: portion_note (null or string <= 80 chars)
    IF (el ? 'portion_note')
       AND jsonb_typeof(el -> 'portion_note') NOT IN ('null', 'string') THEN
      RETURN false;
    END IF;
    IF jsonb_typeof(el -> 'portion_note') = 'string'
       AND length(el ->> 'portion_note') > 80 THEN
      RETURN false;
    END IF;

    -- Optional: is_default (boolean; at most one default allowed)
    IF (el ? 'is_default') THEN
      IF jsonb_typeof(el -> 'is_default') <> 'boolean' THEN
        RETURN false;
      END IF;
      IF (el ->> 'is_default')::boolean = true THEN
        default_count := default_count + 1;
      END IF;
    END IF;
  END LOOP;

  IF default_count > 1 THEN
    RETURN false;
  END IF;

  RETURN true;
END;
$$;

-- ----------------------------------------------------------------------------
-- 3. Immutable Validator: delivery_zones JSONB string array
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.is_valid_string_array(v jsonb)
RETURNS boolean
LANGUAGE plpgsql
IMMUTABLE
SET search_path = ''
AS $$
DECLARE
  el jsonb;
BEGIN
  IF v IS NULL OR jsonb_typeof(v) <> 'array' THEN
    RETURN false;
  END IF;

  IF jsonb_array_length(v) < 1 OR jsonb_array_length(v) > 40 THEN
    RETURN false;
  END IF;

  FOR el IN SELECT value FROM jsonb_array_elements(v) LOOP
    IF jsonb_typeof(el) <> 'string' OR length(btrim(el #>> '{}')) = 0 THEN
      RETURN false;
    END IF;
  END LOOP;

  RETURN true;
END;
$$;

-- ----------------------------------------------------------------------------
-- 4. Table: categories
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.categories (
  id             uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug           text NOT NULL UNIQUE,
  name           text NOT NULL,
  description    text,
  accent_theme   text NOT NULL DEFAULT 'saffron',
  sort_order     integer NOT NULL DEFAULT 0,
  is_sunday_only boolean NOT NULL DEFAULT false,
  is_active      boolean NOT NULL DEFAULT true,
  created_at     timestamptz NOT NULL DEFAULT timezone('utc', now()),
  updated_at     timestamptz NOT NULL DEFAULT timezone('utc', now()),

  CONSTRAINT categories_slug_format CHECK (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
  CONSTRAINT categories_name_nonempty CHECK (length(btrim(name)) BETWEEN 1 AND 80),
  CONSTRAINT categories_accent_theme_chk CHECK (accent_theme IN ('saffron', 'magenta', 'forest', 'purple')),
  CONSTRAINT categories_sort_order_chk CHECK (sort_order >= 0)
);

CREATE INDEX IF NOT EXISTS idx_categories_active_sort
  ON public.categories (is_active, sort_order);

DROP TRIGGER IF EXISTS trg_categories_updated_at ON public.categories;
CREATE TRIGGER trg_categories_updated_at
  BEFORE UPDATE ON public.categories
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 5. Table: menu_items
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.menu_items (
  id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  category_id  uuid NOT NULL REFERENCES public.categories(id) ON DELETE RESTRICT,
  slug         text NOT NULL UNIQUE,
  name         text NOT NULL,
  description  text,
  dietary_type text NOT NULL,
  variants     jsonb NOT NULL,
  image_url    text,
  is_available boolean NOT NULL DEFAULT true,
  is_featured  boolean NOT NULL DEFAULT false,
  sort_order   integer NOT NULL DEFAULT 0,
  created_at   timestamptz NOT NULL DEFAULT timezone('utc', now()),
  updated_at   timestamptz NOT NULL DEFAULT timezone('utc', now()),

  CONSTRAINT menu_items_slug_format CHECK (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
  CONSTRAINT menu_items_name_nonempty CHECK (length(btrim(name)) BETWEEN 1 AND 120),
  CONSTRAINT menu_items_dietary_type_chk CHECK (dietary_type IN ('veg', 'egg', 'non_veg')),
  CONSTRAINT menu_items_variants_chk CHECK (public.is_valid_variants(variants)),
  CONSTRAINT menu_items_image_url_chk CHECK (
    image_url IS NULL OR image_url ~ '^https://'
  ),
  CONSTRAINT menu_items_sort_order_chk CHECK (sort_order >= 0)
);

CREATE INDEX IF NOT EXISTS idx_menu_items_category_sort
  ON public.menu_items (category_id, sort_order);

CREATE INDEX IF NOT EXISTS idx_menu_items_available_dietary
  ON public.menu_items (is_available, dietary_type);

CREATE INDEX IF NOT EXISTS idx_menu_items_featured
  ON public.menu_items (is_featured)
  WHERE is_featured = true;

DROP TRIGGER IF EXISTS trg_menu_items_updated_at ON public.menu_items;
CREATE TRIGGER trg_menu_items_updated_at
  BEFORE UPDATE ON public.menu_items
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 6. Table: store_settings (singleton row, id = 1)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.store_settings (
  id                           integer PRIMARY KEY DEFAULT 1,
  brand_name                   text NOT NULL DEFAULT 'Bougainvillea Cloud Kitchen',
  whatsapp_number              text NOT NULL DEFAULT '916000828789',
  open_hour_ist                integer NOT NULL DEFAULT 9,
  close_hour_ist               integer NOT NULL DEFAULT 21,
  free_delivery_threshold      integer NOT NULL DEFAULT 350,
  delivery_fee_below_threshold integer NOT NULL DEFAULT 30,
  delivery_area_label          text NOT NULL DEFAULT 'Jorhat Bypass to Dergaon',
  delivery_zones               jsonb NOT NULL DEFAULT '["Jorhat Bypass"]'::jsonb,
  force_closed                 boolean NOT NULL DEFAULT false,
  closed_notice                text,
  force_show_sunday_special    boolean NOT NULL DEFAULT false,
  allow_after_hours_preorder   boolean NOT NULL DEFAULT true,
  updated_at                   timestamptz NOT NULL DEFAULT timezone('utc', now()),

  CONSTRAINT store_settings_singleton CHECK (id = 1),
  CONSTRAINT store_settings_whatsapp_chk CHECK (whatsapp_number ~ '^[1-9][0-9]{9,14}$'),
  CONSTRAINT store_settings_hours_chk CHECK (
    open_hour_ist BETWEEN 0 AND 23
    AND close_hour_ist BETWEEN 1 AND 24
    AND open_hour_ist < close_hour_ist
  ),
  CONSTRAINT store_settings_threshold_chk CHECK (free_delivery_threshold >= 0),
  CONSTRAINT store_settings_fee_chk CHECK (delivery_fee_below_threshold >= 0),
  CONSTRAINT store_settings_zones_chk CHECK (public.is_valid_string_array(delivery_zones)),
  CONSTRAINT store_settings_closed_notice_len CHECK (
    closed_notice IS NULL OR length(closed_notice) <= 240
  )
);

DROP TRIGGER IF EXISTS trg_store_settings_updated_at ON public.store_settings;
CREATE TRIGGER trg_store_settings_updated_at
  BEFORE UPDATE ON public.store_settings
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 7. Table: admin_users (allowlist paired with Supabase Auth)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.admin_users (
  user_id    uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email      text NOT NULL UNIQUE,
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now()),

  CONSTRAINT admin_users_email_chk CHECK (email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$')
);

-- ----------------------------------------------------------------------------
-- 8. Security Definer Helper: public.is_admin()
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.admin_users AS au
    WHERE au.user_id = (SELECT auth.uid())
  );
$$;

REVOKE ALL ON FUNCTION public.is_admin() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_admin() TO authenticated, service_role;
```

**Schema Design Notes:**
- `ON DELETE RESTRICT` on `menu_items.category_id` prevents accidentally wiping an entire menu category from `/admin` while dishes still belong to it. Admins deactivate categories (`is_active = false`) instead.
- `CHECK (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$')` keeps slugs URL-safe for anchor navigation (`#pulao-fried-rice`, `#sunday-special`).
- `CHECK ((el ->> 'label') NOT LIKE '%::%')` protects the composite cart key `${itemId}::${variantLabel}` shared with `03-commerce-and-admin-spec.md`.
- `image_url CHECK (image_url IS NULL OR image_url ~ '^https://')` blocks `javascript:` or `http://` mixed-content injections.
- `open_hour_ist < close_hour_ist` fits 9:00 AM–9:00 PM IST (`9 < 21`). If the kitchen ever operates past midnight, relax this constraint explicitly in a future migration.

### 4.2 Migration 2 — `supabase/migrations/0002_rls_and_storage.sql`

*(See Section 5 for the full human-readable RLS matrix.)*

```sql
-- ============================================================================
-- Bougainvillea Cloud Kitchen — RLS Policies & Storage Bucket
-- File: supabase/migrations/0002_rls_and_storage.sql
-- Idempotent: Safe to re-run
-- ============================================================================

-- Enable RLS on all application tables
ALTER TABLE public.categories     ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.menu_items     ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.store_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_users    ENABLE ROW LEVEL SECURITY;

-- ----------------------------------------------------------------------------
-- categories policies
-- ----------------------------------------------------------------------------
DROP POLICY IF EXISTS categories_public_read  ON public.categories;
DROP POLICY IF EXISTS categories_admin_read   ON public.categories;
DROP POLICY IF EXISTS categories_admin_insert ON public.categories;
DROP POLICY IF EXISTS categories_admin_update ON public.categories;
DROP POLICY IF EXISTS categories_admin_delete ON public.categories;

CREATE POLICY categories_public_read
  ON public.categories FOR SELECT
  TO anon, authenticated
  USING (is_active = true);

CREATE POLICY categories_admin_read
  ON public.categories FOR SELECT
  TO authenticated
  USING (public.is_admin());

CREATE POLICY categories_admin_insert
  ON public.categories FOR INSERT
  TO authenticated
  WITH CHECK (public.is_admin());

CREATE POLICY categories_admin_update
  ON public.categories FOR UPDATE
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

CREATE POLICY categories_admin_delete
  ON public.categories FOR DELETE
  TO authenticated
  USING (public.is_admin());

-- ----------------------------------------------------------------------------
-- menu_items policies
-- Note: Items marked is_available = false remain readable so the storefront
-- can show a "Sold Out" badge and reconcile stale carts cleanly. Only items
-- inside an inactive category are hidden from anon.
-- ----------------------------------------------------------------------------
DROP POLICY IF EXISTS menu_items_public_read  ON public.menu_items;
DROP POLICY IF EXISTS menu_items_admin_read   ON public.menu_items;
DROP POLICY IF EXISTS menu_items_admin_insert ON public.menu_items;
DROP POLICY IF EXISTS menu_items_admin_update ON public.menu_items;
DROP POLICY IF EXISTS menu_items_admin_delete ON public.menu_items;

CREATE POLICY menu_items_public_read
  ON public.menu_items FOR SELECT
  TO anon, authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.categories AS c
      WHERE c.id = menu_items.category_id
        AND c.is_active = true
    )
  );

CREATE POLICY menu_items_admin_read
  ON public.menu_items FOR SELECT
  TO authenticated
  USING (public.is_admin());

CREATE POLICY menu_items_admin_insert
  ON public.menu_items FOR INSERT
  TO authenticated
  WITH CHECK (public.is_admin());

CREATE POLICY menu_items_admin_update
  ON public.menu_items FOR UPDATE
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

CREATE POLICY menu_items_admin_delete
  ON public.menu_items FOR DELETE
  TO authenticated
  USING (public.is_admin());

-- ----------------------------------------------------------------------------
-- store_settings policies (singleton row id = 1; no client INSERT/DELETE)
-- ----------------------------------------------------------------------------
DROP POLICY IF EXISTS store_settings_public_read  ON public.store_settings;
DROP POLICY IF EXISTS store_settings_admin_update ON public.store_settings;

CREATE POLICY store_settings_public_read
  ON public.store_settings FOR SELECT
  TO anon, authenticated
  USING (id = 1);

CREATE POLICY store_settings_admin_update
  ON public.store_settings FOR UPDATE
  TO authenticated
  USING (id = 1 AND public.is_admin())
  WITH CHECK (id = 1 AND public.is_admin());

-- ----------------------------------------------------------------------------
-- admin_users policies (read own membership; mutations via SQL Editor / service_role only)
-- ----------------------------------------------------------------------------
DROP POLICY IF EXISTS admin_users_self_read ON public.admin_users;

CREATE POLICY admin_users_self_read
  ON public.admin_users FOR SELECT
  TO authenticated
  USING (user_id = (SELECT auth.uid()));

-- ----------------------------------------------------------------------------
-- Supabase Storage bucket: menu-images
-- Public read for zero-auth CDN image delivery; admin-only write/replace/delete.
-- Bucket hard size limit = 512 KB (client compresses to <= 80 KB WebP).
-- ----------------------------------------------------------------------------
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'menu-images',
  'menu-images',
  true,
  524288,
  ARRAY['image/webp', 'image/jpeg', 'image/png']
)
ON CONFLICT (id) DO UPDATE SET
  public             = EXCLUDED.public,
  file_size_limit    = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

DROP POLICY IF EXISTS menu_images_public_read  ON storage.objects;
DROP POLICY IF EXISTS menu_images_admin_insert ON storage.objects;
DROP POLICY IF EXISTS menu_images_admin_update ON storage.objects;
DROP POLICY IF EXISTS menu_images_admin_delete ON storage.objects;

CREATE POLICY menu_images_public_read
  ON storage.objects FOR SELECT
  TO anon, authenticated
  USING (bucket_id = 'menu-images');

CREATE POLICY menu_images_admin_insert
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (bucket_id = 'menu-images' AND public.is_admin());

CREATE POLICY menu_images_admin_update
  ON storage.objects FOR UPDATE
  TO authenticated
  USING (bucket_id = 'menu-images' AND public.is_admin())
  WITH CHECK (bucket_id = 'menu-images' AND public.is_admin());

CREATE POLICY menu_images_admin_delete
  ON storage.objects FOR DELETE
  TO authenticated
  USING (bucket_id = 'menu-images' AND public.is_admin());
```

### 4.3 Migration 3 — `supabase/migrations/0003_seed_menu.sql` (Complete Seed: 5 Categories, 22 Items, Default Settings)

Idempotent `ON CONFLICT` upserts — safe to re-run after editing.

```sql
-- ============================================================================
-- Bougainvillea Cloud Kitchen — Complete Idempotent Seed Blueprint
-- File: supabase/migrations/0003_seed_menu.sql
-- Contents: store_settings (1 row) + categories (5 rows) + menu_items (22 rows)
-- ============================================================================

-- 1. Default singleton store_settings
INSERT INTO public.store_settings (
  id,
  brand_name,
  whatsapp_number,
  open_hour_ist,
  close_hour_ist,
  free_delivery_threshold,
  delivery_fee_below_threshold,
  delivery_area_label,
  delivery_zones,
  force_closed,
  closed_notice,
  force_show_sunday_special,
  allow_after_hours_preorder
) VALUES (
  1,
  'Bougainvillea Cloud Kitchen',
  '916000828789',
  9,
  21,
  350,
  30,
  'Jorhat Bypass to Dergaon',
  '[
    "Jorhat Bypass",
    "Choladhara / Tarajan Edge",
    "Pulibor",
    "Kenduguri",
    "Kokilamukh Rd Jn",
    "Dhekorgorah",
    "Kakodonga",
    "Dergaon Chariali",
    "Dergaon Town / PTC",
    "Other (within Jorhat Bypass - Dergaon)"
  ]'::jsonb,
  false,
  NULL,
  false,
  true
)
ON CONFLICT (id) DO NOTHING;

-- NOTE: store_settings uses DO NOTHING so re-running seed never overwrites
-- live owner overrides (hours, fees, force_closed, custom zones).

-- 2. All 5 Canonical Categories
INSERT INTO public.categories (slug, name, description, accent_theme, sort_order, is_sunday_only, is_active)
VALUES
  ('snacks',           'Snacks',             'Hot rolls, homestyle parathas & hearty bites cooked fresh to order.',        'saffron', 1, false, true),
  ('thali',            'Thali',              'Wholesome homemade meal plates with rice, dal, sabji & comforting sides.', 'magenta', 2, false, true),
  ('pulao-fried-rice', 'Pulao & Fried Rice', 'Aromatic signature pulaos & wok-tossed fried rice in Half or Full plates.','forest',  3, false, true),
  ('curry',            'Curry',              'Slow-cooked rich gravies crafted with real spices & generous pieces.',     'saffron', 4, false, true),
  ('sunday-special',   'Sunday Special',     'Weekend feast biryanis — slow-dum cooked exclusively every Sunday.',       'purple',  5, true,  true)
ON CONFLICT (slug) DO UPDATE SET
  name           = EXCLUDED.name,
  description    = EXCLUDED.description,
  accent_theme   = EXCLUDED.accent_theme,
  sort_order     = EXCLUDED.sort_order,
  is_sunday_only = EXCLUDED.is_sunday_only,
  is_active      = EXCLUDED.is_active;

-- 3. All 22 Canonical Menu Items (lookup category_id dynamically by slug)
WITH cat AS (
  SELECT id, slug FROM public.categories
),
seed_items (
  category_slug, slug, name, description, dietary_type, variants, is_featured, sort_order
) AS (
  VALUES
  -- ── Snacks (6 items, Single Price, saffron) ───────────────────────────────
  ('snacks', 'egg-roll', 'Egg roll',
    NULL, 'egg',
    '[{"label":"Regular","price":60,"is_default":true}]'::jsonb,
    false, 1),
  ('snacks', 'veg-roll', 'Veg roll',
    NULL, 'veg',
    '[{"label":"Regular","price":50,"is_default":true}]'::jsonb,
    false, 2),
  ('snacks', 'chicken-roll', 'Chicken roll',
    NULL, 'non_veg',
    '[{"label":"Regular","price":80,"is_default":true}]'::jsonb,
    true,  3),
  ('snacks', 'egg-bhurji-2-paratha', 'Egg bhurji + 2 paratha',
    NULL, 'egg',
    '[{"label":"Regular","price":80,"is_default":true}]'::jsonb,
    false, 4),
  ('snacks', 'aloo-paratha-pickle', 'Aloo paratha + pickle (1 piece)',
    NULL, 'veg',
    '[{"label":"Regular","portion_note":"1 piece","price":50,"is_default":true}]'::jsonb,
    false, 5),
  ('snacks', 'chole-bhatura', 'Chole bhatura (2 big bhatura)',
    NULL, 'veg',
    '[{"label":"Regular","portion_note":"2 big bhatura","price":130,"is_default":true}]'::jsonb,
    true,  6),

  -- ── Thali (4 items, Single Price, magenta) ────────────────────────────────
  ('thali', 'veg-thali', 'Veg thali',
    'rice + dal + sabji + papad + pickle + salad', 'veg',
    '[{"label":"Regular","price":100,"is_default":true}]'::jsonb,
    false, 1),
  ('thali', 'egg-thali', 'Egg thali',
    'Egg curry (2 eggs) + rice + dal + sabji + papad + pickle', 'egg',
    '[{"label":"Regular","price":130,"is_default":true}]'::jsonb,
    false, 2),
  ('thali', 'chicken-thali', 'Chicken thali',
    'Chicken curry (2 pieces) + rice + sabji + dal, salad, pickle', 'non_veg',
    '[{"label":"Regular","price":160,"is_default":true}]'::jsonb,
    true,  3),
  ('thali', 'fish-thali', 'Fish thali',
    'fish curry (2 pieces) + rice + dal + sabji + papad + salad', 'non_veg',
    '[{"label":"Regular","price":160,"is_default":true}]'::jsonb,
    false, 4),

  -- ── Pulao & Fried Rice (6 items, Half / Full Variants, forest) ────────────
  ('pulao-fried-rice', 'kabsa-pulao-chicken', 'Kabsa Pulao (Chicken)',
    'Fragrant spiced rice topped with tender chicken, infused with traditional Arabian herbs and aromatic spices.', 'non_veg',
    '[{"label":"Half","portion_note":"2 big pieces","price":140,"is_default":true},{"label":"Full","portion_note":"4 big pieces","price":220}]'::jsonb,
    true,  1),
  ('pulao-fried-rice', 'kabuli-pulao-chicken', 'Kabuli Pulao (Chicken)',
    'Fragrant Afghan-style rice with tender chicken, sweet raisins and aromatic spices.', 'non_veg',
    '[{"label":"Half","portion_note":"2 big pieces","price":140,"is_default":true},{"label":"Full","portion_note":"4 big pieces","price":220}]'::jsonb,
    true,  2),
  ('pulao-fried-rice', 'chicken-fried-rice', 'Chicken fried rice',
    NULL, 'non_veg',
    '[{"label":"Half","portion_note":"Half plate","price":100,"is_default":true},{"label":"Full","portion_note":"Full plate","price":160}]'::jsonb,
    false, 3),
  ('pulao-fried-rice', 'egg-fried-rice', 'Egg fried rice',
    NULL, 'egg',
    '[{"label":"Half","portion_note":"Half plate","price":80,"is_default":true},{"label":"Full","portion_note":"Full plate","price":140}]'::jsonb,
    false, 4),
  ('pulao-fried-rice', 'veg-fried-rice', 'Veg fried rice',
    NULL, 'veg',
    '[{"label":"Half","portion_note":"Half plate","price":60,"is_default":true},{"label":"Full","portion_note":"Full plate","price":100}]'::jsonb,
    false, 5),
  ('pulao-fried-rice', 'chilli-garlic-chicken-fried-rice', 'Chilli garlic chicken fried rice',
    NULL, 'non_veg',
    '[{"label":"Half","portion_note":"Half plate","price":120,"is_default":true},{"label":"Full","portion_note":"Full plate","price":200}]'::jsonb,
    false, 6),

  -- ── Curry (4 items, Half / Full Variants, saffron) ────────────────────────
  ('curry', 'chicken-curry', 'Chicken curry',
    NULL, 'non_veg',
    '[{"label":"Half","portion_note":"2 big pieces","price":140,"is_default":true},{"label":"Full","portion_note":"4 big pieces","price":200}]'::jsonb,
    false, 1),
  ('curry', 'chicken-bhuna', 'Chicken bhuna',
    NULL, 'non_veg',
    '[{"label":"Half","portion_note":"2 big pieces","price":140,"is_default":true},{"label":"Full","portion_note":"4 big pieces","price":200}]'::jsonb,
    false, 2),
  ('curry', 'chicken-korma', 'Chicken korma',
    NULL, 'non_veg',
    '[{"label":"Half","portion_note":"2 big pieces","price":150,"is_default":true},{"label":"Full","portion_note":"4 big pieces","price":220}]'::jsonb,
    true,  3),
  ('curry', 'fish-curry', 'Fish curry',
    NULL, 'non_veg',
    '[{"label":"Half","portion_note":"1 big piece","price":120,"is_default":true},{"label":"Full","portion_note":"2 big pieces","price":180}]'::jsonb,
    false, 4),

  -- ── Sunday Special (2 items, Half / Full Variants, purple, sunday-only) ───
  ('sunday-special', 'hyderabadi-chicken-biryani', 'Hyderabadi chicken biryani',
    NULL, 'non_veg',
    '[{"label":"Half","portion_note":"2 big pieces","price":150,"is_default":true},{"label":"Full","portion_note":"4 big pieces","price":280}]'::jsonb,
    true,  1),
  ('sunday-special', 'muradabadi-chicken-biryani', 'Muradabadi chicken biryani',
    NULL, 'non_veg',
    '[{"label":"Half","portion_note":"2 big pieces","price":150,"is_default":true},{"label":"Full","portion_note":"4 big pieces","price":280}]'::jsonb,
    true,  2)
)
INSERT INTO public.menu_items (
  category_id, slug, name, description, dietary_type, variants, is_available, is_featured, sort_order
)
SELECT
  cat.id,
  s.slug,
  s.name,
  s.description,
  s.dietary_type,
  s.variants,
  true,
  s.is_featured,
  s.sort_order
FROM seed_items AS s
JOIN cat ON cat.slug = s.category_slug
ON CONFLICT (slug) DO UPDATE SET
  category_id  = EXCLUDED.category_id,
  name         = EXCLUDED.name,
  description  = EXCLUDED.description,
  dietary_type = EXCLUDED.dietary_type,
  variants     = EXCLUDED.variants,
  is_featured  = EXCLUDED.is_featured,
  sort_order   = EXCLUDED.sort_order;
-- Deliberately omits image_url & is_available from DO UPDATE so re-running seed
-- preserves live uploaded photos and current Sold Out states.
```

**Verification Query (run once after seeding):**
```sql
SELECT c.slug, c.name, c.is_sunday_only, COUNT(m.id) AS item_count
FROM public.categories c
LEFT JOIN public.menu_items m ON m.category_id = c.id
GROUP BY c.id, c.slug, c.name, c.is_sunday_only, c.sort_order
ORDER BY c.sort_order;
-- Expected: snacks (6), thali (4), pulao-fried-rice (6), curry (4), sunday-special (2) -> Total = 22
```

### 4.4 Onboarding the First Admin User (One-Time SQL Step)

1. In **Supabase Dashboard → Authentication → Providers → Email**: keep Email enabled, **turn OFF "Allow new users to sign up"** (and disable anonymous sign-ins).
2. In **Authentication → Users → Add user → Create new user**: add the owner's email and a strong password (check "Auto Confirm User").
3. Copy the newly created user's UUID and insert into `public.admin_users` via SQL Editor:
   ```sql
   INSERT INTO public.admin_users (user_id, email)
   VALUES ('<OWNER_AUTH_USER_UUID>', '<owner-email@example.com>')
   ON CONFLICT (user_id) DO NOTHING;
   ```
   *(Because `admin_users` has zero client INSERT/UPDATE/DELETE policies, nobody can promote themselves to admin even if they somehow obtained a JWT.)*

---

## 5. Security & Supabase Row Level Security (RLS) Matrix

### 5.1 Complete Table & Storage Access Matrix

| Resource | `anon` (Public Customer) | `authenticated` (non-admin JWT) | `authenticated` (`public.is_admin() = true`) | `service_role` (SQL Editor / Ops only) |
| :--- | :--- | :--- | :--- | :--- |
| `categories` | `SELECT` where `is_active = true` | `SELECT` where `is_active = true` | Full `SELECT / INSERT / UPDATE / DELETE` | Full bypass |
| `menu_items` | `SELECT` where parent category `is_active = true` *(Sold Out visible)* | Same as `anon` | Full `SELECT / INSERT / UPDATE / DELETE` | Full bypass |
| `store_settings` | `SELECT` where `id = 1` | `SELECT` where `id = 1` | `SELECT`, `UPDATE` where `id = 1` *(no INSERT/DELETE)* | Full bypass |
| `admin_users` | **Denied** | `SELECT` own row only (`user_id = auth.uid()`) | `SELECT` own row only | Full bypass (admin provisioning) |
| `storage.objects` (`menu-images`) | `SELECT` (public CDN read) | `SELECT` | `SELECT / INSERT / UPDATE / DELETE` (max 512 KB, image MIME only) | Full bypass |

> **Alternative Policy Option (Stricter Hide-When-Sold-Out):** If the owner later prefers `is_available = false` dishes to disappear completely from `anon` queries instead of displaying a "Sold Out" badge, add `AND is_available = true` to `menu_items_public_read`. Default recommendation is **keep visible with Sold Out badge** for better UX and cart reconciliation.

### 5.2 Authentication & Session Handling (`@supabase/ssr`)

- **Browser / Server Sync:** Use `@supabase/ssr` `createServerClient` / `createBrowserClient` with `httpOnly`, `sameSite=lax`, `secure` (in prod) cookies.
- **Never trust `getSession()` on the server:** Inside `src/middleware.ts` (or `proxy.ts`), `admin/(protected)/layout.tsx`, and `POST /api/revalidate`, always call `supabase.auth.getUser()` (which re-validates the JWT signature with Supabase Auth), never `getSession()`.
- **Defense-in-Depth (3 layers on `/admin`):**
  1. **Layer 1 — Edge/Middleware guard:** Redirects unauthenticated visitors from `/admin/*` (excluding `/admin/login`) to `/admin/login`.
  2. **Layer 2 — Server Component layout gate (`admin/(protected)/layout.tsx`):** Calls `supabase.auth.getUser()` AND `supabase.rpc('is_admin')`; redirects/signs out non-admins.
  3. **Layer 3 — PostgreSQL RLS (`public.is_admin()`):** Even a direct REST call with a stolen non-admin token cannot modify tables or upload to `menu-images`.
- **Never expose `SUPABASE_SERVICE_ROLE_KEY`:** This app does **not** require `SUPABASE_SERVICE_ROLE_KEY` in Vercel at all! Admin actions run under the owner's authenticated JWT + RLS, eliminating a catastrophic secret-leak blast radius.

### 5.3 Hardening Checklist

- **Public signups disabled** in Supabase Auth Dashboard.
- **No `dangerouslySetInnerHTML`** with DB strings (item names, descriptions, `closed_notice` always rendered as React text nodes).
- **Security Headers in `next.config.ts`:**
  - `X-Content-Type-Options: nosniff`
  - `Referrer-Policy: strict-origin-when-cross-origin`
  - `X-Frame-Options: DENY`
  - `Permissions-Policy: camera=(self), microphone=(), geolocation=()` *(keeps `camera=(self)` so mobile `/admin` `<input type="file" capture="environment">` works smoothly!)*
- **Rate / Abuse Protection:** No unauthenticated `POST` endpoints exist that mutate state. `GET /api/health` runs a single primary-key lookup (`WHERE id = 1`) returning <150 bytes JSON. `POST /api/revalidate` requires a valid admin session (or optional bearer secret).
- **Robots & Indexing:** `/admin` and `/api` carry `X-Robots-Tag: noindex, nofollow` and are disallowed in `robots.ts`.

---

## 6. Image Pipeline Plan (Client-Side WebP Compression & Cleanup)

### 6.1 Goals & Free-Tier Storage Math

Supabase Free Tier provides **1 GB Storage**. Keeping every dish image tiny guarantees ultra-fast loads on Assamese 4G/3G networks and keeps total bucket usage negligible:

- Target compressed size: **≤ 80 KB** per image (hard rejection/fallback cap: **512 KB** enforced both client-side and by the `menu-images` bucket `file_size_limit`).
- 22 dishes × 80 KB ≈ **1.76 MB** total (**0.17%** of 1 GB). Even 500 historical uploads wouldn't reach 40 MB.

### 6.2 Client-Side Compression Pipeline (`src/lib/image-compress.ts`)

1. **Input validation (before reading full buffer):**
   - Allowed MIME types: `image/jpeg`, `image/png`, `image/webp` (also accept mobile camera `image/heic` / `image/heif` only if browser can decode; show clear message if unsupported).
   - Max raw input file size: **10 MB** (reject larger with friendly inline error).
2. **EXIF orientation & resize:**
   - Decode via `createImageBitmap(file, { imageOrientation: 'from-image' })` (fallback to `HTMLImageElement` on older WebViews).
   - Downscale proportionally so `max(width, height) <= 800px` (preserve aspect ratio; **1:1 center-crop option or `object-cover` preview** so circular dish thumbnails frame cleanly without distortion).
3. **Iterative WebP compression (zero heavy dependency OR `browser-image-compression`):**
   - Recommended: pure browser **Canvas API** (`canvas.toBlob(..., 'image/webp', quality)`) — **0 KB extra npm bundle**!
   - Step loop: try `quality = 0.80` → `0.68` → `0.56` → `0.45` until `blob.size <= 80 * 1024` (80 KB).
   - If still `> 80 KB` at `0.45`, downscale longest edge to `640px` and retry `quality = 0.60`.
   - Safari fallback check: verify `blob.type === 'image/webp'` (if browser silently falls back to PNG/JPEG, re-encode as `image/jpeg` at `0.72`).
4. **Deterministic Storage Path Naming:**
   - Pattern: `dishes/{menu_item_slug}/{timestamp}-{short_id}.webp`
   - Example: `dishes/kabsa-pulao-chicken/1735756800-a4f9.webp`
   - Unique timestamp suffix enables **`cacheControl: '31536000'` (1 year immutable)** without stale CDN images when the owner replaces a dish photo!
5. **Upload Options:**
   ```ts
   await supabase.storage
     .from('menu-images')
     .upload(storagePath, compressedBlob, {
       contentType: compressedBlob.type, // 'image/webp'
       cacheControl: '31536000',
       upsert: false,
     });
   ```

### 6.3 Orphaned Image Cleanup Protocol (Replace & Delete)

| Admin Action | Exact Sequence (Safe Order — Never Leave Broken `image_url`) |
| :--- | :--- |
| **Replace existing dish photo** | 1. Compress & upload **new** file → obtain `newUrl`.<br>2. `UPDATE menu_items SET image_url = newUrl WHERE id = itemId`.<br>3. If DB update succeeds, extract old path from `previousImageUrl` and call `storage.from('menu-images').remove([oldPath])` (best-effort; log warning if delete fails).<br>4. If DB update fails, delete the newly uploaded file to prevent orphans.<br>5. Call `POST /api/revalidate`. |
| **Remove photo (set `NULL`)** | 1. `UPDATE menu_items SET image_url = NULL WHERE id = itemId`.<br>2. Best-effort `storage.from('menu-images').remove([oldPath])`.<br>3. Call `POST /api/revalidate`. |
| **Delete dish** | 1. `DELETE FROM menu_items WHERE id = itemId`.<br>2. Best-effort `storage.from('menu-images').remove([oldPath])` if `image_url` belonged to this project's `menu-images` bucket.<br>3. Call `POST /api/revalidate`. |

### 6.4 Next.js `<Image>` Configuration (`next.config.ts`)

- **Important Free-Tier Guardrail:** Vercel Hobby limits Image Optimization transformations/cache writes. Since images are **already compressed to ≤80 KB WebP at ≤800×800px** before upload, set `images: { unoptimized: true }` (or configure `remotePatterns` pointing to `*.supabase.co/storage/v1/object/public/menu-images/**` with `unoptimized: true`) so you **never hit Vercel Hobby Image Optimization quota limits** while still delivering fast WebP assets directly from Supabase's CDN.

---

## 7. Zero-Cost Deployment Architecture & Operations

### 7.1 Environment Variables Matrix

| Variable | Exposure | Required In | Purpose |
| :--- | :--- | :--- | :--- |
| `NEXT_PUBLIC_SUPABASE_URL` | Public (`NEXT_PUBLIC_`) | Local `.env.local`, Vercel (Prod/Preview) | Supabase project URL (`https://<ref>.supabase.co`) |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` *(or `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`)* | Public (`NEXT_PUBLIC_`) | Local `.env.local`, Vercel (Prod/Preview) | Anon/publishable key (safe because RLS enforces all writes) |
| `NEXT_PUBLIC_SITE_URL` | Public (`NEXT_PUBLIC_`) | Local `.env.local`, Vercel (Prod/Preview) | Canonical origin for `sitemap.ts`, `robots.ts`, OG tags |
| `NEXT_PUBLIC_DEFAULT_WHATSAPP` | Public (optional fallback) | Local `.env.local`, Vercel | Fallback `916000828789` if DB unavailable during build |
| `REVALIDATE_SECRET` | **Server-only** (optional) | Vercel Production (only if break-glass curl needed) | Optional Bearer token for manual CLI cache invalidation |

> **Zero Service-Role Secret:** `SUPABASE_SERVICE_ROLE_KEY` is intentionally **not required** in Vercel or `.env.local`. Keep it solely inside Supabase Dashboard for rare manual recovery.

### 7.2 Health Endpoint Specification (`src/app/api/health/route.ts`)

- **Runtime:** Node.js (default App Router handler)
- **Caching:** `export const dynamic = 'force-dynamic';` and response header `Cache-Control: no-store, max-age=0`
- **Query:** Cookie-free anon Supabase client executing:
  ```ts
  const { data, error } = await supabase
    .from('store_settings')
    .select('id, updated_at')
    .eq('id', 1)
    .limit(1)
    .single();
  ```
- **Responses:**
  - `200 OK`: `{ "ok": true, "db": "reachable", "updatedAt": data.updated_at, "checkedAt": new Date().toISOString() }`
  - `503 Service Unavailable`: `{ "ok": false, "db": "error", "error": "healthcheck_failed" }` *(never leak raw credentials or stack traces)*
- **Timeout:** Abort fetch after `8000ms` so hung connections fail cleanly for GitHub Actions alerting.

### 7.3 GitHub Actions Keep-Alive Cron (`.github/workflows/keep-alive.yml`)

Runs every 3 days at **04:00 UTC (09:30 AM IST)** — well inside Supabase Free Tier's 7-day inactivity pause window. Requires one GitHub repository secret/variable: `SITE_HEALTH_URL` (e.g., `https://bougainvillea-kitchen.vercel.app/api/health`).

```yaml
name: Keep Supabase Awake

on:
  schedule:
    # Every 3 days at 04:00 UTC (09:30 AM IST)
    - cron: '0 4 */3 * *'
  workflow_dispatch:

jobs:
  ping-health:
    runs-on: ubuntu-latest
    timeout-minutes: 2
    steps:
      - name: Ping /api/health
        env:
          HEALTH_URL: ${{ vars.SITE_HEALTH_URL }}
        run: |
          if [ -z "$HEALTH_URL" ]; then
            echo "ERROR: Repository variable SITE_HEALTH_URL is not set."
            exit 1
          fi
          HTTP_STATUS=$(curl -sS -o /tmp/health.json -w "%{http_code}" --max-time 15 "$HEALTH_URL")
          echo "HTTP Status: $HTTP_STATUS"
          cat /tmp/health.json
          echo ""
          if [ "$HTTP_STATUS" -ne 200 ]; then
            echo "Health check failed!"
            exit 1
          fi
```

*Ops tip:* GitHub disables scheduled workflows on repos with zero commits for **60 days**; keep an eye on email notifications from GitHub or re-enable in the Actions tab once every couple months.

### 7.4 Free-Tier Limits & Safeguards Summary

| Service | Tier | Key Constraint to Respect | Mitigation in This Architecture |
| :--- | :--- | :--- | :--- |
| **Vercel** | Hobby (₹0) | Bandwidth, Serverless invocations, Image Optimization limits, non-commercial policy notice* | ISR caching, `images.unoptimized: true`, middleware scoped to `/admin/*` only |
| **Supabase** | Free (₹0) | 500 MB DB, 1 GB Storage, 5 GB egress/mo, pauses after 7d idle | Client WebP ≤80 KB, 5-min Data Cache, GitHub Actions ping every 3 days |
| **GitHub Actions** | Free (₹0) | 2,000 min/mo (private) / unlimited (public) | 10 runs/month × ~15s ≈ **<3 min/month** |
| **WhatsApp** | Free deep link | No automated order DB / webhook | Structured `wa.me` template + short order ref `BCK-MMDD-XXXX` (`03-commerce-and-admin-spec.md`) |

*\*Commercial compliance note for owner:* Verify Vercel Hobby vs. paid terms when commercial order volume grows; migrating the exact same Next.js app later (or hosting on Cloudflare Pages / self-hosted VPS) requires zero DB schema changes.

### 7.5 Windows PowerShell 5.1 & Git Bash Dev Workflow Notes

Because the developer workstation runs Windows (`c:\Users\KIIT\Downloads\Bogenvolia`):

- **PowerShell 5.1 syntax:** Do **not** use `&&` or `||`. Chain dependent commands with `; if ($?) { ... }` or run line-by-line:
  ```powershell
  # Install dependencies & start dev server (Windows PowerShell 5.1)
  npm install
  if ($?) { npm run dev }

  # Type-check & production build check
  npm run typecheck; if ($?) { npm run build }
  ```
- **Git Bash syntax:** `npm install && npm run dev` works normally.
- **Copy env template:**
  - PowerShell 5.1: `Copy-Item .env.example .env.local`
  - Git Bash: `cp .env.example .env.local`
- **Line endings:** Commit a `.gitattributes` file:
  ```gitattributes
  * text=auto eol=lf
  *.sql text eol=lf
  *.yml text eol=lf
  *.ts text eol=lf
  *.tsx text eol=lf
  ```
  Prevents CRLF issues in GitHub Actions shell scripts and SQL diffs.
- **Supabase migrations without local Docker:** Apply `0001_initial_schema.sql`, `0002_rls_and_storage.sql`, and `0003_seed_menu.sql` in exact numerical order inside the **Supabase Dashboard → SQL Editor** (no local Docker Desktop overhead needed on Windows).

### 7.6 Pre-Launch Deployment Runbook

1. Create Supabase project in **Mumbai (`ap-south-1`)** region for lowest latency to Assam.
2. Run SQL files `0001` → `0002` → `0003` in SQL Editor; run the 22-item verification `SELECT`.
3. Disable public signups in Supabase Auth; create owner user; insert UUID into `public.admin_users`.
4. Push repo to GitHub; import into Vercel Hobby; set `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `NEXT_PUBLIC_SITE_URL`.
5. Deploy; verify `GET /api/health` returns `200 { "ok": true }`.
6. Set GitHub repository variable `SITE_HEALTH_URL` → trigger **Keep Supabase Awake** via `workflow_dispatch` to confirm green check.
7. Smoke-test `/admin/login` on phone → toggle one item Sold Out → confirm `/` updates within ~2 seconds → toggle back Available.

---

## 8. Cross-Document Alignment Checklist

| Shared Item | Matches `02-3d-ui-design-spec.md` | Matches `03-commerce-and-admin-spec.md` |
| :--- | :--- | :--- |
| 4 canonical DB tables (`categories`, `menu_items`, `store_settings`, `admin_users`) | Yes | Yes |
| `accent_theme`: `'saffron' \| 'magenta' \| 'forest' \| 'purple'` | Yes | Yes |
| `dietary_type`: `'veg' \| 'egg' \| 'non_veg'` | Yes | Yes |
| `variants` JSONB shape (`label`, `portion_note?`, `price`, `is_default?`) & no `::` in `label` | Yes | Yes |
| All 5 categories & 22 seed menu items with exact INR prices | Yes | Yes |
| `free_delivery_threshold` = `350` (`>= 350` vs `> 350` flagged explicitly) | Yes | Yes |
| Client WebP image compression target ≤80 KB, max 800×800 px, `menu-images` bucket | Yes | Yes |
| `POST /api/revalidate` called after admin mutations | Yes | Yes |
| `store_settings` singleton flags (`force_closed`, `closed_notice`, `force_show_sunday_special`, `allow_after_hours_preorder`) | Yes | Yes |
