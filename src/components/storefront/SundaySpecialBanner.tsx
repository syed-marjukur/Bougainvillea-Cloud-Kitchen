'use client';

import { CalendarClock, Lock, Sparkles } from 'lucide-react';
import { DishCard } from '@/components/storefront/DishCard';
import { SunburstSVG } from '@/components/ui/BotanicalFlourishes';
import { BrushRibbon } from '@/components/ui/BrushRibbon';
import type {
  CartItem,
  CartItemKey,
  Category,
  MenuItem,
  VariantOption,
} from '@/types/database';

interface SundaySpecialBannerProps {
  category: Category;
  items: MenuItem[];
  isUnlocked: boolean;
  isOverrideActive: boolean;
  isSundayAfterHoursWarning: boolean;
  cartItems: Record<CartItemKey, CartItem>;
  onAdd: (item: MenuItem, variant: VariantOption, category: Category) => void;
  onIncrement: (key: CartItemKey) => void;
  onDecrement: (key: CartItemKey) => void;
}

export function SundaySpecialBanner({
  category,
  items,
  isUnlocked,
  isOverrideActive,
  isSundayAfterHoursWarning,
  cartItems,
  onAdd,
  onIncrement,
  onDecrement,
}: SundaySpecialBannerProps) {
  if (items.length === 0) return null;

  return (
    <section
      id={`cat-${category.slug}`}
      className="scroll-mt-36"
      aria-labelledby={`heading-${category.slug}`}
      data-testid="sunday-special-section"
      data-sunday-unlocked={String(isUnlocked)}
    >
      <div className="relative overflow-hidden rounded-[28px] border-2 border-purple/35 bg-gradient-to-br from-[#F7EEFD] via-[#FFFDF7] to-[#F3E8FA] p-5 shadow-[0_14px_38px_-14px_rgba(123,45,158,0.22)] sm:p-7 lg:p-9">
        {/* Decorative royal sunburst in corner */}
        <div className="pointer-events-none absolute -top-10 -right-10 opacity-15">
          <SunburstSVG className="h-48 w-48 text-purple sm:h-64 sm:w-64" />
        </div>

        <div className="relative z-10">
          {/* Header Row */}
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-1">
              <BrushRibbon
                theme={category.accent_theme}
                title={category.name}
                subtitle={category.description}
                icon={<SunburstSVG className="h-5 w-5 text-saffron" />}
              />
              <h2 id={`heading-${category.slug}`} className="sr-only">
                {category.name}
              </h2>
            </div>

            {/* Active / Locked Status Pill */}
            <div className="shrink-0">
              {isUnlocked ? (
                <div className="inline-flex items-center gap-2 rounded-full bg-purple px-4 py-2 text-xs font-bold text-white shadow-sm sm:text-sm">
                  <Sparkles className="h-4 w-4 text-saffron" aria-hidden="true" />
                  <span>
                    {isOverrideActive
                      ? 'Special Open Today!'
                      : 'Live Today · Order Now'}
                  </span>
                </div>
              ) : (
                <div className="inline-flex items-center gap-2 rounded-full border border-purple/30 bg-white/90 px-4 py-2 text-xs font-bold text-purple shadow-sm sm:text-sm">
                  <Lock className="h-4 w-4" aria-hidden="true" />
                  <span>Available Every Sunday • 9 AM – 9 PM IST</span>
                </div>
              )}
            </div>
          </div>

          {!isUnlocked && (
            <div className="mt-4 flex items-start gap-2.5 rounded-2xl border border-purple/20 bg-white/80 px-4 py-3 text-xs text-ink-muted sm:text-sm">
              <CalendarClock
                className="mt-0.5 h-4 w-4 shrink-0 text-purple"
                aria-hidden="true"
              />
              <p>
                {category.description ? (
                  <>
                    <strong className="text-purple">{category.name}:</strong>{' '}
                    {category.description}{' '}
                  </>
                ) : (
                  <>
                    <strong className="text-purple">{category.name}</strong> is
                    prepared fresh exclusively on Sundays.{' '}
                  </>
                )}
                Preview portions &amp; prices below — ordering unlocks every
                Sunday at <strong>9:00 AM IST</strong>.
              </p>
            </div>
          )}

          {isUnlocked && isSundayAfterHoursWarning && (
            <div className="mt-4 flex items-start gap-2.5 rounded-2xl border border-saffron-deep/40 bg-status-preorder-bg px-4 py-3 text-xs text-status-preorder-fg sm:text-sm">
              <CalendarClock
                className="mt-0.5 h-4 w-4 shrink-0"
                aria-hidden="true"
              />
              <p>
                Sunday service has ended for tonight. Biryani orders for Monday morning
                are paused until next Sunday 9:00 AM IST.
              </p>
            </div>
          )}

          {/* 2-Column Royal Showcase Grid */}
          <div className="mt-6 grid grid-cols-1 gap-5 md:grid-cols-2 lg:gap-6">
            {items.map((item) => (
              <DishCard
                key={item.id}
                item={item}
                category={category}
                cartItems={cartItems}
                locked={!isUnlocked || isSundayAfterHoursWarning}
                lockedReason={
                  isSundayAfterHoursWarning
                    ? 'Sunday service closed for tonight'
                    : 'Available every Sunday · 9 AM – 9 PM IST'
                }
                onAdd={onAdd}
                onIncrement={onIncrement}
                onDecrement={onDecrement}
              />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
