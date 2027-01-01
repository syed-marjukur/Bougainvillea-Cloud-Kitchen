# 03 — Commerce Logic, WhatsApp Engine & Mobile-First Admin UX Specification

**Project:** Bougainvillea Cloud Kitchen  
**Workspace:** `c:\Users\KIIT\Downloads\Bogenvolia`  
**Status:** Planning Specification (Implementation-Ready — No App Code Scaffolded)  
**Owner Doc:** `docs/plan/03-commerce-and-admin-spec.md`  
**Synced With:** `docs/plan/01-system-architecture.md` (Schema, RLS, Image Pipeline, Revalidation) & `docs/plan/02-3d-ui-design-spec.md` (Design Tokens, Storefront UX)

---

## 0. Canonical Contracts & Reference Data

| Contract | Value |
| --- | --- |
| Brand | **Bougainvillea Cloud Kitchen** |
| WhatsApp Ordering Number | `+91 6000828789` → `https://wa.me/916000828789?text=...` |
| Operating Hours | **9:00 AM – 9:00 PM IST** (`Asia/Kolkata`) daily |
| Delivery Corridor | **Jorhat Bypass to Dergaon** (Assam, NH-37 / AH-1) |
| Free Delivery Rule | Orders above ₹350 (configurable `free_delivery_threshold: 350`; default `delivery_fee_below_threshold: 30`, editable to `0`) |
| Monthly Budget | **Strictly ₹0/month** (No paid WhatsApp Business API, no paid queues/SMS) |
| Tech Stack | Next.js App Router (TypeScript), React 19, Tailwind CSS v4, Framer Motion, Lucide React, Zustand (`localStorage`), Supabase (PostgreSQL + RLS + Auth + Storage), `zod` |
| Reference Menu Size | **22 seed items** across **5 categories** |

> [!IMPORTANT]
> **User Sign-Off Decision Point #1 — Free Delivery Boundary (`>= 350` vs `> 350`)**  
> Marketing copy says *"Free delivery on orders above ₹350"*. Technically:
> - **Option A — Inclusive (`subtotal >= free_delivery_threshold`):** An order of **exactly ₹350** (e.g., *Chicken thali ₹160 + Kabsa Pulao Half ₹140 + Veg roll ₹50 = ₹350*) **gets free delivery**. This avoids customer frustration at ₹350 flat. *(Recommended default)*
> - **Option B — Strictly Greater (`subtotal > free_delivery_threshold`):** An order of **₹350** still pays ₹30; **₹351+** gets free delivery.
>
> **Implementation Contract:** Define a single constant `FREE_DELIVERY_INCLUSIVE: boolean = true` in `lib/commerce/pricing.ts` (and optionally promote to a boolean column later if desired). Every message, progress bar calculation, and WhatsApp line item **must** read from `calculatePricing()` so there is zero UI/WhatsApp mismatch.

> [!NOTE]
> **Canonical Seed Menu Reference (22 Items, 5 Categories)**
>
> | Category (`slug`, theme) | # | Item Name | Dietary | Variants (Label / Portion Note / Price ₹) |
> | --- | --- | --- | --- | --- |
> | **Snacks** (`snacks`, `saffron`) | 1 | Egg roll | `egg` | Regular — ₹60 |
> | | 2 | Veg roll | `veg` | Regular — ₹50 |
> | | 3 | Chicken roll | `non_veg` | Regular — ₹80 |
> | | 4 | Egg bhurji + 2 paratha | `egg` | Regular — ₹80 |
> | | 5 | Aloo paratha + pickle (1 piece) | `veg` | Regular — ₹50 |
> | | 6 | Chole bhatura (2 big bhatura) | `veg` | Regular — ₹130 |
> | **Thali** (`thali`, `magenta`) | 7 | Veg thali | `veg` | Regular — ₹100 |
> | | 8 | Egg thali | `egg` | Regular — ₹130 |
> | | 9 | Chicken thali | `non_veg` | Regular — ₹160 |
> | | 10 | Fish thali | `non_veg` | Regular — ₹160 |
> | **Pulao & Fried Rice** (`pulao-fried-rice`, `forest`) | 11 | Kabsa Pulao (Chicken) | `non_veg` | Half (2 big pieces) ₹140 / Full (4 big pieces) ₹220 |
> | | 12 | Kabuli Pulao (Chicken) | `non_veg` | Half (2 big pieces) ₹140 / Full (4 big pieces) ₹220 |
> | | 13 | Chicken fried rice | `non_veg` | Half ₹100 / Full ₹160 |
> | | 14 | Egg fried rice | `egg` | Half ₹80 / Full ₹140 |
> | | 15 | Veg fried rice | `veg` | Half ₹60 / Full ₹100 |
> | | 16 | Chilli garlic chicken fried rice | `non_veg` | Half ₹120 / Full ₹200 |
> | **Curry** (`curry`, `saffron`) | 17 | Chicken curry | `non_veg` | Half (2 big pieces) ₹140 / Full (4 big pieces) ₹200 |
> | | 18 | Chicken bhuna | `non_veg` | Half (2 big pieces) ₹140 / Full (4 big pieces) ₹200 |
> | | 19 | Chicken korma | `non_veg` | Half (2 big pieces) ₹150 / Full (4 big pieces) ₹220 |
> | | 20 | Fish curry | `non_veg` | Half (1 big piece) ₹120 / Full (2 big pieces) ₹180 |
> | **Sunday Special** (`sunday-special`, `purple`, `is_sunday_only: true`) | 21 | Hyderabadi chicken biryani | `non_veg` | Half (2 big pieces) ₹150 / Full (4 big pieces) ₹280 |
> | | 22 | Muradabadi chicken biryani | `non_veg` | Half (2 big pieces) ₹150 / Full (4 big pieces) ₹280 |

---

## 1. Cart & Pricing Engine

### 1.1 Exact TypeScript Domain & Cart Interfaces

Target module paths: `types/database.ts`, `types/cart.ts`, `lib/commerce/pricing.ts`, `store/cart-store.ts`.

```ts
// types/database.ts — mirrors Supabase PostgreSQL schema 1:1

export type AccentTheme = 'saffron' | 'magenta' | 'forest' | 'purple';
export type DietaryType = 'veg' | 'egg' | 'non_veg';

export interface MenuVariant {
  /** Unique within a single menu item (e.g. "Regular", "Half", "Full"). */
  label: string;
  /** Optional portion qualifier (e.g. "2 big pieces", "4 big pieces"). */
  portion_note?: string;
  /** Whole INR integer (> 0). */
  price: number;
  /** Exactly one variant per item should be true (fallback: index 0). */
  is_default?: boolean;
}

export interface Category {
  id: string; // uuid
  slug: string;
  name: string;
  description: string | null;
  accent_theme: AccentTheme;
  sort_order: number;
  is_sunday_only: boolean;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface MenuItem {
  id: string; // uuid
  category_id: string; // FK -> categories.id
  slug: string;
  name: string;
  description: string | null;
  dietary_type: DietaryType;
  variants: MenuVariant[];
  image_url: string | null;
  is_available: boolean;
  is_featured: boolean;
  sort_order: number;
  created_at: string;
  updated_at: string;
}

export interface StoreSettings {
  id: 1; // Singleton row CHECK (id = 1)
  brand_name: string;
  whatsapp_number: string; // Digits only, default "916000828789"
  open_hour_ist: number; // Integer 0..23, default 9
  close_hour_ist: number; // Integer 1..24 (> open_hour_ist), default 21
  free_delivery_threshold: number; // Whole INR integer >= 0, default 350
  delivery_fee_below_threshold: number; // Whole INR integer >= 0, default 30 (0 allowed)
  delivery_area_label: string; // Default "Jorhat Bypass to Dergaon"
  delivery_zones: string[]; // JSONB string array
  force_closed: boolean; // Default false
  closed_notice: string | null;
  force_show_sunday_special: boolean; // Default false
  allow_after_hours_preorder: boolean; // Default true
  updated_at: string;
}

export interface AdminUser {
  user_id: string; // uuid FK -> auth.users.id
  email: string;
  created_at: string;
}
```

