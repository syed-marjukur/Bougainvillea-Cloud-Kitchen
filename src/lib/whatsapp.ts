import { DEFAULT_DELIVERY_POLICY_NOTE } from '@/lib/constants';
import { formatISTTimestamp, getISTParts, type KitchenStatus } from '@/lib/time-ist';
import type {
  CartItem,
  OptionalOrderDetails,
  PricingSummary,
  StoreSettings,
} from '@/types/database';

const SAFE_REF_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

/**
 * Generates a short readable order reference using IST month/day:
 * e.g. BCK-0105-K7M3
 */
export function generateOrderRef(now: Date = new Date()): string {
  const { month, day } = getISTParts(now);
  const mm = String(month).padStart(2, '0');
  const dd = String(day).padStart(2, '0');

  let suffix = '';
  const length = 4;
  if (
    typeof globalThis !== 'undefined' &&
    globalThis.crypto &&
    typeof globalThis.crypto.getRandomValues === 'function'
  ) {
    const bytes = new Uint8Array(length);
    globalThis.crypto.getRandomValues(bytes);
    for (let i = 0; i < length; i += 1) {
      suffix += SAFE_REF_ALPHABET[bytes[i] % SAFE_REF_ALPHABET.length];
    }
  } else {
    for (let i = 0; i < length; i += 1) {
      suffix +=
        SAFE_REF_ALPHABET[Math.floor(Math.random() * SAFE_REF_ALPHABET.length)];
    }
  }

  return `BCK-${mm}${dd}-${suffix}`;
}

export interface FormatWhatsAppMessageInput {
  orderRef: string;
  details?: OptionalOrderDetails;
  items: CartItem[];
  pricing: PricingSummary;
  settings: StoreSettings;
  kitchenStatus: KitchenStatus;
  now?: Date;
}

/**
 * Builds a clean, direct WhatsApp order message compatible across
 * Android, iOS, and WhatsApp Web — pure Items Total with zero forced fee
 * and zero payment-mode lines.
 */
export function formatWhatsAppMessage({
  orderRef,
  details,
  items,
  pricing,
  settings,
  kitchenStatus,
  now = new Date(),
}: FormatWhatsAppMessageInput): string {
  const brand = settings.brand_name || 'Bougainvillea Cloud Kitchen';
  const orderTypeLine = kitchenStatus.isPreorder
    ? `Order Type: [PRE-ORDER] ${kitchenStatus.preorderSlotLabel ? `(${kitchenStatus.preorderSlotLabel} IST)` : '(After-Hours)'}`
    : 'Order Type: [LIVE ORDER] ASAP';

  const headerLines = [
    `*NEW ORDER - ${brand}*`,
    `Ref: ${orderRef} | ${formatISTTimestamp(now)}`,
    orderTypeLine,
  ];

  const itemLines = items.map((item, idx) => {
    const portionText = item.portionNote ? ` (${item.portionNote})` : '';
    const lineTotal = Math.round(item.unitPrice) * item.quantity;
    return `${idx + 1}. ${item.name} - ${item.variantLabel}${portionText} | ${item.quantity} x ₹${Math.round(item.unitPrice)} = ₹${lineTotal}`;
  });

  const thresholdLabel = `₹${pricing.freeDeliveryThreshold}${pricing.freeDeliveryInclusive ? '+' : '+1'}`;
  const policyNote =
    settings.delivery_policy_note?.trim() || DEFAULT_DELIVERY_POLICY_NOTE;

  const deliveryLine = pricing.isFreeDeliveryUnlocked
    ? `Delivery: FREE DELIVERY ELIGIBLE (${thresholdLabel} order)`
    : `Delivery: ${policyNote} (Free delivery on ${thresholdLabel})`;

  const locality = details?.locality?.trim();
  const note = details?.note?.trim();

  const locationLines: string[] = [];
  if (locality) {
    locationLines.push(`Locality: ${locality}`);
  }
  if (note) {
    locationLines.push(`Landmark / Note: ${note}`);
  }
  if (locationLines.length === 0) {
    locationLines.push(
      'Location: (Sharing my WhatsApp live location / landmark in chat)'
    );
  }

  const closingLine = pricing.isFreeDeliveryUnlocked
    ? '_(Please confirm availability & ETA.)_'
    : '_(Please confirm availability, delivery charge if any & ETA.)_';

  return [
    headerLines.join('\n'),
    '',
    `*ITEMS (${pricing.itemCount}):*`,
    itemLines.join('\n'),
    '',
    `*Items Total: ₹${pricing.total}*`,
    deliveryLine,
    '',
    ...locationLines,
    '',
    closingLine,
  ].join('\n');
}

/**
 * Sanitizes the kitchen WhatsApp number and returns a ready-to-open wa.me URL.
 */
export function buildWhatsAppOrderUrl(
  whatsappNumber: string,
  message: string
): string {
  const digits = whatsappNumber.replace(/\D/g, '') || '916000828789';
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}
