import type { StoreSettings } from '@/types/database';

export const STORE_TIMEZONE = 'Asia/Kolkata' as const;

export interface ISTParts {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  second: number;
  weekdayShort: string;
  isSunday: boolean;
}

export type KitchenState =
  | 'OPEN'
  | 'CLOSED_BEFORE_OPEN'
  | 'CLOSED_AFTER_HOURS'
  | 'CLOSED_FORCE';

export interface KitchenStatus {
  state: KitchenState;
  isOpen: boolean;
  canOrder: boolean;
  isPreorder: boolean;
  label: string;
  sublabel: string;
  preorderSlotLabel?: string;
}

const istFormatter = new Intl.DateTimeFormat('en-IN', {
  timeZone: STORE_TIMEZONE,
  weekday: 'short',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hourCycle: 'h23',
});

const istTimestampFormatter = new Intl.DateTimeFormat('en-IN', {
  timeZone: STORE_TIMEZONE,
  day: '2-digit',
  month: 'short',
  hour: 'numeric',
  minute: '2-digit',
  hour12: true,
});

function parseSafeInt(value: string | undefined, fallback = 0): number {
  if (!value) return fallback;
  const parsed = Number.parseInt(value, 10);
  return Number.isFinite(parsed) ? parsed : fallback;
}

/**
 * Extracts numeric date/time parts strictly in Asia/Kolkata (IST),
 * independent of the browser or server local timezone.
 */
export function getISTParts(date: Date = new Date()): ISTParts {
  const parts = istFormatter.formatToParts(date);
  const pick = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((p) => p.type === type)?.value;

  const year = parseSafeInt(pick('year'), 1970);
  const month = parseSafeInt(pick('month'), 1);
  const day = parseSafeInt(pick('day'), 1);
  const rawHour = parseSafeInt(pick('hour'), 0);
  const hour = rawHour === 24 ? 0 : rawHour;
  const minute = parseSafeInt(pick('minute'), 0);
  const second = parseSafeInt(pick('second'), 0);
  const rawWeekday = (pick('weekday') ?? '').trim();
  const weekdayShort = rawWeekday.slice(0, 3);
  const isSunday = weekdayShort.toLowerCase() === 'sun';

  return {
    year,
    month,
    day,
    hour,
    minute,
    second,
    weekdayShort,
    isSunday,
  };
}

/**
 * Formats a 24-hour IST hour (0..24) as e.g. "9:00 AM", "9:00 PM", "12:00 PM".
 */
export function formatHourIST(hour: number): string {
  const normalized = ((Math.round(hour) % 24) + 24) % 24;
  if (normalized === 0) return '12:00 AM';
  if (normalized < 12) return `${normalized}:00 AM`;
  if (normalized === 12) return '12:00 PM';
  return `${normalized - 12}:00 PM`;
}

/**
 * Formats a short compact hour label for pills, e.g. "9 am", "9 pm".
 */
export function formatCompactHourIST(hour: number): string {
  const normalized = ((Math.round(hour) % 24) + 24) % 24;
  if (normalized === 0) return '12 am';
  if (normalized < 12) return `${normalized} am`;
  if (normalized === 12) return '12 pm';
  return `${normalized - 12} pm`;
}

/**
 * Formats a date as a readable IST timestamp for WhatsApp receipts.
 */
export function formatISTTimestamp(date: Date = new Date()): string {
  return `${istTimestampFormatter.format(date)} IST`;
}

/**
 * Evaluates live kitchen availability using IST time and admin store settings.
 * Precedence:
 *   1. force_closed (blocks both live orders and pre-orders)
 *   2. hour < open_hour_ist (CLOSED_BEFORE_OPEN)
 *   3. hour >= close_hour_ist (CLOSED_AFTER_HOURS)
 *   4. open_hour_ist <= hour < close_hour_ist (OPEN)
 */
export function getKitchenStatus(
  settings: StoreSettings,
  now: Date = new Date()
): KitchenStatus {
  const openLabel = formatHourIST(settings.open_hour_ist);
  const closeLabel = formatHourIST(settings.close_hour_ist);

  if (settings.force_closed) {
    return {
      state: 'CLOSED_FORCE',
      isOpen: false,
      canOrder: false,
      isPreorder: false,
      label: 'Kitchen Temporarily Closed',
      sublabel:
        settings.closed_notice?.trim() ||
        `We're currently paused. Please check back shortly or call us.`,
    };
  }

  const ist = getISTParts(now);

  if (ist.hour < settings.open_hour_ist) {
    const slot = `Today ${openLabel}`;
    if (settings.allow_after_hours_preorder) {
      return {
        state: 'CLOSED_BEFORE_OPEN',
        isOpen: false,
        canOrder: true,
        isPreorder: true,
        label: 'Closed · Pre-Order Open',
        sublabel: `Opens ${slot} IST — reserve your meal now`,
        preorderSlotLabel: slot,
      };
    }
    return {
      state: 'CLOSED_BEFORE_OPEN',
      isOpen: false,
      canOrder: false,
      isPreorder: false,
      label: 'Closed Right Now',
      sublabel: `Opens ${slot} IST (${openLabel} – ${closeLabel})`,
    };
  }

  if (ist.hour >= settings.close_hour_ist) {
    const slot = `Tomorrow ${openLabel}`;
    if (settings.allow_after_hours_preorder) {
      return {
        state: 'CLOSED_AFTER_HOURS',
        isOpen: false,
        canOrder: true,
        isPreorder: true,
        label: 'Closed · Pre-Order Open',
        sublabel: `Opens ${slot} IST — pre-order for morning`,
        preorderSlotLabel: slot,
      };
    }
    return {
      state: 'CLOSED_AFTER_HOURS',
      isOpen: false,
      canOrder: false,
      isPreorder: false,
      label: 'Closed for Today',
      sublabel: `Reopens ${slot} IST (${openLabel} – ${closeLabel})`,
    };
  }

  return {
    state: 'OPEN',
    isOpen: true,
    canOrder: true,
    isPreorder: false,
    label: 'Open Now',
    sublabel: `Closes ${closeLabel} IST · Freshly cooked to order`,
  };
}

/**
 * Returns true when Sunday Special biryanis are unlocked (either IST Sunday
 * or manually enabled via admin override).
 */
export function isSundaySpecialUnlocked(
  settings: StoreSettings,
  now: Date = new Date()
): boolean {
  return settings.force_show_sunday_special || getISTParts(now).isSunday;
}