```ts
// types/cart.ts

export type CartItemKey = `${string}::${string}`; // `${itemId}::${variantLabel}`

export interface CartItem {
  /** Composite key `${itemId}::${variantLabel}` — guarantees Half & Full coexist separately. */
  key: CartItemKey;
  itemId: string;
  slug: string;
  categoryId: string;
  categorySlug: string;
  isSundayOnly: boolean;
  name: string;
  dietaryType: DietaryType;
  variantLabel: string; // e.g. "Regular" | "Half" | "Full"
  portionNote?: string; // e.g. "2 big pieces"
  unitPrice: number; // Snapshot INR integer at add/last reconciliation time
  quantity: number; // Integer 1..MAX_ITEM_VARIANT_QTY
  imageUrl: string | null;
}

export type FreeDeliveryState =
  | 'EMPTY' // subtotal === 0
  | 'BELOW_THRESHOLD' // subtotal > 0 && threshold > 0 && fee > 0 && !unlocked
  | 'UNLOCKED' // threshold met (or threshold === 0)
  | 'DELIVERY_ALWAYS_FREE'; // delivery_fee_below_threshold === 0

export interface PricingSummary {
  itemCount: number; // Total units across all lines
  lineCount: number; // Distinct `${itemId}::${variantLabel}` entries
  subtotal: number; // Integer INR sum(unitPrice * quantity)
  freeDeliveryThreshold: number; // From store_settings
  freeDeliveryInclusive: boolean; // Sign-off switch (default true)
  deliveryFee: number; // 0 when unlocked or always free or cart empty
  isFreeDeliveryUnlocked: boolean;
  amountRemainingForFreeDelivery: number; // 0 when unlocked or empty
  progressPercent: number; // 0..100 integer clamped
  freeDeliveryState: FreeDeliveryState;
  progressLabel: string; // UI-ready text
  total: number; // subtotal + deliveryFee
}

export type ReconciliationReason =
  | 'SOLD_OUT'
  | 'ITEM_REMOVED'
  | 'CATEGORY_INACTIVE'
  | 'SUNDAY_LOCKED'
  | 'VARIANT_REMOVED'
  | 'PRICE_CHANGED'
  | 'METADATA_UPDATED';

export interface CartReconciliationChange {
  key: CartItemKey;
  itemName: string;
  variantLabel: string;
  reason: ReconciliationReason;
  action: 'REMOVED' | 'PRICE_UPDATED' | 'SILENT_SYNC';
  oldPrice?: number;
  newPrice?: number;
  message: string;
}

export interface ReconciliationReport {
  hasVisibleChanges: boolean;
  removedCount: number;
  priceUpdatedCount: number;
  changes: CartReconciliationChange[];
  reconciledAt: number; // Epoch ms
}

export interface CartState {
  items: Record<CartItemKey, CartItem>;
  lastReconciliation: ReconciliationReport | null;
  lastOrderRef: string | null;
  /** Actions */
  addItem: (item: MenuItem, variant: MenuVariant, category: Pick<Category, 'id' | 'slug' | 'is_sunday_only'>, qty?: number) => { ok: boolean; error?: string };
  updateQuantity: (key: CartItemKey, quantity: number) => { ok: boolean; error?: string };
  incrementItem: (key: CartItemKey) => { ok: boolean; error?: string };
  decrementItem: (key: CartItemKey) => void; // Removes item when qty reaches 0
  removeItem: (key: CartItemKey) => void;
  clearCart: () => void;
  reconcileWithCatalog: (
    catalogItems: MenuItem[],
    categories: Category[],
    sundayUnlocked: boolean
  ) => ReconciliationReport;
  dismissReconciliation: () => void;
  setLastOrderRef: (ref: string | null) => void;
}
```

**Composite Key Helper**

```ts
export function makeCartKey(itemId: string, variantLabel: string): CartItemKey {
  // Trim and preserve exact label; admin variant builder rejects "::" in labels.
  return `${itemId}::${variantLabel.trim()}`;
}
```

> **Invariant:** Two variants of the same dish (e.g., *Hyderabadi chicken biryani — Half ₹150* and *Hyderabadi chicken biryani — Full ₹280*) produce **distinct** keys (`<uuid>::Half` and `<uuid>::Full`) so customers can order 1 Half + 1 Full in the same cart.

### 1.2 Quantity Caps & Edge Cases

| Guardrail Constant | Default | Behavior When Exceeded |
| --- | --- | --- |
| `MAX_ITEM_VARIANT_QTY` | `20` | Clamp at 20; show toast: *"Maximum 20 plates per item. For bulk/party orders, message us directly on WhatsApp."* |
| `MAX_TOTAL_ITEMS` | `50` | Block adding beyond 50 total units; prompt direct WhatsApp catering message. |
| `MAX_CART_VALUE_INR` | `25000` | Soft guard rejecting absurd quantities (and preventing typos like `qty = 99`). |
| `MIN_QTY` | `1` | Calling `decrementItem()` or `updateQuantity(key, 0)` deletes the entry cleanly. |
| Invalid `unitPrice` (`<= 0`, `NaN`, float) | — | Reject in `addItem()` and sanitize via `Math.round()` during persistence migration. |
| Double-tap "+ Add" | — | Synchronous Zustand update increments atomically; button stays idempotent. |

### 1.3 Zustand Store & React 19 SSR Hydration Pattern

