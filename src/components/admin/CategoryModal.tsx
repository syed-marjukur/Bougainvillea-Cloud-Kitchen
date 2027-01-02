'use client';

import { useState, type FormEvent } from 'react';
import { Check, Loader2 } from 'lucide-react';
import type { AccentTheme, Category } from '@/types/database';
import { upsertCategoryAction } from '@/lib/actions/categories';
import { BrushRibbon } from '@/components/ui/BrushRibbon';
import { CenterModal } from '@/components/ui/ModalDrawer';
import { useToast } from '@/components/ui/ToastProvider';
import { cn, slugify } from '@/lib/utils';

interface CategoryModalProps {
  open: boolean;
  category: Category | null;
  nextSortOrder: number;
  isMockMode: boolean;
  onClose: () => void;
  onSaved: (savedCategory: Category, isCreate: boolean) => void;
}

const THEME_OPTIONS: Array<{
  value: AccentTheme;
  label: string;
  swatchClass: string;
}> = [
  { value: 'saffron', label: 'Saffron', swatchClass: 'bg-[#F6D251] border-[#E5B62C]' },
  { value: 'magenta', label: 'Magenta', swatchClass: 'bg-[#DE1F7B] border-[#B81462]' },
  { value: 'forest', label: 'Forest Green', swatchClass: 'bg-[#0A3B2C] border-[#14533D]' },
  { value: 'purple', label: 'Royal Purple', swatchClass: 'bg-[#7B2D9E] border-[#5E1E7C]' },
];

export function CategoryModal({
  open,
  category,
  nextSortOrder,
  isMockMode,
  onClose,
  onSaved,
}: CategoryModalProps) {
  return (
    <CenterModal
      open={open}
      onClose={onClose}
      title={category ? 'Edit Category' : 'Add New Category'}
      subtitle={
        category
          ? `Editing "${category.name}"`
          : 'Create a custom section for your menu'
      }
      maxWidthClass="max-w-lg"
    >
      <CategoryForm
        key={category?.id ?? 'new-category'}
        category={category}
        nextSortOrder={nextSortOrder}
        isMockMode={isMockMode}
        onClose={onClose}
        onSaved={onSaved}
      />
    </CenterModal>
  );
}

interface CategoryFormProps {
  category: Category | null;
  nextSortOrder: number;
  isMockMode: boolean;
  onClose: () => void;
  onSaved: (savedCategory: Category, isCreate: boolean) => void;
}

