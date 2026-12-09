export type DietaryType = 'veg' | 'non_veg';

export interface Cafe {
  id: string;
  name: string;
  tagline?: string | null;       // e.g. 'BAKERS & CAFE · BKT · SINCE 1969'
  location?: string | null;      // e.g. 'BKT, Lucknow'
  logo_url?: string | null;
  accent_colour: string;         // e.g. '#173A2C' (Globe Forest Green)
  gold_colour?: string | null;   // e.g. '#D4A13E' (Globe Heritage Gold)
  currency: string;              // e.g. '₹'
  timezone: string;              // e.g. 'Asia/Kolkata'
  google_review_link?: string | null;
  instagram_url?: string | null;
  upi_id?: string | null;
  stamp_target: number;          // default 5
  comeback_days: number;         // default 21
  table_count?: number;          // default 12
  wifi_ssid?: string | null;
  wifi_password?: string | null;
  automation_config?: WhatsAppAutomationConfig | null;
  offer_templates?: Record<string, string> | null;
  super_admin_pin?: string | null;
  last_autosweep_at?: string | null;
  created_at?: string;
}

export interface Customer {
  id: string;
  cafe_id: string;
  name: string;
  whatsapp_number: string; // unique per cafe, international format
  birthday_day?: number | null;
  birthday_month?: number | null;
  visit_count: number;
  last_visit_at?: string | null;
  favourite_item?: string | null;
  marketing_consent: boolean;
  consent_at?: string | null;
  created_at: string;
}

export interface MenuItem {
  id: string;
  cafe_id: string;
  name: string;
  category: string;
  price: number;                 // Full / Standard price in ₹
  half_price?: number | null;    // Optional Half (H) portion price in ₹
  dietary?: DietaryType;         // 'veg' | 'non_veg'
  earns_stamp: boolean;
  is_available: boolean;
  created_at?: string;
}

export interface OrderCartItem {
  id: string;
  menu_item_id?: string;
  name: string;
  price: number;
  quantity: number;
  earns_stamp: boolean;
  variant?: 'half' | 'full' | null;
  dietary?: DietaryType;
  notes?: string;
}

export type OrderStatus = 'new' | 'preparing' | 'completed' | 'cancelled';
export type PaymentStatus = 'pending' | 'paid';
export type PaymentMethod = 'upi' | 'card' | 'cash' | 'counter';

export interface Order {
  id: string;
  cafe_id: string;
  customer_id?: string | null;
  table_number: string;
  items: OrderCartItem[];
  amount: number;
  status: OrderStatus;
  payment_status?: PaymentStatus;
  payment_method?: PaymentMethod;
  payment_ref?: string | null;
  paid_at?: string | null;
  notes?: string | null;
  created_at: string;
}

export interface Stamp {
  id: string;
  cafe_id: string;
  customer_id: string;
  order_id?: string | null;
  created_at: string;
}

export type RewardStatus = 'active' | 'redeemed' | 'expired';

export interface Reward {
  id: string;
  cafe_id: string;
  customer_id: string;
  code: string; // FREE-XXXX
  type: string; // 'free_tea'
  status: RewardStatus;
  expires_at?: string | null;
  redeemed_at?: string | null;
  created_at: string;
}

export interface Review {
  id: string;
  cafe_id: string;
  customer_id?: string | null;
  channel: string; // 'google'
  requested_at: string;
  clicked_at?: string | null;
}

export interface Offer {
  id: string;
  cafe_id: string;
  customer_id: string;
  type: string;
  message: string;
  sent_at: string;
  returned_at?: string | null;
}

export interface WhatsAppAutomationConfig {
  auto_order_confirmation: boolean;
  auto_order_ready: boolean;
  auto_stamp_reward: boolean;
  auto_comeback: boolean;
  auto_birthday: boolean;
  auto_review_2h: boolean;
  auto_scheduler_enabled: boolean;
  whatsapp_provider: 'auto_edge_or_cloud' | 'twilio' | 'wa_web_fallback';
  business_whatsapp_number?: string;
  webhook_endpoint?: string;
  auto_open_wa_fallback?: boolean;
}

export interface WhatsAppLog {
  id: string;
  cafe_id: string;
  customer_id: string;
  customer_name: string;
  whatsapp_number: string;
  template_name: string;
  message: string;
  provider: string;
  status: 'sent' | 'simulated' | 'queued' | 'skipped' | 'failed';
  message_id?: string;
  created_at: string;
}
