'use client';

import { useEffect, useMemo, useState } from 'react';
import { MotionConfig } from 'framer-motion';
import { CartDrawer } from '@/components/storefront/CartDrawer';
import {
  CategoryStickyBar,
  type DietaryFilter,
} from '@/components/storefront/CategoryStickyBar';
import { CheckoutModal } from '@/components/storefront/CheckoutModal';
import { FloatingCartBar } from '@/components/storefront/FloatingCartBar';
import { Footer } from '@/components/storefront/Footer';
import { HeroSection } from '@/components/storefront/HeroSection';
import { MenuGrid } from '@/components/storefront/MenuGrid';
import { useToast } from '@/components/ui/ToastProvider';
import { calculatePricing } from '@/lib/pricing';
import {
  getISTParts,
  getKitchenStatus,
  isSundaySpecialUnlocked,
  type KitchenStatus,
} from '@/lib/time-ist';
import { useCartStore, useHasHydrated } from '@/store/cart-store';
import type {
  CartItemKey,
  Category,
  MenuItem,
  StorefrontData,
  VariantOption,
} from '@/types/database';

interface StorefrontShellProps {
  initialData: StorefrontData;
}

export function StorefrontShell({ initialData }: StorefrontShellProps) {
  const { categories, items, settings } = initialData;
  const { showToast } = useToast();
  const hasHydrated = useHasHydrated();

  const cartItemsMap = useCartStore((s) => s.items);
  const lastReconciliation = useCartStore((s) => s.lastReconciliation);
  const addItem = useCartStore((s) => s.addItem);
  const incrementItem = useCartStore((s) => s.incrementItem);
  const decrementItem = useCartStore((s) => s.decrementItem);
  const removeItem = useCartStore((s) => s.removeItem);
  const clearCart = useCartStore((s) => s.clearCart);
  const reconcileWithCatalog = useCartStore((s) => s.reconcileWithCatalog);
  const dismissReconciliation = useCartStore((s) => s.dismissReconciliation);
  const setLastOrderRef = useCartStore((s) => s.setLastOrderRef);

  const activeCategories = useMemo(
    () =>
      [...categories]
        .filter((c) => c.is_active)
        .sort((a, b) => a.sort_order - b.sort_order),
    [categories]
  );

  // Live IST state evaluated strictly post-mount to prevent React 19 hydration mismatches
  const [kitchenStatus, setKitchenStatus] = useState<KitchenStatus | null>(null);
  const [sundayUnlocked, setSundayUnlocked] = useState<boolean>(
    settings.force_show_sunday_special
  );
  const [isActualSunday, setIsActualSunday] = useState<boolean>(false);

  const [activeCategorySlug, setActiveCategorySlug] = useState<string>(
    activeCategories[0]?.slug ?? ''
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [dietaryFilter, setDietaryFilter] = useState<DietaryFilter>('all');
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);

  useEffect(() => {
    const syncClock = () => {
      const now = new Date();
      const parts = getISTParts(now);
      setKitchenStatus(getKitchenStatus(settings, now));
      setSundayUnlocked(isSundaySpecialUnlocked(settings, now));
      setIsActualSunday(parts.isSunday);
    };

    syncClock();
    const interval = window.setInterval(syncClock, 30_000);
    window.addEventListener('focus', syncClock);
    return () => {
      window.clearInterval(interval);
      window.removeEventListener('focus', syncClock);
    };
  }, [settings]);

  // Reconcile persisted cart whenever catalog/sunday state becomes available post-hydration
  useEffect(() => {
    if (!hasHydrated || kitchenStatus === null) return;
    const report = reconcileWithCatalog(items, categories, sundayUnlocked);
    if (report.hasVisibleChanges) {
      showToast(
        'Some items in your bag were updated based on the latest menu.',
        'warning'
      );
    }
  }, [
    hasHydrated,
    kitchenStatus,
    items,
    categories,
    sundayUnlocked,
    reconcileWithCatalog,
    showToast,
  ]);

  const cartItemsList = useMemo(
    () => (hasHydrated ? Object.values(cartItemsMap) : []),
    [hasHydrated, cartItemsMap]
  );

  const pricing = useMemo(
    () => calculatePricing(cartItemsList, settings),
    [cartItemsList, settings]
  );

  const safeCartMap = useMemo(
    () => (hasHydrated ? cartItemsMap : ({} as Record<CartItemKey, never>)),
    [hasHydrated, cartItemsMap]
  );

  // Filter items by search & dietary selection
  const { itemsByCategory, totalMatchingItems } = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const map = new Map<string, MenuItem[]>();
    let total = 0;

    for (const cat of activeCategories) {
      const catItems = items
        .filter((item) => {
          if (item.category_id !== cat.id) return false;
          if (dietaryFilter !== 'all' && item.dietary_type !== dietaryFilter) {
            return false;
          }
          if (q) {
            const haystack = `${item.name} ${item.description ?? ''} ${cat.name}`.toLowerCase();
            if (!haystack.includes(q)) return false;
          }
          return true;
        })
        .sort((a, b) => a.sort_order - b.sort_order);

      map.set(cat.id, catItems);
      total += catItems.length;
    }

    return { itemsByCategory: map, totalMatchingItems: total };
  }, [activeCategories, items, searchQuery, dietaryFilter]);

  const hasActiveFilters =
    searchQuery.trim().length > 0 || dietaryFilter !== 'all';

  const isSundayOverrideActive =
    settings.force_show_sunday_special && !isActualSunday;
  const isSundayAfterHoursWarning =
    Boolean(kitchenStatus) &&
    kitchenStatus?.state === 'CLOSED_AFTER_HOURS' &&
    isActualSunday &&
    !settings.force_show_sunday_special;

  function handleSelectCategory(slug: string) {
    setActiveCategorySlug(slug);
    if (typeof document !== 'undefined') {
      const el = document.getElementById(`cat-${slug}`);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }
  }

  function handleAdd(
    item: MenuItem,
    variant: VariantOption,
    category: Category
  ) {
    const result = addItem(item, variant, category, 1);
    if (!result.ok && result.error) {
      showToast(result.error, 'warning');
      return;
    }
    const label =
      item.variants.length > 1 ? ` (${variant.label})` : '';
    showToast(`Added ${item.name}${label} to bag`, 'success');
  }

  function handleIncrement(key: CartItemKey) {
    const result = incrementItem(key);
    if (!result.ok && result.error) {
      showToast(result.error, 'warning');
    }
  }

  function handleProceedToCheckout() {
    const report = reconcileWithCatalog(items, categories, sundayUnlocked);
    if (report.hasVisibleChanges) {
      showToast(
        'Please review the updated items and total before checkout.',
        'warning'
      );
      return;
    }
    setIsCartOpen(false);
    setIsCheckoutOpen(true);
  }

  function handleResetFilters() {
    setSearchQuery('');
    setDietaryFilter('all');
  }

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen w-full overflow-x-clip">
        <main>
          <HeroSection settings={settings} kitchenStatus={kitchenStatus} />

          <CategoryStickyBar
            categories={activeCategories}
            activeCategorySlug={activeCategorySlug}
            searchQuery={searchQuery}
            dietaryFilter={dietaryFilter}
            onSelectCategory={handleSelectCategory}
            onSearchChange={setSearchQuery}
            onDietaryChange={setDietaryFilter}
          />

          <MenuGrid
            categories={activeCategories}
            itemsByCategory={itemsByCategory}
            cartItems={safeCartMap}
            sundayUnlocked={sundayUnlocked}
            sundayOverrideActive={isSundayOverrideActive}
            isSundayAfterHoursWarning={isSundayAfterHoursWarning}
            hasActiveFilters={hasActiveFilters}
            totalMatchingItems={totalMatchingItems}
            onResetFilters={handleResetFilters}
            onAdd={handleAdd}
            onIncrement={handleIncrement}
            onDecrement={decrementItem}
          />
        </main>

        <Footer settings={settings} />

        <FloatingCartBar
          visible={hasHydrated && !isCartOpen && !isCheckoutOpen}
          pricing={pricing}
          onOpenCart={() => setIsCartOpen(true)}
        />

        <CartDrawer
          open={isCartOpen}
          items={cartItemsList}
          pricing={pricing}
          kitchenStatus={kitchenStatus}
          reconciliation={lastReconciliation}
          onClose={() => setIsCartOpen(false)}
          onIncrement={handleIncrement}
          onDecrement={decrementItem}
          onRemove={removeItem}
          onClearCart={clearCart}
          onDismissReconciliation={dismissReconciliation}
          onProceedToCheckout={handleProceedToCheckout}
        />

        <CheckoutModal
          open={isCheckoutOpen}
          items={cartItemsList}
          pricing={pricing}
          settings={settings}
          kitchenStatus={kitchenStatus}
          onClose={() => setIsCheckoutOpen(false)}
          onOrderCreated={(ref) => setLastOrderRef(ref)}
          onClearCartAfterOrder={clearCart}
        />
      </div>
    </MotionConfig>
  );
}
