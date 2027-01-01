# Bougainvillea Cloud Kitchen — 3D UI/UX & Visual Design Specification

> **Document Owner:** UI/UX & 3D Design Director (`ui-director`)
> **Status:** Planning Specification (Implementation-Ready — No App Code Scaffolded)
> **Workspace:** `c:\Users\KIIT\Downloads\Bogenvolia`
> **Source Flyer:** `media_1798820873681_a4951cb4.jpg`
> **Synced Contracts:** `docs/plan/01-system-architecture.md` · `docs/plan/03-commerce-and-admin-spec.md`

---

## Executive Visual Direction

**Concept:** *Sunlit Botanical Kitchen Board* — translating the warm, joyous, hand-painted Assamese cloud-kitchen flyer into a **modern, breathable, lush 3D culinary storefront**. Instead of cramming a 3-column print poster onto a phone screen, the web UI keeps the flyer's unmistakable personality — parchment cream canvas, deep forest-green brush script, radiant bougainvillea magenta accents, saffron/turmeric ribbons, royal-purple Sunday Special sunbursts, and whole-spice botanical flourishes — while delivering effortless thumb-zone ordering, tactile 3D food depth, and strict ₹0-hosted mobile performance.

### Canonical Brand & Contract Alignment

| Contract Field | Exact Value |
|---|---|
| **Brand Name** | Bougainvillea Cloud Kitchen |
| **Taglines** | `"Good Food ❤️ Good Mood"` · `"Freshly Cooked Always"` · `"Real Ingredients, Homemade Taste With Love"` · `"Quality Ingredients • Homemade Taste • Hygienic & Fresh"` · `"Rice • Spices • Happiness"` · `"Wholesome Meals"` |
| **WhatsApp** | `+91 6000828789` (`https://wa.me/916000828789?text=...`) |
| **Operating Hours** | `9:00 AM – 9:00 PM IST` (`Asia/Kolkata`) daily |
| **Delivery Corridor** | `Jorhat Bypass to Dergaon` (NH-37 / AH-1) |
| **Free Delivery Offer** | `Free delivery above ₹350` (bound to `store_settings.free_delivery_threshold`) |
| **UI & 3D Stack** | Next.js App Router, React 19, Tailwind CSS v4, Framer Motion, Lucide React, `@react-three/fiber` v9, `@react-three/drei` v10, `three`, Zustand |
| **Category Accent Themes** | `categories.accent_theme`: `'saffron' \| 'magenta' \| 'forest' \| 'purple'` |
| **Dietary Types** | `menu_items.dietary_type`: `'veg' \| 'egg' \| 'non_veg'` |

---

## 1. Flyer Visual Analysis & Brand Design Tokens

### 1.1 Flyer-to-Web Visual Translation Matrix

Direct visual audit of the uploaded Bougainvillea Cloud Kitchen flyer (`media_1798820873681_a4951cb4.jpg`):

| Flyer Element | Observed Flyer Detail | Modern Web Translation |
|---|---|---|
| **Background Paper** | Lightly textured cream parchment with soft buttercream warmth & subtle corner tint | `#FBF5E6` base with 3% opacity CSS radial SVG noise grain (`pointer-events: none`), card elevation surfaces in `#FFFDF7` |
| **Masthead Wordmark** | Giant expressive deep forest-green brush script *"Bougainvillea"* with looping `B`, bold condensed *"CLOUD KITCHEN"* below, magenta paint swashes tucked underneath | Primary `<h1>` in `Pacifico` (or `Shrikhand` alternative) at `#0A3B2C` with crisp tracked uppercase `Plus Jakarta Sans` subtitle + SVG magenta paint-stroke accent beneath |
| **Top-Left Florals** | 5-bract bougainvillea cluster in hot magenta with tiny cream centers, veined green leaves, loose coral/yellow petals | Corner botanical SVG cluster (2D fallback & page accent) + drifting `InstancedMesh` 3D bougainvillea bracts in the Hero R3F canvas |
| **Top-Right Callout** | *"Freshly Cooked Always"* hand-lettered with doodle chef's toque + outline heart | Compact hero badge / eyebrow stamp pairing `Pacifico` or `Plus Jakarta Sans` bold italic with inline toque & heart Lucide/SVG icons |
| **Mood Tagline** | *"Good Food ♥ Good Mood"* flanked by horizontal golden brush dashes | Centered hero sub-tagline with thin `#F6D251` taper strokes and `#DE1F7B` solid heart |
| **Info Pill Strip** | 3 brush-painted pills: Yellow phone (`6000828789`), Blush-rose clock (`9 am to 9 pm`), Yellow map-pin (`Jorhat Bypass to Dergaon`) + centered Magenta scooter ribbon (`Free delivery above 350`) | Responsive 3-pill strip + featured magenta delivery banner with **live IST Open/Closed pulse badge** injected dynamically alongside the hours |
| **Category Ribbons** | Organic painted brush strokes: *Snacks* (saffron), *Thali* (magenta + heart + thin border box), *Pulao & Fried Rice* (forest green), *Curry* (saffron + toque), *Sunday Special* (royal purple + sunburst + thin border box) | Reusable `<BrushRibbon theme={accent_theme} />` component backed by inline SVG ragged-edge masks; *Thali* and *Sunday Special* keep their delicate tinted frame accent |
| **Food Photography** | Overhead circular matte-black bowls & steel thali breaking slightly outside card edges; *Chole bhatura* highlighted on yellow strip | Crisp circular `aspect-square` dish thumbnails with soft plate rims that lift/pop (`translateZ(26px)`) above the card top/corner edge; `is_featured` dishes (e.g., *Chole bhatura*, *Kabsa Pulao*, *Hyderabadi Biryani*) get a warm saffron highlight border or subtle ribbon tag |
| **Mid-Page Flourishes** | *"Rice • Spices • Happiness"* in magenta script with tapered underline, cardamom pods & leaf sprigs; *"Wholesome Meals ♥"* beside thali; chilli pepper beside fish curry | Lightweight section-divider SVG ornaments (`aria-hidden="true"`) placed sparingly between menu categories so whitespace stays airy |
| **Closing Heritage Block** | Diagonal indigo-violet *"Real Ingredients Homemade Taste With Love ♡"* + wood-table spices (garlic, turmeric bowl, peppercorns, red chillies, tomatoes, bougainvillea) | Pre-footer editorial callout band featuring the tagline, deep-forest/royal accent script, and warm WebP spice still-life strip (lazy-loaded) |
| **Bottom Trust Footer** | Deep forest-green (`#0A3B2C`) full-width band with **ragged organic brush top edge** + 3 cream icons separated by vertical dividers (*Quality Ingredients*, *Homemade Taste*, *Hygienic & Fresh*) | Signature SVG brush-wave divider directly above the `#0A3B2C` footer with the exact 3 icon pillars in `#FBF5E6` |

### 1.2 Exact Color Token System

| Token Role | Token Name | Hex | Source & Usage |
|---|---|---|---|
| **Primary Canvas** | `--color-parchment` | `#FBF5E6` | Flyer paper background; global `<body>` surface |
| **Canvas Alt** | `--color-parchment-warm` | `#F3E9D2` | Subtle section tint, sticky bar backdrop base, input fills |
| **Card Surface** | `--color-cream-card` | `#FFFDF7` | Elevated dish cards, modals, cart drawer top highlight |
| **Deep Forest (Primary Brand)** | `--color-forest` | `#0A3B2C` | Masthead, footer, Pulao & Fried Rice ribbon, primary headings, text on saffron/blush |
| **Forest Mid / Hover** | `--color-forest-soft` | `#14533D` | Hover state for forest buttons, botanical leaf dark tone |
| **Forest Leaf Bright** | `--color-leaf` | `#2E7D32` | Botanical SVG veins, live "Open Now" dot indicator |
| **Bougainvillea Magenta** | `--color-magenta` | `#DE1F7B` | Primary CTA fills (paired with `#FFFFFF`), Thali ribbon, free-delivery banner, 3D petal albedo A |
| **Bougainvillea Vivid** | `--color-magenta-vivid` | `#E01B77` | Decorative petals, heart accents, thin Thali card outline, hover glow |
| **Magenta Accessible Text/Hover** | `--color-magenta-deep` | `#B81462` | Button hover, small magenta text on `#FBF5E6` parchment (WCAG AA compliant `5.82:1`) |
| **Saffron / Turmeric** | `--color-saffron` | `#F6D251` | Snacks & Curry ribbons, Contact & Area pills, featured highlight strip, spice rim light |
| **Saffron Rich** | `--color-saffron-deep` | `#E5B62C` | Brush shadow edges, star/sun accents, subtle hover |
| **Royal Purple (Sunday Special)** | `--color-purple` | `#7B2D9E` | Sunday Special ribbon, locked teaser border, sunburst badge |
| **Royal Purple Bright** | `--color-purple-glow` | `#9333C0` | Sunday Special active banner gradient highlight |
| **Blush Rose** | `--color-blush` | `#F7B2C4` | Order Time info pill, subtle petal specular tone, delicate divider wash |
| **Blush Edge** | `--color-blush-deep` | `#EE94AE` | Brush stroke depth edge on time pill |
| **Chilli Red Accent** | `--color-chilli` | `#D92332` | Map-pin icon, tiny chilli ornament, error icon (use `#A61B26` for small text on parchment) |
| **Body Ink** | `--color-ink` | `#1E2622` | Primary body copy, dish titles, tabular prices (warm forest-charcoal, never pure `#000`) |
| **Muted Ink** | `--color-ink-muted` | `#4A554E` | Dish descriptions, portion notes |
| **Subtle Meta Ink** | `--color-ink-subtle` | `#5D6960` | Timestamps, helper captions, placeholders |
| **Warm Border** | `--color-border` | `#E5DAC2` | Hairline card borders, dividers, inactive pills |
| **Strong Border** | `--color-border-strong` | `#CFC09E` | Focused/outlined controls, input resting border |
| **Dietary: Veg** | `--color-fssai-veg` | `#156B33` | FSSAI green dot-in-square + filter pill |
| **Dietary: Egg** | `--color-fssai-egg` | `#9A5B00` | Amber/ochre egg indicator (see §1.5 convention toggle) |
| **Dietary: Non-Veg** | `--color-fssai-nonveg` | `#B81D24` | FSSAI red triangle-in-square indicator |

