# 05 — Refactor & Integration Plan: Digital Menu + Direct WhatsApp Cart

**Project:** Bougainvillea Cloud Kitchen (`syed-marjukur/Bougainvillea-Cloud-Kitchen`)  
**Workspace:** `c:\Users\KIIT\Downloads\Bogenvolia`  
**Live URL:** `https://bougainvillea-cloud-kitchen.vercel.app`  
**Status:** **PLANNING ONLY** — awaiting explicit user approval before modifying any source files, running SQL migrations, or committing to GitHub.  
**Monthly Budget Target:** Strictly **₹0 / month** (Vercel + Supabase Free + direct `wa.me` links)

---

## 1. Codebase Audit Findings (Exact Inventory)

Every item below was verified directly against the current repository (`main` @ `21e985f` + `AGENTS.md`).

### 1.1 Online Payment Integrations
- **Payment SDKs / Gateways / Webhooks:** **None exist.** Neither `package.json`, `src/app/api/`, nor `.env.example` contains Razorpay, Stripe, Paytm, PhonePe, or any payment webhook.
- **Payment UI & Type References (3 exact locations to remove):**
  1. `src/types/database.ts` (lines 78–87): `PaymentMethod = 'COD' | 'UPI'` and `CheckoutFormValues.paymentMethod`
  2. `src/lib/whatsapp.ts` (lines 51–53, 141–149): `paymentMethod` Zod enum and `Payment Mode: Cash on Delivery (COD) / UPI on Delivery` line in formatted message
  3. `src/components/storefront/CheckoutModal.tsx` (lines 393–457): `Payment Mode (Pay on Delivery)` radio card selector (`Banknote` / `Smartphone` icons)

### 1.2 Hardcoded ₹30 Delivery Fee (8 Exact Locations)

| # | File | Line(s) | Current Behavior | Issue / Semantic Trap |
| :-: | :--- | :--- | :--- | :--- |
| 1 | `src/lib/constants.ts` | `18` | `export const DEFAULT_DELIVERY_FEE = 30;` | Hardcoded ₹30 default |
| 2 | `src/lib/seed-data.ts` | `4, 35` | `delivery_fee_below_threshold: DEFAULT_DELIVERY_FEE` | Seeds ₹30 in local/mock mode |
| 3 | `src/lib/pricing.ts` | `17, 23, 39–69, 77–95` | `deliveryFee = unlocked ? 0 : baseFee`; `total = subtotal + deliveryFee` | **Critical trap:** when `baseFee === 0`, code sets `freeDeliveryState = 'DELIVERY_ALWAYS_FREE'` and forces `"Free Delivery Unlocked!"` even below ₹350! |
| 4 | `src/components/storefront/HeroSection.tsx` | `268–270` | `settings.delivery_fee_below_threshold === 0 ? 'Free delivery on all orders today!' : ...` | **Critical trap:** setting DB fee to `0` would falsely promise unconditional free delivery on orders below ₹350! |
| 5 | `src/components/storefront/CartDrawer.tsx` | `67–85` | Shows `Delivery Fee: ₹30` and `Total Payable = subtotal + 30`, then `"Proceed to Checkout"` opens modal | Forces ₹30 fee & blocks direct WhatsApp order behind a second modal |
| 6 | `src/lib/whatsapp.ts` | `135–150` | Formats `Delivery Fee: ₹30`, `*TOTAL PAYABLE: ₹...*`, `Payment Mode: ...` | Sends hardcoded ₹30 & payment line to owner |
| 7 | `src/components/admin/StoreSettingsPanel.tsx` | `44, 69, 134–136, 156, 315–330` | Editable `Fee Below Threshold (₹)` input with `"Set to 0 for always-free delivery"` | Confusing control when owner confirms delivery charge on WhatsApp |
| 8 | `supabase/schema.sql` & `supabase/seed.sql` | `schema:221`, `seed:15` | `delivery_fee_below_threshold integer NOT NULL DEFAULT 30` | Already applied on live Supabase DB (`bougainvillea-kitchen`) |

### 1.3 Checkout Modal & Shared Primitives
- **`src/components/storefront/CheckoutModal.tsx` (507 lines):** Multi-field modal blocking WhatsApp handoff behind 4 required fields (Name, 10-digit Indian phone, Locality, Landmark) + COD/UPI selection. Deleting this removes **~507 lines** from the storefront client bundle.
- **`CenterModal` in `src/components/ui/ModalDrawer.tsx`:** **Still actively used** by `src/components/admin/MenuItemModal.tsx` and `src/components/admin/MenuManager.tsx` — must be **KEPT**.

