'use client';

import { useState, type FormEvent } from 'react';
import { Loader2, Plus, Trash2 } from 'lucide-react';
import type {
  Category,
  DietaryType,
  MenuItem,
  VariantOption,
} from '@/types/database';
import { upsertMenuItemAction } from '@/lib/actions/menu';
import { CenterModal } from '@/components/ui/ModalDrawer';
import { DietaryBadge } from '@/components/ui/DietaryBadge';
import { useToast } from '@/components/ui/ToastProvider';
import { ImageUploader } from './ImageUploader';
import { cn, slugify } from '@/lib/utils';

interface MenuItemModalProps {
  open: boolean;
  onClose: () => void;
  item: MenuItem | null;
  categories: Category[];
  defaultCategoryId?: string;
  isMockMode: boolean;
  onSaved: (savedItem: MenuItem, isCreate: boolean) => void;
}

interface VariantDraft {
  label: string;
  portion_note: string;
  price: string;
  is_default: boolean;
}

const DIETARY_OPTIONS: { value: DietaryType; label: string }[] = [
  { value: 'veg', label: 'Veg' },
  { value: 'egg', label: 'Egg' },
  { value: 'non_veg', label: 'Non-Veg' },
];

const MAX_VARIANTS = 6;

function toVariantDrafts(variants: VariantOption[]): VariantDraft[] {
  if (!variants.length) {
    return [{ label: 'Regular', portion_note: '', price: '', is_default: true }];
  }
  const hasDefault = variants.some((v) => v.is_default);
  return variants.map((v, idx) => ({
    label: v.label,
    portion_note: v.portion_note ?? '',
    price: v.price > 0 ? String(Math.round(v.price)) : '',
    is_default: hasDefault ? Boolean(v.is_default) : idx === 0,
  }));
}

export function MenuItemModal({
  open,
  onClose,
  item,
  categories,
  defaultCategoryId,
  isMockMode,
  onSaved,
}: MenuItemModalProps) {
  const isEditing = Boolean(item);
  const formKey = item ? `edit-${item.id}-${item.updated_at}` : `new-${defaultCategoryId ?? 'all'}`;

  return (
    <CenterModal
      open={open}
      onClose={onClose}
      title={isEditing ? 'Edit Dish' : 'Add New Dish'}
      subtitle={
        isEditing
          ? 'Update details, photo, or Half/Full variants'
          : 'Create a dish for Bougainvillea Cloud Kitchen'
      }
      maxWidthClass="max-w-xl"
    >
      {open && (
        <MenuItemForm
          key={formKey}
          item={item}
          categories={categories}
          defaultCategoryId={defaultCategoryId}
          isMockMode={isMockMode}
          onClose={onClose}
          onSaved={onSaved}
        />
      )}
    </CenterModal>
  );
}

interface MenuItemFormProps {
  item: MenuItem | null;
  categories: Category[];
  defaultCategoryId?: string;
  isMockMode: boolean;
  onClose: () => void;
  onSaved: (savedItem: MenuItem, isCreate: boolean) => void;
}