#### Semantic Category Accent Mapping (`categories.accent_theme`)

| `accent_theme` | Categories | Ribbon Fill | Ribbon Text | Frame / Tint Wash |
|---|---|---|---|---|
| `'saffron'` | `snacks`, `curry` | `#F6D251` | `#0A3B2C` | `rgba(246, 210, 81, 0.16)` / `#E5B62C` border |
| `'magenta'` | `thali` | `#DE1F7B` | `#FFFFFF` | `rgba(222, 31, 123, 0.08)` / `#E01B77` thin frame |
| `'forest'` | `pulao-fried-rice` | `#0A3B2C` | `#FFFFFF` | `rgba(10, 59, 44, 0.08)` / `#14533D` border |
| `'purple'` | `sunday-special` | `#7B2D9E` | `#FFFFFF` | `rgba(123, 45, 158, 0.10)` / `#7B2D9E` thin frame |

### 1.3 Tailwind v4 `@theme` CSS Token Block

Ready to drop directly into `src/app/globals.css`:

```css
@import "tailwindcss";

@theme {
  /* ── Brand Palette ── */
  --color-parchment: #FBF5E6;
  --color-parchment-warm: #F3E9D2;
  --color-cream-card: #FFFDF7;

  --color-forest: #0A3B2C;
  --color-forest-soft: #14533D;
  --color-leaf: #2E7D32;

  --color-magenta: #DE1F7B;
  --color-magenta-vivid: #E01B77;
  --color-magenta-deep: #B81462;
  --color-magenta-hover: #C41669;

  --color-saffron: #F6D251;
  --color-saffron-deep: #E5B62C;
  --color-saffron-soft: #FCE89A;

  --color-purple: #7B2D9E;
  --color-purple-glow: #9333C0;
  --color-purple-soft: #F3E8FA;

  --color-blush: #F7B2C4;
  --color-blush-deep: #EE94AE;

  --color-chilli: #D92332;
  --color-chilli-deep: #A61B26;

  /* ── Neutral Inks & Borders ── */
  --color-ink: #1E2622;
  --color-ink-muted: #4A554E;
  --color-ink-subtle: #5D6960;
  --color-border-warm: #E5DAC2;
  --color-border-strong: #CFC09E;

  /* ── Status & FSSAI Dietary ── */
  --color-fssai-veg: #156B33;
  --color-fssai-egg: #9A5B00;
  --color-fssai-nonveg: #B81D24;
  --color-status-open-bg: #E8F5EC;
  --color-status-closed-bg: #FDECEE;
  --color-status-closed-fg: #8F1D24;
  --color-status-preorder-bg: #FFF3D1;
  --color-status-preorder-fg: #6D4500;

  /* ── Typography ── */
  --font-display: var(--font-pacifico), "Shrikhand", Georgia, serif;
  --font-editorial: var(--font-fraunces), Georgia, serif;
  --font-sans: var(--font-plus-jakarta), system-ui, -apple-system, sans-serif;

  /* ── Border Radii ── */
  --radius-card: 1.25rem;      /* 20px — dish cards */
  --radius-modal: 1.5rem;      /* 24px — checkout & drawer top */
  --radius-pill: 9999px;       /* info strip, variant toggles, CTAs */
  --radius-badge: 0.25rem;     /* 4px — FSSAI square frame */

  /* ── Warm Tinted Shadows (never pure black) ── */
  --shadow-card: 0 4px 16px -4px rgba(10, 59, 44, 0.08),
                 0 1px 3px rgba(10, 59, 44, 0.05);
  --shadow-card-hover: 0 18px 34px -10px rgba(10, 59, 44, 0.18),
                       0 6px 14px -4px rgba(222, 31, 123, 0.12);
  --shadow-plate: 0 12px 22px -6px rgba(10, 59, 44, 0.28),
                  0 4px 8px -2px rgba(30, 38, 34, 0.18);
  --shadow-floating-bar: 0 14px 36px -6px rgba(10, 59, 44, 0.34);
  --shadow-drawer: 0 -10px 40px rgba(10, 59, 44, 0.18);

  /* ── Motion Curves ── */
  --ease-spring-soft: cubic-bezier(0.22, 1, 0.36, 1);
  --ease-bounce-tactile: cubic-bezier(0.34, 1.56, 0.64, 1);
  --duration-fast: 160ms;
  --duration-base: 260ms;
  --duration-slow: 420ms;
}

/* Subtle organic parchment grain overlay — zero image requests */
.bg-parchment-grain {
  background-color: var(--color-parchment);
  background-image:
    radial-gradient(circle at 12% 8%, rgba(246, 210, 81, 0.10), transparent 38%),
    radial-gradient(circle at 90% 4%, rgba(222, 31, 123, 0.07), transparent 34%),
    radial-gradient(circle at 82% 88%, rgba(10, 59, 44, 0.06), transparent 42%),
    url("data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='0.032'/%3E%3C/svg%3E");
}

.tabular-price {
  font-variant-numeric: tabular-nums lining-nums;
}
```

### 1.4 Typography Pairing & Scale

Loaded via `next/font/google` with `display: 'swap'` and minimal subset (`latin` only) to stay strictly within mobile font budgets (~48 KB total WOFF2):

| Role | Font Family | Weights | Why It Fits the Flyer |
|---|---|---|---|
| **Brand Script / Category Ribbons** | `Pacifico` *(alt swap option: `Shrikhand` for chunkier Assamese/Indian retro sign-painting feel)* | `400` only (~18 KB) | Captures the exact exuberant looping hand-brush script of *"Bougainvillea"*, *"Thali"*, *"Snacks"*, *"Sunday Special"*, and *"Good Food Good Mood"* |
| **UI, Body, Dish Names, Prices** | `Plus Jakarta Sans` | `400, 500, 600, 700` variable (~28 KB) | Warm geometric curves with razor-sharp legibility at 13–15px and crisp `tabular-nums` alignment for `₹` columns (`₹60`, `₹140`, `₹280`) |
| **Optional Editorial Accent** | `Fraunces` *(optional — skip on v1 if keeping strictly 2 fonts)* | `600` italic | Only if a richer literary serif is desired for *"Kabsa Pulao"* / heritage story quotes; default v1 ships **2 fonts only** (`Pacifico` + `Plus Jakarta Sans`) for instant LCP |

#### Responsive Type Scale

| Element | Mobile (`375px`) | Desktop (`1440px`) | Font / Weight / Tracking / Leading |
|---|---|---|---|
| Hero Wordmark *"Bougainvillea"* | `clamp(2.5rem, 11vw, 3.25rem)` (40–52px) | `clamp(4rem, 5.5vw, 5.25rem)` (64–84px) | `font-display`, 400, `-0.01em`, `1.08` |
| Hero Subtitle *"CLOUD KITCHEN"* | `0.875rem` (14px) | `1.125rem` (18px) | `font-sans`, 800, `0.24em`, uppercase |
| Tagline *"Good Food ♥ Good Mood"* | `1rem` (16px) | `1.375rem` (22px) | `font-display`, 400, `0`, `1.3` |
| Category Ribbon Title | `1.625rem` (26px) | `2rem` (32px) | `font-display`, 400, `0.01em`, `1.15` |
| Dish Card Title | `1rem` (16px) | `1.0625rem` (17px) | `font-sans`, 700, `-0.01em`, `1.3` |
| Dish Description | `0.8125rem` (13px) | `0.875rem` (14px) | `font-sans`, 400, `0`, `1.45` (max 2 lines clamped in grid) |
| Price (`₹140` / `₹280`) | `1.0625rem` (17px) | `1.125rem` (18px) | `font-sans`, 700, `tabular-price`, `1.1` |
| Variant Pill (`Half` / `Full`) | `0.75rem` (12px) | `0.8125rem` (13px) | `font-sans`, 600, `0.01em` |
| Info Strip Label / Value | `0.75rem` / `0.9375rem` | `0.8125rem` / `1.0625rem` | `font-sans`, 500 / 800 |
| Footer Trust Pillars | `0.875rem` (14px) | `1rem` (16px) | `font-sans`, 600, `0.01em` |

### 1.5 Indian FSSAI Dietary Badges (Accessible + Convention Toggle)

