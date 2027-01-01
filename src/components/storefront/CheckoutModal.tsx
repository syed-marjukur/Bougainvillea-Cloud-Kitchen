'use client';

import { useState, type FormEvent } from 'react';
import {
  Banknote,
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  MessageCircle,
  Smartphone,
  Trash2,
} from 'lucide-react';
import { CenterModal } from '@/components/ui/ModalDrawer';
import { useToast } from '@/components/ui/ToastProvider';
import { type KitchenStatus } from '@/lib/time-ist';
import { cn, formatINR } from '@/lib/utils';
import {
  buildWhatsAppOrderUrl,
  checkoutFormSchema,
  formatWhatsAppMessage,
  generateOrderRef,
} from '@/lib/whatsapp';
import type {
  CartItem,
  PaymentMethod,
  PricingSummary,
  StoreSettings,
} from '@/types/database';

interface CheckoutModalProps {
  open: boolean;
  items: CartItem[];
  pricing: PricingSummary;
  settings: StoreSettings;
  kitchenStatus: KitchenStatus | null;
  onClose: () => void;
  onOrderCreated: (orderRef: string) => void;
  onClearCartAfterOrder: () => void;
}

type FieldErrors = Partial<
  Record<
    | 'customerName'
    | 'phone'
    | 'deliveryZone'
    | 'landmark'
    | 'paymentMethod'
    | 'cookingInstructions',
    string
  >
>;

