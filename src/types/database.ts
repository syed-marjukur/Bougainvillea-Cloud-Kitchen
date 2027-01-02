export type AccentTheme = 'saffron' | 'magenta' | 'forest' | 'purple';

export type DietaryType = 'veg' | 'egg' | 'non_veg';

export interface VariantOption {
  label: string;
  portion_note?: string;
  price: number;
  is_default?: boolean;
}

export type MenuVariant = VariantOption;

export interface Category {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  accent_theme: AccentTheme;
  sort_order: number;
  is_sunday_only: boolean;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface MenuItem {
  id: string;
  category_id: string;
  slug: string;
  name: string;
  description: string | null;
  dietary_type: DietaryType;
  variants: VariantOption[];
  image_url: string | null;
  is_available: boolean;
  is_featured: boolean;
  sort_order: number;
  created_at: string;
  updated_at: string;
}

export interface StoreSettings {
  id: 1;
  brand_name: string;
  whatsapp_number: string;
  open_hour_ist: number;
  close_hour_ist: number;
  free_delivery_threshold: number;
  delivery_fee_below_threshold: number;
  delivery_policy_note: string | null;
  delivery_area_label: string;
  delivery_zones: string[];
  force_closed: boolean;
  closed_notice: string | null;
  force_show_sunday_special: boolean;
  allow_after_hours_preorder: boolean;
  updated_at: string;
}

export type CartItemKey = `${string}::${string}`;

export interface CartItem {
  key: CartItemKey;
  itemId: string;
  slug: string;
  categoryId: string;
  categorySlug: string;
  isSundayOnly: boolean;
  name: string;
  dietaryType: DietaryType;
  variantLabel: string;
  portionNote?: string;
  unitPrice: number;
  quantity: number;
  imageUrl: string | null;
}

export interface OptionalOrderDetails {
  locality?: string;
  note?: string;
}

export interface StorefrontData {
  categories: Category[];
  items: MenuItem[];
  settings: StoreSettings;
  isMockMode: boolean;
}

export type FreeDeliveryState = 'EMPTY' | 'BELOW_THRESHOLD' | 'ELIGIBLE';

export interface PricingSummary {
  itemCount: number;
  lineCount: number;
  subtotal: number;
  freeDeliveryThreshold: number;
  freeDeliveryInclusive: boolean;
  isFreeDeliveryUnlocked: boolean;
  amountRemainingForFreeDelivery: number;
  progressPercent: number;
  freeDeliveryState: FreeDeliveryState;
  progressLabel: string;
  /** Always equals subtotal (pure Items Total — no hardcoded delivery fee). */
  total: number;
}
