import { z } from 'zod';
import {
  formatISTTimestamp,
  getISTParts,
  type KitchenStatus,
} from '@/lib/time-ist';
import type {
  CartItem,
  CheckoutFormValues,
  PricingSummary,
  StoreSettings,
} from '@/types/database';

const SAFE_REF_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

/**
 * Strips spaces, dashes, brackets, leading +91 / 91 (12-digit), or leading 0 (11-digit).
 */
export function normalizeIndianPhone(raw: string): string {
  let digits = raw.replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('91')) {
    digits = digits.slice(2);
  } else if (digits.length === 11 && digits.startsWith('0')) {
    digits = digits.slice(1);
  }
  return digits;
}

export const checkoutFormSchema = z.object({
  customerName: z
    .string()
    .trim()
    .min(2, 'Please enter your name (at least 2 characters).')
    .max(60, 'Name must be 60 characters or fewer.'),
  phone: z
    .string()
    .trim()
    .transform(normalizeIndianPhone)
    .refine(
      (val) => /^[6-9]\d{9}$/.test(val),
      'Enter a valid 10-digit Indian mobile number.'
    ),
  deliveryZone: z
    .string()
    .trim()
    .min(1, 'Please select your delivery locality.'),
  landmark: z
    .string()
    .trim()
    .min(3, 'Please add a house/shop name or nearby landmark.'),
  paymentMethod: z.enum(['COD', 'UPI'], {
    message: 'Please choose Cash on Delivery or UPI on Delivery.',
  }),
  cookingInstructions: z
    .string()
    .trim()
    .max(200, 'Instructions must be 200 characters or fewer.')
    .optional()
    .default(''),
});

export type CheckoutSchemaInput = z.input<typeof checkoutFormSchema>;
export type CheckoutSchemaOutput = z.output<typeof checkoutFormSchema>;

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
  values: CheckoutFormValues;
  items: CartItem[];
  pricing: PricingSummary;
  settings: StoreSettings;
  kitchenStatus: KitchenStatus;
  now?: Date;
}

/**
 * Builds a crisp, ASCII/standard-Unicode WhatsApp order message compatible
 * with WhatsApp mobile & desktop without broken astral emojis.
 */
export function formatWhatsAppMessage({
  orderRef,
  values,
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

  const deliveryLine =
    pricing.deliveryFee === 0
      ? `Delivery: FREE DELIVERY UNLOCKED`
      : `Delivery Fee: ₹${pricing.deliveryFee} (Free on ₹${pricing.freeDeliveryThreshold}${pricing.freeDeliveryInclusive ? '+' : '+1'})`;

  const paymentLabel =
    values.paymentMethod === 'UPI' ? 'UPI on Delivery' : 'Cash on Delivery (COD)';

  const pricingLines = [
    `Subtotal: ₹${pricing.subtotal}`,
    deliveryLine,
    `*TOTAL PAYABLE: ₹${pricing.total}*`,
    `Payment Mode: ${paymentLabel}`,
  ];

  const customerLines = [
    `Name: ${values.customerName.trim()}`,
    `Phone: ${normalizeIndianPhone(values.phone)}`,
    `Locality: ${values.deliveryZone.trim()}`,
    `Landmark: ${values.landmark.trim()}`,
  ];

  const note = values.cookingInstructions?.trim();
  if (note) {
    customerLines.push(`Cooking Instructions: ${note}`);
  }

  return [
    headerLines.join('\n'),
    '',
    `*ORDER ITEMS (${pricing.itemCount}):*`,
    itemLines.join('\n'),
    '',
    ...pricingLines,
    '',
    `*DELIVERY DETAILS:*`,
    customerLines.join('\n'),
    '',
    `_(Sent via ${brand} web menu. Please confirm preparation time.)_`,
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