export function CheckoutModal({
  open,
  items,
  pricing,
  settings,
  kitchenStatus,
  onClose,
  onOrderCreated,
  onClearCartAfterOrder,
}: CheckoutModalProps) {
  const { showToast } = useToast();
  const zones =
    settings.delivery_zones.length > 0
      ? settings.delivery_zones
      : ['Jorhat Bypass', 'Pulibor', 'Dergaon Chariali'];

  const [customerName, setCustomerName] = useState('');
  const [phone, setPhone] = useState('');
  const [deliveryZone, setDeliveryZone] = useState(zones[0] ?? '');
  const [landmark, setLandmark] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('COD');
  const [cookingInstructions, setCookingInstructions] = useState('');
  const [errors, setErrors] = useState<FieldErrors>({});

  const [lastOrderRef, setLastOrderRef] = useState<string | null>(null);
  const [lastGeneratedUrl, setLastGeneratedUrl] = useState<string | null>(null);
  const [lastMessage, setLastMessage] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const effectiveKitchenStatus: KitchenStatus = kitchenStatus ?? {
    state: 'OPEN',
    isOpen: true,
    canOrder: true,
    isPreorder: false,
    label: 'Open Now',
    sublabel: 'Freshly cooked to order',
  };

  function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErrors({});

    if (items.length === 0) {
      showToast('Your bag is empty.', 'warning');
      return;
    }

    if (!effectiveKitchenStatus.canOrder) {
      showToast(effectiveKitchenStatus.sublabel, 'error');
      return;
    }

    const parsed = checkoutFormSchema.safeParse({
      customerName,
      phone,
      deliveryZone,
      landmark,
      paymentMethod,
      cookingInstructions,
    });

    if (!parsed.success) {
      const nextErrors: FieldErrors = {};
      for (const issue of parsed.error.issues) {
        const field = issue.path[0] as keyof FieldErrors | undefined;
        if (field && !nextErrors[field]) {
          nextErrors[field] = issue.message;
        }
      }
      setErrors(nextErrors);
      showToast('Please check the highlighted delivery details.', 'warning');
      return;
    }

    const orderRef = generateOrderRef();
    const message = formatWhatsAppMessage({
      orderRef,
      values: parsed.data,
      items,
      pricing,
      settings,
      kitchenStatus: effectiveKitchenStatus,
    });
    const url = buildWhatsAppOrderUrl(settings.whatsapp_number, message);

    setLastOrderRef(orderRef);
    setLastMessage(message);
    setLastGeneratedUrl(url);
    setCopied(false);
    onOrderCreated(orderRef);

    // Open WhatsApp cleanly in a new tab (safe for popup blockers & QA interception)
    if (typeof window !== 'undefined') {
      window.open(url, '_blank', 'noopener,noreferrer');
    }
    showToast(`Order ${orderRef} prepared for WhatsApp!`, 'success');
  }

  async function handleCopyMessage() {
    if (!lastMessage) return;
    try {
      await navigator.clipboard.writeText(lastMessage);
      setCopied(true);
      showToast('Order message copied to clipboard.', 'success');
    } catch {
      showToast('Unable to copy automatically — please use the WhatsApp link.', 'warning');
    }
  }

  function handleResetHandoffAndClear() {
    setLastOrderRef(null);
    setLastGeneratedUrl(null);
    setLastMessage(null);
    onClearCartAfterOrder();
    onClose();
  }

  return (
    <CenterModal
      open={open}
      onClose={onClose}
      title={
        effectiveKitchenStatus.isPreorder
          ? 'WhatsApp Pre-Order'
          : 'WhatsApp Checkout'
      }
      subtitle={
        effectiveKitchenStatus.isPreorder
          ? `Kitchen opens ${effectiveKitchenStatus.preorderSlotLabel ?? 'soon'} IST`
          : `Zero payment online — confirm directly with our kitchen`
      }
      maxWidthClass="max-w-lg"
    >
      {lastGeneratedUrl && lastOrderRef ? (
        <div className="space-y-4">
          <div className="rounded-2xl border border-leaf/30 bg-status-open-bg p-4 text-center">
            <CheckCircle2
              className="mx-auto mb-2 h-10 w-10 text-leaf"
              aria-hidden="true"
            />
            <h3 className="text-lg font-extrabold text-forest">
              Order Ready on WhatsApp!
            </h3>
            <p className="mt-1 text-xs text-ink-muted sm:text-sm">
              Reference:{' '}
              <strong className="font-mono text-forest">{lastOrderRef}</strong>
            </p>
            <p className="mt-1 text-xs text-ink-muted">
              If WhatsApp didn&apos;t open automatically, tap the button below to send
              your order.
            </p>
          </div>

          <a
            href={lastGeneratedUrl}
            target="_blank"
            rel="noopener noreferrer"
            data-testid="whatsapp-fallback-link"
            className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full bg-leaf px-5 py-3 text-sm font-extrabold text-white shadow-sm transition-colors hover:bg-forest"
          >
            <MessageCircle className="h-4 w-4" aria-hidden="true" />
            <span>Open WhatsApp Order</span>
            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
          </a>

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            <button
              type="button"
              onClick={handleCopyMessage}
              className="inline-flex min-h-[44px] cursor-pointer items-center justify-center gap-1.5 rounded-full border border-border-strong bg-cream-card px-4 text-xs font-bold text-forest hover:bg-parchment-warm"
            >
              {copied ? (
                <>
                  <Check className="h-4 w-4 text-leaf" aria-hidden="true" />
                  <span>Copied!</span>
                </>
              ) : (
                <>
                  <Copy className="h-4 w-4" aria-hidden="true" />
                  <span>Copy Order Message</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handleResetHandoffAndClear}
              className="inline-flex min-h-[44px] cursor-pointer items-center justify-center gap-1.5 rounded-full border border-chilli/30 bg-status-closed-bg px-4 text-xs font-bold text-status-closed-fg hover:bg-chilli/15"
            >
              <Trash2 className="h-4 w-4" aria-hidden="true" />
              <span>Clear Bag &amp; Done</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => {
              setLastGeneratedUrl(null);
              setLastOrderRef(null);
            }}
            className="w-full cursor-pointer py-1 text-center text-xs font-semibold text-ink-subtle hover:text-forest"
          >
            Edit delivery details
          </button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          {/* Compact Order Summary */}
          <div className="rounded-2xl border border-border-warm bg-parchment-warm/70 p-3 text-xs sm:text-sm">
            <div className="flex items-center justify-between font-bold text-forest">
              <span>
                {pricing.itemCount}{' '}
                {pricing.itemCount === 1 ? 'item' : 'items'} in bag
              </span>
              <span className="tabular-price text-base font-extrabold">
                {formatINR(pricing.total)}
              </span>
            </div>
            <p className="mt-0.5 text-[11px] text-ink-muted">
              Subtotal {formatINR(pricing.subtotal)} •{' '}
              {pricing.deliveryFee === 0
                ? 'Free Delivery Unlocked'
                : `Delivery ${formatINR(pricing.deliveryFee)}`}
            </p>
          </div>

          {/* Customer Name */}
          <div>
            <label
              htmlFor="checkout-name"
              className="mb-1 block text-xs font-bold text-forest"
            >
              Full Name *
            </label>
            <input
              id="checkout-name"
              type="text"
              autoComplete="name"
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
              placeholder="e.g. Rituraj Baruah"
              className={cn(
                'min-h-[44px] w-full rounded-xl border bg-cream-card px-3.5 text-sm text-ink placeholder:text-ink-subtle focus:border-forest focus:outline-none focus-visible:ring-2 focus-visible:ring-forest/20',
                errors.customerName ? 'border-chilli' : 'border-border-warm'
              )}
            />
            {errors.customerName && (
              <p className="mt-1 text-xs font-medium text-chilli-deep">
                {errors.customerName}
              </p>
            )}
          </div>

          {/* Phone */}
          <div>
            <label
              htmlFor="checkout-phone"
              className="mb-1 block text-xs font-bold text-forest"
            >
              Mobile Number (10-digit Indian) *
            </label>
            <input
              id="checkout-phone"
              type="tel"
              inputMode="numeric"
              autoComplete="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="e.g. 9876543210 or +91 9876543210"
              className={cn(
                'min-h-[44px] w-full rounded-xl border bg-cream-card px-3.5 text-sm text-ink placeholder:text-ink-subtle focus:border-forest focus:outline-none focus-visible:ring-2 focus-visible:ring-forest/20',
                errors.phone ? 'border-chilli' : 'border-border-warm'
              )}
            />
            {errors.phone && (
              <p className="mt-1 text-xs font-medium text-chilli-deep">
                {errors.phone}
              </p>
            )}
          </div>

          {/* Delivery Zone */}
          <div>
            <label
              htmlFor="checkout-zone"
              className="mb-1 block text-xs font-bold text-forest"
            >
              Locality ({settings.delivery_area_label}) *
            </label>
            <select
              id="checkout-zone"
              value={deliveryZone}
              onChange={(e) => setDeliveryZone(e.target.value)}
              className={cn(
                'min-h-[44px] w-full rounded-xl border bg-cream-card px-3 text-sm text-ink focus:border-forest focus:outline-none focus-visible:ring-2 focus-visible:ring-forest/20',
                errors.deliveryZone ? 'border-chilli' : 'border-border-warm'
              )}
            >
              {zones.map((zone) => (
                <option key={zone} value={zone}>
                  {zone}
                </option>
              ))}
            </select>
            {/* Quick-tap popular chips */}
            <div className="mt-2 flex flex-wrap gap-1.5">
              {zones.slice(0, 4).map((zone) => {
                const selected = deliveryZone === zone;
                return (
                  <button
                    key={zone}
                    type="button"
                    onClick={() => setDeliveryZone(zone)}
                    className={cn(
                      'cursor-pointer rounded-full border px-2.5 py-1 text-[11px] font-bold transition-colors',
                      selected
                        ? 'border-forest bg-forest text-white'
                        : 'border-border-warm bg-cream-card text-ink-muted hover:border-border-strong'
                    )}
                  >
                    {zone}
                  </button>
                );
              })}
            </div>
            {errors.deliveryZone && (
              <p className="mt-1 text-xs font-medium text-chilli-deep">
                {errors.deliveryZone}
              </p>
            )}
          </div>

          {/* Landmark */}
          <div>
            <label
              htmlFor="checkout-landmark"
              className="mb-1 block text-xs font-bold text-forest"
            >
              House / Shop / Nearby Landmark *
            </label>
            <input
              id="checkout-landmark"
              type="text"
              value={landmark}
              onChange={(e) => setLandmark(e.target.value)}
              placeholder="e.g. Near Pulibor Tiniali, blue gate beside pharmacy"
              className={cn(
                'min-h-[44px] w-full rounded-xl border bg-cream-card px-3.5 text-sm text-ink placeholder:text-ink-subtle focus:border-forest focus:outline-none focus-visible:ring-2 focus-visible:ring-forest/20',
                errors.landmark ? 'border-chilli' : 'border-border-warm'
              )}
            />
            {errors.landmark && (
              <p className="mt-1 text-xs font-medium text-chilli-deep">
                {errors.landmark}
              </p>
            )}
          </div>

          {/* Payment Method */}
          <div>
            <span className="mb-1.5 block text-xs font-bold text-forest">
              Payment Mode (Pay on Delivery) *
            </span>
            <div className="grid grid-cols-2 gap-2.5">
              {(
                [
                  {
                    value: 'COD' as const,
                    label: 'Cash on Delivery',
                    sub: 'Pay rider in cash',
                    Icon: Banknote,
                  },
                  {
                    value: 'UPI' as const,
                    label: 'UPI on Delivery',
                    sub: 'GPay / PhonePe / Paytm',
                    Icon: Smartphone,
                  },
                ] as const
              ).map(({ value, label, sub, Icon }) => {
                const active = paymentMethod === value;
                return (
                  <button
                    key={value}
                    type="button"
                    onClick={() => setPaymentMethod(value)}
                    aria-pressed={active}
                    className={cn(
                      'flex cursor-pointer items-center gap-2.5 rounded-2xl border p-3 text-left transition-all',
                      active
                        ? 'border-forest bg-forest/5 ring-1 ring-forest'
                        : 'border-border-warm bg-cream-card hover:border-border-strong'
                    )}
                  >
                    <span
                      className={cn(
                        'flex h-8 w-8 shrink-0 items-center justify-center rounded-full',
                        active
                          ? 'bg-forest text-saffron'
                          : 'bg-parchment-warm text-forest'
                      )}
                    >
                      <Icon className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <div className="leading-tight">
                      <p className="text-xs font-extrabold text-forest">{label}</p>
                      <p className="text-[10px] text-ink-subtle">{sub}</p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Cooking Instructions */}
          <div>
            <label
              htmlFor="checkout-notes"
              className="mb-1 block text-xs font-bold text-forest"
            >
              Cooking Instructions <span className="font-normal text-ink-subtle">(optional)</span>
            </label>
            <textarea
              id="checkout-notes"
              rows={2}
              maxLength={200}
              value={cookingInstructions}
              onChange={(e) => setCookingInstructions(e.target.value)}
              placeholder="e.g. Less spicy, extra salad, no onion..."
              className="w-full rounded-xl border border-border-warm bg-cream-card px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-subtle focus:border-forest focus:outline-none focus-visible:ring-2 focus-visible:ring-forest/20"
            />
            {errors.cookingInstructions && (
              <p className="mt-1 text-xs font-medium text-chilli-deep">
                {errors.cookingInstructions}
              </p>
            )}
          </div>

          {/* Primary Submit */}
          <button
            type="submit"
            data-testid="whatsapp-order-submit"
            className="flex min-h-[48px] w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-magenta px-5 py-3 text-sm font-extrabold text-white shadow-[0_10px_24px_-8px_rgba(222,31,123,0.5)] transition-colors hover:bg-magenta-hover sm:text-base"
          >
            <MessageCircle className="h-5 w-5" aria-hidden="true" />
            <span>
              Order on WhatsApp • {formatINR(pricing.total)}
            </span>
          </button>
        </form>
      )}
    </CenterModal>
  );
}
