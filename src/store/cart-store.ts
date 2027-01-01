'use client';

import { useEffect, useSyncExternalStore } from 'react';
import { create } from 'zustand';
import {
  createJSONStorage,
  persist,
  type StateStorage,
} from 'zustand/middleware';
import {
  MAX_CART_VALUE_INR,
  MAX_ITEM_VARIANT_QTY,
  MAX_TOTAL_ITEMS,
} from '@/lib/constants';
import { makeCartKey } from '@/lib/pricing';
import type {
  CartItem,
  CartItemKey,
  Category,
  MenuItem,
  VariantOption,
} from '@/types/database';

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
  reconciledAt: number;
}

export interface CartActionResult {
  ok: boolean;
  error?: string;
}

export interface CartState {
  items: Record<CartItemKey, CartItem>;
  lastOrderRef: string | null;
  lastReconciliation: ReconciliationReport | null;
  addItem: (
    item: MenuItem,
    variant: VariantOption,
    category: Pick<Category, 'id' | 'slug' | 'is_sunday_only'>,
    qty?: number
  ) => CartActionResult;
  incrementItem: (key: CartItemKey) => CartActionResult;
  decrementItem: (key: CartItemKey) => void;
  removeItem: (key: CartItemKey) => void;
  updateQuantity: (key: CartItemKey, quantity: number) => CartActionResult;
  clearCart: () => void;
  reconcileWithCatalog: (
    catalogItems: MenuItem[],
    categories: Category[],
    sundayUnlocked: boolean
  ) => ReconciliationReport;
  dismissReconciliation: () => void;
  setLastOrderRef: (ref: string | null) => void;
}

const safeStorage: StateStorage = {
  getItem: (name) => {
    if (typeof window === 'undefined') return null;
    try {
      return window.localStorage.getItem(name);
    } catch {
      return null;
    }
  },
  setItem: (name, value) => {
    if (typeof window === 'undefined') return;
    try {
      window.localStorage.setItem(name, value);
    } catch {
      // Ignore quota / private browsing storage restrictions
    }
  },
  removeItem: (name) => {
    if (typeof window === 'undefined') return;
    try {
      window.localStorage.removeItem(name);
    } catch {
      // noop
    }
  },
};

function computeTotals(items: Record<CartItemKey, CartItem>) {
  let totalUnits = 0;
  let totalValue = 0;
  for (const line of Object.values(items)) {
    totalUnits += line.quantity;
    totalValue += Math.round(line.unitPrice) * line.quantity;
  }
  return { totalUnits, totalValue };
}

function sanitizePersistedItems(raw: unknown): Record<CartItemKey, CartItem> {
  if (!raw || typeof raw !== 'object') return {};
  const result: Record<CartItemKey, CartItem> = {};
  for (const [key, value] of Object.entries(raw as Record<string, unknown>)) {
    if (!value || typeof value !== 'object') continue;
    const candidate = value as Partial<CartItem>;
    if (
      typeof candidate.itemId !== 'string' ||
      typeof candidate.variantLabel !== 'string' ||
      typeof candidate.name !== 'string' ||
      typeof candidate.unitPrice !== 'number' ||
      !Number.isFinite(candidate.unitPrice) ||
      candidate.unitPrice <= 0 ||
      typeof candidate.quantity !== 'number' ||
      !Number.isFinite(candidate.quantity) ||
      candidate.quantity < 1
    ) {
      continue;
    }
    const cleanKey = makeCartKey(candidate.itemId, candidate.variantLabel);
    if (cleanKey !== key && result[cleanKey]) continue;
    result[cleanKey] = {
      key: cleanKey,
      itemId: candidate.itemId,
      slug: typeof candidate.slug === 'string' ? candidate.slug : '',
      categoryId:
        typeof candidate.categoryId === 'string' ? candidate.categoryId : '',
      categorySlug:
        typeof candidate.categorySlug === 'string' ? candidate.categorySlug : '',
      isSundayOnly: Boolean(candidate.isSundayOnly),
      name: candidate.name,
      dietaryType:
        candidate.dietaryType === 'veg' ||
        candidate.dietaryType === 'egg' ||
        candidate.dietaryType === 'non_veg'
          ? candidate.dietaryType
          : 'non_veg',
      variantLabel: candidate.variantLabel.trim(),
      portionNote:
        typeof candidate.portionNote === 'string'
          ? candidate.portionNote
          : undefined,
      unitPrice: Math.round(candidate.unitPrice),
      quantity: Math.min(MAX_ITEM_VARIANT_QTY, Math.floor(candidate.quantity)),
      imageUrl:
        typeof candidate.imageUrl === 'string' ? candidate.imageUrl : null,
    };
  }
  return result;
}