function CategoryForm({
  category,
  nextSortOrder,
  isMockMode,
  onClose,
  onSaved,
}: CategoryFormProps) {
  const { showToast } = useToast();
  const isEditing = Boolean(category);

  const [name, setName] = useState(category?.name ?? '');
  const [slug, setSlug] = useState(category?.slug ?? '');
  const [slugTouched, setSlugTouched] = useState(Boolean(category));
  const [description, setDescription] = useState(category?.description ?? '');
  const [accentTheme, setAccentTheme] = useState<AccentTheme>(
    category?.accent_theme ?? 'saffron'
  );
  const [isActive, setIsActive] = useState(category?.is_active ?? true);
  const [isSundayOnly, setIsSundayOnly] = useState(
    category?.is_sunday_only ?? false
  );

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function handleNameChange(value: string) {
    setName(value);
    if (!isEditing && !slugTouched) {
      setSlug(slugify(value));
    }
    setError(null);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    if (isMockMode) {
      showToast(
        'Read-only demo mode. Connect Supabase to save categories.',
        'warning'
      );
      return;
    }

    const trimmedName = name.trim();
    const cleanedSlug = slugify(slug || trimmedName);
    if (trimmedName.length < 2) {
      setError('Please enter a category name (at least 2 characters).');
      return;
    }
    if (!cleanedSlug || !/^[a-z0-9-]+$/.test(cleanedSlug)) {
      setError('Slug must use lowercase letters, numbers, and hyphens.');
      return;
    }

    setSaving(true);
    try {
      const result = await upsertCategoryAction({
        id: category?.id,
        name: trimmedName,
        slug: cleanedSlug,
        description: description.trim() ? description.trim() : null,
        accent_theme: accentTheme,
        sort_order: category ? category.sort_order : nextSortOrder,
        is_sunday_only: isSundayOnly,
        is_active: isActive,
      });

      if (!result.ok || !result.data) {
        setError(result.error || 'Could not save category.');
        showToast(result.error || 'Could not save category.', 'error');
        return;
      }

      onSaved(result.data, !isEditing);
      showToast(
        isEditing
          ? `Updated "${result.data.name}".`
          : `Added "${result.data.name}" category!`,
        'success'
      );
      onClose();
    } catch {
      setError('Network error while saving category.');
      showToast('Network error while saving category.', 'error');
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4" noValidate>
      {error && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm font-medium text-red-800"
        >
          {error}
        </div>
      )}

      {/* Live BrushRibbon Preview */}
      <div className="rounded-2xl border border-[#E5DAC2] bg-[#FBF5E6] p-3.5">
        <p className="mb-2 text-[10px] font-bold tracking-wider text-[#4A554E] uppercase">
          Storefront Header Preview
        </p>
        <BrushRibbon
          theme={accentTheme}
          title={name.trim() || 'Category Name'}
          subtitle={description.trim() || null}
        />
      </div>

      {/* Name & Slug */}
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1">
          <label
            htmlFor="cat-name"
            className="text-sm font-semibold text-[#1E2622]"
          >
            Category Name *
          </label>
          <input
            id="cat-name"
            type="text"
            required
            maxLength={80}
            value={name}
            onChange={(e) => handleNameChange(e.target.value)}
            placeholder="e.g. Beverages"
            className="min-h-[44px] w-full rounded-xl border border-[#E5DAC2] bg-white px-3 text-sm text-[#1E2622] focus:border-[#0A3B2C] focus:outline-none focus:ring-2 focus:ring-[#0A3B2C]/20"
          />
        </div>

        <div className="space-y-1">
          <label
            htmlFor="cat-slug"
            className="text-sm font-semibold text-[#1E2622]"
          >
            URL Slug *
          </label>
          <input
            id="cat-slug"
            type="text"
            required
            value={slug}
            onChange={(e) => {
              setSlugTouched(true);
              setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ''));
            }}
            placeholder="beverages"
            className="min-h-[44px] w-full rounded-xl border border-[#E5DAC2] bg-white px-3 font-mono text-xs text-[#1E2622] focus:border-[#0A3B2C] focus:outline-none focus:ring-2 focus:ring-[#0A3B2C]/20"
          />
        </div>
      </div>

      {/* Description */}
      <div className="space-y-1">
        <label
          htmlFor="cat-description"
          className="text-sm font-semibold text-[#1E2622]"
        >
          Short Description{' '}
          <span className="font-normal text-[#4A554E]">(optional)</span>
        </label>
        <input
          id="cat-description"
          type="text"
          maxLength={200}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="e.g. Chilled drinks, lassi & masala chai"
          className="min-h-[44px] w-full rounded-xl border border-[#E5DAC2] bg-white px-3 text-sm text-[#1E2622] focus:border-[#0A3B2C] focus:outline-none focus:ring-2 focus:ring-[#0A3B2C]/20"
        />
      </div>

      {/* Ribbon Theme Swatches */}
      <div className="space-y-1.5">
        <span className="block text-sm font-semibold text-[#1E2622]">
          Ribbon Color Theme
        </span>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {THEME_OPTIONS.map((opt) => {
            const active = accentTheme === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => setAccentTheme(opt.value)}
                aria-pressed={active}
                className={cn(
                  'flex min-h-[44px] cursor-pointer items-center gap-2 rounded-xl border px-3 text-xs font-bold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0A3B2C]',
                  active
                    ? 'border-[#0A3B2C] bg-[#0A3B2C]/8 text-[#0A3B2C] ring-1 ring-[#0A3B2C]'
                    : 'border-[#E5DAC2] bg-white text-[#1E2622] hover:bg-[#F3E9D2]/50'
                )}
              >
                <span
                  aria-hidden="true"
                  className={cn(
                    'h-4 w-4 shrink-0 rounded-full border',
                    opt.swatchClass
                  )}
                />
                <span className="truncate">{opt.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Toggles */}
      <div className="space-y-2 pt-1">
        <button
          type="button"
          role="switch"
          aria-checked={isActive}
          onClick={() => setIsActive((prev) => !prev)}
          className={cn(
            'flex min-h-[52px] w-full cursor-pointer items-center justify-between gap-3 rounded-xl border px-3.5 py-2 text-left transition',
            isActive
              ? 'border-[#0A3B2C]/30 bg-[#0A3B2C]/5'
              : 'border-[#E5DAC2] bg-white'
          )}
        >
          <div>
            <p className="text-xs font-bold text-[#1E2622]">
              Visible on Storefront
            </p>
            <p className="text-[11px] text-[#4A554E]">
              Turn off to hide this category and its dishes temporarily
            </p>
          </div>
          <span
            aria-hidden="true"
            className={cn(
              'relative inline-flex h-6 w-11 shrink-0 rounded-full transition-colors',
              isActive ? 'bg-[#0A3B2C]' : 'bg-[#D6CCB4]'
            )}
          >
            <span
              className={cn(
                'mt-0.5 inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform',
                isActive ? 'translate-x-5.5' : 'translate-x-0.5'
              )}
            />
          </span>
        </button>

        <button
          type="button"
          role="switch"
          aria-checked={isSundayOnly}
          onClick={() => setIsSundayOnly((prev) => !prev)}
          className={cn(
            'flex min-h-[52px] w-full cursor-pointer items-center justify-between gap-3 rounded-xl border px-3.5 py-2 text-left transition',
            isSundayOnly
              ? 'border-[#7B2D9E]/40 bg-[#7B2D9E]/8'
              : 'border-[#E5DAC2] bg-white'
          )}
        >
          <div>
            <p className="text-xs font-bold text-[#1E2622]">
              Sunday Special Only
            </p>
            <p className="text-[11px] text-[#4A554E]">
              Locks ordering Mon–Sat (still unlockable via Sunday Override)
            </p>
          </div>
          <span
            aria-hidden="true"
            className={cn(
              'relative inline-flex h-6 w-11 shrink-0 rounded-full transition-colors',
              isSundayOnly ? 'bg-[#7B2D9E]' : 'bg-[#D6CCB4]'
            )}
          >
            <span
              className={cn(
                'mt-0.5 inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform',
                isSundayOnly ? 'translate-x-5.5' : 'translate-x-0.5'
              )}
            />
          </span>
        </button>
      </div>

      {/* Actions */}
      <div className="flex gap-2.5 pt-2">
        <button
          type="button"
          onClick={onClose}
          disabled={saving}
          className="min-h-[46px] flex-1 cursor-pointer rounded-xl border border-[#E5DAC2] bg-white px-4 text-sm font-bold text-[#1E2622] transition hover:bg-[#F3E9D2]"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={saving || isMockMode}
          className="inline-flex min-h-[46px] flex-1 cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#DE1F7B] px-4 text-sm font-bold text-white shadow-sm transition hover:bg-[#B81462] disabled:cursor-not-allowed disabled:opacity-50"
        >
          {saving ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              Saving...
            </>
          ) : (
            <>
              <Check className="h-4 w-4" aria-hidden="true" />
              {isEditing ? 'Save Changes' : 'Add Category'}
            </>
          )}
        </button>
      </div>
    </form>
  );
}