### 1.4 Dependencies & Environment Variables Audit
- **`package.json`:** All 14 runtime dependencies are still needed (`zod` is used by `src/lib/actions/menu.ts`, `src/lib/actions/settings.ts`, and `src/app/api/revalidate/route.ts`). **Zero npm packages need uninstalling.**
- **`.env.example`:** Contains only `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `ADMIN_USER_IDS`, `NEXT_PUBLIC_SITE_URL`. **Already clean — zero payment keys.**
- **Media Assets:** All **22/22** optimized `512×512` WebP images exist under `public/images/menu/` — completely unaffected.

---

## 2. Target Architecture & UX Design (Independent Recommendations)

### 2.1 Zero-Friction Cart → WhatsApp Flow (Inside `CartDrawer.tsx`)

- **Option A *(Recommended)* — 1-Tap `Place Order on WhatsApp` + Optional Collapsed Note/Landmark:**
  - Tapping **`Place Order on WhatsApp • ₹380`** inside the Cart Drawer works **immediately** with **zero required fields** and zero validation errors blocking hungry mobile users.
  - Above the footer sits a collapsed-by-default toggle: **`+ Add locality, landmark or cooking note (optional)`**. Expanding it reveals:
    - Optional Locality quick-chips / dropdown (`delivery_zones`)
    - Optional Landmark / Note text input (e.g. `"Near Pulibor Tiniali, less spicy"`)
    - Remembered gently in `localStorage` so repeat customers don't retype their landmark.
  - Once tapped, `window.open(url, '_blank', 'noopener,noreferrer')` opens WhatsApp directly to `+91 6000828789`, and the drawer footer swaps smoothly to a compact **Confirmation View** (`Order Ref BCK-MMDD-XXXX`, **`Open WhatsApp Again`** link, **`Copy Message`**, and **`Clear Bag & Done`**) so popup blockers on iOS Safari / Android WebViews never strand a customer.
  - *Why this beats a form modal:* Cuts ordering friction from **6 steps → 1 tap**, keeps repeat-customer convenience, avoids phone-number typos (WhatsApp *already* sends the customer's verified phone number!), and never fails form validation.

- **Option B *(Alternative)* — Pure Zero-Input Instant Handoff:**
  - Zero inputs inside `CartDrawer.tsx`. Tapping **`Place Order on WhatsApp`** launches WhatsApp immediately and appends a cue asking the customer to share their WhatsApp Live Location pin in chat.

### 2.2 Pure Items-Total Pricing Engine (`src/lib/pricing.ts`)

- Remove delivery fee addition completely:
  - `itemsTotal` (`total`) === `subtotal` (pure food total — **never** `+ 30`).
  - `deliveryFee` is removed from customer-facing math so no hidden fee can leak back in.
- Replace `FreeDeliveryState` union (`'EMPTY' | 'BELOW_THRESHOLD' | 'UNLOCKED' | 'DELIVERY_ALWAYS_FREE'`) with:
  ```ts
  export type FreeDeliveryState = 'EMPTY' | 'BELOW_THRESHOLD' | 'ELIGIBLE';
  ```
- **Below `free_delivery_threshold` (default `₹350`):**
  - Progress bar: `"Add ₹X more for free delivery"` (e.g., `₹220` → `"Add ₹130 more for free delivery • 62%"`).
  - Cart summary row: `Delivery` → **`Confirmed on WhatsApp`** *(using owner's editable `delivery_policy_note` as helper caption)*.
  - Total row: **`Items Total`** → **`₹220`**.
- **At / above `free_delivery_threshold` (`subtotal >= 350`):**
  - Progress bar: **`Free Delivery Eligible!`** (`100%`).
  - Cart summary row: `Delivery` → **`Free (₹350+ order)`**.
  - Total row: **`Items Total`** → **`₹380`**.
- **`HeroSection.tsx` fix:** Always displays `Free delivery above ₹350` (never flips to `"Free delivery on all orders today!"` just because the hardcoded fee is removed).

### 2.3 Refined WhatsApp Message Format (`src/lib/whatsapp.ts`)

Removes `*Payment Mode:*` and `Delivery Fee: ₹30` completely. Uses clean ASCII/standard Unicode so nothing breaks across Android, iOS, or WhatsApp Web.

**Example A — Order Below ₹350 (`₹220`):**
```text
*NEW ORDER - Bougainvillea Cloud Kitchen*
Ref: BCK-0102-K7M3 | 02 Jan, 11:15 AM IST
Order Type: [LIVE ORDER] ASAP