Next.js App Router + React 19 renders Client Components on the server first. Reading `localStorage` during SSR causes hydration mismatch warnings (Error #418/#425). Use **`skipHydration: true`** + explicit client rehydration in a dedicated hook.

```ts
// store/cart-store.ts (implementation blueprint)
import { create } from 'zustand';
import { persist, createJSONStorage, type StateStorage } from 'zustand/middleware';

const safeStorage: StateStorage = {
  getItem: (name) => {
    if (typeof window === 'undefined') return null;
    try { return window.localStorage.getItem(name); } catch { return null; }
  },
  setItem: (name, value) => {
    if (typeof window === 'undefined') return;
    try { window.localStorage.setItem(name, value); } catch { /* Quota / Private mode */ }
  },
  removeItem: (name) => {
    if (typeof window === 'undefined') return;
    try { window.localStorage.removeItem(name); } catch { /* noop */ }
  },
};

export const useCartStore = create<CartState>()(
  persist(
    (set, get) => ({ /* actions */ }),
    {
      name: 'bck-cart-v1',
      version: 1,
      skipHydration: true, // CRITICAL for React 19 SSR
      storage: createJSONStorage(() => safeStorage),
      // Only persist durable fields — never transient reconciliation banners
      partialize: (state) => ({
        items: state.items,
        lastOrderRef: state.lastOrderRef,
      }),
      migrate: (persisted: unknown, version: number) => {
        // Validate shape; drop corrupt entries silently instead of crashing storefront
        if (version !== 1 || !persisted || typeof persisted !== 'object') {
          return { items: {}, lastOrderRef: null };
        }
        return persisted;
      },
    }
  )
);
```

```ts
// hooks/use-has-hydrated.ts
'use client';
import { useEffect, useState } from 'react';
import { useCartStore } from '@/store/cart-store';

export function useHasHydrated(): boolean {
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    // Rehydrate once on mount; listener covers synchronous & async storage
    const unsubFinish = useCartStore.persist.onFinishHydration(() => setHydrated(true));
    if (useCartStore.persist.hasHydrated()) {
      setHydrated(true);
    } else {
      void useCartStore.persist.rehydrate();
    }
    return () => unsubFinish();
  }, []);

  return hydrated;
}
```

**Hydration UI Rules:**
- Before `hydrated === true`, floating cart bar shows `0` / hidden (no flicker from `0` → `3` with wrong server HTML).
- Run `reconcileWithCatalog()` inside a `useEffect` **only after** `hydrated === true` and fresh catalog props are loaded (and again right before opening Checkout).
- Wrap `localStorage` access in `try/catch` so iOS Safari Private Mode / blocked storage degrades gracefully to an in-memory cart for the session.

### 1.4 Pricing & Free Delivery Progress Bar Engine

All calculations use **integer INR math** (`Math.round` defensively on settings values; never floating decimals for rupees).

```ts
export const FREE_DELIVERY_INCLUSIVE = true; // Decision Point #1 (true: >= 350 | false: > 350)

export function calculatePricing(
  items: Record<CartItemKey, CartItem>,
  settings: Pick<StoreSettings, 'free_delivery_threshold' | 'delivery_fee_below_threshold'>,
  options?: { freeDeliveryInclusive?: boolean }
): PricingSummary {
  const inclusive = options?.freeDeliveryInclusive ?? FREE_DELIVERY_INCLUSIVE;
  const threshold = Math.max(0, Math.round(settings.free_delivery_threshold));
  const baseFee = Math.max(0, Math.round(settings.delivery_fee_below_threshold));

  const list = Object.values(items);
  const lineCount = list.length;
  const itemCount = list.reduce((sum, line) => sum + line.quantity, 0);
  const subtotal = list.reduce((sum, line) => sum + Math.round(line.unitPrice) * line.quantity, 0);

  if (subtotal === 0) {
    return {
      itemCount: 0,
      lineCount: 0,
      subtotal: 0,
      freeDeliveryThreshold: threshold,
      freeDeliveryInclusive: inclusive,
      deliveryFee: 0,
      isFreeDeliveryUnlocked: false,
      amountRemainingForFreeDelivery: threshold,
      progressPercent: 0,
      freeDeliveryState: baseFee === 0 ? 'DELIVERY_ALWAYS_FREE' : 'EMPTY',
      progressLabel:
        baseFee === 0
          ? 'Free delivery on all orders'
          : `Free delivery on orders ${inclusive ? 'of' : 'above'} ₹${threshold}${inclusive ? '+' : ''}`,
      total: 0,
    };
  }

  if (baseFee === 0) {
    return {
      itemCount,
      lineCount,
      subtotal,
      freeDeliveryThreshold: threshold,
      freeDeliveryInclusive: inclusive,
      deliveryFee: 0,
      isFreeDeliveryUnlocked: true,
      amountRemainingForFreeDelivery: 0,
      progressPercent: 100,
      freeDeliveryState: 'DELIVERY_ALWAYS_FREE',
      progressLabel: 'Free Delivery Unlocked!',
      total: subtotal,
    };
  }

  // Boundary calculation:
  // inclusive:     subtotal >= 350  -> target = 350, remaining = max(0, 350 - subtotal)
  // non-inclusive: subtotal >  350  -> target = 351, remaining = max(0, 351 - subtotal)
  const targetForFree = inclusive ? threshold : threshold + 1;
  const unlocked = threshold === 0 ? true : subtotal >= targetForFree;
  const remaining = unlocked ? 0 : targetForFree - subtotal;
  const progressPercent = unlocked
    ? 100
    : Math.min(99, Math.max(0, Math.floor((subtotal / Math.max(1, targetForFree)) * 100)));
  const deliveryFee = unlocked ? 0 : baseFee;

  return {
    itemCount,
    lineCount,
    subtotal,
    freeDeliveryThreshold: threshold,
    freeDeliveryInclusive: inclusive,
    deliveryFee,
    isFreeDeliveryUnlocked: unlocked,
    amountRemainingForFreeDelivery: remaining,
    progressPercent,
    freeDeliveryState: unlocked ? 'UNLOCKED' : 'BELOW_THRESHOLD',
    progressLabel: unlocked
      ? 'Free Delivery Unlocked!'
      : `Add ₹${remaining} more for Free Delivery`,
    total: subtotal + deliveryFee,
  };
}
```

#### Free Delivery Progress Bar UI States

| State | Subtotal Example (threshold `350`, fee `30`) | Bar Fill | Bar Color Token | Label Copy |
| --- | --- | --- | --- | --- |
| `EMPTY` | `₹0` | `0%` | Neutral border | *"Free delivery on orders of ₹350+"* (or *"above ₹350"*) |
| `BELOW_THRESHOLD` | `₹300` | `85%` (inclusive) | Saffron `#F6D251` → Magenta `#DE1F7B` | *"Add ₹50 more for Free Delivery"* |
| `UNLOCKED` | `₹350` (inclusive) / `₹420` | `100%` | Deep Forest `#0A3B2C` | *"Free Delivery Unlocked!"* |
| `DELIVERY_ALWAYS_FREE` | Any (`fee = 0` in admin) | `100%` | Deep Forest `#0A3B2C` | *"Free Delivery Unlocked!"* (subtitle: *"No minimum today"*) |

#### Worked Seed-Menu Pricing Verification Matrix

| Scenario | Cart Lines | Subtotal | Fee (`inclusive=true`) | Fee (`inclusive=false`) | Total (`inclusive=true`) |
| --- | --- | --- | --- | --- | --- |
| Small evening snack | 1× Egg roll (₹60) + 1× Veg roll (₹50) | ₹110 | ₹30 (`Add ₹240 more`) | ₹30 (`Add ₹241 more`) | ₹140 |
| Near threshold | 1× Veg thali (₹100) + 1× Kabsa Pulao Half (₹140) + 1× Egg roll (₹60) | ₹300 | ₹30 (`Add ₹50 more`) | ₹30 (`Add ₹51 more`) | ₹330 |
| **Exact ₹350 boundary** | 1× Chicken thali (₹160) + 1× Kabuli Pulao Half (₹140) + 1× Aloo paratha (₹50) | **₹350** | **₹0 (`Unlocked!`)** | **₹30 (`Add ₹1 more`)** | **₹350** |
| Mixed Half + Full biryani | 1× Hyderabadi chicken biryani Half (₹150) + 1× Muradabadi chicken biryani Full (₹280) | ₹430 | ₹0 (`Unlocked!`) | ₹0 (`Unlocked!`) | ₹430 |
| Admin sets fee to `0` | 1× Chole bhatura (₹130) | ₹130 | ₹0 (`Free!`) | ₹0 (`Free!`) | ₹130 |

### 1.5 Cart Reconciliation Rules

Runs automatically on: (a) initial hydration + catalog load, (b) window `focus` / visibility return after >60s, and (c) immediately before opening the Checkout modal.

| Condition | Detection Rule | Action | Visible Message Shown to Customer |
| --- | --- | --- | --- |
| Dish deleted from DB | `!catalogById.has(line.itemId)` | **REMOVE** | `"{name} ({variant})" was removed — no longer on the menu.` |
| Category deactivated | `!category.is_active` | **REMOVE** | `"{name} ({variant})" was removed — category unavailable.` |
| Sunday Special locked | `category.is_sunday_only && !sundayUnlocked` | **REMOVE** | `"{name} ({variant})" is a Sunday Special and was removed.` |
| Dish marked Sold Out | `dbItem.is_available === false` | **REMOVE** | `"{name} ({variant})" just sold out and was removed.` |
| Variant removed / renamed | `!dbItem.variants.find(v => v.label === line.variantLabel)` | **REMOVE** | `"{variant}" option for "{name}" changed — please re-add.` |
| Variant price changed | `dbVariant.price !== line.unitPrice` | **UPDATE PRICE** | `Price for "{name} ({variant})" updated from ₹{old} to ₹{new}.` |
| Name / image / portion note changed | Any cosmetic field differs | **SILENT SYNC** | No banner (silently updates cart snapshot). |

**UX Policy:**
- Removed/updated items trigger a dismissible amber summary banner inside the Cart Drawer + a single aggregated toast (never spam 5 toasts).
- If `reconcileWithCatalog()` runs when the user clicks **"Proceed to WhatsApp Checkout"** and `hasVisibleChanges === true`, keep the user in the Cart Drawer for one glance so they explicitly see the updated total before sending their WhatsApp order.

---

## 2. IST (`Asia/Kolkata`) Time & Availability Rules

### 2.1 Pure Timezone Utility (`lib/commerce/ist-time.ts`)

> [!CAUTION]
> **Never use `new Date().getHours()`, `new Date().getDay()`, or `toLocaleString()` string parsing.** Customers on VPNs, travelers, Vercel Edge/Node servers (UTC), and automated tests all run outside IST. Always extract numeric parts via `Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Kolkata', ... }).formatToParts()`.

```ts
// lib/commerce/ist-time.ts

export const STORE_TIMEZONE = 'Asia/Kolkata' as const;

export interface ISTParts {
  year: number;
  month: number; // 1..12
  day: number; // 1..31
  hour: number; // 0..23 (normalized: 24 -> 0!)
  minute: number; // 0..59
  second: number; // 0..59
  dayOfWeek: number; // 0 (Sun) .. 6 (Sat)
  weekdayShort: 'Sun' | 'Mon' | 'Tue' | 'Wed' | 'Thu' | 'Fri' | 'Sat';
  dateKey: string; // "YYYY-MM-DD"
  mmdd: string; // "MMDD" (used for Order Ref BCK-MMDD-XXXX)
  minutesSinceMidnight: number; // 0..1439
}

const WEEKDAY_MAP: Record<string, number> = {
  Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6,
};

const istFormatter = new Intl.DateTimeFormat('en-US', {
  timeZone: STORE_TIMEZONE,
  weekday: 'short',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hourCycle: 'h23', // Prevents 24:00 quirks in most engines; still guarded below
});

export function getISTParts(date: Date = new Date()): ISTParts {
  const parts = istFormatter.formatToParts(date);
  const pick = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((p) => p.type === type)?.value ?? '0';

  const year = Number(pick('year'));
  const month = Number(pick('month'));
  const day = Number(pick('day'));
  const rawHour = Number(pick('hour'));
  const hour = rawHour === 24 ? 0 : rawHour; // Chromium/Node safety guard
  const minute = Number(pick('minute'));
  const second = Number(pick('second'));
  const weekdayShort = pick('weekday') as ISTParts['weekdayShort'];
  const dayOfWeek = WEEKDAY_MAP[weekdayShort] ?? 0;
  const pad = (n: number) => String(n).padStart(2, '0');

  return {
    year,
    month,
    day,
    hour,
    minute,
    second,
    dayOfWeek,
    weekdayShort,
    dateKey: `${year}-${pad(month)}-${pad(day)}`,
    mmdd: `${pad(month)}${pad(day)}`,
    minutesSinceMidnight: hour * 60 + minute,
  };
}

export function formatHourLabel(hour24: number): string {
  const h = ((hour24 % 24) + 24) % 24;
  if (h === 0) return '12:00 AM';
  if (h < 12) return `${h}:00 AM`;
  if (h === 12) return '12:00 PM';
  return `${h - 12}:00 PM`;
}
```

### 2.2 Store Availability State Machine

```ts
export type StoreStatusCode =
  | 'OPEN'
  | 'CLOSED_BEFORE_OPEN'
  | 'CLOSED_AFTER_HOURS'
  | 'CLOSED_FORCE';

export interface StoreAvailability {
  status: StoreStatusCode;
  isOpenNow: boolean;
  canCheckout: boolean;
  isPreorderMode: boolean;
  /** e.g. "Today 9:00 AM" (at 05:29 IST) or "Tomorrow 9:00 AM" (at 21:15 IST) */
  preorderSlotLabel: string | null;
  /** Banner headline for info strip & checkout header */
  headline: string;
  /** Secondary notice (custom closed_notice or hours guidance) */
  detail: string;
  /** True when Sunday Special items can be ordered */
  isSundaySpecialUnlocked: boolean;
  /** True when unlocked by admin toggle rather than actual Sunday */
  isSundayOverrideActive: boolean;
  /** Current IST parts snapshot */
  ist: ISTParts;
}
```

#### Precedence Rules (strict top-to-bottom evaluation)

1. **Master Kill-Switch (`force_closed === true`):**
   - Status = `CLOSED_FORCE`
   - `isOpenNow = false`, `canCheckout = false`, `isPreorderMode = false`
   - `headline = "Kitchen Temporarily Closed"`
   - `detail = settings.closed_notice?.trim() || "We're currently paused. Please check back shortly or call us."`
   - **Rationale:** Emergency pause (e.g., Rongali Bihu, gas outage, overwhelming rush) **must block pre-orders too** so the owner isn't flooded with orders they cannot honor.
2. **Before Opening Hour (`ist.hour < settings.open_hour_ist`):**
   - Status = `CLOSED_BEFORE_OPEN`
   - `isOpenNow = false`
   - If `allow_after_hours_preorder === true`: `canCheckout = true`, `isPreorderMode = true`, `preorderSlotLabel = "Today " + formatHourLabel(open_hour_ist)` (e.g., *"Today 9:00 AM"*).
   - Else: `canCheckout = false`, `isPreorderMode = false`.
3. **At or After Closing Hour (`ist.hour >= settings.close_hour_ist`):**
   - Status = `CLOSED_AFTER_HOURS`
   - `isOpenNow = false`
   - If `allow_after_hours_preorder === true`: `canCheckout = true`, `isPreorderMode = true`, `preorderSlotLabel = "Tomorrow " + formatHourLabel(open_hour_ist)` (e.g., *"Tomorrow 9:00 AM"*).
   - Else: `canCheckout = false`, `isPreorderMode = false`.
4. **Within Open Window (`open_hour_ist <= ist.hour < close_hour_ist`):**
   - Status = `OPEN`
   - `isOpenNow = true`, `canCheckout = true`, `isPreorderMode = false`, `preorderSlotLabel = null`.
   - Note: `20:59:59 IST` is `OPEN`; `21:00:00 IST` is `CLOSED_AFTER_HOURS`.

#### State Diagram

```mermaid
stateDiagram-v2
    [*] --> CheckKillSwitch : Evaluate getStoreAvailability(now, settings)
    CheckKillSwitch --> CLOSED_FORCE : force_closed == true
    CheckKillSwitch --> CheckHours : force_closed == false
    CheckHours --> OPEN : open_hour <= ist.hour < close_hour
    CheckHours --> CLOSED_BEFORE_OPEN : ist.hour < open_hour
    CheckHours --> CLOSED_AFTER_HOURS : ist.hour >= close_hour
    CLOSED_BEFORE_OPEN --> PREORDER_TODAY : allow_after_hours_preorder == true
    CLOSED_AFTER_HOURS --> PREORDER_TOMORROW : allow_after_hours_preorder == true
    CLOSED_FORCE --> [*] : Checkout Blocked (custom closed_notice)
    OPEN --> [*] : Live WhatsApp Checkout
    PREORDER_TODAY --> [*] : Pre-Order ("Today 9:00 AM")
    PREORDER_TOMORROW --> [*] : Pre-Order ("Tomorrow 9:00 AM")
```

### 2.3 Sunday Special Visibility Rules

```ts
export function isSundaySpecialUnlocked(
  ist: ISTParts,
  settings: Pick<StoreSettings, 'force_show_sunday_special'>
): { unlocked: boolean; viaOverride: boolean } {
  const isActualSunday = ist.dayOfWeek === 0;
  const viaOverride = !isActualSunday && settings.force_show_sunday_special;
  return { unlocked: isActualSunday || settings.force_show_sunday_special, viaOverride };
}
```

| Condition | UI State on Storefront | Ordering Allowed? |
| --- | --- | --- |
| IST Sunday (`dayOfWeek === 0`), Store `OPEN` | Full purple Royal Banner + Hyderabadi & Muradabadi Biryani active with Half/Full selectors | **Yes** (live order) |
| IST Sunday, Before `9:00 AM` or After `9:00 PM` + Pre-order ON | Banner active with *"Sunday Pre-Order"* pill | **Yes** (tagged with slot label) |
| Mon–Sat + `force_show_sunday_special === true` | Banner active with subtle *"Special Open Today"* badge | **Yes** (admin override) |
| Mon–Sat + `force_show_sunday_special === false` | **Locked Teaser Card** showing both biryanis & prices blurred/muted with lock pill *"Available Every Sunday • Opens Sun 9:00 AM IST"* | **No** (Add to Cart disabled; excluded from cart via reconciliation) |
| `force_closed === true` (even on Sunday) | Banner visible as preview, **ordering blocked** by global kill-switch | **No** |

> **Edge Case Note — Live Sunday Special vs Saturday Pre-Order:**  
> At `Sun 21:15 IST`, `dayOfWeek === 0` is still true so biryani cards remain unlocked, *however* `preorderSlotLabel` is `"Tomorrow 9:00 AM"` (Monday!). **Guardrail:** If `status === 'CLOSED_AFTER_HOURS' && ist.dayOfWeek === 0 && !settings.force_show_sunday_special`, show a clear note *"Biryani pre-orders for Monday are unavailable unless unlocked by the kitchen"* and disallow adding Sunday Special into a Monday-morning pre-order cart.

**Client Tick Strategy:** Re-evaluate `getStoreAvailability()` on initial mount, on window focus, and every `30_000 ms` (30s) via `setInterval` so a customer browsing at `20:59` transitions smoothly to `CLOSED_AFTER_HOURS` at `21:00` without refreshing.

### 2.4 IST Edge-Case Test Matrix (Unit Test Contract)

| # | UTC Timestamp | Expected IST Time | `force_closed` | `allow_preorder` | `force_sunday` | Expected Status | `canCheckout` | Pre-order Slot | Sunday Unlocked |
| --- | --- | --- | :---: | :---: | :---: | --- | :---: | --- | :---: |
| 1 | `2026-01-03T18:29:59Z` | Sat 23:59:59 IST | `false` | `true` | `false` | `CLOSED_AFTER_HOURS` | `true` | `Tomorrow 9:00 AM` | `false` |
| 2 | `2026-01-03T18:30:00Z` | **Sun 00:00:00 IST** | `false` | `true` | `false` | `CLOSED_BEFORE_OPEN` | `true` | `Today 9:00 AM` | **`true`** |
| 3 | `2026-01-03T23:59:00Z` | **Sat 23:59 UTC = Sun 05:29 IST** | `false` | `true` | `false` | `CLOSED_BEFORE_OPEN` | `true` | `Today 9:00 AM` | **`true`** |
| 4 | `2026-01-04T03:29:59Z` | Sun 08:59:59 IST | `false` | `true` | `false` | `CLOSED_BEFORE_OPEN` | `true` | `Today 9:00 AM` | `true` |
| 5 | `2026-01-04T03:30:00Z` | **Sun 09:00:00 IST** | `false` | `true` | `false` | **`OPEN`** | `true` | `null` | `true` |
| 6 | `2026-01-04T15:29:59Z` | **Sun 20:59:59 IST** | `false` | `true` | `false` | **`OPEN`** | `true` | `null` | `true` |
| 7 | `2026-01-04T15:30:00Z` | **Sun 21:00:00 IST** | `false` | `true` | `false` | **`CLOSED_AFTER_HOURS`** | `true` | `Tomorrow 9:00 AM` | `true` *(warn Mon slot)* |
| 8 | `2026-01-04T18:29:59Z` | Sun 23:59:59 IST | `false` | `true` | `false` | `CLOSED_AFTER_HOURS` | `true` | `Tomorrow 9:00 AM` | `true` *(warn Mon slot)* |
| 9 | `2026-01-04T18:30:00Z` | **Mon 00:00:00 IST** | `false` | `true` | `false` | `CLOSED_BEFORE_OPEN` | `true` | `Today 9:00 AM` | **`false`** |
| 10 | `2026-01-05T07:00:00Z` | Mon 12:30:00 IST | **`true`** | `true` | `false` | **`CLOSED_FORCE`** | **`false`** | `null` | `false` |
| 11 | `2026-01-07T07:00:00Z` | Wed 12:30:00 IST | `false` | `true` | **`true`** | `OPEN` | `true` | `null` | **`true`** *(override)* |
| 12 | `2026-01-05T15:45:00Z` | Mon 21:15:00 IST | `false` | **`false`** | `false` | `CLOSED_AFTER_HOURS` | **`false`** | `null` | `false` |
| 13 | Browser TZ = `America/New_York` at `2026-01-04T03:30:00Z` | Sat 22:30 EST / **Sun 09:00 IST** | `false` | `true` | `false` | **`OPEN`** | `true` | `null` | **`true`** |

*(Calendar verified via `India Standard Time`: `2026-01-03` = Saturday, `2026-01-04` = Sunday, `2026-01-05` = Monday, `2026-01-07` = Wednesday. Row #3 verifies the classic Sat 23:59 UTC = Sun 05:29 IST rollover.)*

---

## 3. Delivery Zone & WhatsApp Checkout Flow

### 3.1 Canonical Delivery Zones (NH-37 / AH-1 Corridor)

Stored in `store_settings.delivery_zones` (JSONB string array), editable by the owner in `/admin`:

```json
[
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
]
```

> **Note:** On the checkout form, display popular corridor areas as quick-tap **chips** (or native `<select>` + quick chips) so mobile users finish in 1 tap. If `"Other (within Jorhat Bypass - Dergaon)"` is selected, show a required short helper field (`customAreaNote`) asking for the nearest NH-37 landmark or village/locality name.

### 3.2 Checkout `zod` Validation Schema

Target module: `lib/commerce/checkout-schema.ts`.

```ts
import { z } from 'zod';

export const OTHER_ZONE_LABEL = 'Other (within Jorhat Bypass - Dergaon)';

export function normalizeIndianPhone(raw: string): string {
  // Strip spaces, dashes, parentheses, leading +91 or 91 (if 12 digits), or leading 0 (if 11 digits)
  let digits = raw.replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('91')) digits = digits.slice(2);
  if (digits.length === 11 && digits.startsWith('0')) digits = digits.slice(1);
  return digits;
}

export function createCheckoutSchema(allowedZones: string[]) {
  const validSet = new Set(
    allowedZones.length > 0 ? allowedZones : [OTHER_ZONE_LABEL]
  );
  // Always ensure fallback option stays valid if admin deletes everything accidentally
  validSet.add(OTHER_ZONE_LABEL);

  return z
    .object({
      customerName: z
        .string()
        .trim()
        .min(2, 'Please enter your full name (at least 2 letters).')
        .max(80, 'Name must be 80 characters or fewer.')
        .regex(/^[a-zA-Z\u0980-\u09FF\u0900-\u097F .'-]+$/, 'Please use letters, spaces, or periods only.'),
      phone: z
        .string()
        .trim()
        .transform(normalizeIndianPhone)
        .refine(
          (val) => /^[6-9]\d{9}$/.test(val),
          'Enter a valid 10-digit Indian mobile number (starts with 6–9).'
        ),
      serviceArea: z
        .string()
        .trim()
        .refine((val) => validSet.has(val), 'Please select a delivery area along Jorhat Bypass – Dergaon.'),
      customAreaNote: z.string().trim().max(80, 'Keep locality name under 80 characters.').optional(),
      addressDetail: z
        .string()
        .trim()
        .min(5, 'Add house/shop number or a nearby landmark so our rider can find you.')
        .max(200, 'Address must be 200 characters or fewer.'),
      paymentMethod: z.enum(['COD', 'UPI_ON_DELIVERY'], {
        // Zod v3 syntax; if Zod v4 is installed, use `{ error: '...' }` instead of `{ message: '...' }`.
        message: 'Choose Cash on Delivery or UPI on Delivery.',
      }),
      cookingInstructions: z
        .string()
        .trim()
        .max(250, 'Instructions must be 250 characters or fewer.')
        .optional(),
      orderMode: z.enum(['ASAP', 'PREORDER_NEXT_OPEN']).default('ASAP'),
    })
    .superRefine((data, ctx) => {
      if (data.serviceArea === OTHER_ZONE_LABEL && (!data.customAreaNote || data.customAreaNote.length < 3)) {
        ctx.addIssue({
          code: 'custom',
          path: ['customAreaNote'],
          message: 'Please mention your locality/landmark along Jorhat Bypass – Dergaon.',
        });
      }
    });
}

export type CheckoutFormValues = z.infer<ReturnType<typeof createCheckoutSchema>>;
```

*(Note: Name regex thoughtfully permits Latin, Assamese/Bengali `\u0980-\u09FF`, and Devanagari `\u0900-\u097F` characters alongside `.`, `'`, `-`. **Zod version note:** The `z.enum(..., { message })` signature above targets Zod v3; if **Zod v4** is installed during scaffolding, replace `{ message: '...' }` with `{ error: '...' }`.)*

### 3.3 Client-Generated Order Reference ID

Format: **`BCK-MMDD-XXXX`**
- `MMDD` = IST month & day from `getISTParts(now).mmdd` (never UTC!).
- `XXXX` = 4 uppercase characters drawn from ambiguity-free alphabet `ABCDEFGHJKLMNPQRSTUVWXYZ23456789` (excludes `0`, `O`, `1`, `I`) using `crypto.getRandomValues()` (fallback: `Math.random()` only if `crypto` unavailable).
- Example: `BCK-0104-K7M3`
- Purpose: Lets the kitchen owner and customer refer to a specific order quickly on phone/WhatsApp calls and spot duplicate taps. *(Not a globally unique DB primary key — acceptable for ₹0/month direct WhatsApp flow.)*

### 3.4 Exact WhatsApp Message Template Formatter

**Encoding & Compatibility Policy:**
- Use **clean ASCII-first text formatting** (WhatsApp bold `*...*`, bullets `- `, straight hyphens, standard `Rs.` or `₹` — verify `₹` renders reliably on all modern Android/iOS/Windows fonts, and provide clean ASCII fallback labels like `[PRE-ORDER]` / `[LIVE ORDER]`, `[VEG]`/`[EGG]`/`[NON-VEG]` instead of astral emojis like 🍛🛵🔥 that turn into `□` boxes on older Android WebViews or WhatsApp Desktop).
- Sanitize `store_settings.whatsapp_number` with `.replace(/\D/g, '')` before building `https://wa.me/${digits}?text=${encoded}`.
- Encode the full message with **`encodeURIComponent(message)`**.
- Keep line breaks strictly as `\n` (becomes `%0A`).

#### Template A — Standard Live Order (under ₹350 example)

```text
*NEW ORDER - Bougainvillea Cloud Kitchen*
Ref: BCK-0105-K7M3 | Time: 05 Jan, 12:35 PM IST
Order Type: ASAP (Live Order)

*ITEMS (3):*
1. Kabsa Pulao (Chicken) - Half (2 big pieces) x1 = Rs.140
2. Veg thali - Regular x1 = Rs.100
3. Egg roll - Regular x1 = Rs.60

Subtotal: Rs.300
Delivery Fee: Rs.30 (Free on Rs.350+)
*Grand Total: Rs.330*
Payment: UPI on Delivery

*DELIVERY DETAILS:*
Name: Rituraj Baruah
Phone: 9876543210
Area: Pulibor
Address: Near Pulibor Tiniali, blue gate beside pharmacy
Note: Less spicy please, extra salad

_(Sent via Bougainvillea Cloud Kitchen web menu. Prices subject to kitchen confirmation.)_
```

#### Template B — After-Hours Pre-Order / Sunday Special (above ₹350 example)

```text
*PRE-ORDER - Bougainvillea Cloud Kitchen*
Ref: BCK-0104-P4W9 | Time: 04 Jan, 06:40 AM IST
Order Type: SCHEDULED PRE-ORDER (Today 9:00 AM IST)

*ITEMS (2):*
1. Hyderabadi chicken biryani - Full (4 big pieces) x1 = Rs.280
2. Muradabadi chicken biryani - Half (2 big pieces) x1 = Rs.150

Subtotal: Rs.430
Delivery Fee: FREE (Unlocked!)
*Grand Total: Rs.430*
Payment: Cash on Delivery

*DELIVERY DETAILS:*
Name: Parishmita Bora
Phone: 9123456789
Area: Dergaon Chariali
Address: Opposite SBI ATM, 1st floor
Note: None

_(Sent via Bougainvillea Cloud Kitchen web menu. Prices subject to kitchen confirmation.)_
```

#### URL Length Safety & Compact Fallback

| Metric | Limit | Strategy |
| --- | --- | --- |
| Safe universal `wa.me` URL length | **`<= 2000` chars** (encoded) | Target ceiling ensuring zero truncation on Android Chrome, iOS Safari, and WhatsApp Web. |
| Step 1 — Normal template | Used first | If `encodedUrl.length <= 2000`, launch directly. |
| Step 2 — Compact template | Triggered if `> 2000` | Omit `portion_note`, shorten footer/headers, compress blank lines, truncate `cookingInstructions` summary to 120 chars. |
| Step 3 — Hard overflow (`> 3000`) | Extremely rare (30+ distinct lines) | Show alert: *"Your order is very large for one WhatsApp link — tap 'Copy Order Message', then open WhatsApp and paste it."* Provide both buttons side-by-side. |

#### Exact Formatter Blueprint (`lib/commerce/whatsapp.ts`)

```ts
export function sanitizeWhatsAppNumber(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  // If someone accidentally saved 10-digit Indian number without 91, prepend 91
  if (digits.length === 10 && /^[6-9]/.test(digits)) return `91${digits}`;
  return digits || '916000828789';
}

export function buildWhatsAppUrl(
  phoneRaw: string,
  message: string
): { url: string; encodedLength: number; exceedsSafeLimit: boolean } {
  const phone = sanitizeWhatsAppNumber(phoneRaw);
  const url = `https://wa.me/${phone}?text=${encodeURIComponent(message)}`;
  return {
    url,
    encodedLength: url.length,
    exceedsSafeLimit: url.length > 2000,
  };
}
```

### 3.5 Mobile Deep Link vs Desktop Fallback & Post-Launch UX

| Environment | Launch Behavior | Fallback Action |
| --- | --- | --- |
| Mobile (Android / iOS) | `window.open(url, '_blank', 'noopener,noreferrer')` inside direct button click handler (prevents popup blockers). On iOS Safari, if `window.open` returns `null`, fallback to `<a href={url}>` / `window.location.assign(url)`. | **"Copy Order Message"** + **"Call +91 6000828789"** (`tel:+916000828789`). |
| Desktop (Windows / macOS) | `wa.me` opens WhatsApp Web/Desktop handoff page in new tab (`target="_blank" rel="noopener noreferrer"`). | Explicit secondary button **"Copy Order Message"** (great when user sends from phone WhatsApp instead of desktop browser!) + QR/call number display `+91 6000828789`. |
| Clipboard API helper | `navigator.clipboard.writeText(msg)` wrapped in `try/catch` | Hidden `<textarea>` + `document.execCommand('copy')` fallback for older HTTP/WebView contexts. |

**Cart Clearing Safety Rule:**
- **Never clear the cart automatically** the instant the user clicks *"Send Order on WhatsApp"*. Users often cancel the WhatsApp handoff, switch apps, or forget to hit Send inside WhatsApp.
- Instead, transition the Checkout modal to a **"Order Ready in WhatsApp"** confirmation panel showing:
  - Order Ref (`BCK-MMDD-XXXX`)
  - *"Did you send it on WhatsApp?"*
  - Buttons: **Re-open WhatsApp** | **Copy Message** | **Done — Clear Cart**
- Persist `lastOrderRef` until cleared or next order starts.

---

## 4. Mobile-First Admin Dashboard (`/admin` & `/admin/login`)

Built for **single-hand portrait phone operation** (360–430px primary viewport, clean centered column `max-w-3xl` on desktop) in a warm kitchen environment (high contrast, zero fiddly 12px icons).

### 4.1 Visual Tokens & Touch Ergonomics

Aligned with Doc 02 flyer palette:
- **Canvas:** `#FBF5E6` (Warm cream/parchment)
- **Header / Primary Dark:** `#0A3B2C` (Deep forest green)
- **Active CTA / Accent:** `#DE1F7B` (Bougainvillea magenta)
- **Warning / Sold-Out / Pending:** `#F6D251` (Saffron/turmeric) + amber ink
- **Sunday Special Pill:** `#7B2D9E` (Royal purple)
- **Minimum tap target:** **44 × 44 px** on every button, switch, tab, and chip (**48 px** height on primary inputs & Save buttons).
- **Numeric inputs:** Always `inputMode="numeric"` + `pattern="[0-9]*"` for ₹ prices and hours so mobile keyboards open on the numpad.
- **Price typography:** `font-variant-numeric: tabular-nums` so Half/Full prices align cleanly.

### 4.2 Auth & Multi-Layer Route Protection

Public signups are **disabled** in Supabase Auth. Only rows explicitly inserted into `public.admin_users` are authorized.

| Layer | File / Location | Responsibility |
| --- | --- | --- |
| **1. Edge Session Guard** | `middleware.ts` *(note: `proxy.ts` if Next.js 16 is selected during scaffold)* | Uses `@supabase/ssr` to refresh auth cookie; redirects unauthenticated requests to `/admin` (except `/admin/login`) to `/admin/login?next=/admin`. |
| **2. Server Component Authority** | `app/admin/(protected)/layout.tsx` | Calls `supabase.auth.getUser()` (never trusts `getSession()` alone on the server!) AND calls `supabase.rpc('is_admin')`. If user is authenticated but **not** in `admin_users`, renders a clean **403 Not Authorized** card with a Sign Out button. |
| **3. PostgreSQL RLS** | Supabase policies (Doc 01) | Every `INSERT`/`UPDATE`/`DELETE` on `categories`, `menu_items`, `store_settings`, and Storage `menu-images` enforces `public.is_admin()`. |
| **4. Revalidation Route** | `POST /api/revalidate` | Verifies authenticated Supabase user + `is_admin()` RPC before calling `revalidateTag()` / `revalidatePath('/')`. Never expose unauthenticated revalidation endpoint. |

**`/admin/login` UX:**
- Email (`type="email"`, `autoComplete="email"`) + Password (`type="password"` with Show/Hide eye toggle, `autoComplete="current-password"`).
- **No "Create Account" or "Forgot Password" public clutter** — small muted note: *"Kitchen owner access only."* (Password reset handled via Supabase dashboard email recovery if needed.)
- Clear inline error states: invalid credentials, network offline, rate-limited (`429`).
- Redirects to `/admin` on success via `router.replace('/admin')` + `router.refresh()`.

**Sign Out Flow:**
- Located in the Admin header menu / Settings tab (with quick confirm tap or dedicated button).
- Calls `supabase.auth.signOut()`, clears local admin state, `router.replace('/admin/login')`, `router.refresh()`.

### 4.3 Information Architecture & Mobile Navigation

Fixed bottom navigation bar (56px tall + `env(safe-area-inset-bottom)`) with 3 large thumb-zone tabs:
1. **Kitchen** (`/admin`) — Master Open/Close kill-switch, live status summary, quick Sunday Special override toggle, recent stats counters (*Total: 22 | Available | Sold Out*).
2. **Menu** (`/admin/menu`) — Search, category tabs, dietary filter, one-tap Sold Out toggle, inline Half/Full price editing, Add/Edit/Delete dish sheet.
3. **Settings** (`/admin/settings`) — Store settings editor, delivery zones, IST hours, fees, toggles, Sign Out.

*(Top sticky bar on all `/admin` tabs: Brand wordmark + tiny live status dot + **View Menu ↗** link opening `/` in a new tab.)*

### 4.4 Mobile Wireframes (375px Portrait)

```text
┌────────────────────────────────────┐   ┌────────────────────────────────────┐
│  [BCK Admin]  ● OPEN    [Store ↗]  │   │  [BCK Admin]  ● OPEN    [Store ↗]  │
├────────────────────────────────────┤   ├────────────────────────────────────┤
│  ┌──────────────────────────────┐  │   │  [ Search dishes...             ]  │
│  │  KITCHEN IS OPEN             │  │   │  [All][Snacks][Thali][Pulao][Curry]│
│  │  9:00 AM – 9:00 PM IST       │  │   │  [All] [●Veg] [●Egg] [●Non] [Out]  │
│  │                              │  │   ├────────────────────────────────────┤
│  │  [  CLOSE KITCHEN NOW  ]     │  │   │  ┌──────────────────────────────┐  │
│  │  (48px tap target)           │  │   │  │ [img] Kabsa Pulao (Chicken)  │  │
│  └──────────────────────────────┘  │   │  │       ▲ Non-Veg  • Pulao     │  │
│                                    │   │  │  Half ₹140 | Full ₹220  [✎]  │  │
│  Quick Closed Notice Presets:      │   │  │  [ Available ●━━ ]  [Edit]   │  │
│  [Closed for Bihu] [High volume]   │   │  └──────────────────────────────┘  │
│  [Back in 30 mins] [Clear]         │   │  ┌──────────────────────────────┐  │
│  Custom notice:                    │   │  │ [img] Chicken curry     [✕]  │  │
│  [ Closed for Rongali Bihu      ]  │   │  │  Half [140]  Full [200]      │  │
│  [ Save Notice ]                   │   │  │  [ Cancel ]   [ Save ₹ ]     │  │
│                                    │   │  └──────────────────────────────┘  │
│  ┌──────┐ ┌────────┐ ┌──────────┐  │   │                       [+] Add Dish │
│  │  22  │ │   20   │ │    2     │  │   ├────────────────────────────────────┤
│  │Total │ │ Active │ │ Sold Out │  │   │  [Kitchen]   [*Menu*]   [Settings] │
│  └──────┘ └────────┘ └──────────┘  │   └────────────────────────────────────┘
│                                    │
│  ┌──────────────────────────────┐  │
│  │ Sunday Special Override      │  │
│  │ Unlock Biryani Mon–Sat [ ○─ ]│  │
│  └──────────────────────────────┘  │
├────────────────────────────────────┤
│ [*Kitchen*]   [Menu]    [Settings] │
└────────────────────────────────────┘
```

### 4.5 Feature-by-Feature Workflow Specifications

#### A. Master Kitchen Open/Close Kill-Switch (`/admin`)
- Shows **both** the raw toggle state (`force_closed`) and the **effective live IST state** (e.g., *"Scheduled Hours: Open"* vs *"Closed Manually"* vs *"Closed After Hours (Pre-order ON)"*).
- **Preset Notice Chips** (1-tap fills the input; does not auto-save until tapped *Close Kitchen* or *Save Notice* so owner can customize):
  - `"Closed for Bihu"`
  - `"High order volume — back soon"`
  - `"Back in 30 mins"`
  - `"Closed today — restocking fresh ingredients"`
  - `"Clear notice"`
- **Accidental Tap Protection:** Closing while the kitchen is live opens a compact confirm sheet (*"Pause orders now? Customers will see your notice and checkout will be blocked."*). Re-opening (`force_closed: false`) applies immediately on tap.
- **Persistence:** `UPDATE store_settings SET force_closed = ..., closed_notice = ... WHERE id = 1` → `POST /api/revalidate` → Toast confirmation.

#### B. Store Settings Editor (`/admin/settings`)

| Field | Control | Validation (`zod`) | Notes |
| --- | --- | --- | --- |
| `brand_name` | Text input | 2–80 chars | Default `Bougainvillea Cloud Kitchen` |
| `whatsapp_number` | Tel input (`inputMode="tel"`) | Digits only, 10–15 digits; auto-prefix `91` for 10-digit Indian mobile | Helper preview: `https://wa.me/916000828789` |
| `open_hour_ist` | Select (`0`–`23` formatted AM/PM) | Integer `0..23` | Default `9` (9:00 AM IST) |
| `close_hour_ist` | Select (`1`–`24` formatted AM/PM) | Integer `1..24`, **must be `> open_hour_ist`** | Default `21` (9:00 PM IST) |
| `free_delivery_threshold` | Numeric input | Integer `0..10000` | Default `350` |
| `delivery_fee_below_threshold` | Numeric input | Integer `0..500` (`0` explicitly valid!) | Default `30`. Show helper: *"Set to 0 for free delivery on all orders."* |
| `delivery_area_label` | Text input | 3–80 chars | Default `Jorhat Bypass to Dergaon` |
| `delivery_zones` | Editable chip list (Add input + Up/Down reorder + Delete chip) | 1–25 unique non-empty strings (each 2–60 chars) | Keep `"Other (within Jorhat Bypass - Dergaon)"` pinned or warn before deleting |
| `force_show_sunday_special` | Switch | Boolean | Manual override to unlock biryani Mon–Sat |
| `allow_after_hours_preorder` | Switch | Boolean | Controls Pre-order mode outside IST open hours |

- **Sticky Save Bar:** Slides up above the bottom nav **only when `isDirty === true`** with **Discard** and **Save Settings** buttons.

#### C. Menu Manager (`/admin/menu`)
1. **Filters (all client-side instant over the loaded ~22–100 items):**
   - Search box (matches `name`, `description`, `slug`, case-insensitive).
   - Horizontal scrollable category tabs (`All` + all `categories` sorted by `sort_order`).
   - Dietary pill filter: `All | Veg | Egg | Non-Veg`.
   - Quick toggle pill: `Sold Out Only` (great during rush to see what needs turning back on!).
2. **One-Tap Available / Sold Out Switch:**
   - Large 44px+ pill switch per card (`Available` in forest green vs `Sold Out` in muted amber/red).
   - **Optimistic UI:** Flips immediately → calls `supabase.from('menu_items').update({ is_available: next }).eq('id', item.id)` → calls `POST /api/revalidate`.
   - On failure: Reverts switch back, shows error toast with **"Retry"** action.
3. **Inline Half/Full (and Regular) Price Editing:**
   - Every dish card shows its variant chips (e.g., `Half ₹140` / `Full ₹220`, or `Regular ₹60`).
   - Tapping the price row or `✎` button expands compact inline numeric inputs **right inside the card** with explicit **Cancel** and **Save ₹** buttons (no auto-save on blur, preventing accidental partial edits like typing `2` instead of `220`!).
   - Validation: integer `1..5000` per variant; Save disabled if unchanged or invalid.
   - Optimistic UI updates card price → DB `UPDATE menu_items SET variants = ...` → `POST /api/revalidate`.
   - Rolls back on failure and keeps the edit inputs open so the owner doesn't retype.
4. **Add / Edit / Delete Dish Bottom Sheet:**
   - **Basic fields:** `name` (required, 2–80 chars), `slug` (auto-slugified on create; manually editable on advanced toggle, validated `^[a-z0-9-]+$`), `category_id`, `description` (optional, max 280 chars), `dietary_type` segmented buttons (`Veg | Egg | Non-Veg`), `is_featured` toggle, `is_available` toggle, `sort_order` numeric.
   - **Dynamic Variant Builder:**
     - Segmented mode switch: **Single Price** vs **Half / Full** *(plus optional "+ Add Variant" up to max 4)*.
     - Switching **Single Price** pre-fills `[{ label: "Regular", portion_note: "", price: <prev>, is_default: true }]`.
     - Switching **Half / Full** pre-fills `[{ label: "Half", portion_note: "2 big pieces", price: <prev>, is_default: true }, { label: "Full", portion_note: "4 big pieces", price: "" }]`.
     - Validation invariants:
       - At least 1 variant, max 4 variants.
       - `label` required (1–24 chars), **unique case-insensitively**, **must NOT contain `::`** (preserves `${itemId}::${variantLabel}` cart key!).
       - `price` integer `1..5000`.
       - Exactly one variant has `is_default: true`.
   - **Client-Side WebP Image Upload (Synced with Doc 01):**
     - Input: `<input type="file" accept="image/*" capture="environment">` (lets kitchen owner snap a dish photo straight from their phone camera OR pick from gallery).
     - Pre-check: Accept MIME `image/webp`, `image/jpeg`, `image/png` (with `image/heic` optional only if the user's browser natively decodes it via `createImageBitmap`); reject source files `> 10 MB` with clear message.
     - Compression pipeline (Canvas API / `browser-image-compression`):
       1. Auto-orient via `createImageBitmap(..., { imageOrientation: 'from-image' })`.
       2. Resize keeping aspect ratio within **max 800 × 800 px**.
       3. Encode to **`image/webp`** starting at quality `0.80`; iteratively step down (`0.72 → 0.64 → 0.56 → 0.48`) until blob size **≤ 80 KB** (hard ceiling fallback `120 KB` with warning toast).
       4. Display instant thumbnail preview + compression badge (e.g., *"2.4 MB → 62 KB WebP"*).
     - Upload path (bucket `menu-images`, synced with Doc 01): `dishes/{menu_item_slug}/{timestamp}-{short_id}.webp` (omits category slug so moving a dish across categories never breaks or orphans its storage path).
     - **Old-image cleanup (Free-tier 1 GB guard):** When replacing or deleting an item whose old `image_url` belongs to the `menu-images` bucket, remove the old storage object **after** the DB update/delete succeeds (best-effort; log warning if orphan delete fails — never roll back a valid DB update for a cleanup error).
   - **Delete Dish Flow:**
     - Two-step confirmation bottom sheet naming the exact dish (*"Delete 'Chole bhatura (2 big bhatura)'?"*).
     - Explains effect: *"Customers with this dish in their cart will have it automatically removed on checkout."*
     - Deletes DB row → best-effort removes Storage image → `POST /api/revalidate` → closes sheet + toast.

### 4.6 Error Handling, Loading Skeletons, Toast Feedback & Flaky-4G UX

| Scenario | Required UX Behavior |
| --- | --- |
| Initial page load | Shimmer skeletons matching exact card dimensions (zero CLS) for kill-switch card, stat tiles, and 5 menu cards. |
| Save in progress | Disable double-submit on active button, show crisp inline spinner; keep other cards interactive. |
| **DB write OK + `POST /api/revalidate` failed** | **Do NOT roll back!** Keep saved data, show amber toast: *"Saved, live menu may take a minute to update."* with **"Refresh Cache"** button that retries only `/api/revalidate`. |
| **DB write failed (network / RLS / validation)** | Roll back optimistic toggle/price, keep edit sheet/inputs open with user's typed values, show red error toast with **explicit "Retry" button** (no hidden infinite retry loops draining 4G). |
| **Offline (`!navigator.onLine`)** | Persistent top yellow banner: *"No internet connection — edits paused until you're back online."* Disable Save/Delete/Toggle buttons; allow browsing already-loaded menu and drafting notes in memory. |
| **Session expired (401 / JWT expired mid-shift)** | Show clear toast *"Your admin session expired — please sign in again"* and preserve redirect `/admin/login?next=...`. |
| **Image upload fails** | Offer **"Save Dish Without Photo"** fallback or **"Retry Upload"** without wiping form fields. |
| **Duplicate slug error (`23505`)** | Highlight slug field inline: *"Another dish already uses this URL slug — try adding a word (e.g. `-special`)."* |

---

## 5. WhatsApp Tamper Mitigation & Kitchen Verification SOP

### 5.1 Threat Model (Strictly ₹0/month Reality)

Because orders are launched via a pre-filled `https://wa.me/916000828789?text=...` URL with **no paid WhatsApp API or server-side order database**, the customer's WhatsApp client holds plain editable text before they press **Send**. A savvy or mischievous user could edit:
- Unit prices or grand total (e.g., changing `Rs.280` → `Rs.180`)
- Delivery fee line (claiming `FREE (Unlocked!)` on a ₹150 order)
- Area name (picking `Pulibor` while putting a distant address outside Jorhat Bypass – Dergaon)
- Adding a Sunday Special biryani on Tuesday

**Why we do NOT pretend client-side hashing solves this:** Any HMAC secret bundled into frontend JavaScript can be read in DevTools. The honest, zero-cost defense is a **fast human kitchen SOP**.

### 5.2 Kitchen Owner 10-Second Verification SOP (Incoming WhatsApp Orders)

Before confirming any order and lighting the stove:
1. **Check Order Type & Time:** Confirm it matches live kitchen hours (or is a valid Pre-Order for 9:00 AM next open). If a **Sunday Special** arrives Mon–Sat without your override ON, politely reply it's Sundays only.
2. **Verify Service Area:** Confirm the address/landmark actually lies inside **Jorhat Bypass – Dergaon (NH-37 corridor)**. Call the 10-digit number if the landmark sounds unclear or outside the zone.
3. **Mental Price & Total Check:** Quickly verify item prices against your menu (especially **Half vs Full** portions and `₹350` free delivery threshold). Keep your `/admin/menu` tab open on your phone for instant reference.
4. **Always Reply to Confirm:** Send a quick WhatsApp reply (save these as WhatsApp Business **Quick Replies — completely free!** in the standard WhatsApp Business app on Android):
   - `/ok` → *"Order confirmed! Total Rs.___. Freshly cooking now, ETA ___ mins."*
   - `/pre` → *"Pre-order confirmed for 9:00 AM IST! We'll message before dispatch."*
   - `/fix` → *"Quick correction on menu price/delivery fee: actual total is Rs.___. Please confirm to start cooking!"*
   - `/out` → *"Sorry, [item] just sold out! Would you like to swap it for [alt]?"*
5. **Payment Verification:**
   - **UPI on Delivery:** Ask the rider to verify the **incoming payment notification / UTR screen** on your bank app before handing over the bag (never rely solely on a screenshot shown by the customer).
   - **Cash on Delivery:** Confirm exact change requirement for orders ≥ ₹500 when replying `/ok`.

> **Optional Phase-2 Hardening (Out of Scope for v1 ₹0 MVP):** If daily volume grows beyond ~30–40 orders/day, add a lightweight Supabase `orders` table + server-side `POST /api/orders` route that computes authoritative totals from DB prices, assigns a unique Ref ID, and logs every order before opening WhatsApp. This keeps ₹0/month cost while eliminating price ambiguity.

---

## 6. Acceptance Criteria & Cross-Doc Verification Checklist

- [ ] **Cart uniqueness:** Adding *Kabsa Pulao (Chicken) — Half* and *Full* produces 2 separate cart lines keyed `<uuid>::Half` and `<uuid>::Full`.
- [ ] **SSR hydration:** Zero React 19 hydration warnings on first load with populated `localStorage` (`bck-cart-v1`).
- [ ] **Free delivery switch:** Changing `FREE_DELIVERY_INCLUSIVE` flips ₹350 boundary consistently across Progress Bar, Cart Drawer, Checkout Summary, and WhatsApp message.
- [ ] **Fee = 0 support:** Setting `delivery_fee_below_threshold = 0` shows `"Free Delivery Unlocked!"` even on ₹50 orders.
- [ ] **Cart reconciliation:** Marking a dish Sold Out or changing a Half/Full price in `/admin/menu` updates/removes it on the storefront cart with a clear notice before WhatsApp launch.
- [ ] **IST purity:** All 13 edge-case rows in Section 2.4 pass under `TZ=UTC`, `TZ=America/New_York`, and `TZ=Asia/Kolkata`.
- [ ] **WhatsApp formatting:** Generated URL encodes cleanly via `encodeURIComponent()`, targets digits-only `916000828789`, stays `<= 2000` chars on normal orders, renders without broken emoji squares, and offers *"Copy Order Message"* + safe post-handoff cart clear.
- [ ] **Admin mobile ergonomics:** Every `/admin` interactive control meets `>= 44×44 px` touch target at `375px` width; `inputMode="numeric"` on prices/hours.
- [ ] **Admin security:** Unauthenticated users redirected to `/admin/login`; authenticated non-admins blocked by `is_admin()` RPC & RLS; `POST /api/revalidate` protected.
- [ ] **Image budget sync:** Admin camera/gallery upload compresses to WebP **≤ 80 KB / max 800×800 px** and deletes superseded files from `menu-images` bucket (matching Doc 01).
- [ ] **Pending User Sign-Offs:**
  1. Free delivery boundary: `subtotal >= 350` *(recommended)* vs `subtotal > 350`.
  2. Default `delivery_fee_below_threshold`: `₹30` *(recommended)* vs another value (or `₹0`).
  3. Final confirmation of the 10 default NH-37 delivery corridor zones listed in Section 3.1.
