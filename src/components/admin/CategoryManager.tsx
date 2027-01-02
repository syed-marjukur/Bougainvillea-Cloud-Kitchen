'use client';

import { useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Eye,
  EyeOff,
  Loader2,
  Pencil,
  Plus,
  Sparkles,
  Trash2,
} from 'lucide-react';
import type { AccentTheme, Category, MenuItem } from '@/types/database';
import {
  deleteCategoryAction,
  reorderCategoriesAction,
  toggleCategoryActiveAction,
} from '@/lib/actions/categories';
import { CenterModal } from '@/components/ui/ModalDrawer';
import { useToast } from '@/components/ui/ToastProvider';
import { CategoryModal } from './CategoryModal';
import { cn } from '@/lib/utils';

interface CategoryManagerProps {
  categories: Category[];
  items: MenuItem[];
  isMockMode: boolean;
  onCategoriesChange: (nextCategories: Category[]) => void;
  onCategoryDeleted: (deletedId: string, movedToId?: string) => void;
}

const ACCENT_STRIPE: Record<AccentTheme, string> = {
  saffron: 'bg-[#F6D251]',
  magenta: 'bg-[#DE1F7B]',
  forest: 'bg-[#0A3B2C]',
  purple: 'bg-[#7B2D9E]',
};

const ACCENT_LABEL: Record<AccentTheme, string> = {
  saffron: 'Saffron',
  magenta: 'Magenta',
  forest: 'Forest',
  purple: 'Purple',
};

