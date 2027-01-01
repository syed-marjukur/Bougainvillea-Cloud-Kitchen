'use client';

import { Heart, SearchX } from 'lucide-react';
import { DishCard } from '@/components/storefront/DishCard';
import { SundaySpecialBanner } from '@/components/storefront/SundaySpecialBanner';
import {
  ChefToqueSVG,
  SpiceDividerSVG,
} from '@/components/ui/BotanicalFlourishes';
import { BrushRibbon } from '@/components/ui/BrushRibbon';
import { cn } from '@/lib/utils';
import type {
  CartItem,
  CartItemKey,
  Category,
  MenuItem,
  VariantOption,
} from '@/types/database';

interface MenuGridProps {
  categories: Category[];
  itemsByCategory: Map<string, MenuItem[]>;
  cartItems: Record<CartItemKey, CartItem>;
  sundayUnlocked: boolean;
  sundayOverrideActive: boolean;
  isSundayAfterHoursWarning: boolean;
  hasActiveFilters: boolean;
  totalMatchingItems: number;
  onResetFilters: () => void;
  onAdd: (item: MenuItem, variant: VariantOption, category: Category) => void;
  onIncrement: (key: CartItemKey) => void;
  onDecrement: (key: CartItemKey) => void;
}

export function MenuGrid({
  categories,
  itemsByCategory,
  cartItems,
  sundayUnlocked,
  sundayOverrideActive,
  isSundayAfterHoursWarning,
  hasActiveFilters,
  totalMatchingItems,
  onResetFilters,
  onAdd,
  onIncrement,
  onDecrement,
}: MenuGridProps) {
  if (totalMatchingItems === 0 && hasActiveFilters) {
    return (
      <section className="mx-auto max-w-2xl px-4 py-16 text-center sm:px-6">
        <div className="rounded-[24px] border border-border-warm bg-cream-card p-8 shadow-sm">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-parchment-warm text-forest">
            <SearchX className="h-7 w-7" aria-hidden="true" />
          </div>
          <h2 className="text-xl font-bold text-forest">No matching dishes found</h2>
          <p className="mt-2 text-sm text-ink-muted">
            Try clearing your search term or switching the dietary filter to see all
            freshly cooked items.
          </p>
          <button
            type="button"
            onClick={onResetFilters}
            className="mt-5 inline-flex min-h-[44px] cursor-pointer items-center justify-center rounded-full bg-magenta px-6 text-sm font-bold text-white shadow-sm transition-colors hover:bg-magenta-hover"
          >
            Reset Filters
          </button>
        </div>
      </section>
    );
  }

  return (
    <div className="mx-auto max-w-7xl space-y-12 px-4 pt-8 sm:space-y-14 sm:px-6 lg:space-y-16 lg:px-8">
      {categories.map((category) => {
        const items = itemsByCategory.get(category.id) ?? [];
        if (items.length === 0) return null;

        if (category.is_sunday_only) {
          return (
            <SundaySpecialBanner
              key={category.id}
              category={category}
              items={items}
              isUnlocked={sundayUnlocked}
              isOverrideActive={sundayOverrideActive}
              isSundayAfterHoursWarning={isSundayAfterHoursWarning}
              cartItems={cartItems}
              onAdd={onAdd}
              onIncrement={onIncrement}
              onDecrement={onDecrement}
            />
          );
        }

        const isThali = category.slug === 'thali';
        const isCurry = category.slug === 'curry';
        const isPulao = category.slug === 'pulao-fried-rice';

        const ribbonIcon = isThali ? (
          <Heart className="h-4 w-4 fill-white text-white" aria-hidden="true" />
        ) : isCurry ? (
          <ChefToqueSVG className="h-5 w-5 text-forest" />
        ) : undefined;

        return (
          <div key={category.id} className="space-y-10 sm:space-y-12">
            <section
              id={`cat-${category.slug}`}
              className={cn(
                'scroll-mt-36',
                isThali &&
                  'rounded-[28px] border-2 border-magenta-vivid/25 bg-gradient-to-br from-[#FFF3F7] via-cream-card to-[#FBF5E6] p-5 shadow-[0_10px_28px_-14px_rgba(222,31,123,0.18)] sm:p-7'
              )}
              aria-labelledby={`heading-${category.slug}`}
            >
              <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <BrushRibbon
                    theme={category.accent_theme}
                    title={category.name}
                    subtitle={category.description}
                    icon={ribbonIcon}
                  />
                  <h2 id={`heading-${category.slug}`} className="sr-only">
                    {category.name}
                  </h2>
                </div>

                {isThali && (
                  <span className="font-display inline-flex items-center gap-1.5 text-lg text-magenta-deep sm:text-xl">
                    Wholesome Meals
                    <Heart
                      className="h-4 w-4 fill-magenta text-magenta"
                      aria-hidden="true"
                    />
                  </span>
                )}
              </div>

              <div
                className={cn(
                  'grid grid-cols-1 gap-5 sm:gap-6',
                  isThali
                    ? 'md:grid-cols-2'
                    : 'sm:grid-cols-2 lg:grid-cols-3'
                )}
              >
                {items.map((item) => (
                  <DishCard
                    key={item.id}
                    item={item}
                    category={category}
                    cartItems={cartItems}
                    onAdd={onAdd}
                    onIncrement={onIncrement}
                    onDecrement={onDecrement}
                  />
                ))}
              </div>
            </section>

            {/* Flyer-inspired decorative divider after Pulao & Fried Rice */}
            {isPulao && (
              <div
                className="flex flex-col items-center justify-center py-2 text-center"
                aria-hidden="true"
              >
                <p className="font-display text-xl text-magenta-deep sm:text-2xl">
                  Rice • Spices • Happiness
                </p>
                <SpiceDividerSVG className="mt-1 h-8 w-64 text-leaf sm:w-80" />
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
