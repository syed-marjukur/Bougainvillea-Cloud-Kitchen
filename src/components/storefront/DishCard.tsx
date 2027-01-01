'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Flame,
  Lock,
  Minus,
  Plus,
  ShoppingBag,
  Soup,
  Sparkles,
  Utensils,
} from 'lucide-react';
import { DietaryBadge } from '@/components/ui/DietaryBadge';
import { TiltCard } from '@/components/ui/TiltCard';
import { makeCartKey } from '@/lib/pricing';
import { cn, formatINR } from '@/lib/utils';
import type {
  AccentTheme,
  CartItem,
  CartItemKey,
  Category,
  MenuItem,
  VariantOption,
} from '@/types/database';

interface DishCardProps {
  item: MenuItem;
  category: Category;
  cartItems: Record<CartItemKey, CartItem>;
  locked?: boolean;
  lockedReason?: string;
  onAdd: (item: MenuItem, variant: VariantOption, category: Category) => void;
  onIncrement: (key: CartItemKey) => void;
  onDecrement: (key: CartItemKey) => void;
}

const PLATE_GRADIENTS: Record<AccentTheme, string> = {
  saffron:
    'from-[#FCE89A] via-[#F6D251] to-[#D68D12] ring-[#FFFDF7]',
  magenta:
    'from-[#FFD4E3] via-[#EE94AE] to-[#DE1F7B] ring-[#FFFDF7]',
  forest:
    'from-[#CFE8D5] via-[#2E7D32] to-[#0A3B2C] ring-[#FFFDF7]',
  purple:
    'from-[#EAD6F7] via-[#9333C0] to-[#5E1E7C] ring-[#FFFDF7]',
};

const ACTIVE_PILL_STYLES: Record<AccentTheme, string> = {
  saffron: 'bg-forest text-white',
  magenta: 'bg-magenta text-white',
  forest: 'bg-forest text-white',
  purple: 'bg-purple text-white',
};

const ADD_BTN_STYLES: Record<AccentTheme, string> = {
  saffron: 'bg-forest text-white hover:bg-forest-soft',
  magenta: 'bg-magenta text-white hover:bg-magenta-hover',
  forest: 'bg-forest text-white hover:bg-forest-soft',
  purple: 'bg-purple text-white hover:bg-purple-glow',
};

function getDishEmblem(categorySlug: string, itemSlug: string) {
  if (itemSlug.includes('biryani') || itemSlug.includes('pulao')) {
    return <Sparkles className="h-7 w-7 text-white drop-shadow" aria-hidden="true" />;
  }
  if (categorySlug === 'curry' || itemSlug.includes('curry') || itemSlug.includes('korma') || itemSlug.includes('bhuna')) {
    return <Flame className="h-7 w-7 text-white drop-shadow" aria-hidden="true" />;
  }
  if (categorySlug === 'thali') {
    return <Utensils className="h-7 w-7 text-white drop-shadow" aria-hidden="true" />;
  }
  if (itemSlug.includes('rice')) {
    return <Soup className="h-7 w-7 text-white drop-shadow" aria-hidden="true" />;
  }
  return <Utensils className="h-7 w-7 text-forest drop-shadow-sm" aria-hidden="true" />;
}

