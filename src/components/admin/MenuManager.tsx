'use client';

import { useMemo, useState } from 'react';
import { Loader2, Plus, Search, X } from 'lucide-react';
import type { Category, MenuItem } from '@/types/database';
import { deleteMenuItemAction, deleteStorageImageAction } from '@/lib/actions/menu';
import { CenterModal } from '@/components/ui/ModalDrawer';
import { useToast } from '@/components/ui/ToastProvider';
import { MenuItemRow } from './MenuItemRow';
import { MenuItemModal } from './MenuItemModal';
import { cn } from '@/lib/utils';

interface MenuManagerProps {
  categories: Category[];
  items: MenuItem[];
  isMockMode: boolean;
  onItemsChange: (nextItems: MenuItem[]) => void;
  onOpenCategories?: () => void;
}

export function MenuManager({
  categories,
  items,
  isMockMode,
  onItemsChange,
  onOpenCategories,
}: MenuManagerProps) {
  const { showToast } = useToast();

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>('all');
  const [soldOutOnly, setSoldOutOnly] = useState(false);

  const effectiveSelectedCategoryId =
    selectedCategoryId === 'all' ||
    categories.some((c) => c.id === selectedCategoryId)
      ? selectedCategoryId
      : 'all';

  const [modalOpen, setModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<MenuItem | null>(null);

  const [deletingItem, setDeletingItem] = useState<MenuItem | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const sortedCategories = useMemo(
    () => [...categories].sort((a, b) => a.sort_order - b.sort_order),
    [categories]
  );

  const categoryMap = useMemo(() => {
    const map = new Map<string, Category>();
    for (const cat of sortedCategories) {
      map.set(cat.id, cat);
    }
    return map;
  }, [sortedCategories]);

  const stats = useMemo(() => {
    const total = items.length;
    const available = items.filter((i) => i.is_available).length;
    const soldOut = total - available;
    return { total, available, soldOut };
  }, [items]);

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return [...items]
      .sort((a, b) => a.sort_order - b.sort_order || a.name.localeCompare(b.name))
      .filter((item) => {
        if (
          effectiveSelectedCategoryId !== 'all' &&
          item.category_id !== effectiveSelectedCategoryId
        ) {
          return false;
        }
        if (soldOutOnly && item.is_available) {
          return false;
        }
        if (!q) return true;
        return (
          item.name.toLowerCase().includes(q) ||
          item.slug.toLowerCase().includes(q) ||
          (item.description?.toLowerCase().includes(q) ?? false)
        );
      });
  }, [items, searchQuery, effectiveSelectedCategoryId, soldOutOnly]);

  function handleItemUpdated(updated: MenuItem) {
    onItemsChange(items.map((item) => (item.id === updated.id ? updated : item)));
  }

  function handleItemSaved(saved: MenuItem, isCreate: boolean) {
    if (isCreate) {
      onItemsChange([...items, saved]);
    } else {
      onItemsChange(items.map((item) => (item.id === saved.id ? saved : item)));
    }
  }

  function openAddModal() {
    setEditingItem(null);
    setModalOpen(true);
  }

  function openEditModal(item: MenuItem) {
    setEditingItem(item);
    setModalOpen(true);
  }

  async function confirmDelete() {
    if (!deletingItem || isDeleting) return;
    if (isMockMode) {
      showToast('Read-only demo mode. Connect Supabase to delete dishes.', 'warning');
      setDeletingItem(null);
      return;
    }

    setIsDeleting(true);
    const target = deletingItem;
    try {
      const result = await deleteMenuItemAction(target.id);
      if (!result.ok) {
        showToast(result.error || 'Could not delete dish.', 'error');
        return;
      }

      onItemsChange(items.filter((item) => item.id !== target.id));
      showToast(`Deleted "${target.name}".`, 'success');
      setDeletingItem(null);

      // Best-effort cleanup of old storage object
      if (target.image_url && target.image_url.includes('/menu-images/')) {
        void deleteStorageImageAction(target.image_url);
      }
    } catch {
      showToast('Network error while deleting dish.', 'error');
    } finally {
      setIsDeleting(false);
    }
  }

  return (
    <section className="space-y-4">
      {/* Stats Strip */}
      <div className="grid grid-cols-3 gap-2.5">
        <button
          type="button"
          onClick={() => setSoldOutOnly(false)}
          className={cn(
            'min-h-[64px] rounded-2xl border bg-[#FFFDF7] p-3 text-center transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0A3B2C]',
            !soldOutOnly ? 'border-[#0A3B2C]/35 shadow-sm' : 'border-[#E5DAC2]'
          )}
        >
          <p className="tabular-nums text-xl font-extrabold text-[#0A3B2C]">
            {stats.total}
          </p>
          <p className="text-[11px] font-semibold text-[#4A554E]">Total</p>
        </button>

        <div className="flex min-h-[64px] flex-col items-center justify-center rounded-2xl border border-[#E5DAC2] bg-[#FFFDF7] p-3 text-center">
          <p className="tabular-nums text-xl font-extrabold text-emerald-700">
            {stats.available}
          </p>
          <p className="text-[11px] font-semibold text-[#4A554E]">Available</p>
        </div>

        <button
          type="button"
          onClick={() => setSoldOutOnly((prev) => !prev)}
          aria-pressed={soldOutOnly}
          className={cn(
            'min-h-[64px] rounded-2xl border p-3 text-center transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0A3B2C]',
            soldOutOnly
              ? 'border-amber-500 bg-amber-100 shadow-sm'
              : 'border-[#E5DAC2] bg-[#FFFDF7] hover:bg-amber-50'
          )}
        >
          <p className="tabular-nums text-xl font-extrabold text-amber-800">
            {stats.soldOut}
          </p>
          <p className="text-[11px] font-semibold text-amber-900">Sold Out</p>
        </button>
      </div>

      {/* Search + Add Dish Row */}
      <div className="flex gap-2">
        <div className="relative flex-1">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#4A554E]"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search dishes..."
            aria-label="Search menu dishes"
            className="min-h-[44px] w-full rounded-xl border border-[#E5DAC2] bg-white pl-9 pr-10 text-sm text-[#1E2622] placeholder:text-[#4A554E]/70 focus:border-[#0A3B2C] focus:outline-none focus:ring-2 focus:ring-[#0A3B2C]/20"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="Clear search"
              className="absolute right-0.5 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-lg text-[#4A554E] hover:bg-[#F3E9D2]"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
        </div>

        <button
          type="button"
          onClick={openAddModal}
          className="inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-xl bg-[#DE1F7B] px-4 text-sm font-bold text-white shadow-sm transition hover:bg-[#B81462] active:scale-[0.99] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0A3B2C]"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>Add Dish</span>
        </button>
      </div>

      {/* Category Filter Chips */}
      <div
        role="tablist"
        aria-label="Filter dishes by category"
        className="-mx-3 flex gap-2 overflow-x-auto px-3 pb-1 sm:mx-0 sm:px-0"
      >
        <button
          type="button"
          role="tab"
          aria-selected={effectiveSelectedCategoryId === 'all'}
          onClick={() => setSelectedCategoryId('all')}
          className={cn(
            'min-h-[44px] shrink-0 rounded-full border px-4 text-xs font-bold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0A3B2C]',
            effectiveSelectedCategoryId === 'all'
              ? 'border-[#0A3B2C] bg-[#0A3B2C] text-white'
              : 'border-[#E5DAC2] bg-[#FFFDF7] text-[#1E2622] hover:bg-[#F3E9D2]'
          )}
        >
          All ({items.length})
        </button>

        {sortedCategories.map((cat) => {
          const count = items.filter((i) => i.category_id === cat.id).length;
          const active = effectiveSelectedCategoryId === cat.id;
          return (
            <button
              key={cat.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setSelectedCategoryId(cat.id)}
              className={cn(
                'min-h-[44px] shrink-0 rounded-full border px-4 text-xs font-bold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0A3B2C]',
                active
                  ? cat.is_sunday_only
                    ? 'border-[#7B2D9E] bg-[#7B2D9E] text-white'
                    : 'border-[#0A3B2C] bg-[#0A3B2C] text-white'
                  : 'border-[#E5DAC2] bg-[#FFFDF7] text-[#1E2622] hover:bg-[#F3E9D2]'
              )}
            >
              {cat.name} ({count})
            </button>
          );
        })}

        {onOpenCategories && (
          <button
            type="button"
            onClick={onOpenCategories}
            className="min-h-[44px] shrink-0 cursor-pointer rounded-full border border-dashed border-[#0A3B2C]/40 bg-white/70 px-3.5 text-xs font-bold text-[#0A3B2C] transition hover:bg-[#F3E9D2]"
          >
            + Manage
          </button>
        )}
      </div>

      {/* Dish List */}
      {filteredItems.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#E5DAC2] bg-[#FFFDF7] px-4 py-10 text-center">
          <p className="text-sm font-bold text-[#1E2622]">No dishes match your filters</p>
          <p className="mt-1 text-xs text-[#4A554E]">
            Try clearing your search or switching categories.
          </p>
          <button
            type="button"
            onClick={() => {
              setSearchQuery('');
              setSelectedCategoryId('all');
              setSoldOutOnly(false);
            }}
            className="mt-4 inline-flex min-h-[44px] items-center rounded-xl border border-[#E5DAC2] bg-white px-4 text-xs font-bold text-[#0A3B2C] hover:bg-[#F3E9D2]"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredItems.map((item) => (
            <MenuItemRow
              key={item.id}
              item={item}
              category={categoryMap.get(item.category_id)}
              isMockMode={isMockMode}
              onItemUpdated={handleItemUpdated}
              onEdit={openEditModal}
              onDelete={(target) => setDeletingItem(target)}
            />
          ))}
        </div>
      )}

      {/* Add / Edit Modal */}
      <MenuItemModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        item={editingItem}
        categories={sortedCategories}
        defaultCategoryId={selectedCategoryId}
        isMockMode={isMockMode}
        onSaved={handleItemSaved}
      />

      {/* Delete Confirmation Modal */}
      <CenterModal
        open={Boolean(deletingItem)}
        onClose={() => {
          if (!isDeleting) setDeletingItem(null);
        }}
        title="Delete Dish?"
        subtitle="This removes the item from the live menu immediately"
        maxWidthClass="max-w-md"
      >
        <div className="space-y-4">
          <p className="text-sm leading-relaxed text-[#1E2622]">
            Are you sure you want to delete{' '}
            <strong className="font-bold text-[#0A3B2C]">
              &ldquo;{deletingItem?.name}&rdquo;
            </strong>
            ? Customers who currently have this dish in their cart will have it automatically
            removed before checkout.
          </p>

          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={() => setDeletingItem(null)}
              disabled={isDeleting}
              className="min-h-[44px] rounded-xl border border-[#E5DAC2] bg-white px-4 text-sm font-semibold text-[#4A554E] transition hover:bg-[#F3E9D2]"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={confirmDelete}
              disabled={isDeleting || isMockMode}
              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-red-600 px-5 text-sm font-bold text-white transition hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isDeleting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  Deleting...
                </>
              ) : (
                'Delete Dish'
              )}
            </button>
          </div>
        </div>
      </CenterModal>
    </section>
  );
}