Every dish card, filter pill, and cart row renders a crisp `16px × 16px` inline SVG dietary badge with a matching `aria-label` (never color alone!):

| `dietary_type` | Visual Symbol | Stroke / Fill | Accessible Label |
|---|---|---|---|
| `'veg'` | Rounded square (`rx="2"`, `1.5px` stroke) + solid **circle** inside | `#156B33` | `Vegetarian` |
| `'non_veg'` | Rounded square (`rx="2"`, `1.5px` stroke) + solid **upward triangle** inside (updated FSSAI 2021 standard; optional classic brown/red dot toggle) | `#B81D24` | `Non-Vegetarian` |
| `'egg'` | Rounded square (`rx="2"`, `1.5px` stroke) + solid **circle** (default amber/ochre — matches Swiggy/Zomato UX expected by Indian diners) | `#9A5B00` | `Contains Egg` |

> **Preference Toggle Flag (`DIETARY_BADGE_MODE` config):**
> - `'cloud_kitchen'` *(default recommended)*: Distinguishes **Egg** in warm amber `#9A5B00` circle-in-square for faster diner scanning (critical for *Egg roll*, *Egg bhurji + 2 paratha*, *Egg thali*, *Egg fried rice*) and uses red triangle-in-square for **Non-Veg**.
> - `'strict_fssai'`: Maps `'egg'` to `#B81D24` triangle-in-square (matching FSSAI statutory packaging rules that classify egg as non-vegetarian) while still showing an `"Egg"` text micro-tag.
> - **Sign-off Note:** Confirm with kitchen owner during implementation whether `'cloud_kitchen'` (default) or `'strict_fssai'` is preferred.

### 1.6 Organic Brush-Stroke Ribbons & Botanical Flourishes

All decorative flourishes are **zero-network inline SVGs** (`<= 1.5 KB` each, `aria-hidden="true"`, `focusable="false"`):

1. **Organic Brush Ribbon (`<BrushRibbon />`):** Two reusable `viewBox="0 0 320 64"` ragged-edge SVG masks/backgrounds with subtle paint taper and 2–3 tiny flick droplets at the right tail. Color swaps dynamically via `accent_theme` (`saffron`, `magenta`, `forest`, `purple`).
2. **Hero Top-Left Bougainvillea Cluster:** 3 overlapping 5-bract blooms (`#DE1F7B`, `#E01B77`, `#F7B2C4` highlight veins, `#F6D251` tiny stamen dots) nestled on 5 veined forest/lime leaves (`#0A3B2C`, `#2E7D32`, `#5BA33A`).
3. **Whole-Spice & Leaf Sprig Divider:** Placed beneath *Pulao & Fried Rice* next to `"Rice • Spices • Happiness"` — tiny green cardamom pod, clove pair, star-anise outline, and two sweeping leaf sprigs in `#2E7D32`.
4. **Doodle Micro-Icons (matching the flyer):**
   - Chef's toque (`24×24`, used on *"Freshly Cooked Always"* & *Curry* ribbon)
   - Outline Heart (`18×18`, used on *Thali* ribbon & *"With Love"*)
   - Sunburst (`22×22`, used on *Sunday Special* ribbon)
   - Delivery Scooter (`26×20`, crisp white inside the magenta *"Free delivery above ₹350"* ribbon)
   - Red Chilli Pepper (`18×24`, playful flourish near *Curry* section header)
5. **Footer Brush-Wave Edge:** Full-bleed `viewBox="0 0 1440 36"` `preserveAspectRatio="none"` ragged brush divider transitioning from `#FBF5E6` parchment into `#0A3B2C` deep forest green.

### 1.7 Spacing, Layout Grid & Elevation Rules

