export interface Cafe {
  id: string;
  name: string;
  logo_url?: string | null;
  accent_colour: string; // e.g. '#E06D53'
  currency: string;      // e.g. '₹'
  timezone: string;      // e.g. 'Asia/Kolkata'
  google_review_link?: string | null;
  stamp_target: number;  // default 5
  comeback_days: number; // default 21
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
  price: number;
  earns_stamp: boolean;
  is_available: boolean;
  created_at?: string;
}

export interface OrderCartItem {
  id: string;
  name: string;
  price: number;
  quantity: number;
  earns_stamp: boolean;
  notes?: string;
}

export type OrderStatus = 'new' | 'preparing' | 'completed' | 'cancelled';

export interface Order {
  id: string;
  cafe_id: string;
  customer_id?: string | null;
  table_number: string;
  items: OrderCartItem[];
  amount: number;
  status: OrderStatus;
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
  type: string; // 'free_coffee'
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