export function DishCard({
  item,
  category,
  cartItems,
  locked = false,
  lockedReason,
  onAdd,
  onIncrement,
  onDecrement,
}: DishCardProps) {
  const defaultIdx = Math.max(
    0,
    item.variants.findIndex((v) => v.is_default)
  );
  const [selectedIdx, setSelectedIdx] = useState(defaultIdx);
  const [imgFailed, setImgFailed] = useState(false);

  const safeIdx = selectedIdx < item.variants.length ? selectedIdx : 0;
  const activeVariant = item.variants[safeIdx] ?? item.variants[0];
  const hasMultipleVariants = item.variants.length > 1;
  const isSoldOut = !item.is_available;
  const isDisabled = isSoldOut || locked;

  const activeKey = activeVariant
    ? makeCartKey(item.id, activeVariant.label)
    : makeCartKey(item.id, 'Regular');
  const activeQty = cartItems[activeKey]?.quantity ?? 0;

  // Check if another variant of this dish is already in the cart
  const otherVariantInCart = item.variants.find(
    (v, i) => i !== safeIdx && (cartItems[makeCartKey(item.id, v.label)]?.quantity ?? 0) > 0
  );
  const otherVariantQty = otherVariantInCart
    ? cartItems[makeCartKey(item.id, otherVariantInCart.label)]?.quantity ?? 0
    : 0;

  const showImage = Boolean(item.image_url) && !imgFailed;
  const theme = category.accent_theme;

  return (
    <TiltCard
      disabled={isDisabled}
      maxTilt={4.5}
      className={cn(
        'group relative flex h-full flex-col rounded-[20px] border bg-cream-card p-4 shadow-[0_4px_16px_-4px_rgba(10,59,44,0.08)] transition-shadow duration-300 sm:p-5',
        item.is_featured && !isDisabled
          ? 'border-saffron-deep/65 ring-1 ring-saffron/30'
          : 'border-border-warm',
        !isDisabled &&
          'hover:shadow-[0_18px_34px_-10px_rgba(10,59,44,0.16),0_6px_14px_-4px_rgba(222,31,123,0.10)]',
        isDisabled && 'opacity-85'
      )}
    >
      <div
        data-testid={`dish-card-${item.slug}`}
        className="flex h-full flex-col justify-between gap-4"
      >
        {/* Top Row: Info + Overlapping Circular Dish Frame */}
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <div className="mb-1.5 flex flex-wrap items-center gap-2">
              <DietaryBadge type={item.dietary_type} size="md" />
              {item.is_featured && !isSoldOut && (
                <span className="inline-flex items-center gap-1 rounded-full bg-saffron/85 px-2 py-0.5 text-[10px] font-extrabold tracking-wide text-forest uppercase">
                  <Sparkles className="h-2.5 w-2.5" aria-hidden="true" />
                  Favorite
                </span>
              )}
              {isSoldOut && (
                <span className="rounded-full bg-status-closed-bg px-2 py-0.5 text-[10px] font-extrabold tracking-wide text-status-closed-fg uppercase">
                  Sold Out
                </span>
              )}
              {locked && !isSoldOut && (
                <span className="inline-flex items-center gap-1 rounded-full bg-purple-soft px-2 py-0.5 text-[10px] font-extrabold tracking-wide text-purple uppercase">
                  <Lock className="h-2.5 w-2.5" aria-hidden="true" />
                  Sunday Only
                </span>
              )}
            </div>

            <h3 className="text-base leading-snug font-bold text-forest sm:text-[17px]">
              {item.name}
            </h3>

            {item.description && (
              <p className="mt-1 line-clamp-2 text-[13px] leading-relaxed text-ink-muted sm:text-sm">
                {item.description}
              </p>
            )}

            {/* Portion Note */}
            {activeVariant?.portion_note && (
              <p className="mt-1.5 text-xs font-semibold text-ink-subtle">
                Portion: <span className="text-forest">{activeVariant.portion_note}</span>
              </p>
            )}
          </div>

          {/* Circular Plate Thumbnail */}
          <div
            className={cn(
              'relative -mt-1 -mr-1 h-[84px] w-[84px] shrink-0 overflow-hidden rounded-full bg-gradient-to-br ring-[3px] shadow-[0_10px_20px_-6px_rgba(10,59,44,0.28)] transition-transform duration-300 sm:h-[96px] sm:w-[96px]',
              PLATE_GRADIENTS[theme],
              !isDisabled && 'group-hover:-translate-y-1 group-hover:rotate-3 group-hover:scale-[1.03]'
            )}
          >
            {showImage ? (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img
                src={item.image_url ?? ''}
                alt={item.name}
                loading="lazy"
                decoding="async"
                onError={() => setImgFailed(true)}
                className="h-full w-full scale-[1.06] object-cover"
              />
            ) : (
              <div className="relative flex h-full w-full items-center justify-center">
                {/* Inner plate rim circle */}
                <span
                  aria-hidden="true"
                  className="absolute inset-2 rounded-full border border-dashed border-white/45"
                />
                {getDishEmblem(category.slug, item.slug)}
              </div>
            )}

            {isSoldOut && (
              <div className="absolute inset-0 flex items-center justify-center bg-ink/55 backdrop-blur-[1px]">
                <span className="rounded bg-white/95 px-1.5 py-0.5 text-[10px] font-extrabold text-status-closed-fg uppercase">
                  Out
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Bottom Controls: Variant Selector + Price + Add/Stepper */}
        <div className="space-y-2.5 border-t border-border-warm/70 pt-3">
          {hasMultipleVariants && (
            <div
              className="flex flex-wrap items-center justify-between gap-2"
              role="radiogroup"
              aria-label={`Choose portion for ${item.name}`}
            >
              <div className="inline-flex rounded-full border border-border-warm bg-parchment-warm p-0.5">
                {item.variants.map((variant, idx) => {
                  const selected = idx === safeIdx;
                  return (
                    <button
                      key={variant.label}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      onClick={() => setSelectedIdx(idx)}
                      data-testid={`variant-${item.slug}-${variant.label.toLowerCase()}`}
                      className={cn(
                        'relative min-h-[34px] cursor-pointer rounded-full px-3.5 py-1 text-xs font-bold transition-colors',
                        selected ? 'text-white' : 'text-ink-muted hover:text-forest'
                      )}
                    >
                      {selected && (
                        <motion.span
                          layoutId={`variant-pill-${item.id}`}
                          transition={{
                            type: 'spring',
                            stiffness: 420,
                            damping: 32,
                          }}
                          className={cn(
                            'absolute inset-0 rounded-full shadow-sm',
                            ACTIVE_PILL_STYLES[theme]
                          )}
                        />
                      )}
                      <span className="relative z-10">{variant.label}</span>
                    </button>
                  );
                })}
              </div>

              {otherVariantInCart && otherVariantQty > 0 && (
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-magenta-deep">
                  <ShoppingBag className="h-3 w-3" aria-hidden="true" />
                  {otherVariantQty} {otherVariantInCart.label} in bag
                </span>
              )}
            </div>
          )}

          {/* Price & CTA row */}
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-baseline gap-1.5">
              <AnimatePresence mode="popLayout" initial={false}>
                <motion.span
                  key={activeVariant?.label ?? 'default'}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.16 }}
                  className="tabular-price text-xl font-extrabold text-ink"
                >
                  {formatINR(activeVariant?.price ?? 0)}
                </motion.span>
              </AnimatePresence>
              {!hasMultipleVariants && activeVariant && activeVariant.label !== 'Regular' && (
                <span className="text-xs font-medium text-ink-subtle">
                  / {activeVariant.label}
                </span>
              )}
            </div>

            {isSoldOut ? (
              <button
                type="button"
                disabled
                className="inline-flex min-h-[42px] cursor-not-allowed items-center justify-center rounded-full border border-border-strong bg-parchment-warm px-4 text-xs font-bold text-ink-subtle"
              >
                Sold Out
              </button>
            ) : locked ? (
              <span
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-purple/30 bg-purple-soft px-3.5 text-xs font-bold text-purple"
                title={lockedReason ?? 'Available every Sunday'}
              >
                <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                Sunday Only
              </span>
            ) : activeQty > 0 ? (
              <div className="inline-flex min-h-[42px] items-center overflow-hidden rounded-full bg-forest text-white shadow-sm">
                <button
                  type="button"
                  onClick={() => onDecrement(activeKey)}
                  data-testid={`dec-${item.slug}`}
                  aria-label={`Remove one ${item.name} (${activeVariant?.label})`}
                  className="flex h-[42px] w-10 cursor-pointer items-center justify-center transition-colors hover:bg-forest-soft"
                >
                  <Minus className="h-4 w-4" />
                </button>
                <span
                  data-testid={`qty-${item.slug}`}
                  className="tabular-price min-w-[26px] text-center text-sm font-extrabold"
                >
                  {activeQty}
                </span>
                <button
                  type="button"
                  onClick={() => onIncrement(activeKey)}
                  data-testid={`inc-${item.slug}`}
                  aria-label={`Add one more ${item.name} (${activeVariant?.label})`}
                  className="flex h-[42px] w-10 cursor-pointer items-center justify-center transition-colors hover:bg-forest-soft"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>
            ) : (
              <motion.button
                type="button"
                whileTap={{ scale: 0.94 }}
                onClick={() => activeVariant && onAdd(item, activeVariant, category)}
                data-testid={`add-${item.slug}`}
                className={cn(
                  'inline-flex min-h-[42px] cursor-pointer items-center justify-center gap-1.5 rounded-full px-5 text-sm font-bold shadow-sm transition-colors',
                  ADD_BTN_STYLES[theme]
                )}
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                <span>Add</span>
              </motion.button>
            )}
          </div>
        </div>
      </div>
    </TiltCard>
  );
}
