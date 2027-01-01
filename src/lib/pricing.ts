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
  settings: Pick<
    StoreSettings,
    'free_delivery_threshold' | 'delivery_fee_below_threshold'
  >,
  options?: { freeDeliveryInclusive?: boolean }
): PricingSummary {
  const inclusive = options?.freeDeliveryInclusive ?? FREE_DELIVERY_INCLUSIVE;
  const threshold = Math.max(0, Math.round(settings.free_delivery_threshold));
  const baseFee = Math.max(0, Math.round(settings.delivery_fee_below_threshold));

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
      deliveryFee: 0,
      isFreeDeliveryUnlocked: false,
      amountRemainingForFreeDelivery: threshold,
      progressPercent: 0,
      freeDeliveryState: baseFee === 0 ? 'DELIVERY_ALWAYS_FREE' : 'EMPTY',
      progressLabel:
        baseFee === 0
          ? 'Free delivery on all orders'
          : `Free delivery on orders ${inclusive ? 'of' : 'above'} ₹${threshold}${inclusive ? '+' : ''}`,
      total: 0,
    };
  }

  if (baseFee === 0) {
    return {
      itemCount,
      lineCount,
      subtotal,
      freeDeliveryThreshold: threshold,
      freeDeliveryInclusive: inclusive,
      deliveryFee: 0,
      isFreeDeliveryUnlocked: true,
      amountRemainingForFreeDelivery: 0,
      progressPercent: 100,
      freeDeliveryState: 'DELIVERY_ALWAYS_FREE',
      progressLabel: 'Free Delivery Unlocked!',
      total: subtotal,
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
  const deliveryFee = unlocked ? 0 : baseFee;

  return {
    itemCount,
    lineCount,
    subtotal,
    freeDeliveryThreshold: threshold,
    freeDeliveryInclusive: inclusive,
    deliveryFee,
    isFreeDeliveryUnlocked: unlocked,
    amountRemainingForFreeDelivery: remaining,
    progressPercent,
    freeDeliveryState: unlocked ? 'UNLOCKED' : 'BELOW_THRESHOLD',
    progressLabel: unlocked
      ? 'Free Delivery Unlocked!'
      : `Add ₹${remaining} more for Free Delivery`,
    total: subtotal + deliveryFee,
  };
}
