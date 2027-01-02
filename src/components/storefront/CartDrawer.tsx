'use client';

import { useState, useSyncExternalStore } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Copy,
  ExternalLink,
  MapPin,
  MessageCircle,
  Minus,
  Plus,
  ShoppingBag,
  Trash2,
  Truck,
  X,
} from 'lucide-react';
import { DietaryBadge } from '@/components/ui/DietaryBadge';
import { SlideDrawer } from '@/components/ui/ModalDrawer';
import { useToast } from '@/components/ui/ToastProvider';
import { DEFAULT_DELIVERY_POLICY_NOTE } from '@/lib/constants';
import type { KitchenStatus } from '@/lib/time-ist';
import { cn, formatINR } from '@/lib/utils';
import {
  buildWhatsAppOrderUrl,
  formatWhatsAppMessage,
  generateOrderRef,
} from '@/lib/whatsapp';
import type { ReconciliationReport } from '@/store/cart-store';
import type {
  CartItem,
  CartItemKey,
  OptionalOrderDetails,
  PricingSummary,
  StoreSettings,
} from '@/types/database';

const OPTIONAL_DETAILS_STORAGE_KEY = 'bck-order-note-v1';

const EMPTY_SUB = () => () => {};
function readSavedOrderDetails(): string {
  try {
    return window.localStorage.getItem(OPTIONAL_DETAILS_STORAGE_KEY) ?? '';
  } catch {
    return '';
  }
}

interface CartDrawerProps {
  open: boolean;
  items: CartItem[];
  pricing: PricingSummary;
  settings: StoreSettings;
  kitchenStatus: KitchenStatus | null;
  reconciliation: ReconciliationReport | null;
  onClose: () => void;
  onIncrement: (key: CartItemKey) => void;
  onDecrement: (key: CartItemKey) => void;
  onRemove: (key: CartItemKey) => void;
  onClearCart: () => void;
  onDismissReconciliation: () => void;
  onBeforeOrder: () => boolean;
  onOrderCreated: (orderRef: string) => void;
}

