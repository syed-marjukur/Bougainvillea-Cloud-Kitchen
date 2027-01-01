'use client';

import { Search, X } from 'lucide-react';
import { DietaryBadge } from '@/components/ui/DietaryBadge';
import { cn } from '@/lib/utils';
import type { Category, DietaryType } from '@/types/database';

export type DietaryFilter = 'all' | DietaryType;

interface CategoryStickyBarProps {
  categories: Category[];
  activeCategorySlug: string;
  searchQuery: string;
  dietaryFilter: DietaryFilter;
  onSelectCategory: (slug: string) => void;
  onSearchChange: (query: string) => void;
  onDietaryChange: (filter: DietaryFilter) => void;
}

const DIETARY_OPTIONS: Array<{
  value: DietaryFilter;
  label: string;
  badge?: DietaryType;
}> = [
  { value: 'all', label: 'All' },
  { value: 'veg', label: 'Veg', badge: 'veg' },
  { value: 'egg', label: 'Egg', badge: 'egg' },
  { value: 'non_veg', label: 'Non-Veg', badge: 'non_veg' },
];

export function CategoryStickyBar({
  categories,
  activeCategorySlug,
  searchQuery,
  dietaryFilter,
  onSelectCategory,
  onSearchChange,
  onDietaryChange,
}: CategoryStickyBarProps) {
  return (
    <div
      id="menu-start"
      className="sticky top-0 z-30 border-y border-border-warm bg-parchment/92 shadow-[0_6px_20px_-10px_rgba(10,59,44,0.12)] backdrop-blur-md"
    >
      <div className="mx-auto max-w-7xl px-4 py-3 sm:px-6 lg:px-8">
        {/* Category jump pills */}
        <div
          className="-mx-1 flex items-center gap-2 overflow-x-auto px-1 pb-2.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          role="navigation"
          aria-label="Menu categories"
        >
          {categories.map((cat) => {
            const isActive = activeCategorySlug === cat.slug;
            const activeStyles =
              cat.accent_theme === 'saffron'
                ? 'bg-saffron text-forest border-saffron-deep'
                : cat.accent_theme === 'magenta'
                  ? 'bg-magenta text-white border-magenta'
                  : cat.accent_theme === 'purple'
                    ? 'bg-purple text-white border-purple'
                    : 'bg-forest text-white border-forest';

            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => onSelectCategory(cat.slug)}
                data-testid={`cat-pill-${cat.slug}`}
                className={cn(
                  'inline-flex min-h-[38px] shrink-0 cursor-pointer items-center gap-1.5 rounded-full border px-4 py-1.5 text-xs font-bold whitespace-nowrap transition-all sm:text-sm',
                  isActive
                    ? cn(activeStyles, 'shadow-sm')
                    : 'border-border-warm bg-cream-card text-ink hover:border-border-strong hover:bg-parchment-warm'
                )}
              >
                <span>{cat.name}</span>
                {cat.is_sunday_only && (
                  <span
                    className={cn(
                      'rounded-full px-1.5 py-0.5 text-[10px] font-extrabold uppercase',
                      isActive
                        ? 'bg-white/25 text-white'
                        : 'bg-purple-soft text-purple'
                    )}
                  >
                    Sun
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Search + Dietary filter row */}
        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative flex-1 sm:max-w-sm">
            <Search
              className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-ink-subtle"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search biryani, thali, roll, pulao..."
              aria-label="Search menu dishes"
              data-testid="menu-search-input"
              className="min-h-[42px] w-full rounded-full border border-border-warm bg-cream-card pr-9 pl-10 text-sm text-ink placeholder:text-ink-subtle focus:border-forest focus:outline-none focus-visible:ring-2 focus-visible:ring-forest/20"
            />
            {searchQuery.trim().length > 0 && (
              <button
                type="button"
                onClick={() => onSearchChange('')}
                aria-label="Clear search"
                className="absolute top-1/2 right-2.5 flex h-7 w-7 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full text-ink-subtle hover:bg-parchment-warm hover:text-ink"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          <div
            className="flex items-center gap-1.5 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
            role="group"
            aria-label="Filter by dietary preference"
          >
            {DIETARY_OPTIONS.map((opt) => {
              const selected = dietaryFilter === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => onDietaryChange(opt.value)}
                  data-testid={`filter-diet-${opt.value}`}
                  aria-pressed={selected}
                  className={cn(
                    'inline-flex min-h-[38px] shrink-0 cursor-pointer items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-bold whitespace-nowrap transition-colors',
                    selected
                      ? 'border-forest bg-forest text-white shadow-sm'
                      : 'border-border-warm bg-cream-card text-ink-muted hover:border-border-strong hover:text-ink'
                  )}
                >
                  {opt.badge && <DietaryBadge type={opt.badge} size="sm" />}
                  <span>{opt.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