function MenuItemForm({
  item,
  categories,
  defaultCategoryId,
  isMockMode,
  onClose,
  onSaved,
}: MenuItemFormProps) {
  const { showToast } = useToast();
  const isEditing = Boolean(item);

  const initialCategoryId = item
    ? item.category_id
    : (defaultCategoryId && defaultCategoryId !== 'all' ? defaultCategoryId : '') ||
      categories[0]?.id ||
      '';

  const [name, setName] = useState(item?.name ?? '');
  const [slug, setSlug] = useState(item?.slug ?? '');
  const [slugTouched, setSlugTouched] = useState(Boolean(item));
  const [categoryId, setCategoryId] = useState(initialCategoryId);
  const [dietaryType, setDietaryType] = useState<DietaryType>(item?.dietary_type ?? 'non_veg');
  const [description, setDescription] = useState(item?.description ?? '');
  const [imageUrl, setImageUrl] = useState<string | null>(item?.image_url ?? null);
  const [isFeatured, setIsFeatured] = useState(item?.is_featured ?? false);
  const [isAvailable, setIsAvailable] = useState(item?.is_available ?? true);
  const [sortOrder, setSortOrder] = useState(item ? String(item.sort_order) : '10');
  const [variants, setVariants] = useState<VariantDraft[]>(() =>
    item
      ? toVariantDrafts(item.variants)
      : [{ label: 'Regular', portion_note: '', price: '', is_default: true }]
  );

  const [uploadingImage, setUploadingImage] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [variantError, setVariantError] = useState<string | null>(null);

  function handleNameChange(value: string) {
    setName(value);
    if (!isEditing && !slugTouched) {
      setSlug(slugify(value));
    }
    setFormError(null);
  }

  function applySinglePreset() {
    const firstPrice = variants[0]?.price ?? '';
    setVariants([
      { label: 'Regular', portion_note: '', price: firstPrice, is_default: true },
    ]);
    setVariantError(null);
  }

  function applyHalfFullPreset() {
    const existingHalf = variants.find((v) => v.label.toLowerCase() === 'half');
    const existingFull = variants.find((v) => v.label.toLowerCase() === 'full');
    const fallbackPrice = variants[0]?.price ?? '';
    setVariants([
      {
        label: 'Half',
        portion_note: existingHalf?.portion_note || '2 big pieces',
        price: existingHalf?.price || fallbackPrice,
        is_default: true,
      },
      {
        label: 'Full',
        portion_note: existingFull?.portion_note || '4 big pieces',
        price: existingFull?.price || '',
        is_default: false,
      },
    ]);
    setVariantError(null);
  }

  function updateVariant(index: number, patch: Partial<VariantDraft>) {
    setVariants((prev) => {
      const next = prev.map((row, idx) => {
        if (idx === index) {
          return { ...row, ...patch };
        }
        if (patch.is_default === true) {
          return { ...row, is_default: false };
        }
        return row;
      });
      return next;
    });

    if (patch.label !== undefined && patch.label.includes('::')) {
      setVariantError('Variant label cannot contain "::".');
    } else {
      setVariantError(null);
    }
  }

  function addVariantRow() {
    if (variants.length >= MAX_VARIANTS) return;
    setVariants((prev) => [
      ...prev,
      { label: '', portion_note: '', price: '', is_default: prev.length === 0 },
    ]);
    setVariantError(null);
  }

  function removeVariantRow(index: number) {
    if (variants.length <= 1) return;
    setVariants((prev) => {
      const next = prev.filter((_, idx) => idx !== index);
      if (!next.some((v) => v.is_default) && next[0]) {
        next[0] = { ...next[0], is_default: true };
      }
      return next;
    });
    setVariantError(null);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);
    setVariantError(null);

    if (isMockMode) {
      showToast('Read-only demo mode. Connect Supabase to save dishes.', 'warning');
      return;
    }

    const trimmedName = name.trim();
    const cleanedSlug = slugify(slug || trimmedName);
    if (trimmedName.length < 2) {
      setFormError('Please enter a dish name (at least 2 characters).');
      return;
    }
    if (!cleanedSlug || !/^[a-z0-9-]+$/.test(cleanedSlug)) {
      setFormError('Slug must contain only lowercase letters, numbers, and hyphens.');
      return;
    }
    if (!categoryId) {
      setFormError('Please select a category.');
      return;
    }

    if (variants.length === 0) {
      setVariantError('Add at least one price variant.');
      return;
    }

    const seenLabels = new Set<string>();
    const normalizedVariants: VariantOption[] = [];

    for (let i = 0; i < variants.length; i += 1) {
      const row = variants[i];
      const label = row.label.trim();
      if (!label) {
        setVariantError(`Variant #${i + 1} needs a label (e.g. Regular, Half, Full).`);
        return;
      }
      if (label.includes('::')) {
        setVariantError(`Variant label "${label}" cannot contain "::".`);
        return;
      }
      const lower = label.toLowerCase();
      if (seenLabels.has(lower)) {
        setVariantError(`Duplicate variant label "${label}". Labels must be unique.`);
        return;
      }
      seenLabels.add(lower);

      const priceNum = Number(row.price.trim());
      if (!row.price.trim() || !Number.isInteger(priceNum) || priceNum < 1 || priceNum > 50000) {
        setVariantError(`Enter a valid whole rupee price (₹1–₹50,000) for "${label}".`);
        return;
      }

      const portion = row.portion_note.trim();
      normalizedVariants.push({
        label,
        ...(portion ? { portion_note: portion } : {}),
        price: priceNum,
        is_default: row.is_default,
      });
    }

    if (!normalizedVariants.some((v) => v.is_default)) {
      normalizedVariants[0].is_default = true;
    }

    const sortNum = Number.parseInt(sortOrder, 10);
    const safeSortOrder = Number.isFinite(sortNum) ? Math.max(0, sortNum) : 0;

    setSaving(true);
    try {
      const result = await upsertMenuItemAction({
        ...(item ? { id: item.id } : {}),
        category_id: categoryId,
        slug: cleanedSlug,
        name: trimmedName,
        description: description.trim() ? description.trim() : null,
        dietary_type: dietaryType,
        variants: normalizedVariants,
        image_url: imageUrl,
        is_available: isAvailable,
        is_featured: isFeatured,
        sort_order: safeSortOrder,
      });

      if (!result.ok || !result.data) {
        setFormError(result.error || 'Could not save dish. Please check all fields.');
        showToast(result.error || 'Could not save dish.', 'error');
        return;
      }

      onSaved(result.data, !isEditing);
      showToast(
        isEditing ? `Updated "${result.data.name}".` : `Added "${result.data.name}" to the menu.`,
        'success'
      );
      onClose();
    } catch {
      setFormError('Network error while saving dish. Please try again.');
      showToast('Network error while saving dish.', 'error');
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        {formError && (
          <div
            role="alert"
            className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm font-medium text-red-800"
          >
            {formError}
          </div>
        )}

        {/* Name & Slug */}
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-1">
            <label htmlFor="dish-name" className="text-sm font-semibold text-[#1E2622]">
              Dish Name *
            </label>
            <input
              id="dish-name"
              type="text"
              required
              maxLength={80}
              value={name}
              onChange={(e) => handleNameChange(e.target.value)}
              placeholder="e.g. Kabsa Pulao (Chicken)"
              className="min-h-[44px] w-full rounded-xl border border-[#E5DAC2] bg-white px-3 text-sm text-[#1E2622] focus:border-[#0A3B2C] focus:outline-none focus:ring-2 focus:ring-[#0A3B2C]/20"
            />
          </div>

          <div className="space-y-1">
            <label htmlFor="dish-slug" className="text-sm font-semibold text-[#1E2622]">
              URL Slug *
            </label>
            <input
              id="dish-slug"
              type="text"
              required
              value={slug}
              onChange={(e) => {
                setSlugTouched(true);
                setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ''));
              }}
              placeholder="kabsa-pulao-chicken"
              className="min-h-[44px] w-full rounded-xl border border-[#E5DAC2] bg-white px-3 font-mono text-xs text-[#1E2622] focus:border-[#0A3B2C] focus:outline-none focus:ring-2 focus:ring-[#0A3B2C]/20"
            />
          </div>
        </div>

        {/* Category & Sort Order */}
        <div className="grid gap-3 sm:grid-cols-3">
          <div className="space-y-1 sm:col-span-2">
            <label htmlFor="dish-category" className="text-sm font-semibold text-[#1E2622]">
              Category *
            </label>
            <select
              id="dish-category"
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
              className="min-h-[44px] w-full rounded-xl border border-[#E5DAC2] bg-white px-3 text-sm font-medium text-[#1E2622] focus:border-[#0A3B2C] focus:outline-none focus:ring-2 focus:ring-[#0A3B2C]/20"
            >
              {categories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.name}
                  {cat.is_sunday_only ? ' (Sundays Only)' : ''}
                  {!cat.is_active ? ' (Hidden)' : ''}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1">
            <label htmlFor="dish-sort" className="text-sm font-semibold text-[#1E2622]">
              Sort Order
            </label>
            <input
              id="dish-sort"
              type="text"
              inputMode="numeric"
              pattern="[0-9]*"
              value={sortOrder}
              onChange={(e) => setSortOrder(e.target.value.replace(/\D/g, '').slice(0, 4))}
              className="tabular-nums min-h-[44px] w-full rounded-xl border border-[#E5DAC2] bg-white px-3 text-sm text-[#1E2622] focus:border-[#0A3B2C] focus:outline-none focus:ring-2 focus:ring-[#0A3B2C]/20"
            />
          </div>
        </div>

        {/* Dietary Type Radio Pills */}
        <fieldset className="space-y-1.5">
          <legend className="text-sm font-semibold text-[#1E2622]">
            Dietary Type *
          </legend>
          <div className="grid grid-cols-3 gap-2">
            {DIETARY_OPTIONS.map((opt) => {
              const selected = dietaryType === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  onClick={() => setDietaryType(opt.value)}
                  className={cn(
                    'flex min-h-[44px] items-center justify-center gap-2 rounded-xl border px-3 text-xs font-bold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0A3B2C]',
                    selected
                      ? 'border-[#0A3B2C] bg-[#0A3B2C] text-white shadow-sm'
                      : 'border-[#E5DAC2] bg-white text-[#1E2622] hover:bg-[#F3E9D2]'
                  )}
                >
                  <DietaryBadge
                    type={opt.value}
                    size="sm"
                    className={selected ? 'bg-white rounded-sm p-[1px]' : undefined}
                  />
                  <span>{opt.label}</span>
                </button>
              );
            })}
          </div>
        </fieldset>

        {/* Description */}
        <div className="space-y-1">
          <label htmlFor="dish-description" className="text-sm font-semibold text-[#1E2622]">
            Description <span className="font-normal text-[#4A554E]">(optional)</span>
          </label>
          <textarea
            id="dish-description"
            rows={2}
            maxLength={280}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Fragrant spiced rice topped with tender chicken..."
            className="w-full rounded-xl border border-[#E5DAC2] bg-white px-3 py-2.5 text-sm text-[#1E2622] focus:border-[#0A3B2C] focus:outline-none focus:ring-2 focus:ring-[#0A3B2C]/20"
          />
        </div>

        {/* Dynamic Variant Builder */}
        <div className="space-y-2.5 rounded-2xl border border-[#E5DAC2] bg-[#FBF5E6]/80 p-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-sm font-bold text-[#0A3B2C]">
              Pricing &amp; Variants *
            </span>
            <div className="flex gap-1.5">
              <button
                type="button"
                onClick={applySinglePreset}
                className="min-h-[44px] rounded-lg border border-[#E5DAC2] bg-white px-2.5 text-xs font-semibold text-[#0A3B2C] transition hover:bg-[#F3E9D2] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0A3B2C]"
              >
                Single Price
              </button>
              <button
                type="button"
                onClick={applyHalfFullPreset}
                className="min-h-[44px] rounded-lg border border-[#E5DAC2] bg-white px-2.5 text-xs font-semibold text-[#0A3B2C] transition hover:bg-[#F3E9D2] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0A3B2C]"
              >
                Half / Full
              </button>
            </div>
          </div>

          <div className="space-y-2">
            {variants.map((variant, idx) => {
              const hasForbiddenColon = variant.label.includes('::');
              return (
                <div
                  key={idx}
                  className="rounded-xl border border-[#E5DAC2] bg-white p-2.5 space-y-2"
                >
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-12">
                    <div className="sm:col-span-4">
                      <label className="mb-1 block text-[11px] font-semibold text-[#4A554E]">
                        Label *
                      </label>
                      <input
                        type="text"
                        value={variant.label}
                        onChange={(e) => updateVariant(idx, { label: e.target.value })}
                        placeholder="Half"
                        maxLength={24}
                        className={cn(
                          'min-h-[44px] w-full rounded-lg border px-2.5 text-sm text-[#1E2622] focus:border-[#0A3B2C] focus:outline-none focus:ring-2 focus:ring-[#0A3B2C]/20',
                          hasForbiddenColon ? 'border-red-500 bg-red-50' : 'border-[#E5DAC2]'
                        )}
                      />
                    </div>

                    <div className="sm:col-span-4">
                      <label className="mb-1 block text-[11px] font-semibold text-[#4A554E]">
                        Portion Note
                      </label>
                      <input
                        type="text"
                        value={variant.portion_note}
                        onChange={(e) => updateVariant(idx, { portion_note: e.target.value })}
                        placeholder="2 big pieces"
                        maxLength={40}
                        className="min-h-[44px] w-full rounded-lg border border-[#E5DAC2] px-2.5 text-sm text-[#1E2622] focus:border-[#0A3B2C] focus:outline-none focus:ring-2 focus:ring-[#0A3B2C]/20"
                      />
                    </div>

                    <div className="sm:col-span-4">
                      <label className="mb-1 block text-[11px] font-semibold text-[#4A554E]">
                        Price (₹) *
                      </label>
                      <div className="relative">
                        <span
                          aria-hidden="true"
                          className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-sm font-semibold text-[#4A554E]"
                        >
                          ₹
                        </span>
                        <input
                          type="text"
                          inputMode="numeric"
                          pattern="[0-9]*"
                          value={variant.price}
                          onChange={(e) =>
                            updateVariant(idx, {
                              price: e.target.value.replace(/\D/g, '').slice(0, 5),
                            })
                          }
                          placeholder="140"
                          className="tabular-nums min-h-[44px] w-full rounded-lg border border-[#E5DAC2] pl-7 pr-2.5 text-sm font-bold text-[#1E2622] focus:border-[#0A3B2C] focus:outline-none focus:ring-2 focus:ring-[#0A3B2C]/20"
                        />
                      </div>
                    </div>
                  </div>

                  {hasForbiddenColon && (
                    <p role="alert" className="text-xs font-semibold text-red-700">
                      &ldquo;::&rdquo; is not allowed in variant labels.
                    </p>
                  )}

                  <div className="flex items-center justify-between gap-2 pt-0.5">
                    <label className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 text-xs font-semibold text-[#1E2622]">
                      <input
                        type="radio"
                        name="default-variant"
                        checked={variant.is_default}
                        onChange={() => updateVariant(idx, { is_default: true })}
                        className="h-4 w-4 accent-[#0A3B2C]"
                      />
                      Default option
                    </label>

                    {variants.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removeVariantRow(idx)}
                        aria-label={`Remove variant ${variant.label || idx + 1}`}
                        className="inline-flex min-h-[44px] items-center gap-1 rounded-lg px-2.5 text-xs font-semibold text-red-700 transition hover:bg-red-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-600"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        Remove
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {variantError && (
            <p role="alert" className="text-xs font-semibold text-red-700">
              {variantError}
            </p>
          )}

          {variants.length < MAX_VARIANTS && (
            <button
              type="button"
              onClick={addVariantRow}
              className="inline-flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-xl border border-dashed border-[#0A3B2C]/35 bg-white px-3 text-xs font-bold text-[#0A3B2C] transition hover:bg-[#F3E9D2] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0A3B2C]"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              Add Variant Row
            </button>
          )}
        </div>

        {/* Availability & Featured Toggles */}
        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            role="switch"
            aria-checked={isAvailable}
            onClick={() => setIsAvailable((prev) => !prev)}
            className={cn(
              'flex min-h-[48px] items-center justify-between rounded-xl border px-3 text-xs font-bold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0A3B2C]',
              isAvailable
                ? 'border-[#0A3B2C]/30 bg-[#0A3B2C]/10 text-[#0A3B2C]'
                : 'border-amber-300 bg-amber-50 text-amber-950'
            )}
          >
            <span>{isAvailable ? 'Available' : 'Sold Out'}</span>
            <span
              aria-hidden="true"
              className={cn(
                'relative inline-flex h-5 w-9 rounded-full transition-colors',
                isAvailable ? 'bg-[#0A3B2C]' : 'bg-amber-500'
              )}
            >
              <span
                className={cn(
                  'mt-0.5 inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform',
                  isAvailable ? 'translate-x-4.5' : 'translate-x-0.5'
                )}
              />
            </span>
          </button>

          <button
            type="button"
            role="switch"
            aria-checked={isFeatured}
            onClick={() => setIsFeatured((prev) => !prev)}
            className={cn(
              'flex min-h-[48px] items-center justify-between rounded-xl border px-3 text-xs font-bold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0A3B2C]',
              isFeatured
                ? 'border-[#E5B62C] bg-[#F6D251]/35 text-[#0A3B2C]'
                : 'border-[#E5DAC2] bg-white text-[#4A554E]'
            )}
          >
            <span>Featured</span>
            <span
              aria-hidden="true"
              className={cn(
                'relative inline-flex h-5 w-9 rounded-full transition-colors',
                isFeatured ? 'bg-[#DE1F7B]' : 'bg-[#D6CCB4]'
              )}
            >
              <span
                className={cn(
                  'mt-0.5 inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform',
                  isFeatured ? 'translate-x-4.5' : 'translate-x-0.5'
                )}
              />
            </span>
          </button>
        </div>

        {/* Image Uploader */}
        <ImageUploader
          value={imageUrl}
          slug={slug || name}
          disabled={isMockMode || saving}
          onChange={setImageUrl}
          onUploadingChange={setUploadingImage}
        />

        {/* Footer Actions */}
        <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            className="min-h-[48px] rounded-xl border border-[#E5DAC2] bg-white px-5 text-sm font-semibold text-[#4A554E] transition hover:bg-[#F3E9D2] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0A3B2C]"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving || uploadingImage || isMockMode}
            className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-[#DE1F7B] px-6 text-sm font-bold text-white shadow-sm transition hover:bg-[#B81462] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0A3B2C] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {saving ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                Saving Dish...
              </>
            ) : uploadingImage ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                Uploading Photo...
              </>
            ) : isEditing ? (
              'Save Changes'
            ) : (
              'Create Dish'
            )}
          </button>
        </div>
    </form>
  );
}