- **Base Grid:** `4px` spatial rhythm (`4 / 8 / 12 / 16 / 20 / 24 / 32 / 48 / 64 / 96px`).
- **Max Content Container:** `1280px` (`max-w-7xl`) centered with `px-4 sm:px-6 lg:px-8`.
- **Menu Grid Columns:**
  - `375px–639px` (Mobile): `1 column` full-width horizontal-compact cards (food image pops right/left, huge thumb targets, zero cramped prices).
  - `640px–1023px` (Tablet): `2 columns`, `gap-5`.
  - `1024px–1440px` (Desktop): `3 columns` for Snacks, Pulao & Fried Rice, Curry (`gap-6`); `2 columns` featured wide showcase for Thali & Sunday Special (echoing the flyer's rich visual weight!).
- **Elevation Hierarchy:**
  - `z-0`: Parchment grain background & subtle botanical corner flourishes.
  - `z-10`: Hero 3D canvas / 2D fallback stage & dish cards.
  - `z-20`: Popping circular food plates (`translateZ(26px)`).
  - `z-30`: Sticky Category + Dietary Filter bar (frosted parchment `backdrop-blur-md bg-parchment/88`).
  - `z-40`: Floating Bottom Cart Pill bar (mobile & desktop when `itemCount > 0`).
  - `z-50`: Slide-up Cart Drawer, Checkout Modal, & Toasts.
- **Tap Targets:** Minimum `44px × 44px` on all mobile controls (`+ Add`, `- / +` steppers, Half/Full toggles, category tabs, close buttons).

### 1.8 WCAG 2.1 Contrast Audit (Mathematically Verified)

Every foreground/background pair verified via relative luminance (`L`) formula `(L1 + 0.05) / (L2 + 0.05)`:

| Foreground / Background Pair | Hex Codes | Ratio | WCAG Status | Usage Rule |
|---|---|---|---|---|
| Deep Forest on Parchment | `#0A3B2C` on `#FBF5E6` | **11.53:1** | AAA Pass | Brand masthead, section headers, links |
| Body Ink on Parchment | `#1E2622` on `#FBF5E6` | **14.24:1** | AAA Pass | Primary copy, prices, dish titles |
| Body Ink on Warm Parchment | `#1E2622` on `#F3E9D2` | **12.83:1** | AAA Pass | Input text, secondary sections |
| Muted Ink on Parchment | `#4A554E` on `#FBF5E6` | **7.15:1** | AAA Pass | Dish descriptions, portion notes |
| Subtle Meta on Parchment | `#5D6960` on `#FBF5E6` | **5.28:1** | AA Pass | Captions, placeholders, timestamps |
| Deep Forest on Card Cream | `#0A3B2C` on `#FFFDF7` | **12.33:1** | AAA Pass | Card titles & headers |
| Parchment on Deep Forest | `#FBF5E6` on `#0A3B2C` | **11.53:1** | AAA Pass | Footer pillars, Pulao ribbon text |
| White on Deep Forest | `#FFFFFF` on `#0A3B2C` | **12.54:1** | AAA Pass | Primary dark CTAs |
| Saffron on Deep Forest | `#F6D251` on `#0A3B2C` | **8.51:1** | AAA Pass | Highlight badges inside footer/forest bar |
| Blush Rose on Deep Forest | `#F7B2C4` on `#0A3B2C` | **7.24:1** | AAA Pass | Soft secondary label on dark hero/footer |
| Deep Forest on Saffron | `#0A3B2C` on `#F6D251` | **8.51:1** | AAA Pass | Snacks & Curry ribbons, Contact & Area pills |
| Body Ink on Saffron | `#1E2622` on `#F6D251` | **10.52:1** | AAA Pass | Phone number & delivery text on yellow pill |
| Deep Forest on Blush Rose | `#0A3B2C` on `#F7B2C4` | **7.24:1** | AAA Pass | Order Time pill (`9 am to 9 pm`) |
| White on Royal Purple | `#FFFFFF` on `#7B2D9E` | **7.75:1** | AAA Pass | Sunday Special ribbon & banner |
| Parchment on Royal Purple | `#FBF5E6` on `#7B2D9E` | **7.12:1** | AAA Pass | Sunday Special decorative script |
| Royal Purple on Parchment | `#7B2D9E` on `#FBF5E6` | **7.12:1** | AAA Pass | Locked teaser heading & links |
| **White on Magenta** | `#FFFFFF` on `#DE1F7B` | **4.58:1** | **AA Pass** | **REQUIRED:** Use `#FFFFFF` (not `#FBF5E6`) on magenta ribbons/buttons |
| White on Magenta Vivid | `#FFFFFF` on `#E01B77` | **4.57:1** | AA Pass | Promo banners & primary action buttons |
| White on Deep Magenta Hover | `#FFFFFF` on `#C41669` | **5.73:1** | AA Pass | Button hover state |
| Parchment on Magenta | `#FBF5E6` on `#DE1F7B` | **4.21:1** | **AA Large Only** | Avoid for small body text; switch to `#FFFFFF` |
| Magenta on Parchment | `#DE1F7B` on `#FBF5E6` | **4.21:1** | **AA Large Only** | Only for bold ≥24px script/icons/borders |
| **Deep Magenta on Parchment** | `#B81462` on `#FBF5E6` | **5.82:1** | **AA Pass** | **Use for all <18px magenta links/labels on parchment** |
| Chilli Red on Parchment | `#D92332` on `#FBF5E6` | **4.56:1** | AA Pass | Map pin & large alerts (use `#A61B26` `6.88:1` for small text) |
| Veg / Egg / Non-Veg Badges | `#156B33` / `#9A5B00` / `#B81D24` on `#FBF5E6` | **6.07 / 4.99 / 5.96:1** | AA Pass | Dietary filter pills & icons |
| Open / Closed / Pre-order Pills | `#0A3B2C` on `#E8F5EC` · `#8F1D24` on `#FDECEE` · `#6D4500` on `#FFF3D1` | **11.17 / 7.77 / 7.59:1** | AAA Pass | Live IST kitchen status badges |

---

## 2. 3D Hero Scene Architecture (`@react-three/fiber` v9 + `@react-three/drei` v10)

### 2.1 Art Direction & Focal Composition

A warm, tactile, **studio-lit miniature culinary diorama** hovering right beside/behind the hero masthead on the `#FBF5E6` parchment stage (transparent WebGL canvas `alpha: true` seamlessly composited over the parchment grain background — **no heavy opaque 3D backdrop!**):

- **Centerpiece (Procedural Stylized Brass Biryani Handi & Thali Ring):**
  - Low-slung hammered **warm brass / steel thali rim** (slightly tilted `~22°` toward viewer for unmistakable culinary silhouette) holding a **domed ceramic/copper handi vessel** with a **saffron-tinted rice mound crown**, subtle whole-spice silhouettes (2 cardamom pods, 1 tiny cinnamon stick, 3 cilantro leaf quads), and a brushed brass lid floating slightly ajar above the rim (`+0.35` units hover bob).
  - Visual cue instantly communicates *freshly cooked homemade Indian thali & aromatic biryani* without shipping noisy photoreal assets.
- **Surrounding Orbit — `InstancedMesh` 3D Bougainvillea Petals (32–48 instances):**
  - Curved paper-thin teardrop bract geometry (`PlaneGeometry` vertex-bent into a gentle cup/saddle curve) in 3 brand colors (`#DE1F7B`, `#E01B77`, `#F7B2C4`, plus 15% rare `#F6D251` saffron spark petals).
  - Slow helical drift + gentle tumble (`sin`/`cos` phase offset per instance) framing the vessel in depth (foreground blurred by scale, midground crisp, background small).
- **Procedural Steam / Aroma Wisps (18–24 instances):**
  - Rising translucent curved soft-radial-gradient canvas-texture sprites (`depthWrite: false`, additive-soft opacity `0.0 -> 0.22 -> 0.0`) curling upward from beneath the slightly lifted handi lid — gives instant "Freshly Cooked Always" warmth.
- **Spice Rim Halo & Subtle Contact Shadow:**
  - Soft warm golden `ContactShadows`-free radial disc mesh directly under the thali (`CanvasTexture` blurred oval in `rgba(10, 59, 44, 0.22)`, zero extra shadow-map render pass!).

### 2.2 Scene Graph Hierarchy

```mermaid
flowchart TD
    Canvas["R3F &lt;Canvas alpha transparent dpr=[1,1.5] gl={{ antialias: true, powerPreference: 'high-performance' }}&gt;"]
    Canvas --> Lights["LightingRig (Zero HDR Download)"]
    Canvas --> Cam["CameraParallaxRig (FOV 32, z=6.2)"]
    Canvas --> World["HeroWorldGroup (scroll + pointer damped)"]

    Lights --> Hemi["hemisphereLight (#FFF8E7 sky, #1E3A2E ground, 0.9)"]
    Lights --> Key["directionalLight Key (#FFF2D6, 2.2, pos [4, 6, 5])"]
    Lights --> Rim["directionalLight Spice Rim (#F6D251, 1.4, pos [-5, 3, -4])"]
    Lights --> Fill["pointLight Magenta Bounce (#DE1F7B, 0.65, pos [3, -2, 3], decay=2)"]

    World --> Dish["CenterpieceGroup (idle float sine bob)"]
    Dish --> Shadow["ShadowDiscMesh (soft CanvasTexture oval)"]
    Dish --> ThaliPlate["LatheGeometry Brass/Steel Rim Thali"]
    Dish --> Handi["LatheGeometry Matte Earthen/Copper Handi"]
    Dish --> Lid["LatheGeometry Floating Brass Lid (tilted ajar)"]
    Dish --> Rice["Deformed Dome Saffron Rice Mound (vertex color blend)"]
    Dish --> Bowls["3 Mini Katori Bowls (Dal/Curry/Raita procedural tints)"]
    Dish --> Garnish["SpiceGarnishGroup (Cardamom, Mint Quads, Chilli Arc)"]

    World --> Petals["InstancedMesh: BougainvilleaPetals (32 mobile / 48 desktop)"]
    World --> Steam["InstancedMesh / Points: AromaSteamWisps (16 mobile / 24 desktop)"]
```

### 2.3 Camera, Lighting & Material Specifications (Zero External HDR / Zero Texture Downloads)

| Subsystem | Specification | Performance Rationale |
|---|---|---|
| **Camera Rig** | `PerspectiveCamera`, `fov: 32`, `position: [0, 1.35, 6.4]`, looking at `[0, 0.1, 0]` (`near: 0.5`, `far: 30`). Narrow FOV gives appetizing tabletop product-photography compression. | Prevents extreme wide-angle distortion on the circular thali rim. |
| **Pointer & Scroll Parallax** | Desktop: subtle damped lerp (`THREE.MathUtils.lerp`, factor `0.06`) rotating `HeroWorldGroup` max `±0.14 rad` Y / `±0.08 rad` X on pointer move. Scroll: vertical offset + slight scale-down (`1.0 → 0.92`) tied to `window.scrollY / heroHeight`. Touch: calm autonomous breathing sway only (no gyroscope permission prompt!). | Silky, luxurious motion that never induces motion sickness. |
| **Lighting Rig (No `<Environment files="...hdr">`!)** | 1 `hemisphereLight` (`#FFF8E7` / `#1E3A2E`, `0.9`) + 1 warm key `directionalLight` (`#FFF2D6`, `2.2`) + 1 golden spice rim `directionalLight` (`#F6D251`, `1.4`) + 1 subtle magenta bounce `pointLight` (`#DE1F7B`, `0.65`). **Optional micro-upgrade:** drei `<Environment resolution={64} frames={1}>` containing **3 tiny `<Lightformer>` panels only** (zero network fetch, cached once on mount) to give metallic brass & steel gorgeous specular bands! | Completely eliminates 1.5–4 MB `.hdr` downloads that kill 4G LCP on Android. |
| **Brass / Thali Steel** | `meshStandardMaterial` (`color: "#D8AE5E"` brass or `"#C9CDD0"` brushed steel, `metalness: 0.82`, `roughness: 0.28`). Micro-brushed roughness via tiny `128×128` procedural `CanvasTexture` ring pattern (< 4 KB RAM). | Looks genuinely metallic under the `<Lightformer>` warm bands. |
| **Handi Terracotta / Copper** | `meshStandardMaterial` (`color: "#8E4427"`, `metalness: 0.25`, `roughness: 0.58`) with subtle `#0A3B2C` decorative rim band ring. | Warm homemade contrast against cream parchment & bright pink petals. |
| **Katori Curries / Dal / Raita** | `meshStandardMaterial` with `roughness: 0.32` (glossy oil sheen) in authentic food hues: saffron dal `#E5A924`, rich chicken curry `#9B3418`, cool mint raita `#E9F0DF`. | Reads clearly as an Indian thali even at small mobile scale. |
| **Rice Mound** | `IcosahedronGeometry(0.62, 3)` flattened hemisphere with seeded vertex displacement + vertex colors blending warm cream `#FAF1D6` and saffron `#F2B92E` + faint spice specks (`roughness: 0.88`). | Zero image texture fetch, unmistakable basmati texture silhouette. |
| **Bougainvillea Petals** | `meshStandardMaterial` (`side: THREE.DoubleSide`, `roughness: 0.62`, `metalness: 0.0`, per-instance color via `instancedMesh.setColorAt()` — `#DE1F7B`, `#E01B77`, `#F7B2C4`, `#F6D251`). | Vibrant translucent paper-like papery look matching real bougainvillea bracts. |
| **Steam Wisps** | `meshBasicMaterial` with procedural `64×64` radial blurred `CanvasTexture`, `transparent: true`, `depthWrite: false`, tint `#FFFDF5`. | Soft rising aroma cue with almost zero fragment-shader cost. |

### 2.4 Geometry & Asset Strategy Comparison

| Approach | External Asset Payload | Network Failure Risk | Visual Control & Color Sync | Recommendation |
|---|---|---|---|---|
| **Procedural R3F Geometry (`LatheGeometry` + `InstancedMesh` + `CanvasTexture`)** | **0 KB external `.glb` / `.hdr`** (code only: ~6 KB gzipped scene module) | **Zero** — renders instantaneously after JS chunk hydrates; impossible to 404 on flaky Assam 4G | Exact live hex sync with brand tokens (`#DE1F7B`, `#F6D251`, `#0A3B2C`) | **RECOMMENDED for v1** |
| **Optional Draco + Meshopt `.glb` Upgrade Path** | `≤ 150 KB` compressed `.glb` (single mesh, 1× `512px` KTX2/WebP atlas, ≤ 6k tris) | Low-medium (needs CDN preload, ErrorBoundary, and procedural/2D fallback) | Higher organic realism for *Chole Bhatura* / *Hyderabadi Biryani* if real hero food photography isn't used | **Optional Phase 2 enhancement** — swap inside `<CenterpieceModel />` interface behind identical props |

**Clean Extension Seam:** Define `<CenterpieceModel mode="procedural" | "glb" />` so a future custom Blender `.glb` (≤150 KB, Draco+Meshopt) can drop in without touching lighting, petals, steam, parallax, or fallback guards.

---

## 3. 3D Tactile Menu & Micro-Interactions

### 3.1 GPU-Accelerated 3D Tilt Dish Cards

No WebGL canvases inside menu cards! Every dish card delivers tactile 3D delight using pure **GPU-composited CSS transforms (`transform`, `opacity`)** orchestrated by pointer events & Framer Motion:

- **Desktop (hover-capable fine pointer: `@media (hover: hover) and (pointer: fine)`):**
  - Outer container sets `perspective: 1000px`.
  - Inner card (`transform-style: preserve-3d`) smoothly tracks cursor position normalized to `[-0.5, +0.5]`, applying:
    - `rotateX: -y * 7deg` (max `±3.5°` — tasteful, never seasick!)
    - `rotateY:  x * 7deg`
    - Subtle **specular warm glare overlay** (`radial-gradient(circle at ${gx}% ${gy}%, rgba(255,253,245,0.42), transparent 58%)`, `pointer-events: none`, opacity `0 → 1` on hover).
  - Resets smoothly with damped spring (`stiffness: 260, damping: 22`) on `onPointerLeave`.
- **Mobile & Touch (`(hover: none) or (pointer: coarse)`):**
  - Tilt math **completely disabled** (prevents sticky hover tilt bugs while scrolling!).
  - Replaced by crisp **tactile spring press** (`whileTap={{ scale: 0.985, y: 1 }}`) and gentle `box-shadow` compression for native-app feel.
- **Pop-Out Floating Circular Plate / Bowl Thumbnail:**
  - Every card with an image renders a circular `aspect-square` dish bowl inside a matte-dark or brushed-steel ring (`ring-2 ring-cream-card shadow-plate`).
  - On desktop hover, thumbnail translates smoothly along Z & Y: `transform: translateZ(26px) translateY(-4px) rotate(3deg)` with deepened forest-tinted drop shadow — recreating the flyer's delicious "plate breaking off the card" dimensionality!
  - If `image_url` is `null` or fails to load, falls back cleanly to a branded **category-tinted illustrated plate placeholder** (saffron/magenta/forest/purple radial bowl silhouette + inline spice/toque SVG) so cards never show broken images or jagged height shifts.

### 3.2 Animated Half / Full Portion Pill Toggles (`layoutId`)

For multi-variant categories (`pulao-fried-rice`, `curry`, `sunday-special`), cards display a compact pill segmented control right beside the price:

- Track: `#F3E9D2` (`bg-parchment-warm p-1 rounded-full border border-border-warm`).
- Active sliding thumb: `<motion.span layoutId={`variant-pill-${item.id}`} transition={{ type: "spring", stiffness: 420, damping: 32 }} />` colored to match the category accent (`#0A3B2C` forest / `#DE1F7B` magenta / `#7B2D9E` purple / `#F6D251` saffron with `#0A3B2C` ink).
- Selecting `Half` ↔ `Full` **cross-fades & slides the price** (`tabular-price`, `AnimatePresence mode="popLayout"`) and updates the inline `portion_note` caption (e.g., `"2 big pieces"` → `"4 big pieces"`).
- Keyboard accessible (`role="radiogroup"`, `role="radio"`, `aria-checked`, arrow-key navigation).

### 3.3 Add-to-Cart, Quantity Stepper & Fly-to-Cart Feedback

1. **Primary `+ Add` Button:**
   - Default resting pill in category accent or deep forest `#0A3B2C` (`#FFFFFF` text). On tap, executes a tiny spring press (`scale: 0.92`) + subtle tactile pulse.
   - **Zero-jank Fly-to-Cart Particle:** On add, spawn a single lightweight `position: fixed` circular mini-thumbnail (28px, cloned dish tint or miniature magenta petal dot) that arcs along a quadratic bezier path (`480ms`, `transform` + `opacity` only) from the button's `getBoundingClientRect()` toward the floating Cart Bar badge. Automatically skipped under `prefers-reduced-motion: reduce`.
2. **In-Cart Morphing Stepper (`- 1 +`):**
   - Once `qty > 0` for the *currently selected variant* (`${itemId}::${variantLabel}`), the `+ Add` button morphs smoothly (`layout` spring) into a compact `- qty +` pill (`min-h-[40px]`, tap zones padded to `44px`).
   - Switching `Half` → `Full` updates the stepper to reflect *that* variant's quantity independently, showing a subtle tiny dot indicator (`"1 Half in bag"`) when the *other* variant is already in the cart!
3. **Cart Badge Bump:** Floating cart pill counter bounces (`scale: [1, 1.24, 1]`, `280ms`) upon particle arrival.

### 3.4 Floating Cart Bar & Frosted-Parchment Slide-Up Cart Drawer

- **Floating Cart Bar:** Appears smoothly from bottom (`y: 96 → 0`, Framer Motion spring) whenever `itemCount > 0`.
  - Deep forest green (`#0A3B2C`) pill floating `16px` above safe-area bottom (`pb-[env(safe-area-inset-bottom)]`), showing `2 items · ₹300`, miniature live free-delivery progress bar strip at its top edge (`#F6D251` fill → `#2E7D32` when unlocked), and magenta CTA `"View Bag →"`.
- **Slide-Up Cart Drawer:**
  - Backdrop: soft forest-tinted scrim `bg-forest/40 backdrop-blur-[2px]`.
  - Surface: frosted warm parchment (`bg-parchment/94 backdrop-blur-xl rounded-t-[24px] shadow-drawer` on mobile; right-anchored `max-w-[440px]` full-height drawer on desktop `md:`).
  - Drag-handle pill at top on mobile (`touch-action: pan-y` swipe-down-to-dismiss).
  - Houses the live **₹350 Free Delivery Progress Bar** animated smoothly with width scale + celebratory micro-confetti burst of 6 tiny SVG bougainvillea petals when crossing ₹350!

### 3.5 Accessibility Motion Policy

Every Framer Motion root wraps inside `<MotionConfig reducedMotion="user">`:
- When `prefers-reduced-motion: reduce` is active: 3D canvas degrades to static 2D layered illustration, tilt transforms become `0deg`, fly-to-cart particle is skipped, confetti skipped, and transitions snap to gentle `120ms` opacity crossfades.

---

## 4. Mobile Performance & Graceful Degradation Budget

Target baseline: **Mid-range Android phone (4 GB RAM, 4–6 cores, Snapdragon 695/Helio G99 tier) on Indian 4G (RTT ~80 ms, ~6 Mbps down).**

### 4.1 Hard Numeric Performance Budgets

| Metric / Budget | Target | Hard Ceiling | Enforcement |
|---|---|---|---|
| **LCP (Largest Contentful Paint)** | `≤ 2.2s` | `≤ 2.5s` | Headline/wordmark + 2D hero paint immediately on SSR HTML; R3F mounts asynchronously *after* hydration |
| **INP (Interaction to Next Paint)** | `≤ 120ms` | `≤ 200ms` | No heavy layout thrashing; tilt uses CSS `transform` only; Zustand updates are granular selector-subscribed |
| **CLS (Cumulative Layout Shift)** | `≤ 0.02` | `≤ 0.05` | Reserved fixed aspect-ratio box for Hero visual (`h-[240px] sm:h-[300px] lg:h-[440px]`) and dish plates (`w-24 h-24 sm:w-28 sm:h-28`) |
| **Core Storefront JS (gzipped, excl. 3D chunk)** | `≤ 145 KB` | `≤ 180 KB` | React 19 + Next.js + Tailwind v4 + Framer Motion (`LazyMotion`) + Lucide tree-shaken + Zustand |
| **Lazy 3D Chunk (`three` + R3F + drei, gzipped)** | `≤ 190 KB` | `≤ 230 KB` | Isolated inside `next/dynamic(..., { ssr: false })` — **never blocks initial route or low-end devices** |
| **Dish Image Size (each, WebP)** | `≤ 55 KB` | `≤ 80 KB` | Synced with Doc 01 client-side WebP compression (`max 800×800px`), `loading="lazy"`, `decoding="async"` |
| **WebGL Draw Calls (Hero)** | `≤ 14` | `≤ 20` | All petals batched in 1 `InstancedMesh`, steam batched in 1 `InstancedMesh`, merged static spices |
| **WebGL Triangles (Hero)** | `≤ 6,500` | `≤ 12,000` | Low-poly smooth `LatheGeometry` (24–32 radial segments) + instanced 6-tri curved bracts |
| **WebGL Texture Memory** | `≤ 1.5 MB` | `≤ 4 MB` | Procedural tiny `CanvasTexture`s (`64×64` steam, `128×128` metal grain, `128×128` contact shadow) |
| **Font Payload (WOFF2 total)** | `≤ 48 KB` | `≤ 65 KB` | `Pacifico` (400) + `Plus Jakarta Sans` variable, `latin` subset |

### 4.2 Graceful Degradation Decision Gate (Never Blocks Ordering!)

```mermaid
flowchart TD
    Start["Mount &lt;HeroVisualStage /&gt;"] --> SSR["SSR + First Paint: Crisp 2D Layered Hero (instant LCP)"]
    SSR --> Check1{"prefers-reduced-motion: reduce?"}
    Check1 -- Yes --> Static2D["Render Static 2D Layered SVG Bougainvillea + Thali Illustration"]
    Check1 -- No --> Check2{"WebGL2/WebGL supported?"}
    Check2 -- No --> Parallax2D["Render Animated 2D CSS Parallax + Floating SVG Petals"]
    Check2 -- Yes --> Check3{"hardwareConcurrency &lt;= 4 OR deviceMemory &lt;= 4 OR Save-Data?"}
    Check3 -- Yes --> TierLow["Default to 2D CSS Parallax (save battery/RAM) + optional subtle '3D View' tap opt-in? No — keep silent 2D for zero friction"]
    Check3 -- No --> Tier3D["Dynamic import R3F Canvas (ssr: false)"]
    Tier3D --> Watch["Attach IntersectionObserver + webglcontextlost listener"]
    Watch --> OutOfView{"Hero scrolled out of viewport?"}
    OutOfView -- Yes --> PauseLoop["Switch frameloop='demand' / pause animation clock"]
    OutOfView -- No --> ActiveLoop["Active smooth render loop (dpr=[1, 1.5])"]
    Watch --> Lost{"webglcontextlost fired?"}
    Lost -- Yes --> Recover["Prevent default, swap cleanly to 2D Parallax fallback — zero crash"]
```

### 4.3 Mandatory R3F Guardrails Checklist

| Guardrail | Exact Implementation Spec |
|---|---|
| **No SSR for Three.js** | `const HeroScene3D = dynamic(() => import('./HeroScene3D'), { ssr: false, loading: () => <HeroVisualFallback2D /> })` |
| **Pixel Ratio Cap** | `dpr={[1, 1.5]}` — sharp on retina phones without burning 4× fillrate on `3x` AMOLED screens |
| **Viewport Pause (`IntersectionObserver`)** | Wrapper ref observes `threshold: 0.05`; when hero exits viewport, set `frameloop="demand"` (keeps scene mounted for instant scroll-back without GPU spin). When tab is hidden (`document.visibilitychange`), pause clock as well |
| **Weak GPU / Throttled Frame Tier** | Detect `navigator.hardwareConcurrency <= 4`, `(navigator as any).deviceMemory <= 4`, or `navigator.connection?.saveData === true` → skip downloading the 3D chunk completely and render the lush **2D CSS Layered Parallax + Floating SVG Bougainvillea Petals** |
| **WebGL Renderer Options** | `gl={{ antialias: true, alpha: true, powerPreference: 'high-performance', preserveDrawingBuffer: false }}` |
| **Context Loss Recovery** | Bind `canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); setWebglFailed(true); })` + wrap `<Canvas>` in a React `<ErrorBoundary fallback={<HeroVisualFallback2D />}>` |
| **Reduced Motion** | `window.matchMedia('(prefers-reduced-motion: reduce)').matches` short-circuits directly to static crisp 2D artwork |
| **2D Fallback Visual Parity** | Uses a layered SVG/WebP brass thali/biryani centerpiece + 6 drifting CSS-keyframed bougainvillea SVG petals (`transform: translate3d/rotate`, GPU only) over the same saffron/magenta ambient radial glow — looks equally sumptuous! |

---

## 5. Section-by-Section Wireframe Blueprint (375px Mobile & 1440px Desktop)

### 5.1 Complete Page Rhythm (Top to Bottom)

1. **Hero Stage** (3D centerpiece / 2D fallback + Masthead + Taglines + Primary CTA)
2. **Live Status + Contact + Delivery Info Strip** (modernized flyer yellow/blush/yellow pills + magenta scooter offer banner)
3. **Sticky Category Nav + Dietary Filter & Search Bar**
4. **Menu Grid Sections** (all 5 categories, 22 seed items: Snacks, Thali, Pulao & Fried Rice, Curry, Sunday Special)
5. **Sunday Special Showcase Banner** (Active Sunday / Admin Override vs Locked Mon–Sat Teaser)
6. **Heritage Closing Band** (*"Real Ingredients Homemade Taste With Love ♡"* + spice flat-lay accent)
7. **Deep Forest Green Trust Footer** (brush-wave top edge + 3 cream pillars)
8. **Global Overlays:** Floating Cart Bar, Slide-Up Cart Drawer, Checkout Modal (WhatsApp)

---

### 5.2 Section 1 — Hero Stage

**375px Mobile:**
```text
┌─────────────────────────────────────┐
│ ✿(magenta)     [● Open · Until 9PM] │
│  Bougainvillea    Freshly Cooked    │
│   CLOUD KITCHEN      Always ♡ ⛨    │
│  ── Good Food ♥ Good Mood ──        │
│                                     │
│   ┌─────────────────────────────┐   │
│   │  ✿  [3D Handi / Thali]  ✿   │   │
│   │      ~ ~ steam ~ ~          │   │
│   │    (or 2D parallax SVG)     │   │
│   └─────────────────────────────┘   │
│                                     │
│  [   Explore Menu  ↓   ]  [📞 Call] │
└─────────────────────────────────────┘
```

**1440px Desktop:**
```text
┌────────────────────────────────────────────────────────────────────────────┐
│ ✿✿✿ (corner bougainvillea SVG)            [● Open Now · 9 AM – 9 PM IST]   │
│                                                                            │
│   Freshly Cooked Always ♡ [toque]          ╭──────────────────────────╮    │
│                                            │    ✿    ~ steam ~    ✿   │    │
│   Bougainvillea                            │     [ 3D Floating        │    │
│   CLOUD KITCHEN                            │       Brass Thali &      │    │
│   ─── Good Food ♥ Good Mood ───            │       Biryani Handi ]    │    │
│                                            │  ✿   (InstancedMesh      │    │
│   Homemade warmth across Jorhat Bypass     │       petals drifting)   │    │
│   to Dergaon. Real spices, fresh daily.    ╰──────────────────────────╯    │
│                                                                            │
│   [  Order Fresh Now  ↓  ]  [ WhatsApp +91 6000828789 ]                    │
│                                                                            │
└────────────────────────────────────────────────────────────────────────────┘
```

- **Component Spec:** `<HeroSection settings={storeSettings} />`, `<HeroVisualStage />` (hosts lazy R3F `<HeroScene3D />` or `<HeroVisualFallback2D />`).
- **Key States:**
  - *Open (9:00 AM–9:00 PM IST):* Green `#E8F5EC` pill with pulsing `#2E7D32` dot + `"Open Now · Closes 9:00 PM"`.
  - *After Hours (pre-order enabled):* Warm `#FFF3D1` pill + `"Closed · Pre-order for 9 AM"`.
  - *Force Closed (`store_settings.force_closed === true`):* `#FDECEE` pill + `"Temporarily Closed"` + owner's custom `closed_notice` tooltip/sub-line.
- **CTA Spec:** Primary `#DE1F7B` pill button (`#FFFFFF` text, `4.58:1` AA) smooth-scrolling to `#menu-start`; secondary outline `#0A3B2C` pill linking to `https://wa.me/916000828789` (desktop) or `tel:+916000828789` (mobile quick-call).

---

### 5.3 Section 2 — Live Open/Closed + Contact + Delivery Info Strip

**375px Mobile (stacked compact ribbons + featured promo):**
```text
┌─────────────────────────────────────┐
│ [ ☎  Contact us   6000828789  ] (Y) │
│ [ ◷  Order time   9 am to 9 pm] (P) │
│ [ 📍 Delivery     Jorhat Bypass→    │
│                   Dergaon     ] (Y) │
│  ╔═══════════════════════════════╗  │
│  ║ 🛵 Free delivery above ₹350!  ║  │ ← Magenta brush ribbon
│  ╚═══════════════════════════════╝  │
└─────────────────────────────────────┘
```

**1440px Desktop (flyer-exact 3-column pill row + centered magenta banner):**
```text
┌────────────────────────────────────────────────────────────────────────────┐
│  [☎ Contact us       ]   [◷ Order time      ]   [📍 Delivery area       ]  │
│  [  6000828789   (Y) ]   [  9 am to 9 pm (P)]   [  Jorhat Bypass→Dergaon]  │
│                          (● Open Now IST)                                  │
│                                                                            │
│               = ╔═════════════════════════════════════╗ =                  │
│                 ║  🛵  Free delivery above ₹350       ║   (Magenta ribbon) │
│               = ╚═════════════════════════════════════╝ =                  │
└────────────────────────────────────────────────────────────────────────────┘
```

- **Component Spec:** `<InfoStrip settings={storeSettings} status={istStatus} />` — Yellow `#F6D251` (`#0A3B2C` text), Blush `#F7B2C4` (`#0A3B2C` text), Yellow `#F6D251` (`#D92332` pin + `#0A3B2C` text), Magenta `#DE1F7B` (`#FFFFFF` text + scooter icon + tiny radiated burst SVG lines on both sides).
- **Interactivity:** Phone pill triggers `tel:+916000828789` (mobile) / copy-to-clipboard toast + WhatsApp link (desktop); Delivery pill opens compact NH-37 Delivery Zones popover (`Jorhat Bypass`, `Choladhara/Tarajan edge`, `Pulibor`, `Kenduguri`, `Kokilamukh Rd Jn`, `Dhekorgorah`, `Kakodonga`, `Dergaon Chariali`, `Dergaon Town/PTC`).

---

### 5.4 Section 3 — Sticky Category Bar + Dietary Filter & Quick Search

**375px Mobile (`sticky top-0 z-30` frosted parchment):**
```text
┌─────────────────────────────────────┐
│ [Snacks] [Thali] [Pulao &...] [Cur→ │ ← horizontal snap scroll
│ ─────────────────────────────────── │
│ [All] [▣ Veg] [▣ Egg] [◬ Non]  [🔍] │ ← dietary pills + expandable search
└─────────────────────────────────────┘
```

**1440px Desktop (`sticky top-0 z-30` single unified frosted bar):**
```text
┌────────────────────────────────────────────────────────────────────────────┐
│ [Snacks] [Thali] [Pulao & Fried Rice] [Curry] [☼ Sunday Special]          │
│                           [All] [▣Veg] [▣Egg] [◬Non-Veg] [🔍 Search menu…] │
└────────────────────────────────────────────────────────────────────────────┘
```

- **Component Spec:** `<StickyFilterBar categories={activeCats} />`.
- **Active Category Tracking:** `IntersectionObserver` scroll-spy highlights the currently visible section tab with an animated Framer Motion `layoutId="active-cat-underline"` pill colored by that category's `accent_theme` (`saffron` / `magenta` / `forest` / `purple`).
- **Dietary Filters:** Instant client-side filter over `menu_items.dietary_type` (`'all' | 'veg' | 'egg' | 'non_veg'`). Zero network round-trip.
- **Empty Search / Filter State:** Warm cream card with tiny bougainvillea sprig SVG: *"No dishes match 'paneer' in Veg."* + one-tap `"Reset Filters"` button.
- **Sunday Special Tab Behavior:** Shows `☼` sunburst icon; if Mon–Sat and `force_show_sunday_special === false`, tapping scrolls smoothly to the Locked Teaser banner.

---

### 5.5 Section 4 — Menu Grid (All 5 Categories & 22 Seed Items)

Every category starts with its organic `<BrushRibbon theme={accent_theme} />` header matching the flyer:

| # | Category (`slug`) | Ribbon Theme | Pricing Pattern | Seed Items (All 22 Verified) |
|---|---|---|---|---|
| 1 | **Snacks** (`snacks`) | `saffron` | Single Price (`Regular`) | Egg roll ₹60 (`egg`), Veg roll ₹50 (`veg`), Chicken roll ₹80 (`non_veg`), Egg bhurji + 2 paratha ₹80 (`egg`), Aloo paratha + pickle (1 piece) ₹50 (`veg`), Chole bhatura (2 big bhatura) ₹130 (`veg`, *featured yellow highlight*) |
| 2 | **Thali** (`thali`) | `magenta` + heart + thin border | Single Price (`Regular`) | Veg thali ₹100 (`veg`), Egg thali ₹130 (`egg`), Chicken thali ₹160 (`non_veg`), Fish thali ₹160 (`non_veg`) |
| 3 | **Pulao & Fried Rice** (`pulao-fried-rice`) | `forest` | Half / Full Variants | Kabsa Pulao (Chicken) ₹140/₹220 (`non_veg`), Kabuli Pulao (Chicken) ₹140/₹220 (`non_veg`), Chicken fried rice ₹100/₹160 (`non_veg`), Egg fried rice ₹80/₹140 (`egg`), Veg fried rice ₹60/₹100 (`veg`), Chilli garlic chicken fried rice ₹120/₹200 (`non_veg`) |
| 4 | **Curry** (`curry`) | `saffron` + toque + chilli SVG | Half / Full Variants | Chicken curry ₹140/₹200 (`non_veg`), Chicken bhuna ₹140/₹200 (`non_veg`), Chicken korma ₹150/₹220 (`non_veg`), Fish curry ₹120/₹180 (`non_veg`) |
| 5 | **Sunday Special** (`sunday-special`) | `purple` + sunburst + thin border | Half / Full Variants (`is_sunday_only: true`) | Hyderabadi chicken biryani ₹150/₹280 (`non_veg`), Muradabadi chicken biryani ₹150/₹280 (`non_veg`) |

#### Single-Price Card Anatomy (Snacks & Thali — e.g., *Veg roll*, *Chole bhatura*, *Chicken thali*)

**375px Mobile (compact horizontal card) & Desktop (vertical tactile card):**
```text
MOBILE (375px):                        DESKTOP (1440px, 3-col / 2-col Thali):
┌────────────────────────────────┐     ┌─────────────────────────┐
│ [▣] Egg roll          ╭──────╮ │     │ [▣]          ╭────────╮ │  ← pops out
│ Fresh homemade wrap   │ (img)│ │     │              │ (plate)│ │    translateZ
│                       ╰──────╯ │     │              ╰────────╯ │    on hover
│ ₹60              [  + Add   ]  │     │ Chole bhatura           │
└────────────────────────────────┘     │ (2 big bhatura) ★       │
                                       │ ₹130        [  + Add  ] │
                                       └─────────────────────────┘
```

#### Half / Full Variant Card Anatomy (Pulao & Fried Rice, Curry, Sunday Special)

```text
┌───────────────────────────────────────┐
│ [◬] Kabsa Pulao (Chicken)   ╭───────╮ │
│ Fragrant spiced rice topped │ (bowl)│ │
│ with tender chicken & herbs ╰───────╯ │
│                                       │
│ ([Half]  Full )  ← layoutId spring    │
│  2 big pieces                         │
│                                       │
│ ₹140                    [ −  1  + ]   │  ← morphs from [+ Add]
└───────────────────────────────────────┘
```

#### Sold Out Card State (`is_available === false`)

```text
┌───────────────────────────────────────┐
│ [◬] Chicken korma           ╭───────╮ │ ← opacity-65, image grayscale-[65%]
│ Half / Full                 │ (img) │ │
│  ┌──────────────────────┐   ╰───────╯ │
│  │ SOLD OUT · Back Soon │             │ ← pill badge (#FDECEE / #8F1D24)
│  └──────────────────────┘             │
│ ₹150 / ₹220         [  Unavailable ]  │ ← disabled button, aria-disabled="true"
└───────────────────────────────────────┘
```

- **Mid-Menu Flourish:** Directly beneath *Pulao & Fried Rice*, render the flyer's signature centered magenta script `"Rice • Spices • Happiness"` with tapered underline + cardamom/leaf SVGs. Directly beneath *Thali*, subtly tuck `"Wholesome Meals ♥"`.
- **Keyboard & Screen Reader:** Each dish card is an `<article>` with semantic `<h3>`, explicit currency text (`₹140`), and `aria-label="Add Kabsa Pulao (Chicken), Half, ₹140 to bag"`.

---

### 5.6 Section 5 — Sunday Special Showcase Banner

Placed visibly at the top of the *Sunday Special* section (and linked directly from the sticky nav tab) with **two distinct states** controlled by `isSundayIST || store_settings.force_show_sunday_special`:

**State A — ACTIVE (IST Sunday OR Admin Override ON):**
```text
┌────────────────────────────────────────────────────────────────────────────┐
│  ╔══════════════════════════════════════════════════════════════════════╗  │
│  ║ ☼  SUNDAY SPECIAL — NOW SERVING!           [LIVE TODAY · ORDER NOW]  ║  │
│  ║ Fresh Dum Hyderabadi & Muradabadi Chicken Biryani                    ║  │
│  ║ Half (2 big pieces) ₹150  •  Full (4 big pieces) ₹280                ║  │
│  ╚══════════════════════════════════════════════════════════════════════╝  │
│   [ Hyderabadi Chicken Biryani — Active Card with + Add ]                  │
│   [ Muradabadi Chicken Biryani — Active Card with + Add ]                  │
└────────────────────────────────────────────────────────────────────────────┘
```
- Surface: Rich royal-purple brush gradient (`linear-gradient(135deg, #7B2D9E 0%, #9333C0 100%)`), subtle saffron sunburst rays SVG (`opacity-15`), crisp `#FFFFFF` headline (`7.75:1` AAA).
- Cards below have `1.5px` royal-purple border frame echoing the flyer's Sunday Special box.

**State B — LOCKED TEASER (Mon–Sat IST & Admin Override OFF):**
```text
┌────────────────────────────────────────────────────────────────────────────┐
│  ┌ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ┐  │
│  │  ☼ Sunday Special Preview     🔒 Unlocks Sunday 9:00 AM IST         │  │
│  │  Countdown: 2d 14h 22m  •  Hyderabadi & Muradabadi Chicken Biryani  │  │
│  │  Half ₹150 / Full ₹280  (View teaser cards — ordering locked)       │  │
│  └ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ┘  │
└────────────────────────────────────────────────────────────────────────────┘
```
- Surface: Soft `#F3E8FA` tint with dashed `#7B2D9E` border (matches flyer box silhouette!).
- Cards render visually at slight frost (`opacity-80`), **Add buttons replaced with `"Sunday Only"` pill** (`disabled`, cannot add to cart). Prevents accidental weekday biryani orders while building irresistible weekend craving!

---

### 5.7 Section 6 — Slide-Up Cart Drawer (incl. ₹350 Free Delivery Progress Bar)

**375px Mobile Slide-Up Sheet (`rounded-t-[24px]`, frosted parchment):**
```text
┌─────────────────────────────────────┐
│               ─────                 │ ← swipe handle
│ Your Bag (2 items)            [ ✕ ] │
│ ─────────────────────────────────── │
│ ┌─────────────────────────────────┐ │
│ │ 🛵 Add ₹60 more for Free Delivery│ │ ← bar 82% filled (#F6D251 -> #DE1F7B)
│ │ ████████████████░░░░            │ │   turns #156B33 "Free Delivery Unlocked!"
│ └─────────────────────────────────┘ │
│                                     │
│ [◬] Kabsa Pulao (Chicken)           │
│     Half (2 big pieces)   [− 1 +]   │
│     ₹140                     [🗑]   │
│                                     │
│ [◬] Chicken korma                   │
│     Half (2 big pieces)   [− 1 +]   │
│     ₹150                     [🗑]   │
│ ─────────────────────────────────── │
│ Item Subtotal                  ₹290 │
│ Delivery Fee                    ₹30 │ ← "FREE" in #156B33 once unlocked
│ Total Payable                  ₹320 │
│                                     │
│ [   Proceed to WhatsApp Order →   ] │ ← #DE1F7B full-width 50px tall pill
│   No payment needed now • COD / UPI │
└─────────────────────────────────────┘
```

- **Desktop (≥768px):** Morphs smoothly into a right-anchored drawer (`w-full max-w-[440px] h-full`) with identical internals.
- **Empty Cart State:** Cute SVG empty handi/bougainvillea illustration + `"Your bag is waiting to be filled!"` + `"Browse Menu"` button closing drawer.
- **Price/Availability Drift Alert:** If `store_settings` or `menu_items` updated since items were added to `localStorage` (e.g., an item became Sold Out), render an inline `#FDECEE` warning strip inside the drawer allowing one-tap removal (detailed in Doc 03).

---

### 5.8 Section 7 — Checkout Modal (WhatsApp Order Form)

```text
┌─────────────────────────────────────┐
│ Complete Your Order           [ ✕ ] │
│ Send order via WhatsApp (+91 60008…)│
│ ─────────────────────────────────── │
│ Full Name *                         │
│ [ e.g. Priya Boruah               ] │
│                                     │
│ Mobile Number (10 digits) *         │
│ [+91 | 9876543210                 ] │
│                                     │
│ Delivery Area (NH-37 Corridor) *    │
│ [ Pulibor                       ▾ ] │ ← Dropdown or scrollable chips
│                                     │
│ House No. / Street / Landmark *     │
│ [ Near SBI ATM, Bye-lane 2        ] │
│                                     │
│ Payment Preference *                │
│ (● Cash on Delivery) (○ UPI on Del) │
│                                     │
│ Cooking Instructions (optional)     │
│ [ Less spicy, extra pickle…       ] │
│ ─────────────────────────────────── │
│ [After-hours banner if closed]:     │
│ ◷ Scheduling for Tomorrow 9:00 AM   │
│ ─────────────────────────────────── │
│ Order Total: ₹320 (2 items)         │
│ [ 💬  Send Order on WhatsApp  →   ] │ ← #0A3B2C or #156B33 WhatsApp green CTA
│ [   Copy Order Message (Backup)   ] │ ← ghost text button
└─────────────────────────────────────┘
```

- **Input Spec:** Full `16px` font-size minimum on all mobile inputs to prevent iOS Safari auto-zoom! Rounded `12px`, `bg-parchment-warm/70`, `border-border-strong`, focus ring `2px solid #0A3B2C`.
- **Inline Validation:** Instant `zod`-backed error caption directly under invalid fields in `#A61B26` (`6.88:1` AA).
- **Backup UX:** Secondary `"Copy Order Message"` button ensures desktop users without WhatsApp Web logged in can still paste directly.

---

### 5.9 Section 8 — Pre-Footer Heritage Callout & Deep Forest Green Trust Footer

**1440px Desktop (stacks cleanly to 1-column centered on 375px mobile):**
```text
┌────────────────────────────────────────────────────────────────────────────┐
│                                        Real Ingredients            ✿✿✿     │
│                                        Homemade Taste           (spice     │
│                                         With Love ♡            still-life) │
│                                                                            │
│ ~~~~~~~~~~~~~~~~ organic brush-wave SVG divider ~~~~~~~~~~~~~~~~~~~~~~~~~~ │
│ █ Deep Forest Green #0A3B2C ██████████████████████████████████████████████ │
│ █                                                                        █ │
│ █    [♡🤲] Quality          │   [🏠] Homemade        │   [☺] Hygienic    █ │
│ █          Ingredients      │        Taste           │       & Fresh     █ │
│ █                                                                        █ │
│ █ ────────────────────────────────────────────────────────────────────── █ │
│ █  Bougainvillea Cloud Kitchen · Jorhat Bypass to Dergaon · 9 AM–9 PM    █ │
│ █  WhatsApp: +91 6000828789  ·  Admin Login                              █ │
│ █ ████████████████████████████████████████████████████████████████████████ │
└────────────────────────────────────────────────────────────────────────────┘
```

- **Visual Signature:** Exact homage to the flyer's bottom strip — ragged brush-stroke edge transitioning parchment into `#0A3B2C`, three cream `#FBF5E6` trust pillars (`11.53:1` AAA) divided by delicate `1px` `rgba(251, 245, 230, 0.28)` vertical rules (`border-r`), plus subtle low-contrast `Admin Login` footer link pointing to `/admin/login` (keeping the storefront completely clean of admin clutter).
- **Spacing Clearance:** Extra bottom padding (`pb-24`) when floating cart bar is visible so footer links are never trapped underneath it.

---

## 6. Component Architecture & File Ownership Map (Handoff to Implementation)

Ready-to-build UI component list aligned with Doc 01's Next.js App Router tree:

| Component | Path | Responsibility |
|---|---|---|
| `<HeroSection />` | `src/components/hero/HeroSection.tsx` | SSR masthead, taglines, live IST status badge, CTAs |
| `<HeroVisualStage />` | `src/components/hero/HeroVisualStage.tsx` | Hardware/motion capability gate + dynamic R3F loader + `IntersectionObserver` |
| `<HeroScene3D />` | `src/components/hero/HeroScene3D.tsx` | Client-only R3F v9 canvas (thali/handi, instanced petals, steam, `<Lightformer>` rig) |
| `<HeroVisualFallback2D />` | `src/components/hero/HeroVisualFallback2D.tsx` | Crisp 2D CSS parallax & SVG bougainvillea fallback (zero WebGL needed) |
| `<InfoStrip />` | `src/components/storefront/InfoStrip.tsx` | Yellow/blush/yellow pills + magenta scooter free-delivery banner |
| `<BrushRibbon />` | `src/components/ui/BrushRibbon.tsx` | Organic SVG brush-stroke headers driven by `accent_theme` |
| `<DietaryBadge />` | `src/components/ui/DietaryBadge.tsx` | Accessible FSSAI Veg / Egg / Non-Veg SVG square indicators |
| `<BotanicalFlourishes />` | `src/components/ui/BotanicalFlourishes.tsx` | Inline SVGs: bougainvillea cluster, leaves, cardamom, chilli, toque, sunburst |
| `<StickyFilterBar />` | `src/components/menu/StickyFilterBar.tsx` | Scroll-spy category tabs + dietary pills + instant search |
| `<MenuSection />` | `src/components/menu/MenuSection.tsx` | Category wrapper with `<BrushRibbon />`, frame accent, and responsive grid |
| `<DishCard3D />` | `src/components/menu/DishCard3D.tsx` | GPU 3D tilt (desktop) / spring press (touch), floating circular plate, Half/Full toggle, Sold Out state |
| `<SundaySpecialBanner />` | `src/components/menu/SundaySpecialBanner.tsx` | Active purple sunburst showcase vs Mon–Sat locked countdown teaser |
| `<FloatingCartBar />` | `src/components/cart/FloatingCartBar.tsx` | Bottom safe-area pill with mini progress bar & bounce counter |
| `<CartDrawer />` | `src/components/cart/CartDrawer.tsx` | Frosted parchment slide-up sheet (mobile) / side drawer (desktop) |
| `<CheckoutModal />` | `src/components/checkout/CheckoutModal.tsx` | `zod`-validated WhatsApp order modal + copy-message fallback |
| `<TrustFooter />` | `src/components/layout/TrustFooter.tsx` | Pre-footer heritage band + brush-wave `#0A3B2C` 3-pillar footer |

---

## 7. Open Visual Sign-Off Items (Before Implementation Begins)

1. **Display Script Choice:** Confirm `Pacifico` (rounder, super legible at mobile sizes — default) vs `Shrikhand` (bolder, more vintage Indian poster charm).
2. **Egg Dietary Badge Style:** Confirm `'cloud_kitchen'` (amber circle-in-square for faster egg vs meat scanning — default) vs `'strict_fssai'` (red triangle-in-square + text label).
3. **Hero Centerpiece Mode:** Confirm v1 starts with procedural R3F brass thali + biryani handi (`0 KB` external `.glb` risk) before considering any future Draco+Meshopt `.glb` model or studio photography cutout.
4. **Menu Food Photography:** Real owner photos (compressed WebP ≤80 KB via Admin uploader) will progressively replace the branded circular placeholder illustrations — cards are designed to shine equally well in both states!