export function CategoryManager({
  categories,
  items,
  isMockMode,
  onCategoriesChange,
  onCategoryDeleted,
}: CategoryManagerProps) {
  const { showToast } = useToast();

  const [modalOpen, setModalOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);

  const [deletingCategory, setDeletingCategory] = useState<Category | null>(
    null
  );
  const [moveTargetId, setMoveTargetId] = useState<string>('');
  const [isDeleting, setIsDeleting] = useState(false);

  const [reordering, setReordering] = useState(false);
  const [togglingId, setTogglingId] = useState<string | null>(null);

  const sortedCategories = useMemo(
    () =>
      [...categories].sort(
        (a, b) => a.sort_order - b.sort_order || a.name.localeCompare(b.name)
      ),
    [categories]
  );

  const dishCountByCat = useMemo(() => {
    const map = new Map<string, number>();
    for (const item of items) {
      map.set(item.category_id, (map.get(item.category_id) ?? 0) + 1);
    }
    return map;
  }, [items]);

  const stats = useMemo(() => {
    const total = sortedCategories.length;
    const visible = sortedCategories.filter((c) => c.is_active).length;
    return { total, visible, hidden: total - visible };
  }, [sortedCategories]);

  const nextSortOrder =
    sortedCategories.reduce(
      (max, cat) => Math.max(max, cat.sort_order),
      0
    ) + 1;

  function openAddModal() {
    setEditingCategory(null);
    setModalOpen(true);
  }

  function openEditModal(category: Category) {
    setEditingCategory(category);
    setModalOpen(true);
  }

  function openDeleteModal(category: Category) {
    const fallbackTarget = sortedCategories.find((c) => c.id !== category.id);
    setMoveTargetId(fallbackTarget?.id ?? '');
    setDeletingCategory(category);
  }

  function handleSaved(saved: Category, isCreate: boolean) {
    if (isCreate) {
      onCategoriesChange([...categories, saved]);
    } else {
      onCategoriesChange(
        categories.map((cat) => (cat.id === saved.id ? saved : cat))
      );
    }
  }

  async function handleToggleActive(category: Category) {
    if (isMockMode) {
      showToast(
        'Read-only demo mode. Connect Supabase to hide or show categories.',
        'warning'
      );
      return;
    }
    if (togglingId) return;

    const prev = categories;
    const nextActive = !category.is_active;
    onCategoriesChange(
      categories.map((c) =>
        c.id === category.id ? { ...c, is_active: nextActive } : c
      )
    );
    setTogglingId(category.id);

    try {
      const result = await toggleCategoryActiveAction(category.id, nextActive);
      if (!result.ok) {
        onCategoriesChange(prev);
        showToast(result.error || 'Could not update visibility.', 'error');
        return;
      }
      if (result.data) {
        onCategoriesChange(
          categories.map((c) =>
            c.id === category.id ? (result.data as Category) : c
          )
        );
      }
      showToast(
        nextActive
          ? `"${category.name}" is now visible on the storefront.`
          : `"${category.name}" is now hidden from customers.`,
        'success'
      );
    } catch {
      onCategoriesChange(prev);
      showToast('Network error while updating visibility.', 'error');
    } finally {
      setTogglingId(null);
    }
  }

  async function handleMove(index: number, direction: -1 | 1) {
    if (isMockMode) {
      showToast(
        'Read-only demo mode. Connect Supabase to reorder categories.',
        'warning'
      );
      return;
    }
    const targetIndex = index + direction;
    if (
      reordering ||
      targetIndex < 0 ||
      targetIndex >= sortedCategories.length
    ) {
      return;
    }

    const prev = categories;
    const nextOrder = [...sortedCategories];
    const [moved] = nextOrder.splice(index, 1);
    nextOrder.splice(targetIndex, 0, moved);

    const normalized = nextOrder.map((cat, idx) => ({
      ...cat,
      sort_order: idx + 1,
    }));

    onCategoriesChange(normalized);
    setReordering(true);

    try {
      const result = await reorderCategoriesAction(
        normalized.map((cat) => cat.id)
      );
      if (!result.ok) {
        onCategoriesChange(prev);
        showToast(result.error || 'Could not reorder categories.', 'error');
        return;
      }
      showToast('Category order updated.', 'success');
    } catch {
      onCategoriesChange(prev);
      showToast('Network error while reordering categories.', 'error');
    } finally {
      setReordering(false);
    }
  }

  async function handleHideInstead() {
    if (!deletingCategory) return;
    const target = deletingCategory;
    setDeletingCategory(null);
    if (target.is_active) {
      await handleToggleActive(target);
    }
  }

  async function confirmDelete() {
    if (!deletingCategory || isDeleting) return;
    if (isMockMode) {
      showToast(
        'Read-only demo mode. Connect Supabase to delete categories.',
        'warning'
      );
      setDeletingCategory(null);
      return;
    }

    const target = deletingCategory;
    const count = dishCountByCat.get(target.id) ?? 0;

    if (count > 0 && !moveTargetId) {
      showToast('Please select a destination category for existing dishes.', 'warning');
      return;
    }

    setIsDeleting(true);
    try {
      const result = await deleteCategoryAction(
        target.id,
        count > 0 ? moveTargetId : undefined
      );
      if (!result.ok) {
        showToast(result.error || 'Could not delete category.', 'error');
        return;
      }

      onCategoryDeleted(target.id, count > 0 ? moveTargetId : undefined);
      showToast(
        count > 0
          ? `Moved ${count} ${count === 1 ? 'dish' : 'dishes'} and deleted "${target.name}".`
          : `Deleted "${target.name}".`,
        'success'
      );
      setDeletingCategory(null);
    } catch {
      showToast('Network error while deleting category.', 'error');
    } finally {
      setIsDeleting(false);
    }
  }

  const deletingDishCount = deletingCategory
    ? (dishCountByCat.get(deletingCategory.id) ?? 0)
    : 0;
  const destinationOptions = deletingCategory
    ? sortedCategories.filter((c) => c.id !== deletingCategory.id)
    : [];

  return (
    <section className="space-y-4">
      {/* Stats Strip */}
      <div className="grid grid-cols-3 gap-2.5">
        <div className="flex min-h-[64px] flex-col items-center justify-center rounded-2xl border border-[#E5DAC2] bg-[#FFFDF7] p-3 text-center">
          <p className="tabular-nums text-xl font-extrabold text-[#0A3B2C]">
            {stats.total}
          </p>
          <p className="text-[11px] font-semibold text-[#4A554E]">Total</p>
        </div>

        <div className="flex min-h-[64px] flex-col items-center justify-center rounded-2xl border border-[#E5DAC2] bg-[#FFFDF7] p-3 text-center">
          <p className="tabular-nums text-xl font-extrabold text-emerald-700">
            {stats.visible}
          </p>
          <p className="text-[11px] font-semibold text-[#4A554E]">Visible</p>
        </div>

        <div className="flex min-h-[64px] flex-col items-center justify-center rounded-2xl border border-[#E5DAC2] bg-[#FFFDF7] p-3 text-center">
          <p className="tabular-nums text-xl font-extrabold text-amber-800">
            {stats.hidden}
          </p>
          <p className="text-[11px] font-semibold text-amber-900">Hidden</p>
        </div>
      </div>

      {/* Header + Add Category CTA */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="min-w-0 flex-1">
          <h2 className="text-sm font-extrabold text-[#0A3B2C]">
            Menu Categories
          </h2>
          <p className="text-[11px] text-[#4A554E]">
            Reorder sections, change ribbon colors, or hide/remove categories
          </p>
        </div>

        <button
          type="button"
          onClick={openAddModal}
          data-testid="add-category-btn"
          className="inline-flex min-h-[44px] shrink-0 cursor-pointer items-center gap-1.5 rounded-xl bg-[#DE1F7B] px-3.5 text-xs font-bold text-white shadow-sm transition hover:bg-[#B81462] active:scale-[0.99] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0A3B2C] sm:px-4 sm:text-sm"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>Add Category</span>
        </button>
      </div>

      {/* Category Cards List */}
      <div className="space-y-3">
        {sortedCategories.map((cat, idx) => {
          const count = dishCountByCat.get(cat.id) ?? 0;
          const isFirst = idx === 0;
          const isLast = idx === sortedCategories.length - 1;
          const isToggling = togglingId === cat.id;

          return (
            <article
              key={cat.id}
              data-testid={`admin-category-card-${cat.slug}`}
              className={cn(
                'relative overflow-hidden rounded-2xl border bg-[#FFFDF7] shadow-[0_4px_14px_rgba(10,59,44,0.05)]',
                cat.is_active
                  ? 'border-[#E5DAC2]'
                  : 'border-amber-300/80 opacity-85'
              )}
            >
              {/* Left color theme bar */}
              <span
                aria-hidden="true"
                className={cn(
                  'absolute inset-y-0 left-0 w-1.5',
                  ACCENT_STRIPE[cat.accent_theme]
                )}
              />

              <div className="flex flex-col gap-3 p-3.5 pl-5 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-sm font-extrabold text-[#0A3B2C]">
                      {cat.name}
                    </h3>
                    <span className="rounded-full bg-[#F3E9D2] px-2 py-0.5 text-[10px] font-bold text-[#1E2622]">
                      {count} {count === 1 ? 'dish' : 'dishes'}
                    </span>
                    <span className="rounded-full border border-[#E5DAC2] px-2 py-0.5 text-[10px] font-semibold text-[#4A554E]">
                      {ACCENT_LABEL[cat.accent_theme]}
                    </span>
                    {cat.is_sunday_only && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#7B2D9E]/12 px-2 py-0.5 text-[10px] font-bold text-[#7B2D9E]">
                        <Sparkles className="h-2.5 w-2.5" aria-hidden="true" />
                        Sundays Only
                      </span>
                    )}
                    {!cat.is_active && (
                      <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-900">
                        Hidden
                      </span>
                    )}
                  </div>

                  <p className="truncate font-mono text-[11px] text-[#4A554E]">
                    /{cat.slug}
                    {cat.description ? ` · ${cat.description}` : ''}
                  </p>
                </div>

                {/* Controls (all >=44px tap targets) */}
                <div className="flex flex-wrap items-center gap-1 sm:gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleMove(idx, -1)}
                    disabled={isFirst || reordering}
                    aria-label={`Move ${cat.name} up`}
                    className="flex h-11 w-10 cursor-pointer items-center justify-center rounded-xl border border-[#E5DAC2] bg-white text-[#1E2622] transition hover:bg-[#F3E9D2] disabled:cursor-not-allowed disabled:opacity-40 sm:w-11"
                  >
                    <ArrowUp className="h-4 w-4" aria-hidden="true" />
                  </button>

                  <button
                    type="button"
                    onClick={() => handleMove(idx, 1)}
                    disabled={isLast || reordering}
                    aria-label={`Move ${cat.name} down`}
                    className="flex h-11 w-10 cursor-pointer items-center justify-center rounded-xl border border-[#E5DAC2] bg-white text-[#1E2622] transition hover:bg-[#F3E9D2] disabled:cursor-not-allowed disabled:opacity-40 sm:w-11"
                  >
                    <ArrowDown className="h-4 w-4" aria-hidden="true" />
                  </button>

                  <button
                    type="button"
                    onClick={() => handleToggleActive(cat)}
                    disabled={isToggling}
                    aria-label={
                      cat.is_active
                        ? `Hide ${cat.name} from storefront`
                        : `Show ${cat.name} on storefront`
                    }
                    className={cn(
                      'inline-flex h-11 cursor-pointer items-center gap-1 rounded-xl border px-2.5 text-xs font-bold transition sm:gap-1.5 sm:px-3',
                      cat.is_active
                        ? 'border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
                        : 'border-amber-300 bg-amber-50 text-amber-900 hover:bg-amber-100'
                    )}
                  >
                    {isToggling ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                    ) : cat.is_active ? (
                      <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                    ) : (
                      <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                    )}
                    <span>{cat.is_active ? 'Visible' : 'Hidden'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => openEditModal(cat)}
                    aria-label={`Edit ${cat.name}`}
                    className="flex h-11 w-10 cursor-pointer items-center justify-center rounded-xl border border-[#E5DAC2] bg-white text-[#0A3B2C] transition hover:bg-[#F3E9D2] sm:w-11"
                  >
                    <Pencil className="h-4 w-4" aria-hidden="true" />
                  </button>

                  <button
                    type="button"
                    onClick={() => openDeleteModal(cat)}
                    aria-label={`Delete ${cat.name}`}
                    className="flex h-11 w-10 cursor-pointer items-center justify-center rounded-xl border border-red-200 bg-red-50 text-red-700 transition hover:bg-red-100 sm:w-11"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </div>
            </article>
          );
        })}
      </div>

      {/* Add / Edit Category Modal */}
      <CategoryModal
        open={modalOpen}
        category={editingCategory}
        nextSortOrder={nextSortOrder}
        isMockMode={isMockMode}
        onClose={() => setModalOpen(false)}
        onSaved={handleSaved}
      />

      {/* Safe Delete Category Modal */}
      <CenterModal
        open={Boolean(deletingCategory)}
        onClose={() => setDeletingCategory(null)}
        title="Delete Category?"
        subtitle={deletingCategory?.name}
        maxWidthClass="max-w-md"
      >
        {deletingCategory && (
          <div className="space-y-4">
            {deletingDishCount > 0 ? (
              <>
                <p className="text-sm text-[#1E2622]">
                  <strong>{deletingCategory.name}</strong> currently holds{' '}
                  <strong>
                    {deletingDishCount}{' '}
                    {deletingDishCount === 1 ? 'dish' : 'dishes'}
                  </strong>
                  . To keep your menu safe, move those dishes to another
                  category first — or hide this category instead.
                </p>

                {destinationOptions.length > 0 ? (
                  <div className="space-y-1">
                    <label
                      htmlFor="move-dishes-target"
                      className="text-xs font-bold text-[#0A3B2C]"
                    >
                      Move {deletingDishCount}{' '}
                      {deletingDishCount === 1 ? 'dish' : 'dishes'} to:
                    </label>
                    <select
                      id="move-dishes-target"
                      value={moveTargetId}
                      onChange={(e) => setMoveTargetId(e.target.value)}
                      className="min-h-[44px] w-full rounded-xl border border-[#E5DAC2] bg-white px-3 text-sm font-medium text-[#1E2622] focus:border-[#0A3B2C] focus:outline-none focus:ring-2 focus:ring-[#0A3B2C]/20"
                    >
                      {destinationOptions.map((dest) => (
                        <option key={dest.id} value={dest.id}>
                          {dest.name}
                        </option>
                      ))}
                    </select>
                  </div>
                ) : (
                  <p className="rounded-xl bg-amber-50 p-3 text-xs font-medium text-amber-900">
                    Create another category first before deleting your last
                    category.
                  </p>
                )}

                <div className="flex flex-col gap-2 pt-1">
                  {deletingCategory.is_active && (
                    <button
                      type="button"
                      onClick={handleHideInstead}
                      className="inline-flex min-h-[44px] w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-amber-400 bg-amber-50 px-4 text-sm font-bold text-amber-950 transition hover:bg-amber-100"
                    >
                      <EyeOff className="h-4 w-4" aria-hidden="true" />
                      <span>Hide Category Instead</span>
                    </button>
                  )}

                  <div className="flex gap-2.5">
                    <button
                      type="button"
                      onClick={() => setDeletingCategory(null)}
                      disabled={isDeleting}
                      className="min-h-[44px] flex-1 cursor-pointer rounded-xl border border-[#E5DAC2] bg-white px-4 text-sm font-bold text-[#1E2622] hover:bg-[#F3E9D2]"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={confirmDelete}
                      disabled={
                        isDeleting ||
                        isMockMode ||
                        destinationOptions.length === 0
                      }
                      className="inline-flex min-h-[44px] flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-red-600 px-4 text-sm font-bold text-white hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {isDeleting ? (
                        <>
                          <Loader2
                            className="h-4 w-4 animate-spin"
                            aria-hidden="true"
                          />
                          Moving...
                        </>
                      ) : (
                        'Move & Delete'
                      )}
                    </button>
                  </div>
                </div>
              </>
            ) : (
              <>
                <p className="text-sm text-[#1E2622]">
                  <strong>{deletingCategory.name}</strong> has 0 dishes and will
                  be permanently removed from your menu.
                </p>
                <div className="flex gap-2.5">
                  <button
                    type="button"
                    onClick={() => setDeletingCategory(null)}
                    disabled={isDeleting}
                    className="min-h-[44px] flex-1 cursor-pointer rounded-xl border border-[#E5DAC2] bg-white px-4 text-sm font-bold text-[#1E2622] hover:bg-[#F3E9D2]"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={confirmDelete}
                    disabled={isDeleting || isMockMode}
                    className="inline-flex min-h-[44px] flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-red-600 px-4 text-sm font-bold text-white hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {isDeleting ? (
                      <>
                        <Loader2
                          className="h-4 w-4 animate-spin"
                          aria-hidden="true"
                        />
                        Deleting...
                      </>
                    ) : (
                      'Delete Category'
                    )}
                  </button>
                </div>
              </>
            )}
          </div>
        )}
      </CenterModal>
    </section>
  );
}
