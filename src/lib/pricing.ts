import { FREE_DELIVERY_INCLUSIVE } from '@/lib/constants';
import type {
  CartItem,
  CartItemKey,
  PricingSummary,
  StoreSettings,
} from '@/types/database';

export function makeCartKey(itemId: string, variantLabel: string): CartItemKey {
  return `${itemId}::${variantLabel.trim()}`;
}

export function calculatePricing(
  items: CartItem[],
  settings: Pick<StoreSettings, 'free_delivery_threshold'>,
  options?: { freeDeliveryInclusive?: boolean }
): PricingSummary {
  const inclusive = options?.freeDeliveryInclusive ?? FREE_DELIVERY_INCLUSIVE;
  const threshold = Math.max(0, Math.round(settings.free_delivery_threshold));

  const lineCount = items.length;
  const itemCount = items.reduce((sum, line) => sum + line.quantity, 0);
  const subtotal = items.reduce(
    (sum, line) => sum + Math.round(line.unitPrice) * line.quantity,
    0
  );

  if (subtotal === 0) {
    return {
      itemCount: 0,
      lineCount: 0,
      subtotal: 0,
      freeDeliveryThreshold: threshold,
      freeDeliveryInclusive: inclusive,
      isFreeDeliveryUnlocked: false,
      amountRemainingForFreeDelivery: threshold,
      progressPercent: 0,
      freeDeliveryState: 'EMPTY',
      progressLabel:
        threshold === 0
          ? 'Free delivery on eligible orders'
          : `Free delivery on orders ${inclusive ? 'of' : 'above'} ₹${threshold}${inclusive ? '+' : ''}`,
      total: 0,
    };
  }

  const targetForFree = inclusive ? threshold : threshold + 1;
  const unlocked = threshold === 0 ? true : subtotal >= targetForFree;
  const remaining = unlocked ? 0 : targetForFree - subtotal;
  const progressPercent = unlocked
    ? 100
    : Math.min(
        99,
        Math.max(0, Math.floor((subtotal / Math.max(1, targetForFree)) * 100))
      );

  return {
    itemCount,
    lineCount,
    subtotal,
    freeDeliveryThreshold: threshold,
    freeDeliveryInclusive: inclusive,
    isFreeDeliveryUnlocked: unlocked,
    amountRemainingForFreeDelivery: remaining,
    progressPercent,
    freeDeliveryState: unlocked ? 'ELIGIBLE' : 'BELOW_THRESHOLD',
    progressLabel: unlocked
      ? 'Free Delivery Eligible!'
      : `Add ₹${remaining} more for free delivery`,
    total: subtotal,
  };
}
