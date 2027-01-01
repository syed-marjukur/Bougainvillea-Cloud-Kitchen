'use client';

import { useMemo, useState } from 'react';
import {
  Check,
  Loader2,
  Pencil,
  RotateCcw,
  Star,
  Trash2,
  UtensilsCrossed,
} from 'lucide-react';
import type { Category, MenuItem, VariantOption } from '@/types/database';
import {
  toggleItemAvailabilityAction,
  updateItemVariantsAction,
} from '@/lib/actions/menu';
import { DietaryBadge } from '@/components/ui/DietaryBadge';
import { useToast } from '@/components/ui/ToastProvider';
import { cn } from '@/lib/utils';

interface MenuItemRowProps {
  item: MenuItem;
  category: Category | undefined;
  isMockMode: boolean;
  onItemUpdated: (item: MenuItem) => void;
  onEdit: (item: MenuItem) => void;
  onDelete: (item: MenuItem) => void;
}

export function MenuItemRow({
  item,
  category,
  isMockMode,
  onItemUpdated,
  onEdit,
  onDelete,
}: MenuItemRowProps) {
  const { showToast } = useToast();

  const [togglingAvailability, setTogglingAvailability] = useState(false);
  const [savingPrices, setSavingPrices] = useState(false);
  const [draftOverrides, setDraftOverrides] = useState<string[] | null>(null);
  const [priceError, setPriceError] = useState<string | null>(null);

  const serverPrices = useMemo(
    () => item.variants.map((v) => String(Math.round(v.price))),
    [item.variants]
  );
  const priceDrafts =
    draftOverrides && draftOverrides.length === item.variants.length
      ? draftOverrides
      : serverPrices;

  const isPriceDirty = useMemo(() => {
    if (!draftOverrides || draftOverrides.length !== item.variants.length) return false;
    return item.variants.some((variant, idx) => {
      const draft = draftOverrides[idx]?.trim() ?? '';
      return draft !== String(Math.round(variant.price));
    });
  }, [draftOverrides, item.variants]);

  async function handleToggleAvailability() {
    if (isMockMode) {
      showToast('Read-only demo mode. Connect Supabase to update availability.', 'warning');
      return;
    }
    if (togglingAvailability) return;

    const previousItem = item;
    const nextAvailable = !item.is_available;

    // Optimistic update
    onItemUpdated({ ...item, is_available: nextAvailable });
    setTogglingAvailability(true);

    try {
      const result = await toggleItemAvailabilityAction(item.id, nextAvailable);
      if (!result.ok) {
        onItemUpdated(previousItem);
        showToast(result.error || 'Could not update availability. Reverted.', 'error');
        return;
      }

      if (result.data) {
        onItemUpdated(result.data);
      }
      showToast(
        nextAvailable
          ? `"${item.name}" is now Available.`
          : `"${item.name}" marked Sold Out.`,
        nextAvailable ? 'success' : 'info'
      );
    } catch {
      onItemUpdated(previousItem);
      showToast('Network error while updating availability. Reverted.', 'error');
    } finally {
      setTogglingAvailability(false);
    }
  }

  function handlePriceChange(index: number, raw: string) {
    const digitsOnly = raw.replace(/\D/g, '').slice(0, 5);
    const next = [...priceDrafts];
    next[index] = digitsOnly;
    setDraftOverrides(next);
    setPriceError(null);
  }

  function handleResetPrices() {
    setDraftOverrides(null);
    setPriceError(null);
  }

  async function handleSavePrices() {
    if (isMockMode) {
      showToast('Read-only demo mode. Connect Supabase to save prices.', 'warning');
      return;
    }
    if (!isPriceDirty || savingPrices) return;

    const parsedVariants: VariantOption[] = [];
    for (let i = 0; i < item.variants.length; i += 1) {
      const raw = priceDrafts[i]?.trim() ?? '';
      const numeric = Number(raw);
      if (!raw || !Number.isInteger(numeric) || numeric < 1 || numeric > 50000) {
        setPriceError(`Enter a valid price (₹1–₹50,000) for ${item.variants[i].label}.`);
        return;
      }
      parsedVariants.push({
        ...item.variants[i],
        price: numeric,
      });
    }

    const previousItem = item;
    setPriceError(null);
    setSavingPrices(true);

    // Optimistic update
    onItemUpdated({ ...item, variants: parsedVariants });

    try {
      const result = await updateItemVariantsAction(item.id, parsedVariants);
      if (!result.ok) {
        onItemUpdated(previousItem);
        setDraftOverrides(priceDrafts);
        setPriceError(result.error || 'Could not save prices.');
        showToast(result.error || 'Could not save prices. Reverted.', 'error');
        return;
      }

      setDraftOverrides(null);
      if (result.data) {
        onItemUpdated(result.data);
      }
      showToast(`Prices saved for "${item.name}".`, 'success');
    } catch {
      onItemUpdated(previousItem);
      setDraftOverrides(priceDrafts);
      setPriceError('Network error while saving prices.');
      showToast('Network error while saving prices. Reverted.', 'error');
    } finally {
      setSavingPrices(false);
    }
  }

  return (
    <article
      data-testid={`admin-item-${item.slug}`}
      className={cn(
        'rounded-2xl border bg-[#FFFDF7] p-3.5 shadow-[0_4px_14px_rgba(10,59,44,0.05)] transition',
        item.is_available
          ? 'border-[#E5DAC2]'
          : 'border-amber-300/90 bg-amber-50/40'
      )}
    >
      {/* Top row: thumbnail + details + edit/delete */}
      <div className="flex items-start gap-3">
        <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-xl border border-[#E5DAC2] bg-[#F3E9D2]">
          {item.image_url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={item.image_url}
              alt={item.name}
              className={cn(
                'h-full w-full object-cover transition',
                !item.is_available && 'grayscale opacity-70'
              )}
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center text-[#0A3B2C]/45">
              <UtensilsCrossed className="h-5 w-5" aria-hidden="true" />
            </div>
          )}
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <DietaryBadge type={item.dietary_type} size="sm" />
            <h3
              className={cn(
                'text-sm font-bold leading-snug text-[#1E2622]',
                !item.is_available && 'text-[#4A554E]'
              )}
            >
              {item.name}
            </h3>
            {item.is_featured && (
              <span className="inline-flex items-center gap-0.5 rounded-full bg-[#F6D251]/40 px-1.5 py-0.5 text-[10px] font-bold text-[#0A3B2C]">
                <Star className="h-2.5 w-2.5 fill-current" aria-hidden="true" />
                Featured
              </span>
            )}
          </div>

          <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#4A554E]">
            {category && <span className="font-medium">{category.name}</span>}
            {!item.is_available && (
              <span className="font-bold text-amber-800">• Sold Out</span>
            )}
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            onClick={() => onEdit(item)}
            aria-label={`Edit ${item.name}`}
            className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#E5DAC2] bg-white text-[#0A3B2C] transition hover:bg-[#F3E9D2] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0A3B2C]"
          >
            <Pencil className="h-4 w-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => onDelete(item)}
            aria-label={`Delete ${item.name}`}
            className="flex h-11 w-11 items-center justify-center rounded-xl border border-red-200 bg-red-50/70 text-red-700 transition hover:bg-red-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-600"
          >
            <Trash2 className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Inline Variant Price Inputs */}
      <div className="mt-3 border-t border-[#E5DAC2]/70 pt-3">
        <div className="flex flex-wrap items-end gap-2">
          {item.variants.map((variant, idx) => (
            <div
              key={`${item.id}-${variant.label}-${idx}`}
              className="flex min-w-[116px] flex-1 flex-col gap-1 sm:max-w-[180px]"
            >
              <label
                htmlFor={`price-${item.id}-${idx}`}
                className="flex items-center justify-between gap-1 text-[11px] font-semibold text-[#4A554E]"
              >
                <span className="truncate">{variant.label}</span>
                {variant.portion_note && (
                  <span className="truncate text-[10px] font-normal text-[#4A554E]/80">
                    {variant.portion_note}
                  </span>
                )}
              </label>
              <div className="relative">
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-sm font-semibold text-[#4A554E]"
                >
                  ₹
                </span>
                <input
                  id={`price-${item.id}-${idx}`}
                  type="text"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  value={priceDrafts[idx] ?? ''}
                  onChange={(e) => handlePriceChange(idx, e.target.value)}
                  disabled={savingPrices}
                  aria-label={`${item.name} ${variant.label} price in rupees`}
                  className={cn(
                    'tabular-nums min-h-[44px] w-full rounded-xl border bg-white pl-7 pr-2.5 text-sm font-bold text-[#1E2622] transition focus:border-[#0A3B2C] focus:outline-none focus:ring-2 focus:ring-[#0A3B2C]/20',
                    isPriceDirty &&
                      (priceDrafts[idx]?.trim() ?? '') !== String(Math.round(variant.price))
                      ? 'border-[#DE1F7B] ring-1 ring-[#DE1F7B]/30'
                      : 'border-[#E5DAC2]'
                  )}
                />
              </div>
            </div>
          ))}

          {/* One-tap Available / Sold Out switch */}
          <div className="flex w-full items-center justify-between gap-2 pt-1 sm:ml-auto sm:w-auto sm:justify-end sm:pt-0">
            <button
              type="button"
              role="switch"
              aria-checked={item.is_available}
              aria-label={`Mark ${item.name} as ${item.is_available ? 'Sold Out' : 'Available'}`}
              onClick={handleToggleAvailability}
              disabled={togglingAvailability}
              className={cn(
                'inline-flex min-h-[44px] items-center gap-2 rounded-xl border px-3 text-xs font-bold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0A3B2C] disabled:opacity-70',
                item.is_available
                  ? 'border-[#0A3B2C]/25 bg-[#0A3B2C]/10 text-[#0A3B2C] hover:bg-[#0A3B2C]/15'
                  : 'border-amber-400 bg-amber-100 text-amber-950 hover:bg-amber-200/80'
              )}
            >
              {togglingAvailability ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              ) : (
                <span
                  aria-hidden="true"
                  className={cn(
                    'relative inline-flex h-5 w-9 shrink-0 rounded-full transition-colors',
                    item.is_available ? 'bg-[#0A3B2C]' : 'bg-amber-500'
                  )}
                >
                  <span
                    className={cn(
                      'inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform mt-0.5',
                      item.is_available ? 'translate-x-4.5' : 'translate-x-0.5'
                    )}
                  />
                </span>
              )}
              <span>{item.is_available ? 'Available' : 'Sold Out'}</span>
            </button>
          </div>
        </div>

        {priceError && (
          <p role="alert" className="mt-2 text-xs font-semibold text-red-700">
            {priceError}
          </p>
        )}

        {isPriceDirty && (
          <div className="mt-2.5 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={handleResetPrices}
              disabled={savingPrices}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[#E5DAC2] bg-white px-3 text-xs font-semibold text-[#4A554E] transition hover:bg-[#F3E9D2] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0A3B2C]"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Reset
            </button>
            <button
              type="button"
              onClick={handleSavePrices}
              disabled={savingPrices}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-[#DE1F7B] px-4 text-xs font-bold text-white shadow-sm transition hover:bg-[#B81462] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0A3B2C] disabled:opacity-60"
            >
              {savingPrices ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                  Saving...
                </>
              ) : (
                <>
                  <Check className="h-3.5 w-3.5" aria-hidden="true" />
                  Save Price
                </>
              )}
            </button>
          </div>
        )}
      </div>
    </article>
  );
}
