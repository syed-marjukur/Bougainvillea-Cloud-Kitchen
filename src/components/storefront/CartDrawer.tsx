'use client';

import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Minus,
  Plus,
  ShoppingBag,
  Trash2,
  Truck,
  X,
} from 'lucide-react';
import { DietaryBadge } from '@/components/ui/DietaryBadge';
import { SlideDrawer } from '@/components/ui/ModalDrawer';
import type { KitchenStatus } from '@/lib/time-ist';
import { cn, formatINR } from '@/lib/utils';
import type { ReconciliationReport } from '@/store/cart-store';
import type {
  CartItem,
  CartItemKey,
  PricingSummary,
} from '@/types/database';

interface CartDrawerProps {
  open: boolean;
  items: CartItem[];
  pricing: PricingSummary;
  kitchenStatus: KitchenStatus | null;
  reconciliation: ReconciliationReport | null;
  onClose: () => void;
  onIncrement: (key: CartItemKey) => void;
  onDecrement: (key: CartItemKey) => void;
  onRemove: (key: CartItemKey) => void;
  onClearCart: () => void;
  onDismissReconciliation: () => void;
  onProceedToCheckout: () => void;
}

export function CartDrawer({
  open,
  items,
  pricing,
  kitchenStatus,
  reconciliation,
  onClose,
  onIncrement,
  onDecrement,
  onRemove,
  onClearCart,
  onDismissReconciliation,
  onProceedToCheckout,
}: CartDrawerProps) {
  const canOrder = kitchenStatus ? kitchenStatus.canOrder : true;
  const isPreorder = kitchenStatus?.isPreorder ?? false;

  const footer =
    items.length > 0 ? (
      <div className="space-y-3">
        <div className="space-y-1.5 rounded-2xl border border-border-warm bg-cream-card p-3.5 text-sm">
          <div className="flex items-center justify-between text-ink-muted">
            <span>Subtotal</span>
            <span data-testid="cart-subtotal" className="tabular-price font-bold text-ink">
              {formatINR(pricing.subtotal)}
            </span>
          </div>
          <div className="flex items-center justify-between text-ink-muted">
            <span>Delivery Fee</span>
            <span
              className={cn(
                'tabular-price font-bold',
                pricing.deliveryFee === 0 ? 'text-leaf' : 'text-ink'
              )}
            >
              {pricing.deliveryFee === 0 ? 'FREE' : formatINR(pricing.deliveryFee)}
            </span>
          </div>
          <div className="flex items-center justify-between border-t border-border-warm pt-2 text-base">
            <span className="font-extrabold text-forest">Total Payable</span>
            <span
              data-testid="cart-total"
              className="tabular-price text-lg font-extrabold text-forest"
            >
              {formatINR(pricing.total)}
            </span>
          </div>
        </div>

        {!canOrder && kitchenStatus && (
          <div className="rounded-xl border border-chilli/30 bg-status-closed-bg px-3.5 py-2.5 text-xs font-semibold text-status-closed-fg">
            {kitchenStatus.label}: {kitchenStatus.sublabel}
          </div>
        )}

        <button
          type="button"
          onClick={onProceedToCheckout}
          disabled={!canOrder}
          data-testid="proceed-checkout-btn"
          className={cn(
            'flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full px-5 py-3 text-sm font-extrabold shadow-sm transition-all sm:text-base',
            canOrder
              ? 'cursor-pointer bg-magenta text-white hover:bg-magenta-hover'
              : 'cursor-not-allowed bg-border-warm text-ink-subtle'
          )}
        >
          <span>
            {!canOrder
              ? 'Ordering Currently Paused'
              : isPreorder
                ? 'Proceed to Pre-Order'
                : 'Proceed to Checkout'}
          </span>
          {canOrder && <ArrowRight className="h-4 w-4" aria-hidden="true" />}
        </button>
      </div>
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
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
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

        {/* Free Delivery Progress Bar */}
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
                  <CheckCircle2 className="h-4 w-4 text-leaf" aria-hidden="true" />
                ) : (
                  <Truck className="h-4 w-4 text-magenta-deep" aria-hidden="true" />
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
              Explore homemade thalis, aromatic pulaos, hot rolls, and Sunday Special
              biryanis.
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
          </>
        )}
      </div>
    </SlideDrawer>
  );
}