*ITEMS (1):*
1. Kabsa Pulao (Chicken) - Full (4 big pieces) | 1 x ₹220 = ₹220

*Items Total: ₹220*
Delivery: To be confirmed on WhatsApp (Free delivery on ₹350+)

Location: (Sharing my WhatsApp live location / landmark in chat)

_(Please confirm availability, delivery charge if any & ETA.)_
```

**Example B — Order Eligible for Free Delivery (`₹380`) + Optional Note Supplied (Option A):**
```text
*NEW ORDER - Bougainvillea Cloud Kitchen*
Ref: BCK-0102-R4P9 | 02 Jan, 11:18 AM IST
Order Type: [LIVE ORDER] ASAP

*ITEMS (3):*
1. Kabsa Pulao (Chicken) - Full (4 big pieces) | 1 x ₹220 = ₹220
2. Chicken roll - Regular | 2 x ₹80 = ₹160

*Items Total: ₹380*
Delivery: FREE DELIVERY ELIGIBLE (₹350+ order)

Locality: Dergaon Chariali
Landmark / Note: Near NH-37 Bus Stand, less spicy

_(Please confirm availability & ETA.)_
```

*(When `kitchenStatus.isPreorder` is true after 9:00 PM IST, `Order Type:` automatically reads `[PRE-ORDER] (Tomorrow 9:00 AM IST)`.)*

### 2.4 Mobile-First Hero Polish (Faster Time-to-First-Dish on 375px Phones)

On `375×812` mobile today, the 3D hero stage (`250px`) + heading + 2 CTAs + 3 stacked full-width info pills + magenta scooter ribbon push the **first menu dish ~980px below the fold**.
- **Recommendation (Desktop 1440px unchanged):**
  - Compact mobile 3D stage height from `h-[250px]` → `h-[190px] sm:h-[290px] lg:h-[400px]`.
  - Pair **Contact** (`6000828789`) + **Order Time** (`9 am – 9 pm`) into a tight **2-column pill row** on mobile (`grid-cols-2 sm:grid-cols-3`), letting **Delivery Area** span full width underneath on mobile only.
  - Saves **~170–190px** of vertical height so hungry mobile visitors see the sticky category bar and first dish far sooner — while keeping the lush 3D brass thali/handi intact.

### 2.5 Owner-Controlled Delivery Policy in Supabase & `/admin`

**Why non-destructive beats dropping columns:** Your live Supabase database (`bougainvillea-kitchen`) is already serving production traffic. Adding one nullable text column + changing the old fee default to `0` ensures **zero downtime**, **zero breaking API errors**, and full backward compatibility during rollout.

- **New column on `public.store_settings`:**
  ```sql
  delivery_policy_note text DEFAULT 'Delivery charge (if any) confirmed by kitchen on WhatsApp'
  ```
- **Existing column `delivery_fee_below_threshold`:**
  - Alter default to `0` and update row `id = 1` to `0`.
  - Leave column in place (no `DROP COLUMN` breakage) — hidden from the customer math and replaced in the Admin UI.
- **Admin UI (`StoreSettingsPanel.tsx`):**
  - Replace **`Fee Below Threshold (₹)`** with **`Delivery Policy Note (orders below ₹350)`** — editable text input (max 160 chars) with 3 one-tap preset chips:
    - `"Delivery charge (if any) confirmed by kitchen on WhatsApp"`
    - `"Nominal delivery fee based on distance from kitchen"`
    - `"Free delivery across Jorhat Bypass to Dergaon"`
  - Keep **Free Delivery Above (₹)** (`350`), **WhatsApp Number**, **Open / Close Hours IST**, **Delivery Area Label**, **After-Hours Pre-Order**, **Sunday Special Override**, **Custom Closed Notice**, **Master Open/Closed Toggle**, and **Delivery Zones** *(Option A)*.
  - Note: Keep **`src/lib/actions/menu.ts`** and all menu CRUD / inline Half–Full price / Sold Out / WebP image upload flows 100% intact.

---

## 3. Exact File-by-File Refactor Map

### Delete (2 files)
| Path | Reason |
| :--- | :--- |
| `src/components/storefront/CheckoutModal.tsx` | Replaced by direct 1-tap WhatsApp handoff inside `CartDrawer.tsx` (~507 lines removed) |
| `docs/qa/checkout-modal.png` | Obsolete QA screenshot (replaced by updated `cart-drawer.png` + `cart-handoff.png`) |

### Add (1 file)
| Path | Purpose |
| :--- | :--- |
| `supabase/migrations/0004_delivery_policy_note.sql` | Idempotent non-destructive migration: adds `delivery_policy_note`, sets `delivery_fee_below_threshold` default & row `id = 1` to `0` |

### Modify (14 files)
| Path | Summary of Changes |
| :--- | :--- |
| `src/types/database.ts` | Remove `PaymentMethod` & `CheckoutFormValues.paymentMethod`; add `delivery_policy_note: string \| null` to `StoreSettings`; update `FreeDeliveryState` (`'EMPTY' \| 'BELOW_THRESHOLD' \| 'ELIGIBLE'`) & `PricingSummary` (remove `deliveryFee`, rename/clarify `total === subtotal`) |
| `src/lib/constants.ts` | Remove `DEFAULT_DELIVERY_FEE = 30`; add `DEFAULT_DELIVERY_POLICY_NOTE` |
| `src/lib/pricing.ts` | Pure Items-Total calculation (`total = subtotal`, zero fee math, zero `'DELIVERY_ALWAYS_FREE'` trap); clean `'ELIGIBLE'` / `'BELOW_THRESHOLD'` progress labels |
| `src/lib/seed-data.ts` | Set `delivery_fee_below_threshold: 0`, add `delivery_policy_note: DEFAULT_DELIVERY_POLICY_NOTE` |
| `src/lib/whatsapp.ts` | Remove `paymentMethod` & `Delivery Fee: ₹30` lines; make optional fields (`locality`, `landmark`, `cookingNote`) optional in `OptionalOrderNoteSchema`; format clean Items Total + delivery status + live location cue |
| `src/lib/supabase/server.ts` | Normalize `delivery_policy_note` safely with fallback to `DEFAULT_DELIVERY_POLICY_NOTE` so app works before & after SQL migration runs |
| `src/lib/actions/settings.ts` | Add Zod validation for `delivery_policy_note` (nullable, max 160 chars) |
| `src/components/storefront/StorefrontShell.tsx` | Remove `CheckoutModal` import, `isCheckoutOpen` state, and modal mount; pass `settings` + `onOrderCreated` + `onClearCart` directly to `CartDrawer` |
| `src/components/storefront/CartDrawer.tsx` | Replace `Delivery Fee` row & `"Proceed to Checkout"` with pure `Items Total`, dynamic policy caption, optional collapsed note/locality accordion *(Option A)*, direct **`Place Order on WhatsApp`** button, and post-tap confirmation state (`BCK-MMDD-XXXX`, fallback link, copy, clear bag) |
| `src/components/storefront/FloatingCartBar.tsx` | Minor copy polish: `"Add ₹X more for free delivery"` → `"Free Delivery Eligible!"` |
| `src/components/storefront/HeroSection.tsx` | Remove misleading `delivery_fee_below_threshold === 0` branch; compact mobile 3D stage + 2-col Phone/Hours row *(if Decision #2 approved)* |
| `src/components/admin/StoreSettingsPanel.tsx` | Replace `Fee Below Threshold (₹)` input with editable `Delivery Policy Note` + 3 one-tap preset chips |
| `supabase/schema.sql` & `supabase/seed.sql` | Mirror `delivery_policy_note` column and `delivery_fee_below_threshold DEFAULT 0` for clean fresh installs |
| `tests/qa-verify.mjs` | Update Check 4 to verify BOTH sub-₹350 (`₹220` — no ₹30 fee, note shown) AND ≥₹350 (`₹380` — `Free Delivery Eligible`, 1-tap `Place Order on WhatsApp` inside CartDrawer, decoded URL omits `Payment` & `₹30`) |

### Keep Untouched (Verified Safe)
- `src/components/ui/ModalDrawer.tsx` — **`CenterModal` is still used by Admin** (`MenuItemModal.tsx`, `MenuManager.tsx`)
- `src/components/ui/{TiltCard,DietaryBadge,BrushRibbon,BotanicalFlourishes,ToastProvider}.tsx`
- `src/components/three/*` (all 4 R3F / fallback files)
- `src/components/storefront/{MenuGrid,DishCard,CategoryStickyBar,SundaySpecialBanner,Footer}.tsx`
- `src/components/admin/{AdminDashboard,MenuManager,MenuItemRow,MenuItemModal,ImageUploader,AdminLoginForm}.tsx`
- `src/store/cart-store.ts` (optional: add tiny separate `localStorage` key for last landmark/note if Option A chosen, zero breaking change to `bck-cart-v1`)
- `src/lib/actions/{auth,menu}.ts`, `src/lib/time-ist.ts`, `src/lib/image-compress.ts`, `src/app/api/*`, `src/proxy.ts`
- `package.json`, `.env.example`, `public/images/menu/*.webp` (all 22 dish photos)

---

## 4. Zero-Downtime Live DB Migration & Verification Checklist

### 4.1 Rollout Order (Zero Downtime on Live Site)
1. **Build & deploy code first** — `normalizeSettings()` defaults `delivery_policy_note` cleanly even before the SQL column exists, so the live site never throws a 500 error!
2. **Run `supabase/migrations/0004_delivery_policy_note.sql` in Supabase SQL Editor:**
   ```sql
   ALTER TABLE public.store_settings
     ADD COLUMN IF NOT EXISTS delivery_policy_note text
     DEFAULT 'Delivery charge (if any) confirmed by kitchen on WhatsApp';

   ALTER TABLE public.store_settings
     ALTER COLUMN delivery_fee_below_threshold SET DEFAULT 0;

   UPDATE public.store_settings
   SET
     delivery_fee_below_threshold = 0,
     delivery_policy_note = COALESCE(
       delivery_policy_note,
       'Delivery charge (if any) confirmed by kitchen on WhatsApp'
     )
   WHERE id = 1;
   ```
3. *(Optional)* Verify in Supabase **Table Editor → `store_settings`** that row `id = 1` shows `delivery_fee_below_threshold = 0` and the new `delivery_policy_note`.

### 4.2 Updated Verification Matrix (Post-Build)
- [ ] `npx.cmd tsc --noEmit` → exit 0
- [ ] `npm.cmd run lint` → exit 0 (0 errors, 0 warnings)
- [ ] `npm.cmd run build` → Next.js 16 Turbopack clean build
- [ ] Playwright Desktop (`1440×900`) & Mobile (`375×812`):
  - [ ] All 22 dishes render with `22/22` images loaded (`broken: 0, 404s: 0`)
  - [ ] Zero `pageerror`, `console.error`, or hydration warnings
  - [ ] **Sub-₹350 test:** Add Kabsa Pulao Full (`₹220`) → Cart Drawer shows `Items Total: ₹220` (NO `₹30` fee!), `Add ₹130 more for free delivery`, and delivery policy note; tapping **`Place Order on WhatsApp`** generates `wa.me/916000828789?text=...` **without** `Payment` or `₹30`
  - [ ] **≥₹350 test:** Add 2 × Chicken roll (`+₹160` → `₹380`) → Cart Drawer flips to `Free Delivery Eligible! 100%`, `Items Total: ₹380`; tapping **`Place Order on WhatsApp`** shows confirmation panel with `BCK-MMDD-XXXX` + fallback link + copy button + clear bag
  - [ ] `/admin` login redirect & banner still intact; Store Settings displays **Delivery Policy Note** (no forced ₹30 input)
- [ ] Visually inspect refreshed screenshots (`desktop-3d-hero.png`, `mobile-storefront.png`, `cart-drawer.png`, `cart-handoff.png`)
- [ ] Commit & push to `origin/main` → confirm Vercel production deployment hits **`READY`**

---

## 5. Open Decisions for Your Approval (Before Coding Starts)

1. **Cart Drawer Inputs:**
   - **Option A *(Recommended)*:** Instant 1-tap **`Place Order on WhatsApp`** (zero required fields) **+** a collapsed optional toggle (`+ Add locality, landmark or cooking note`).
   - **Option B:** Pure zero-input handoff — no inputs inside the Cart Drawer at all (customers share live location pin directly in WhatsApp).
2. **Mobile Hero Compactness (`375px`):**
   - **Yes *(Recommended)*:** Compact the 3D hero height on phones (`190px`) and put Contact + Order Time side-by-side so dishes appear ~180px sooner (desktop unchanged).
   - **No:** Keep the current mobile hero spacing as-is.
3. **Admin Delivery Fee Field:**
   - **Replace with Delivery Policy Note *(Recommended)*:** Remove the ₹ fee input from `/admin` and let the owner edit the policy note text anytime.
   - **Keep Fee Input Under "Advanced (Optional)":** Still defaults to `0` / disabled, hidden inside a collapsed section if you ever want to display a flat fee later.