export function CartDrawer({
  open,
  items,
  pricing,
  settings,
  kitchenStatus,
  reconciliation,
  onClose,
  onIncrement,
  onDecrement,
  onRemove,
  onClearCart,
  onDismissReconciliation,
  onBeforeOrder,
  onOrderCreated,
}: CartDrawerProps) {
  const { showToast } = useToast();
  const canOrder = kitchenStatus ? kitchenStatus.canOrder : true;
  const isPreorder = kitchenStatus?.isPreorder ?? false;
  const policyNote =
    settings.delivery_policy_note?.trim() || DEFAULT_DELIVERY_POLICY_NOTE;

  const savedRaw = useSyncExternalStore(
    EMPTY_SUB,
    readSavedOrderDetails,
    () => ''
  );
  let savedDefaults: OptionalOrderDetails = {};
  if (savedRaw) {
    try {
      savedDefaults = JSON.parse(savedRaw) as OptionalOrderDetails;
    } catch {
      savedDefaults = {};
    }
  }

  const [detailsOpen, setDetailsOpen] = useState(false);
  const [localityDraft, setLocalityDraft] = useState<string | null>(null);
  const [noteDraft, setNoteDraft] = useState<string | null>(null);

  const locality =
    localityDraft ??
    (typeof savedDefaults.locality === 'string' ? savedDefaults.locality : '');
  const note =
    noteDraft ??
    (typeof savedDefaults.note === 'string' ? savedDefaults.note : '');

  const [handoffRef, setHandoffRef] = useState<string | null>(null);
  const [handoffUrl, setHandoffUrl] = useState<string | null>(null);
  const [handoffMessage, setHandoffMessage] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  // Reset confirmation view whenever bag changes or drawer closes
  const [prevSignature, setPrevSignature] = useState('');
  const cartSignature = `${open}-${items.map((i) => `${i.key}:${i.quantity}`).join(',')}`;
  if (prevSignature !== cartSignature) {
    setPrevSignature(cartSignature);
    if (handoffUrl !== null && (!open || items.length === 0)) {
      setHandoffRef(null);
      setHandoffUrl(null);
      setHandoffMessage(null);
      setCopied(false);
    }
  }

  function persistOptionalDetails(nextLocality: string, nextNote: string) {
    try {
      window.localStorage.setItem(
        OPTIONAL_DETAILS_STORAGE_KEY,
        JSON.stringify({ locality: nextLocality, note: nextNote })
      );
    } catch {
      // Ignore storage quota / privacy mode errors
    }
  }

  function handlePlaceOrder() {
    if (items.length === 0) {
      showToast('Your bag is empty.', 'warning');
      return;
    }

    if (!canOrder && kitchenStatus) {
      showToast(kitchenStatus.sublabel, 'error');
      return;
    }

    if (!onBeforeOrder()) {
      return;
    }

    const effectiveStatus: KitchenStatus = kitchenStatus ?? {
      state: 'OPEN',
      isOpen: true,
      canOrder: true,
      isPreorder: false,
      label: 'Open Now',
      sublabel: 'Freshly cooked to order',
    };

    const orderRef = generateOrderRef();
    const message = formatWhatsAppMessage({
      orderRef,
      details: { locality, note },
      items,
      pricing,
      settings,
      kitchenStatus: effectiveStatus,
    });
    const url = buildWhatsAppOrderUrl(settings.whatsapp_number, message);

    setHandoffRef(orderRef);
    setHandoffMessage(message);
    setHandoffUrl(url);
    setCopied(false);
    onOrderCreated(orderRef);

    if (typeof window !== 'undefined') {
      window.open(url, '_blank', 'noopener,noreferrer');
    }
    showToast(`Order ${orderRef} ready on WhatsApp!`, 'success');
  }

  async function handleCopyMessage() {
    if (!handoffMessage) return;
    try {
      await navigator.clipboard.writeText(handoffMessage);
      setCopied(true);
      showToast('Order message copied to clipboard.', 'success');
    } catch {
      showToast(
        'Could not copy automatically — tap Open WhatsApp Again.',
        'warning'
      );
    }
  }

  function handleClearAndDone() {
    setHandoffRef(null);
    setHandoffUrl(null);
    setHandoffMessage(null);
    setCopied(false);
    onClearCart();
    onClose();
  }

  const footer =
    items.length > 0 ? (
      handoffUrl && handoffRef ? (
        <div className="space-y-2.5">
          <div className="rounded-2xl border border-leaf/30 bg-status-open-bg p-3 text-center">
            <p className="inline-flex items-center justify-center gap-1.5 text-sm font-extrabold text-forest">
              <CheckCircle2 className="h-4 w-4 text-leaf" aria-hidden="true" />
              Order Ready on WhatsApp!
            </p>
            <p className="mt-0.5 text-[11px] text-ink-muted">
              Ref <strong className="font-mono text-forest">{handoffRef}</strong>{' '}
              — tap Send in WhatsApp &amp; share your live location pin.
            </p>
          </div>

          <a
            href={handoffUrl}
            target="_blank"
            rel="noopener noreferrer"
            data-testid="whatsapp-fallback-link"
            className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-full bg-leaf px-5 py-2.5 text-sm font-extrabold text-white shadow-sm transition-colors hover:bg-forest"
          >
            <MessageCircle className="h-4 w-4" aria-hidden="true" />
            <span>Open WhatsApp Again</span>
            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
          </a>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={handleCopyMessage}
              className="inline-flex min-h-[42px] cursor-pointer items-center justify-center gap-1.5 rounded-full border border-border-strong bg-cream-card px-3 text-xs font-bold text-forest hover:bg-parchment-warm"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-leaf" aria-hidden="true" />
                  <span>Copied!</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Copy Message</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handleClearAndDone}
              className="inline-flex min-h-[42px] cursor-pointer items-center justify-center gap-1.5 rounded-full border border-chilli/30 bg-status-closed-bg px-3 text-xs font-bold text-status-closed-fg hover:bg-chilli/15"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Clear Bag &amp; Done</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => {
              setHandoffUrl(null);
              setHandoffRef(null);
            }}
            className="w-full cursor-pointer py-0.5 text-center text-[11px] font-semibold text-ink-subtle hover:text-forest"
          >
            Back to bag
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {/* Pure Items Total Summary */}
          <div className="space-y-1.5 rounded-2xl border border-border-warm bg-cream-card p-3.5 text-sm">
            <div className="flex items-center justify-between text-base">
              <span className="font-extrabold text-forest">Items Total</span>
              <span
                data-testid="cart-total"
                className="tabular-price text-lg font-extrabold text-forest"
              >
                {formatINR(pricing.total)}
              </span>
            </div>
            {/* Keep subtotal hook synced to pure total */}
            <span data-testid="cart-subtotal" className="sr-only">
              {formatINR(pricing.subtotal)}
            </span>

            <div className="flex items-start justify-between gap-2 border-t border-border-warm pt-2 text-xs">
              <span className="text-ink-muted">Delivery</span>
              <span
                className={cn(
                  'text-right font-bold',
                  pricing.isFreeDeliveryUnlocked ? 'text-leaf' : 'text-ink-muted'
                )}
              >
                {pricing.isFreeDeliveryUnlocked
                  ? `Free (₹${pricing.freeDeliveryThreshold}+ order)`
                  : 'Confirmed on WhatsApp'}
              </span>
            </div>

            {!pricing.isFreeDeliveryUnlocked && (
              <p
                data-testid="delivery-policy-note"
                className="text-[11px] leading-snug text-ink-subtle"
              >
                {policyNote}
              </p>
            )}
          </div>

          {!canOrder && kitchenStatus && (
            <div className="rounded-xl border border-chilli/30 bg-status-closed-bg px-3.5 py-2.5 text-xs font-semibold text-status-closed-fg">
              {kitchenStatus.label}: {kitchenStatus.sublabel}
            </div>
          )}

          <button
            type="button"
            onClick={handlePlaceOrder}
            disabled={!canOrder}
            data-testid="whatsapp-order-submit"
            className={cn(
              'flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full px-5 py-3 text-sm font-extrabold shadow-sm transition-all sm:text-base',
              canOrder
                ? 'cursor-pointer bg-magenta text-white shadow-[0_10px_24px_-8px_rgba(222,31,123,0.5)] hover:bg-magenta-hover'
                : 'cursor-not-allowed bg-border-warm text-ink-subtle'
            )}
          >
            {canOrder && <MessageCircle className="h-5 w-5" aria-hidden="true" />}
            <span>
              {!canOrder
                ? 'Ordering Currently Paused'
                : isPreorder
                  ? `Pre-Order on WhatsApp • ${formatINR(pricing.total)}`
                  : `Place Order on WhatsApp • ${formatINR(pricing.total)}`}
            </span>
          </button>

          <p className="text-center text-[11px] text-ink-subtle">
            Opens WhatsApp directly to +{settings.whatsapp_number} — share your
            location pin in chat if needed.
          </p>
        </div>
      )
    ) : undefined;

  return (
    <SlideDrawer
      open={open}
      onClose={onClose}
      title="Your Order Bag"
      subtitle={
        items.length > 0
          ? `${pricing.itemCount} ${pricing.itemCount === 1 ? 'item' : 'items'} ready for WhatsApp order`
          : 'Add freshly cooked dishes to begin'
      }
      footer={footer}
    >
      <div className="space-y-4">
        {/* Reconciliation warning banner */}
        {reconciliation?.hasVisibleChanges && (
          <div
            role="status"
            className="rounded-2xl border border-saffron-deep/50 bg-status-preorder-bg p-3 text-xs text-status-preorder-fg"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-start gap-2">
                <AlertTriangle
                  className="mt-0.5 h-4 w-4 shrink-0"
                  aria-hidden="true"
                />
                <div className="space-y-1">
                  <p className="font-bold">Menu updated — bag adjusted</p>
                  <ul className="list-disc space-y-0.5 pl-4">
                    {reconciliation.changes
                      .filter((c) => c.action !== 'SILENT_SYNC')
                      .map((c) => (
                        <li key={`${c.key}-${c.reason}`}>{c.message}</li>
                      ))}
                  </ul>
                </div>
              </div>
              <button
                type="button"
                onClick={onDismissReconciliation}
                aria-label="Dismiss menu update notice"
                className="cursor-pointer rounded-full p-1 hover:bg-black/5"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        )}

        {/* Free Delivery Eligibility Bar */}
        {items.length > 0 && (
          <div
            data-testid="free-delivery-bar"
            data-unlocked={String(pricing.isFreeDeliveryUnlocked)}
            className={cn(
              'rounded-2xl border p-3.5',
              pricing.isFreeDeliveryUnlocked
                ? 'border-leaf/30 bg-status-open-bg'
                : 'border-border-warm bg-cream-card'
            )}
          >
            <div className="mb-2 flex items-center justify-between gap-2 text-xs font-bold sm:text-[13px]">
              <span
                className={cn(
                  'inline-flex items-center gap-1.5',
                  pricing.isFreeDeliveryUnlocked ? 'text-forest' : 'text-ink'
                )}
              >
                {pricing.isFreeDeliveryUnlocked ? (
                  <CheckCircle2
                    className="h-4 w-4 text-leaf"
                    aria-hidden="true"
                  />
                ) : (
                  <Truck
                    className="h-4 w-4 text-magenta-deep"
                    aria-hidden="true"
                  />
                )}
                <span>{pricing.progressLabel}</span>
              </span>
              <span className="tabular-price text-ink-subtle">
                {pricing.progressPercent}%
              </span>
            </div>

            <div className="h-2.5 w-full overflow-hidden rounded-full bg-parchment-warm">
              <div
                style={{ width: `${pricing.progressPercent}%` }}
                className={cn(
                  'h-full rounded-full transition-all duration-300',
                  pricing.isFreeDeliveryUnlocked
                    ? 'bg-forest'
                    : 'bg-gradient-to-r from-saffron-deep via-magenta-vivid to-magenta'
                )}
              />
            </div>
          </div>
        )}

        {/* Empty State */}
        {items.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 text-center">
            <span className="mb-3 flex h-16 w-16 items-center justify-center rounded-full bg-parchment-warm text-forest/70">
              <ShoppingBag className="h-8 w-8" aria-hidden="true" />
            </span>
            <h3 className="text-lg font-bold text-forest">Your bag is empty</h3>
            <p className="mt-1 max-w-xs text-sm text-ink-muted">
              Explore homemade thalis, aromatic pulaos, hot rolls, and Sunday
              Special biryanis.
            </p>
            <button
              type="button"
              onClick={onClose}
              className="mt-5 inline-flex min-h-[42px] cursor-pointer items-center justify-center rounded-full bg-forest px-5 text-sm font-bold text-white hover:bg-forest-soft"
            >
              Browse Menu
            </button>
          </div>
        ) : (
          <>
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold tracking-wider text-ink-subtle uppercase">
                Order Items
              </span>
              <button
                type="button"
                onClick={onClearCart}
                className="cursor-pointer text-xs font-bold text-chilli-deep hover:underline"
              >
                Clear Bag
              </button>
            </div>

            <ul className="space-y-3">
              {items.map((line) => {
                const lineTotal = Math.round(line.unitPrice) * line.quantity;
                return (
                  <li
                    key={line.key}
                    data-testid={`cart-line-${line.slug}-${line.variantLabel.toLowerCase()}`}
                    className="rounded-2xl border border-border-warm bg-cream-card p-3 shadow-xs"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex min-w-0 items-start gap-2.5">
                        <DietaryBadge
                          type={line.dietaryType}
                          size="sm"
                          className="mt-1 shrink-0"
                        />
                        <div className="min-w-0">
                          <p className="truncate text-sm font-bold text-forest">
                            {line.name}
                          </p>
                          <p className="text-xs text-ink-muted">
                            {line.variantLabel}
                            {line.portionNote ? ` · ${line.portionNote}` : ''}
                            {' · '}
                            <span className="tabular-price">
                              {formatINR(line.unitPrice)}
                            </span>{' '}
                            each
                          </p>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => onRemove(line.key)}
                        aria-label={`Remove ${line.name} (${line.variantLabel})`}
                        className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full text-ink-subtle transition-colors hover:bg-status-closed-bg hover:text-chilli-deep"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>

                    <div className="mt-3 flex items-center justify-between border-t border-border-warm/60 pt-2.5">
                      <div className="inline-flex min-h-[36px] items-center overflow-hidden rounded-full border border-border-warm bg-parchment-warm">
                        <button
                          type="button"
                          onClick={() => onDecrement(line.key)}
                          aria-label={`Decrease quantity of ${line.name} (${line.variantLabel})`}
                          className="flex h-9 w-9 cursor-pointer items-center justify-center text-forest hover:bg-forest hover:text-white"
                        >
                          <Minus className="h-3.5 w-3.5" />
                        </button>
                        <span className="tabular-price min-w-[26px] text-center text-xs font-extrabold text-ink">
                          {line.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => onIncrement(line.key)}
                          aria-label={`Increase quantity of ${line.name} (${line.variantLabel})`}
                          className="flex h-9 w-9 cursor-pointer items-center justify-center text-forest hover:bg-forest hover:text-white"
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                      </div>

                      <span className="tabular-price text-sm font-extrabold text-forest">
                        {formatINR(lineTotal)}
                      </span>
                    </div>
                  </li>
                );
              })}
            </ul>

            {/* Collapsed Optional Locality / Landmark / Cooking Note Accordion */}
            <div className="rounded-2xl border border-dashed border-border-strong bg-parchment-warm/50">
              <button
                type="button"
                onClick={() => setDetailsOpen((prev) => !prev)}
                data-testid="toggle-order-note"
                aria-expanded={detailsOpen}
                className="flex min-h-[44px] w-full cursor-pointer items-center justify-between gap-2 px-3.5 py-2.5 text-left text-xs font-bold text-forest"
              >
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="h-3.5 w-3.5 text-magenta-deep" aria-hidden="true" />
                  <span>
                    Add locality, landmark or cooking note{' '}
                    <span className="font-normal text-ink-subtle">(optional)</span>
                  </span>
                </span>
                {detailsOpen ? (
                  <ChevronUp className="h-4 w-4 shrink-0 text-ink-subtle" />
                ) : (
                  <ChevronDown className="h-4 w-4 shrink-0 text-ink-subtle" />
                )}
              </button>

              {detailsOpen && (
                <div className="space-y-3 border-t border-border-warm/70 px-3.5 pt-3 pb-3.5">
                  {settings.delivery_zones.length > 0 && (
                    <div>
                      <label
                        htmlFor="cart-locality"
                        className="mb-1 block text-[11px] font-bold text-forest"
                      >
                        Locality ({settings.delivery_area_label})
                      </label>
                      <select
                        id="cart-locality"
                        value={locality}
                        onChange={(e) => {
                          setLocalityDraft(e.target.value);
                          persistOptionalDetails(e.target.value, note);
                        }}
                        className="min-h-[40px] w-full rounded-xl border border-border-warm bg-cream-card px-3 text-xs font-medium text-ink focus:border-forest focus:outline-none focus-visible:ring-2 focus-visible:ring-forest/20"
                      >
                        <option value="">Share live location on WhatsApp</option>
                        {settings.delivery_zones.map((zone) => (
                          <option key={zone} value={zone}>
                            {zone}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}

                  <div>
                    <label
                      htmlFor="cart-order-note"
                      className="mb-1 block text-[11px] font-bold text-forest"
                    >
                      Landmark or Cooking Note
                    </label>
                    <input
                      id="cart-order-note"
                      type="text"
                      maxLength={200}
                      value={note}
                      onChange={(e) => {
                        setNoteDraft(e.target.value);
                        persistOptionalDetails(locality, e.target.value);
                      }}
                      placeholder="e.g. Near Pulibor Tiniali, less spicy"
                      className="min-h-[40px] w-full rounded-xl border border-border-warm bg-cream-card px-3 text-xs text-ink placeholder:text-ink-subtle focus:border-forest focus:outline-none focus-visible:ring-2 focus-visible:ring-forest/20"
                    />
                  </div>
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </SlideDrawer>
  );
}