export const useCartStore = create<CartState>()(
  persist(
    (set, get) => ({
      items: {},
      lastOrderRef: null,
      lastReconciliation: null,

      addItem: (item, variant, category, qty = 1) => {
        if (!item.is_available) {
          return { ok: false, error: `${item.name} is currently sold out.` };
        }
        const safePrice = Math.round(variant.price);
        if (!Number.isFinite(safePrice) || safePrice <= 0) {
          return { ok: false, error: 'Invalid item price.' };
        }
        const addQty = Math.max(1, Math.floor(qty));
        const key = makeCartKey(item.id, variant.label);
        const current = get().items;
        const existing = current[key];
        const nextLineQty = (existing?.quantity ?? 0) + addQty;

        if (nextLineQty > MAX_ITEM_VARIANT_QTY) {
          return {
            ok: false,
            error: `Maximum ${MAX_ITEM_VARIANT_QTY} plates per item. For bulk/party orders, message us directly on WhatsApp.`,
          };
        }

        const { totalUnits, totalValue } = computeTotals(current);
        if (totalUnits + addQty > MAX_TOTAL_ITEMS) {
          return {
            ok: false,
            error: `Maximum ${MAX_TOTAL_ITEMS} total items per order. Message us on WhatsApp for catering.`,
          };
        }
        if (totalValue + safePrice * addQty > MAX_CART_VALUE_INR) {
          return {
            ok: false,
            error: `Order limit of ₹${MAX_CART_VALUE_INR} reached. Contact us on WhatsApp for large orders.`,
          };
        }

        const nextLine: CartItem = {
          key,
          itemId: item.id,
          slug: item.slug,
          categoryId: category.id,
          categorySlug: category.slug,
          isSundayOnly: category.is_sunday_only,
          name: item.name,
          dietaryType: item.dietary_type,
          variantLabel: variant.label.trim(),
          portionNote: variant.portion_note,
          unitPrice: safePrice,
          quantity: nextLineQty,
          imageUrl: item.image_url,
        };

        set({
          items: {
            ...current,
            [key]: nextLine,
          },
        });
        return { ok: true };
      },

      incrementItem: (key) => {
        const current = get().items;
        const line = current[key];
        if (!line) return { ok: false, error: 'Item not found in bag.' };
        return get().updateQuantity(key, line.quantity + 1);
      },

      decrementItem: (key) => {
        const current = get().items;
        const line = current[key];
        if (!line) return;
        if (line.quantity <= 1) {
          get().removeItem(key);
          return;
        }
        set({
          items: {
            ...current,
            [key]: { ...line, quantity: line.quantity - 1 },
          },
        });
      },

      removeItem: (key) => {
        const current = get().items;
        if (!(key in current)) return;
        const next = { ...current };
        delete next[key];
        set({ items: next });
      },

      updateQuantity: (key, quantity) => {
        const current = get().items;
        const line = current[key];
        if (!line) return { ok: false, error: 'Item not found in bag.' };

        const targetQty = Math.floor(quantity);
        if (targetQty <= 0) {
          get().removeItem(key);
          return { ok: true };
        }
        if (targetQty > MAX_ITEM_VARIANT_QTY) {
          return {
            ok: false,
            error: `Maximum ${MAX_ITEM_VARIANT_QTY} plates per item. For bulk/party orders, message us directly on WhatsApp.`,
          };
        }

        const delta = targetQty - line.quantity;
        if (delta > 0) {
          const { totalUnits, totalValue } = computeTotals(current);
          if (totalUnits + delta > MAX_TOTAL_ITEMS) {
            return {
              ok: false,
              error: `Maximum ${MAX_TOTAL_ITEMS} total items per order. Message us on WhatsApp for catering.`,
            };
          }
          if (totalValue + delta * Math.round(line.unitPrice) > MAX_CART_VALUE_INR) {
            return {
              ok: false,
              error: `Order limit of ₹${MAX_CART_VALUE_INR} reached. Contact us on WhatsApp for large orders.`,
            };
          }
        }

        set({
          items: {
            ...current,
            [key]: { ...line, quantity: targetQty },
          },
        });
        return { ok: true };
      },

      clearCart: () => {
        set({ items: {}, lastReconciliation: null });
      },

      reconcileWithCatalog: (catalogItems, categories, sundayUnlocked) => {
        const current = get().items;
        const entries = Object.entries(current) as Array<[CartItemKey, CartItem]>;
        if (entries.length === 0) {
          const emptyReport: ReconciliationReport = {
            hasVisibleChanges: false,
            removedCount: 0,
            priceUpdatedCount: 0,
            changes: [],
            reconciledAt: Date.now(),
          };
          return emptyReport;
        }

        const categoryById = new Map(categories.map((c) => [c.id, c]));
        const itemById = new Map(catalogItems.map((i) => [i.id, i]));

        const nextItems: Record<CartItemKey, CartItem> = {};
        const changes: CartReconciliationChange[] = [];
        let removedCount = 0;
        let priceUpdatedCount = 0;
        let mutated = false;

        for (const [key, line] of entries) {
          const dbItem = itemById.get(line.itemId);
          if (!dbItem) {
            removedCount += 1;
            mutated = true;
            changes.push({
              key,
              itemName: line.name,
              variantLabel: line.variantLabel,
              reason: 'ITEM_REMOVED',
              action: 'REMOVED',
              message: `"${line.name} (${line.variantLabel})" was removed — no longer on the menu.`,
            });
            continue;
          }

          const dbCategory = categoryById.get(dbItem.category_id);
          if (!dbCategory || !dbCategory.is_active) {
            removedCount += 1;
            mutated = true;
            changes.push({
              key,
              itemName: dbItem.name,
              variantLabel: line.variantLabel,
              reason: 'CATEGORY_INACTIVE',
              action: 'REMOVED',
              message: `"${dbItem.name} (${line.variantLabel})" was removed — category unavailable.`,
            });
            continue;
          }

          if (dbCategory.is_sunday_only && !sundayUnlocked) {
            removedCount += 1;
            mutated = true;
            changes.push({
              key,
              itemName: dbItem.name,
              variantLabel: line.variantLabel,
              reason: 'SUNDAY_LOCKED',
              action: 'REMOVED',
              message: `"${dbItem.name} (${line.variantLabel})" is a Sunday Special and was removed.`,
            });
            continue;
          }

          if (!dbItem.is_available) {
            removedCount += 1;
            mutated = true;
            changes.push({
              key,
              itemName: dbItem.name,
              variantLabel: line.variantLabel,
              reason: 'SOLD_OUT',
              action: 'REMOVED',
              message: `"${dbItem.name} (${line.variantLabel})" just sold out and was removed.`,
            });
            continue;
          }

          const dbVariant = dbItem.variants.find(
            (v) => v.label.trim() === line.variantLabel.trim()
          );
          if (!dbVariant) {
            removedCount += 1;
            mutated = true;
            changes.push({
              key,
              itemName: dbItem.name,
              variantLabel: line.variantLabel,
              reason: 'VARIANT_REMOVED',
              action: 'REMOVED',
              message: `"${line.variantLabel}" option for "${dbItem.name}" changed — please re-add.`,
            });
            continue;
          }

          const newPrice = Math.round(dbVariant.price);
          const oldPrice = Math.round(line.unitPrice);
          const metadataChanged =
            line.name !== dbItem.name ||
            line.slug !== dbItem.slug ||
            line.imageUrl !== dbItem.image_url ||
            line.portionNote !== dbVariant.portion_note ||
            line.dietaryType !== dbItem.dietary_type ||
            line.categoryId !== dbCategory.id ||
            line.categorySlug !== dbCategory.slug ||
            line.isSundayOnly !== dbCategory.is_sunday_only;

          if (newPrice !== oldPrice) {
            priceUpdatedCount += 1;
            mutated = true;
            changes.push({
              key,
              itemName: dbItem.name,
              variantLabel: dbVariant.label,
              reason: 'PRICE_CHANGED',
              action: 'PRICE_UPDATED',
              oldPrice,
              newPrice,
              message: `Price for "${dbItem.name} (${dbVariant.label})" updated from ₹${oldPrice} to ₹${newPrice}.`,
            });
          } else if (metadataChanged) {
            mutated = true;
          }

          nextItems[key] = {
            ...line,
            slug: dbItem.slug,
            categoryId: dbCategory.id,
            categorySlug: dbCategory.slug,
            isSundayOnly: dbCategory.is_sunday_only,
            name: dbItem.name,
            dietaryType: dbItem.dietary_type,
            variantLabel: dbVariant.label.trim(),
            portionNote: dbVariant.portion_note,
            unitPrice: newPrice,
            imageUrl: dbItem.image_url,
          };
        }

        const report: ReconciliationReport = {
          hasVisibleChanges: removedCount > 0 || priceUpdatedCount > 0,
          removedCount,
          priceUpdatedCount,
          changes,
          reconciledAt: Date.now(),
        };

        if (mutated || report.hasVisibleChanges) {
          set({
            items: nextItems,
            lastReconciliation: report.hasVisibleChanges
              ? report
              : get().lastReconciliation,
          });
        }

        return report;
      },

      dismissReconciliation: () => {
        set({ lastReconciliation: null });
      },

      setLastOrderRef: (ref) => {
        set({ lastOrderRef: ref });
      },
    }),
    {
      name: 'bck-cart-v1',
      version: 1,
      skipHydration: true,
      storage: createJSONStorage(() => safeStorage),
      partialize: (state) => ({
        items: state.items,
        lastOrderRef: state.lastOrderRef,
      }),
      migrate: (persisted: unknown) => {
        if (!persisted || typeof persisted !== 'object') {
          return { items: {}, lastOrderRef: null };
        }
        const record = persisted as {
          items?: unknown;
          lastOrderRef?: unknown;
        };
        return {
          items: sanitizePersistedItems(record.items),
          lastOrderRef:
            typeof record.lastOrderRef === 'string'
              ? record.lastOrderRef
              : null,
        };
      },
    }
  )
);

/**
 * React 19 SSR-safe hydration hook for Zustand persist middleware.
 * Call in Client Components before displaying persisted cart counts/items.
 */
export function useHasHydrated(): boolean {
  const hydrated = useSyncExternalStore(
    (onStoreChange) => useCartStore.persist.onFinishHydration(onStoreChange),
    () => useCartStore.persist.hasHydrated(),
    () => false
  );

  useEffect(() => {
    if (!useCartStore.persist.hasHydrated()) {
      void useCartStore.persist.rehydrate();
    }
  }, []);

  return hydrated;
}
