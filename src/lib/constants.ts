export const BRAND_NAME = 'Bougainvillea Cloud Kitchen';

export const BRAND_TAGLINES = [
  'Good Food, Good Mood',
  'Freshly Cooked Always',
  'Real Ingredients, Homemade Taste With Love',
  'Quality Ingredients • Homemade Taste • Hygienic & Fresh',
  'Rice • Spices • Happiness',
  'Wholesome Meals',
] as const;

export const DEFAULT_WHATSAPP_NUMBER = '916000828789';
export const DEFAULT_OPEN_HOUR_IST = 9;
export const DEFAULT_CLOSE_HOUR_IST = 21;

export const DEFAULT_FREE_DELIVERY_MIN = 350;
export const FREE_DELIVERY_INCLUSIVE = true;
export const DEFAULT_DELIVERY_POLICY_NOTE =
  'Delivery charge (if any) confirmed by kitchen on WhatsApp';

export const DELIVERY_AREA_LABEL = 'Jorhat Bypass to Dergaon';
export const OTHER_ZONE_LABEL = 'Other (within Jorhat Bypass - Dergaon)';

export const DEFAULT_DELIVERY_ZONES: string[] = [
  'Jorhat Bypass',
  'Choladhara / Tarajan Edge',
  'Pulibor',
  'Kenduguri',
  'Kokilamukh Rd Jn',
  'Dhekorgorah',
  'Kakodonga',
  'Dergaon Chariali',
  'Dergaon Town / PTC',
  OTHER_ZONE_LABEL,
];

export const MAX_ITEM_VARIANT_QTY = 20;
export const MAX_TOTAL_ITEMS = 50;
export const MAX_CART_VALUE_INR = 25000;

export const DIETARY_BADGE_MODE: 'cloud_kitchen' | 'strict_fssai' = 'cloud_kitchen';

export const CACHE_TAGS = {
  MENU: 'menu',
  MENU_ITEMS: 'menu-items',
  CATEGORIES: 'categories',
  STORE_SETTINGS: 'store-settings',
} as const;

export const IMAGE_MAX_WIDTH = 900;
export const IMAGE_TARGET_MAX_BYTES = 140_000;
