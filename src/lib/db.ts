import { supabase, isSupabaseConfigured, ensureSupabaseInitialized } from './supabase';
import { idbGet, idbSet } from './idb';
import {
  Cafe,
  MenuItem,
  Customer,
  Order,
  Stamp,
  Reward,
  OrderCartItem,
  OrderStatus,
  Offer,
  PaymentStatus,
  PaymentMethod,
  WhatsAppAutomationConfig,
  WhatsAppLog,
} from '../types/database';
import {
  DEMO_CAFE_ID,
  INITIAL_CAFE,
  INITIAL_MENU_ITEMS,
  INITIAL_CUSTOMERS,
  INITIAL_STAMPS,
  INITIAL_REWARDS,
  GLOBE_GOOGLE_REVIEW_URL,
  GLOBE_INSTAGRAM_URL,
  generateInitialOrders,
} from './mockData';

export const DEFAULT_AUTOMATION_CONFIG: WhatsAppAutomationConfig = {
  auto_order_confirmation: true,
  auto_order_ready: true,
  auto_stamp_reward: true,
  auto_comeback: true,
  auto_birthday: true,
  auto_review_2h: true,
  auto_scheduler_enabled: true,
  whatsapp_provider: 'auto_edge_or_cloud',
  business_whatsapp_number: '+919876500000',
  webhook_endpoint: '',
  auto_open_wa_fallback: false,
};

export interface OfferTemplates {
  comeback: string;
  birthday: string;
  review: string;
  order_confirmation?: string;
  order_ready?: string;
}

export const DEFAULT_OFFER_TEMPLATES: OfferTemplates = {
  comeback:
    "Hi {name}! ☕ We've missed you at {cafe_name}! Your favourite {favourite_item} is waiting for you in BKT. Show this message for 20% off your next order! Code: {code}. Valid for 7 days.",
  birthday:
    "Happy Birthday {name}! 🎂 Celebrate your special day at {cafe_name} with a complimentary pastry or coffee on us! Show code: {code}. Valid this month.",
  review:
    "Hi {name}, thanks for visiting {cafe_name} today! ⭐ Loved your food & coffee? Leave us a quick Google review: {review_link} & follow us on Instagram {instagram_url}",
  order_confirmation:
    "Hi {name}! ✅ Your order #{order_id} (Table {table}, {amount}) at {cafe_name} is confirmed and sent to our kitchen! Track your order & stamp card live.",
  order_ready:
    "Hi {name}! ☕ Your order #{order_id} at {cafe_name} is ready & completed! Stamps: {stamps}/{stamp_target}.{reward_text} ⭐ Leave a Google review: {review_link} | 📸 Instagram: {instagram_url}",
};

interface LocalStore {
  cafe: Cafe;
  menuItems: MenuItem[];
  customers: Customer[];
  orders: Order[];
  stamps: Stamp[];
  rewards: Reward[];
  offers: Offer[];
  whatsappLogs: WhatsAppLog[];
}

// Persistent local IndexedDB store (used when Supabase env vars are not set — NEVER stored in localStorage)
const STORE_IDB_KEY = 'globe_cafe_store_v1';
let memoryStore: LocalStore | null = null;
let idbHydrationPromise: Promise<void> | null = null;
let idbHydrated = false;
let cachedCafeConfig: {
  automation_config?: WhatsAppAutomationConfig;
  offer_templates?: OfferTemplates;
  super_admin_pin?: string;
  last_autosweep_at?: string;
} = {};

function createInitialMemoryStore(): LocalStore {
  return {
    cafe: { ...INITIAL_CAFE },
    menuItems: INITIAL_MENU_ITEMS.map(m => ({ ...m })),
    customers: INITIAL_CUSTOMERS.map(c => ({ ...c })),
    orders: generateInitialOrders(),
    stamps: INITIAL_STAMPS.map(s => ({ ...s })),
    rewards: INITIAL_REWARDS.map(r => ({ ...r })),
    offers: [],
    whatsappLogs: [],
  };
}

function loadLocalStore(): LocalStore {
  if (!memoryStore) {
    memoryStore = createInitialMemoryStore();
  }
  return memoryStore;
}

async function ensureLocalStoreHydrated(): Promise<void> {
  if (idbHydrated) return;
  if (idbHydrationPromise) return idbHydrationPromise;

  idbHydrationPromise = (async () => {
    try {
      const saved = await idbGet<LocalStore>(STORE_IDB_KEY);
      if (saved && saved.cafe && Array.isArray(saved.menuItems) && Array.isArray(saved.orders)) {
        memoryStore = saved;
        idbHydrated = true;
        notifyOrderListeners();
        notifyCustomerListeners();
        if (typeof window !== 'undefined') {
          window.dispatchEvent(new Event('cafeloop_store_update'));
        }
        return;
      }
    } catch {
      // Fallback safely to initial store
    }

    if (!memoryStore) {
      memoryStore = createInitialMemoryStore();
    }
    idbHydrated = true;
    idbSet(STORE_IDB_KEY, memoryStore).catch(() => {});
  })();

  return idbHydrationPromise;
}

async function ensureDatabaseReady(): Promise<void> {
  await ensureSupabaseInitialized();
  if (!isSupabaseConfigured) {
    await ensureLocalStoreHydrated();
  }
}

function isMissingTableError(err: any): boolean {
  const msg = String(err?.message || '');
  return Boolean(
    err?.code === 'PGRST205' ||
      err?.code === '42P01' ||
      msg.includes('schema cache') ||
      msg.includes('Could not find the table') ||
      msg.includes('does not exist')
  );
}

let autoSchemaPromise: Promise<{ ok: boolean; autoSetupAvailable?: boolean; error?: string }> | null = null;
let didAutoSeedMenu = false;

function isMissingColumnError(err: any): boolean {
  const msg = String(err?.message || '');
  return Boolean(
    err?.code === '42703' ||
      err?.code === 'PGRST204' ||
      msg.includes('column')
  );
}

async function tryAutoInitializeSchema(force: boolean = false): Promise<{
  ok: boolean;
  autoSetupAvailable?: boolean;
  error?: string;
}> {
  if (force) {
    autoSchemaPromise = null;
  }
  if (autoSchemaPromise) return autoSchemaPromise;

  autoSchemaPromise = (async () => {
    try {
      const res = await fetch('/api/init-db', { method: 'POST', cache: 'no-store' });
      const contentType = res.headers.get('content-type') || '';
      if (res.ok && contentType.includes('application/json')) {
        const data = await res.json();
        if (data?.ok) {
          await db.seedSupabaseDatabase(DEMO_CAFE_ID);
          return { ok: true, autoSetupAvailable: true };
        }
        return {
          ok: false,
          autoSetupAvailable: Boolean(data?.autoSetupAvailable),
          error: data?.error || 'Auto database initialization did not succeed.',
        };
      }
      return {
        ok: false,
        autoSetupAvailable: false,
        error: 'Database initializer endpoint not available.',
      };
    } catch (err: any) {
      return {
        ok: false,
        autoSetupAvailable: false,
        error: err?.message || 'Failed contacting database initializer.',
      };
    }
  })();

  const result = await autoSchemaPromise;
  if (!result.ok) {
    autoSchemaPromise = null;
  }
  return result;
}

// Kick off hydration cleanly on startup
ensureLocalStoreHydrated().catch(() => {});

// Cross-tab in-memory + IndexedDB sync channel (no localStorage used)
const syncChannel: BroadcastChannel | null =
  typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel('globe_cafe_sync') : null;

// In-memory subscribers
type OrderListener = (orders: Order[]) => void;
type CustomerListener = (customers: Customer[]) => void;
const orderListeners = new Set<OrderListener>();
const customerListeners = new Set<CustomerListener>();

function notifyOrderListeners() {
  const store = loadLocalStore();
  orderListeners.forEach(listener => listener([...store.orders]));
}

function notifyCustomerListeners() {
  const store = loadLocalStore();
  const sorted = [...store.customers].sort(
    (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
  );
  customerListeners.forEach(listener => listener(sorted));
}

function saveLocalStore(store: LocalStore, broadcast: boolean = true) {
  memoryStore = store;
  idbHydrated = true;
  idbSet(STORE_IDB_KEY, store).catch(() => {});
  window.dispatchEvent(new Event('cafeloop_store_update'));
  notifyCustomerListeners();
  if (broadcast && syncChannel) {
    try {
      syncChannel.postMessage({ type: 'SYNC_STORE', store });
    } catch {
      // ignore serialization edge cases
    }
  }
}

if (syncChannel) {
  syncChannel.onmessage = event => {
    if (event.data?.type === 'SYNC_STORE' && event.data.store) {
      memoryStore = event.data.store;
      idbHydrated = true;
      idbSet(STORE_IDB_KEY, event.data.store).catch(() => {});
      notifyOrderListeners();
      notifyCustomerListeners();
      window.dispatchEvent(new Event('cafeloop_store_update'));
    }
  };
}

export const db = {
  isUsingSupabase(): boolean {
    return isSupabaseConfigured;
  },

  async autoInitializeSupabaseSchema(): Promise<{
    ok: boolean;
    autoSetupAvailable?: boolean;
    error?: string;
  }> {
    await ensureDatabaseReady();
    return tryAutoInitializeSchema();
  },

  // ================= DATABASE HEALTH & SEED =================
  async getDatabaseHealth(cafeId: string = DEMO_CAFE_ID): Promise<{
    configured: boolean;
    connected: boolean;
    cafeExists: boolean;
    menuCount: number;
    customerCount: number;
    orderCount: number;
    logCount: number;
    error?: string;
  }> {
    await ensureDatabaseReady();
    if (!isSupabaseConfigured || !supabase) {
      return {
        configured: false,
        connected: false,
        cafeExists: false,
        menuCount: 0,
        customerCount: 0,
        orderCount: 0,
        logCount: 0,
        error: 'Supabase environment variables (VITE_SUPABASE_URL & VITE_SUPABASE_ANON_KEY) are not configured.',
      };
    }

    try {
      let [cafeRes, menuRes, custRes, ordRes, logRes] = await Promise.all([
        supabase.from('cafes').select('id', { count: 'exact', head: true }).eq('id', cafeId),
        supabase.from('menu_items').select('id', { count: 'exact', head: true }).eq('cafe_id', cafeId),
        supabase.from('customers').select('id', { count: 'exact', head: true }).eq('cafe_id', cafeId),
        supabase.from('orders').select('id', { count: 'exact', head: true }).eq('cafe_id', cafeId),
        supabase.from('whatsapp_logs').select('id', { count: 'exact', head: true }).eq('cafe_id', cafeId),
      ]);

      if (cafeRes.error && isMissingTableError(cafeRes.error)) {
        const init = await tryAutoInitializeSchema();
        if (init.ok) {
          [cafeRes, menuRes, custRes, ordRes, logRes] = await Promise.all([
            supabase.from('cafes').select('id', { count: 'exact', head: true }).eq('id', cafeId),
            supabase.from('menu_items').select('id', { count: 'exact', head: true }).eq('cafe_id', cafeId),
            supabase.from('customers').select('id', { count: 'exact', head: true }).eq('cafe_id', cafeId),
            supabase.from('orders').select('id', { count: 'exact', head: true }).eq('cafe_id', cafeId),
            supabase.from('whatsapp_logs').select('id', { count: 'exact', head: true }).eq('cafe_id', cafeId),
          ]);
        }
      }

      if (cafeRes.error) {
        return {
          configured: true,
          connected: false,
          cafeExists: false,
          menuCount: 0,
          customerCount: 0,
          orderCount: 0,
          logCount: 0,
          error: isMissingTableError(cafeRes.error)
            ? 'Supabase tables not created yet. Click "Auto-Setup Tables" or run supabase/schema.sql in your Supabase SQL Editor.'
            : cafeRes.error.message,
        };
      }

      return {
        configured: true,
        connected: true,
        cafeExists: (cafeRes.count || 0) > 0,
        menuCount: menuRes.count || 0,
        customerCount: custRes.count || 0,
        orderCount: ordRes.count || 0,
        logCount: logRes.count || 0,
      };
    } catch (err: any) {
      return {
        configured: true,
        connected: false,
        cafeExists: false,
        menuCount: 0,
        customerCount: 0,
        orderCount: 0,
        logCount: 0,
        error: err?.message || 'Database connection check failed',
      };
    }
  },

  async seedSupabaseDatabase(cafeId: string = DEMO_CAFE_ID): Promise<{ success: boolean; error?: string }> {
    if (!isSupabaseConfigured || !supabase) {
      return { success: false, error: 'Supabase is not configured.' };
    }

    try {
      // 1. Insert default cafe row only if it does not exist yet (preserve customized branding)
      const { error: cafeErr } = await supabase.from('cafes').upsert(
        {
          id: cafeId,
          name: INITIAL_CAFE.name,
          tagline: INITIAL_CAFE.tagline,
          location: INITIAL_CAFE.location,
          logo_url: INITIAL_CAFE.logo_url,
          accent_colour: INITIAL_CAFE.accent_colour,
          gold_colour: INITIAL_CAFE.gold_colour,
          currency: INITIAL_CAFE.currency,
          timezone: INITIAL_CAFE.timezone,
          google_review_link: INITIAL_CAFE.google_review_link,
          instagram_url: INITIAL_CAFE.instagram_url,
          upi_id: INITIAL_CAFE.upi_id,
          stamp_target: INITIAL_CAFE.stamp_target,
          comeback_days: INITIAL_CAFE.comeback_days,
          table_count: INITIAL_CAFE.table_count,
          wifi_ssid: INITIAL_CAFE.wifi_ssid,
          wifi_password: INITIAL_CAFE.wifi_password,
        },
        { onConflict: 'id', ignoreDuplicates: true }
      );
      if (cafeErr) return { success: false, error: cafeErr.message };

      // 2. Upsert all 117 Globe menu items
      const { error: menuErr } = await supabase.from('menu_items').upsert(
        INITIAL_MENU_ITEMS.map(m => ({
          id: m.id,
          cafe_id: cafeId,
          name: m.name,
          category: m.category,
          price: m.price,
          half_price: m.half_price ?? null,
          dietary: m.dietary ?? 'veg',
          earns_stamp: m.earns_stamp,
          is_available: m.is_available,
        }))
      );
      if (menuErr) return { success: false, error: menuErr.message };

      window.dispatchEvent(new Event('cafeloop_store_update'));
      return { success: true };
    } catch (err: any) {
      return { success: false, error: err?.message || 'Seeding failed' };
    }
  },

  // ================= CAFE =================
  async getCafe(cafeId: string = DEMO_CAFE_ID): Promise<Cafe> {
    await ensureDatabaseReady();
    if (isSupabaseConfigured && supabase) {
      let { data, error } = await supabase
        .from('cafes')
        .select('*')
        .eq('id', cafeId)
        .maybeSingle();

      // Auto-initialize Supabase tables on first connection if schema hasn't been created yet
      if (error && isMissingTableError(error)) {
        const init = await tryAutoInitializeSchema();
        if (init.ok) {
          const retry = await supabase
            .from('cafes')
            .select('*')
            .eq('id', cafeId)
            .maybeSingle();
          data = retry.data;
          error = retry.error;
        }
      }

      // Auto-seed Globe cafe + 117 menu items if Supabase schema exists but row isn't inserted yet
      if (!error && !data) {
        const seedRes = await this.seedSupabaseDatabase(cafeId);
        if (seedRes.success) {
          const retry = await supabase
            .from('cafes')
            .select('*')
            .eq('id', cafeId)
            .maybeSingle();
          data = retry.data;
          error = retry.error;
        }
      }

      if (!error && data) {
        const cafeRow = data as Cafe;
        if (!cafeRow.upi_id) {
          cafeRow.upi_id = INITIAL_CAFE.upi_id;
        }
        cachedCafeConfig = {
          automation_config: (cafeRow.automation_config as WhatsAppAutomationConfig) || undefined,
          offer_templates: (cafeRow.offer_templates as unknown as OfferTemplates) || undefined,
          super_admin_pin: cafeRow.super_admin_pin || undefined,
          last_autosweep_at: cafeRow.last_autosweep_at || undefined,
        };
        return cafeRow;
      }
    }

    const store = loadLocalStore();
    return store.cafe;
  },

  async updateCafe(cafeId: string, updates: Partial<Cafe>): Promise<Cafe> {
    await ensureDatabaseReady();
    if (isSupabaseConfigured && supabase) {
      let { data, error } = await supabase
        .from('cafes')
        .update(updates)
        .eq('id', cafeId)
        .select()
        .maybeSingle();

      if (!error && !data) {
        // Row may not have been seeded yet
        await this.seedSupabaseDatabase(cafeId);
        const retry = await supabase
          .from('cafes')
          .update(updates)
          .eq('id', cafeId)
          .select()
          .maybeSingle();
        data = retry.data;
        error = retry.error;
      }

      if (error && (isMissingTableError(error) || isMissingColumnError(error))) {
        const init = await tryAutoInitializeSchema(true);
        if (init.ok) {
          const retry = await supabase
            .from('cafes')
            .update(updates)
            .eq('id', cafeId)
            .select()
            .maybeSingle();
          data = retry.data;
          error = retry.error;
        }
      }

      if (!error && data) {
        const cafeRow = data as Cafe;
        cachedCafeConfig = {
          automation_config: (cafeRow.automation_config as WhatsAppAutomationConfig) || cachedCafeConfig.automation_config,
          offer_templates: (cafeRow.offer_templates as unknown as OfferTemplates) || cachedCafeConfig.offer_templates,
          super_admin_pin: cafeRow.super_admin_pin || cachedCafeConfig.super_admin_pin,
          last_autosweep_at: cafeRow.last_autosweep_at || cachedCafeConfig.last_autosweep_at,
        };
        window.dispatchEvent(new Event('cafeloop_store_update'));
        return cafeRow;
      }
      if (error) {
        console.error('Supabase updateCafe error:', error);
        throw new Error(`Could not save settings to database: ${error.message}`);
      }
    }

    const store = loadLocalStore();
    store.cafe = { ...store.cafe, ...updates };
    saveLocalStore(store);
    return store.cafe;
  },

  // ================= MENU ITEMS =================
  async getMenuItems(cafeId: string = DEMO_CAFE_ID): Promise<MenuItem[]> {
    await ensureDatabaseReady();
    if (isSupabaseConfigured && supabase) {
      let { data, error } = await supabase
        .from('menu_items')
        .select('*')
        .eq('cafe_id', cafeId)
        .order('category')
        .order('name');

      if (error && isMissingTableError(error)) {
        const init = await tryAutoInitializeSchema();
        if (init.ok) {
          const retry = await supabase
            .from('menu_items')
            .select('*')
            .eq('cafe_id', cafeId)
            .order('category')
            .order('name');
          data = retry.data;
          error = retry.error;
        }
      }

      if (!error && data && data.length === 0 && !didAutoSeedMenu) {
        didAutoSeedMenu = true;
        const seedRes = await this.seedSupabaseDatabase(cafeId);
        if (seedRes.success) {
          const retry = await supabase
            .from('menu_items')
            .select('*')
            .eq('cafe_id', cafeId)
            .order('category')
            .order('name');
          data = retry.data;
          error = retry.error;
        }
      }

      if (!error && data && data.length > 0) {
        return (data as MenuItem[]).filter(item => item.is_available);
      }
    }

    const store = loadLocalStore();
    return store.menuItems.filter(item => item.cafe_id === cafeId && item.is_available);
  },

  async getAllMenuItems(cafeId: string = DEMO_CAFE_ID): Promise<MenuItem[]> {
    await ensureDatabaseReady();
    if (isSupabaseConfigured && supabase) {
      let { data, error } = await supabase
        .from('menu_items')
        .select('*')
        .eq('cafe_id', cafeId)
        .order('category')
        .order('name');

      if (error && isMissingTableError(error)) {
        const init = await tryAutoInitializeSchema();
        if (init.ok) {
          const retry = await supabase
            .from('menu_items')
            .select('*')
            .eq('cafe_id', cafeId)
            .order('category')
            .order('name');
          data = retry.data;
          error = retry.error;
        }
      }

      if (!error && data && data.length === 0 && !didAutoSeedMenu) {
        didAutoSeedMenu = true;
        const seedRes = await this.seedSupabaseDatabase(cafeId);
        if (seedRes.success) {
          const retry = await supabase
            .from('menu_items')
            .select('*')
            .eq('cafe_id', cafeId)
            .order('category')
            .order('name');
          data = retry.data;
          error = retry.error;
        }
      }

      if (!error && data && data.length > 0) return data as MenuItem[];
    }

    const store = loadLocalStore();
    return store.menuItems.filter(item => item.cafe_id === cafeId);
  },

  async createMenuItem(
    itemData: Omit<MenuItem, 'id' | 'created_at'>
  ): Promise<MenuItem> {
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase
        .from('menu_items')
        .insert({
          cafe_id: itemData.cafe_id,
          name: itemData.name,
          category: itemData.category,
          price: itemData.price,
          half_price: itemData.half_price ?? null,
          dietary: itemData.dietary ?? 'veg',
          earns_stamp: itemData.earns_stamp,
          is_available: itemData.is_available,
        })
        .select()
        .single();
      if (error) throw new Error(error.message);
      if (data) {
        window.dispatchEvent(new Event('cafeloop_store_update'));
        return data as MenuItem;
      }
    }

    const newItem: MenuItem = {
      ...itemData,
      id: `m-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
      created_at: new Date().toISOString(),
    };
    const store = loadLocalStore();
    store.menuItems.push(newItem);
    saveLocalStore(store);
    return newItem;
  },

  async updateMenuItem(
    id: string,
    updates: Partial<Omit<MenuItem, 'id' | 'cafe_id'>>
  ): Promise<MenuItem> {
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase
        .from('menu_items')
        .update(updates)
        .eq('id', id)
        .select()
        .single();
      if (error) throw new Error(error.message);
      if (data) {
        window.dispatchEvent(new Event('cafeloop_store_update'));
        return data as MenuItem;
      }
    }

    const store = loadLocalStore();
    const index = store.menuItems.findIndex(i => i.id === id);
    if (index !== -1) {
      store.menuItems[index] = { ...store.menuItems[index], ...updates };
      saveLocalStore(store);
      return store.menuItems[index];
    }
    throw new Error(`Menu item ${id} not found`);
  },

  async deleteMenuItem(id: string): Promise<boolean> {
    if (isSupabaseConfigured && supabase) {
      const { error } = await supabase
        .from('menu_items')
        .delete()
        .eq('id', id);
      if (error) {
        console.error('Supabase failed to delete menu item:', error);
        return false;
      }
      window.dispatchEvent(new Event('cafeloop_store_update'));
      return true;
    }

    const store = loadLocalStore();
    store.menuItems = store.menuItems.filter(i => i.id !== id);
    saveLocalStore(store);
    return true;
  },

  // ================= CUSTOMERS =================
  async getCustomerById(customerId: string): Promise<Customer | null> {
    await ensureDatabaseReady();
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase
        .from('customers')
        .select('*')
        .eq('id', customerId)
        .single();
      if (!error && data) return data as Customer;
    }

    const store = loadLocalStore();
    return store.customers.find(c => c.id === customerId) || null;
  },

  async findOrCreateCustomer(
    cafeId: string,
    customerData: {
      name: string;
      whatsapp_number: string;
      marketing_consent: boolean;
      birthday_day?: number | null;
      birthday_month?: number | null;
    }
  ): Promise<Customer> {
    await ensureDatabaseReady();
    const cleanNumber = customerData.whatsapp_number.trim();

    if (isSupabaseConfigured && supabase) {
      // Try to find existing
      const { data: existing } = await supabase
        .from('customers')
        .select('*')
        .eq('cafe_id', cafeId)
        .eq('whatsapp_number', cleanNumber)
        .maybeSingle();

      if (existing) {
        if (
          customerData.marketing_consent !== existing.marketing_consent ||
          (customerData.name && customerData.name !== existing.name)
        ) {
          const { data: updated } = await supabase
            .from('customers')
            .update({
              marketing_consent: customerData.marketing_consent,
              consent_at: customerData.marketing_consent ? new Date().toISOString() : existing.consent_at,
              name: customerData.name || existing.name,
            })
            .eq('id', existing.id)
            .select()
            .single();
          return (updated || existing) as Customer;
        }
        return existing as Customer;
      }

      // Create new customer
      let { data: created, error } = await supabase
        .from('customers')
        .insert({
          cafe_id: cafeId,
          name: customerData.name,
          whatsapp_number: cleanNumber,
          marketing_consent: customerData.marketing_consent,
          consent_at: customerData.marketing_consent ? new Date().toISOString() : null,
          birthday_day: customerData.birthday_day || null,
          birthday_month: customerData.birthday_month || null,
          visit_count: 0,
        })
        .select()
        .single();

      // Auto-initialize schema & seed cafe if tables aren't created yet
      if (error && (isMissingTableError(error) || error.code === '23503')) {
        const init = await tryAutoInitializeSchema();
        if (init.ok) {
          await this.seedSupabaseDatabase(cafeId);
          const retry = await supabase
            .from('customers')
            .insert({
              cafe_id: cafeId,
              name: customerData.name,
              whatsapp_number: cleanNumber,
              marketing_consent: customerData.marketing_consent,
              consent_at: customerData.marketing_consent ? new Date().toISOString() : null,
              birthday_day: customerData.birthday_day || null,
              birthday_month: customerData.birthday_month || null,
              visit_count: 0,
            })
            .select()
            .single();
          created = retry.data;
          error = retry.error;
        } else if (isMissingTableError(error)) {
          throw new Error(
            init.autoSetupAvailable === false
              ? 'Database tables are not created yet. Please run supabase/schema.sql in your Supabase SQL Editor.'
              : `Database setup needed: ${init.error || error.message}`
          );
        }
      }

      if (!error && created) {
        window.dispatchEvent(new Event('cafeloop_store_update'));
        return created as Customer;
      }
      if (error) {
        console.error('Supabase findOrCreateCustomer error:', error);
        throw new Error(`Database error saving customer: ${error.message}`);
      }
    }

    // In-memory store (when Supabase is not configured)
    const store = loadLocalStore();
    const existingIndex = store.customers.findIndex(
      c => c.cafe_id === cafeId && c.whatsapp_number === cleanNumber
    );

    if (existingIndex >= 0) {
      const existing = store.customers[existingIndex];
      const updated: Customer = {
        ...existing,
        name: customerData.name || existing.name,
        marketing_consent: customerData.marketing_consent,
        consent_at: customerData.marketing_consent ? new Date().toISOString() : existing.consent_at,
      };
      store.customers[existingIndex] = updated;
      saveLocalStore(store);
      return updated;
    }

    const newCustomer: Customer = {
      id: `c_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      cafe_id: cafeId,
      name: customerData.name,
      whatsapp_number: cleanNumber,
      birthday_day: customerData.birthday_day || null,
      birthday_month: customerData.birthday_month || null,
      visit_count: 0,
      last_visit_at: null,
      favourite_item: null,
      marketing_consent: customerData.marketing_consent,
      consent_at: customerData.marketing_consent ? new Date().toISOString() : null,
      created_at: new Date().toISOString(),
    };

    store.customers.unshift(newCustomer);
    saveLocalStore(store);
    return newCustomer;
  },

  async getAllCustomers(cafeId: string = DEMO_CAFE_ID): Promise<Customer[]> {
    await ensureDatabaseReady();
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase
        .from('customers')
        .select('*')
        .eq('cafe_id', cafeId)
        .order('created_at', { ascending: false });
      if (!error && data) return data as Customer[];
    }

    const store = loadLocalStore();
    return store.customers
      .filter(c => c.cafe_id === cafeId)
      .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
  },

  async getCustomerStats(
    customerId: string
  ): Promise<{ orderCount: number; stampCount: number; rewardCount: number; offerCount: number }> {
    if (isSupabaseConfigured && supabase) {
      const [ordersRes, stampsRes, rewardsRes, offersRes] = await Promise.all([
        supabase.from('orders').select('id', { count: 'exact', head: true }).eq('customer_id', customerId),
        supabase.from('stamps').select('id', { count: 'exact', head: true }).eq('customer_id', customerId),
        supabase.from('rewards').select('id', { count: 'exact', head: true }).eq('customer_id', customerId),
        supabase.from('offers').select('id', { count: 'exact', head: true }).eq('customer_id', customerId),
      ]);
      return {
        orderCount: ordersRes.count || 0,
        stampCount: stampsRes.count || 0,
        rewardCount: rewardsRes.count || 0,
        offerCount: offersRes.count || 0,
      };
    }

    const store = loadLocalStore();
    return {
      orderCount: store.orders.filter(o => o.customer_id === customerId).length,
      stampCount: store.stamps.filter(s => s.customer_id === customerId).length,
      rewardCount: store.rewards.filter(r => r.customer_id === customerId).length,
      offerCount: store.offers.filter(of => of.customer_id === customerId).length,
    };
  },

  async deleteCustomer(
    customerId: string
  ): Promise<{
    success: boolean;
    deletedOrders: number;
    deletedStamps: number;
    deletedRewards: number;
    deletedOffers: number;
  }> {
    let deletedOrders = 0;
    let deletedStamps = 0;
    let deletedRewards = 0;
    let deletedOffers = 0;

    if (isSupabaseConfigured && supabase) {
      try {
        // 1. Delete orders belonging to customer
        const { data: ords } = await supabase
          .from('orders')
          .delete()
          .eq('customer_id', customerId)
          .select('id');
        deletedOrders = ords?.length || 0;

        // 2. Delete stamps
        const { data: stps } = await supabase
          .from('stamps')
          .delete()
          .eq('customer_id', customerId)
          .select('id');
        deletedStamps = stps?.length || 0;

        // 3. Delete rewards
        const { data: rews } = await supabase
          .from('rewards')
          .delete()
          .eq('customer_id', customerId)
          .select('id');
        deletedRewards = rews?.length || 0;

        // 4. Delete offers
        const { data: offs } = await supabase
          .from('offers')
          .delete()
          .eq('customer_id', customerId)
          .select('id');
        deletedOffers = offs?.length || 0;

        // 5. Delete reviews if any
        await supabase
          .from('reviews')
          .delete()
          .eq('customer_id', customerId);

        // 6. Delete customer record
        const { error } = await supabase
          .from('customers')
          .delete()
          .eq('id', customerId);

        if (error) {
          console.error('Supabase failed to delete customer:', error);
          return { success: false, deletedOrders, deletedStamps, deletedRewards, deletedOffers };
        }

        return {
          success: true,
          deletedOrders,
          deletedStamps,
          deletedRewards,
          deletedOffers,
        };
      } catch (e) {
        console.warn('Error during Supabase customer cascade deletion:', e);
        return { success: false, deletedOrders, deletedStamps, deletedRewards, deletedOffers };
      }
    }

    // In-memory store (when Supabase is not configured)
    const store = loadLocalStore();
    const localDeletedOrders = store.orders.filter(o => o.customer_id === customerId).length;
    const localDeletedStamps = store.stamps.filter(s => s.customer_id === customerId).length;
    const localDeletedRewards = store.rewards.filter(r => r.customer_id === customerId).length;
    const localDeletedOffers = store.offers.filter(of => of.customer_id === customerId).length;

    deletedOrders = deletedOrders || localDeletedOrders;
    deletedStamps = deletedStamps || localDeletedStamps;
    deletedRewards = deletedRewards || localDeletedRewards;
    deletedOffers = deletedOffers || localDeletedOffers;

    store.orders = store.orders.filter(o => o.customer_id !== customerId);
    store.stamps = store.stamps.filter(s => s.customer_id !== customerId);
    store.rewards = store.rewards.filter(r => r.customer_id !== customerId);
    store.offers = store.offers.filter(of => of.customer_id !== customerId);
    store.customers = store.customers.filter(c => c.id !== customerId);

    saveLocalStore(store);
    notifyOrderListeners();

    return {
      success: true,
      deletedOrders,
      deletedStamps,
      deletedRewards,
      deletedOffers,
    };
  },

  // ================= ORDERS =================
  async createOrder(params: {
    cafe_id: string;
    customer_id?: string | null;
    table_number: string;
    items: OrderCartItem[];
    amount: number;
    payment_status?: PaymentStatus;
    payment_method?: PaymentMethod;
    payment_ref?: string | null;
    notes?: string | null;
  }): Promise<Order> {
    await ensureDatabaseReady();
    const nowIso = new Date().toISOString();
    const orderData = {
      cafe_id: params.cafe_id,
      customer_id: params.customer_id || null,
      table_number: params.table_number,
      items: params.items,
      amount: params.amount,
      status: 'new' as const,
      payment_status: params.payment_status || ('pending' as PaymentStatus),
      payment_method: params.payment_method || ('counter' as PaymentMethod),
      payment_ref: params.payment_ref?.trim() || null,
      paid_at: params.payment_status === 'paid' ? nowIso : null,
      notes: params.notes || null,
      created_at: nowIso,
    };

    let createdOrder: Order;

    if (isSupabaseConfigured && supabase) {
      let { data, error } = await supabase
        .from('orders')
        .insert(orderData)
        .select()
        .single();

      if (error && (isMissingTableError(error) || error.code === '23503')) {
        const init = await tryAutoInitializeSchema();
        if (init.ok) {
          await this.seedSupabaseDatabase(params.cafe_id);
          const retry = await supabase.from('orders').insert(orderData).select().single();
          data = retry.data;
          error = retry.error;
        }
      }

      if (error && isMissingColumnError(error)) {
        const init = await tryAutoInitializeSchema(true);
        if (init.ok) {
          const retry = await supabase.from('orders').insert(orderData).select().single();
          data = retry.data;
          error = retry.error;
        }
      }

      // Defensive fallback if Supabase table hasn't added newer payment_* columns yet
      if (error && isMissingColumnError(error)) {
        const coreInsert = {
          cafe_id: params.cafe_id,
          customer_id: params.customer_id || null,
          table_number: params.table_number,
          items: params.items,
          amount: params.amount,
          status: 'new' as const,
          notes: params.notes || null,
          created_at: nowIso,
        };
        const retry = await supabase.from('orders').insert(coreInsert).select().single();
        data = retry.data;
        error = retry.error;
      }

      if (error) {
        console.error('Supabase createOrder failed:', error);
        throw new Error(`Could not save order to database: ${error.message}`);
      }

      if (data) {
        createdOrder = data as Order;
        if (createdOrder.customer_id) {
          this.triggerAutomatedWhatsAppOrderEvent(createdOrder.cafe_id, createdOrder.customer_id, 'order_confirmation', createdOrder).catch(() => {});
          if (createdOrder.payment_status === 'paid') {
            this.triggerAutomatedWhatsAppOrderEvent(createdOrder.cafe_id, createdOrder.customer_id, 'payment_receipt', createdOrder).catch(() => {});
          }
        }
        return createdOrder;
      }
    }

    const store = loadLocalStore();
    createdOrder = {
      id: `ord_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      ...orderData,
    };
    store.orders.unshift(createdOrder);
    saveLocalStore(store);
    notifyOrderListeners();

    if (createdOrder.customer_id) {
      this.triggerAutomatedWhatsAppOrderEvent(createdOrder.cafe_id, createdOrder.customer_id, 'order_confirmation', createdOrder).catch(() => {});
      if (createdOrder.payment_status === 'paid') {
        this.triggerAutomatedWhatsAppOrderEvent(createdOrder.cafe_id, createdOrder.customer_id, 'payment_receipt', createdOrder).catch(() => {});
      }
    }

    return createdOrder;
  },

  async markOrderPaid(
    orderId: string,
    paymentMethod: PaymentMethod = 'upi',
    paymentRef?: string | null
  ): Promise<Order | null> {
    await ensureDatabaseReady();
    const nowIso = new Date().toISOString();
    const updatePayload: Record<string, any> = {
      payment_status: 'paid',
      payment_method: paymentMethod,
      paid_at: nowIso,
    };
    if (paymentRef?.trim()) {
      updatePayload.payment_ref = paymentRef.trim();
    }

    if (isSupabaseConfigured && supabase) {
      let { data, error } = await supabase
        .from('orders')
        .update(updatePayload)
        .eq('id', orderId)
        .select()
        .single();

      if (error && isMissingColumnError(error)) {
        const init = await tryAutoInitializeSchema(true);
        if (init.ok) {
          const retry = await supabase
            .from('orders')
            .update(updatePayload)
            .eq('id', orderId)
            .select()
            .single();
          data = retry.data;
          error = retry.error;
        }
      }

      if (!error && data) {
        return data as Order;
      }
    }

    const store = loadLocalStore();
    const index = store.orders.findIndex(o => o.id === orderId);
    if (index === -1) return null;

    store.orders[index] = {
      ...store.orders[index],
      payment_status: 'paid',
      payment_method: paymentMethod,
      payment_ref: paymentRef?.trim() || store.orders[index].payment_ref || null,
      paid_at: nowIso,
    };
    saveLocalStore(store);
    notifyOrderListeners();
    return store.orders[index];
  },

  async getOrderById(orderId: string): Promise<Order | null> {
    await ensureDatabaseReady();
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase
        .from('orders')
        .select('*')
        .eq('id', orderId)
        .single();
      if (!error && data) return data as Order;
    }

    const store = loadLocalStore();
    return store.orders.find(o => o.id === orderId) || null;
  },

  async getOrders(cafeId: string = DEMO_CAFE_ID): Promise<Order[]> {
    await ensureDatabaseReady();
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase
        .from('orders')
        .select('*')
        .eq('cafe_id', cafeId)
        .order('created_at', { ascending: false });
      if (!error && data) return data as Order[];
    }

    const store = loadLocalStore();
    return store.orders.filter(o => o.cafe_id === cafeId);
  },

  // ================= STAMPS & REWARDS =================
  async getCustomerStampsSinceLastReward(cafeId: string, customerId: string): Promise<Stamp[]> {
    if (isSupabaseConfigured && supabase) {
      // Find latest reward date
      const { data: latestReward } = await supabase
        .from('rewards')
        .select('created_at')
        .eq('cafe_id', cafeId)
        .eq('customer_id', customerId)
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle();

      let query = supabase
        .from('stamps')
        .select('*')
        .eq('cafe_id', cafeId)
        .eq('customer_id', customerId);

      if (latestReward?.created_at) {
        query = query.gt('created_at', latestReward.created_at);
      }

      const { data } = await query.order('created_at', { ascending: true });
      return (data || []) as Stamp[];
    }

    const store = loadLocalStore();
    const customerRewards = store.rewards
      .filter(r => r.cafe_id === cafeId && r.customer_id === customerId)
      .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());

    const latestRewardDate = customerRewards[0]?.created_at;

    return store.stamps.filter(s => {
      if (s.cafe_id !== cafeId || s.customer_id !== customerId) return false;
      if (latestRewardDate && new Date(s.created_at) <= new Date(latestRewardDate)) return false;
      return true;
    });
  },

  async getCustomerRewards(cafeId: string, customerId: string): Promise<Reward[]> {
    if (isSupabaseConfigured && supabase) {
      const { data } = await supabase
        .from('rewards')
        .select('*')
        .eq('cafe_id', cafeId)
        .eq('customer_id', customerId)
        .order('created_at', { ascending: false });
      return (data || []) as Reward[];
    }

    const store = loadLocalStore();
    return store.rewards
      .filter(r => r.cafe_id === cafeId && r.customer_id === customerId)
      .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
  },

  /**
   * BUSINESS RULE:
   * When an order is marked completed:
   * 1. visit_count + 1
   * 2. last_visit_at = now
   * 3. update favourite_item
   * 4. add 1 stamp if any item earns_stamp (max 1 stamp per order)
   * 5. When stamps since last reward reach stamp_target, create a reward with code FREE-XXXX
   */
  async completeOrder(orderId: string): Promise<{
    success: boolean;
    stamp_awarded: boolean;
    reward_created: string | null;
  }> {
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase.rpc('complete_order', {
        p_order_id: orderId,
      });
      if (!error && data) {
        const ord = await this.getOrderById(orderId);
        if (ord?.customer_id) {
          const updatedStamps = await this.getCustomerStampsSinceLastReward(ord.cafe_id, ord.customer_id);
          const cafeObj = await this.getCafe(ord.cafe_id);
          this.triggerAutomatedWhatsAppOrderEvent(ord.cafe_id, ord.customer_id, 'order_ready', ord, {
            stamps: String(updatedStamps.length),
            stamp_target: String(cafeObj.stamp_target || 5),
            reward_code: data.reward_created || '',
          }).catch(() => {});
        }
        return {
          success: data.success,
          stamp_awarded: data.stamp_awarded,
          reward_created: data.reward_created,
        };
      }

      // Direct Supabase table fallback if RPC not available
      const ord = await this.getOrderById(orderId);
      if (!ord) return { success: false, stamp_awarded: false, reward_created: null };
      if (ord.status === 'completed') return { success: true, stamp_awarded: false, reward_created: null };

      await supabase.from('orders').update({ status: 'completed' }).eq('id', orderId);
      let stampAwardedSupa = false;
      let rewardCodeSupa: string | null = null;

      if (ord.customer_id) {
        const cust = await this.getCustomerById(ord.customer_id);
        if (cust) {
          await supabase
            .from('customers')
            .update({
              visit_count: (cust.visit_count || 0) + 1,
              last_visit_at: new Date().toISOString(),
              favourite_item: ord.items[0]?.name || cust.favourite_item,
            })
            .eq('id', cust.id);

          if (ord.items.length > 0) {
            const { data: existingStamp } = await supabase
              .from('stamps')
              .select('id')
              .eq('order_id', ord.id)
              .maybeSingle();

            if (!existingStamp) {
              await supabase.from('stamps').insert({
                cafe_id: ord.cafe_id,
                customer_id: cust.id,
                order_id: ord.id,
              });
              stampAwardedSupa = true;
            }

            const activeStamps = await this.getCustomerStampsSinceLastReward(ord.cafe_id, cust.id);
            const cafeObj = await this.getCafe(ord.cafe_id);
            const target = cafeObj.stamp_target || 5;
            if (activeStamps.length >= target) {
              const rew = await this.createManualReward(ord.cafe_id, cust.id);
              rewardCodeSupa = rew.code;
            }

            this.triggerAutomatedWhatsAppOrderEvent(ord.cafe_id, cust.id, 'order_ready', ord, {
              stamps: String(activeStamps.length),
              stamp_target: String(target),
              reward_code: rewardCodeSupa || '',
            }).catch(() => {});
          }
        }
      }

      return { success: true, stamp_awarded: stampAwardedSupa, reward_created: rewardCodeSupa };
    }

    const store = loadLocalStore();
    const orderIndex = store.orders.findIndex(o => o.id === orderId);
    if (orderIndex === -1) {
      return { success: false, stamp_awarded: false, reward_created: null };
    }

    const order = store.orders[orderIndex];
    if (order.status === 'completed') {
      return { success: true, stamp_awarded: false, reward_created: null };
    }

    order.status = 'completed';
    store.orders[orderIndex] = order;

    let stampAwarded = false;
    let rewardCreatedCode: string | null = null;

    if (order.customer_id) {
      const custIndex = store.customers.findIndex(c => c.id === order.customer_id);
      if (custIndex !== -1) {
        const cust = store.customers[custIndex];
        cust.visit_count = (cust.visit_count || 0) + 1;
        cust.last_visit_at = new Date().toISOString();

        // Update favourite item based on completed orders
        const completedOrders = store.orders.filter(
          o => o.customer_id === cust.id && o.status === 'completed'
        );
        const itemFrequency: Record<string, number> = {};
        completedOrders.forEach(ord => {
          ord.items.forEach(it => {
            itemFrequency[it.name] = (itemFrequency[it.name] || 0) + it.quantity;
          });
        });
        const bestItem = Object.entries(itemFrequency).sort((a, b) => b[1] - a[1])[0];
        if (bestItem) {
          cust.favourite_item = bestItem[0];
        }

        store.customers[custIndex] = cust;

        // Stamp rule: EVERY item ordered earns 1 stamp per completed order
        const hasStampItem = Array.isArray(order.items) && order.items.length > 0;
        if (hasStampItem) {
          const existingStamp = store.stamps.find(s => s.order_id === order.id);
          if (!existingStamp) {
            const newStamp: Stamp = {
              id: `st_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
              cafe_id: order.cafe_id,
              customer_id: cust.id,
              order_id: order.id,
              created_at: new Date().toISOString(),
            };
            store.stamps.push(newStamp);
            stampAwarded = true;

            // Check if stamps reach target
            const customerRewards = store.rewards
              .filter(r => r.customer_id === cust.id && r.cafe_id === order.cafe_id)
              .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
            const latestRewardDate = customerRewards[0]?.created_at;

            const activeStamps = store.stamps.filter(s => {
              if (s.customer_id !== cust.id || s.cafe_id !== order.cafe_id) return false;
              if (latestRewardDate && new Date(s.created_at) <= new Date(latestRewardDate)) return false;
              return true;
            });

            const stampTarget = store.cafe.stamp_target || 5;
            if (activeStamps.length >= stampTarget) {
              const randomHex = Math.random().toString(36).substring(2, 6).toUpperCase();
              rewardCreatedCode = `FREE-${randomHex}`;
              const newReward: Reward = {
                id: `rw_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
                cafe_id: order.cafe_id,
                customer_id: cust.id,
                code: rewardCreatedCode,
                type: 'free_tea',
                status: 'active',
                expires_at: new Date(Date.now() + 30 * 86400 * 1000).toISOString(),
                redeemed_at: null,
                created_at: new Date().toISOString(),
              };
              store.rewards.push(newReward);
            }
          }
        }
      }
    }

    saveLocalStore(store);
    notifyOrderListeners();

    if (order.customer_id) {
      const updatedStamps = await this.getCustomerStampsSinceLastReward(order.cafe_id, order.customer_id);
      this.triggerAutomatedWhatsAppOrderEvent(order.cafe_id, order.customer_id, 'order_ready', order, {
        stamps: String(updatedStamps.length),
        stamp_target: String(store.cafe.stamp_target || 5),
        reward_code: rewardCreatedCode || '',
      }).catch(() => {});
    }

    return {
      success: true,
      stamp_awarded: stampAwarded,
      reward_created: rewardCreatedCode,
    };
  },

  async updateOrderStatus(
    orderId: string,
    status: OrderStatus
  ): Promise<{
    success: boolean;
    order?: Order;
    stamp_awarded?: boolean;
    reward_created?: string | null;
    customer?: Customer;
  }> {
    if (status === 'completed') {
      const result = await this.completeOrder(orderId);
      const updatedOrder = await this.getOrderById(orderId);
      let customer: Customer | undefined;
      if (updatedOrder?.customer_id) {
        customer = (await this.getCustomerById(updatedOrder.customer_id)) || undefined;
      }
      return {
        success: result.success,
        order: updatedOrder || undefined,
        stamp_awarded: result.stamp_awarded,
        reward_created: result.reward_created,
        customer,
      };
    }

    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase
        .from('orders')
        .update({ status })
        .eq('id', orderId)
        .select()
        .single();
      if (!error && data) {
        return { success: true, order: data as Order };
      }
    }

    const store = loadLocalStore();
    const orderIndex = store.orders.findIndex(o => o.id === orderId);
    if (orderIndex === -1) return { success: false };

    store.orders[orderIndex].status = status;
    saveLocalStore(store);
    notifyOrderListeners();

    return { success: true, order: store.orders[orderIndex] };
  },

  async getRewardByCode(code: string): Promise<Reward | null> {
    const cleanCode = code.trim().toUpperCase();
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase
        .from('rewards')
        .select('*')
        .ilike('code', cleanCode)
        .maybeSingle();
      if (!error && data) return data as Reward;
    }

    const store = loadLocalStore();
    return store.rewards.find(r => r.code.toUpperCase() === cleanCode) || null;
  },

  async getAllRewards(cafeId: string = DEMO_CAFE_ID): Promise<Reward[]> {
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase
        .from('rewards')
        .select('*')
        .eq('cafe_id', cafeId)
        .order('created_at', { ascending: false });
      if (!error && data) return data as Reward[];
    }

    const store = loadLocalStore();
    return store.rewards
      .filter(r => r.cafe_id === cafeId)
      .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
  },

  async redeemRewardByCode(code: string): Promise<{
    success: boolean;
    reward?: Reward;
    customer?: Customer;
    error?: string;
  }> {
    const cleanCode = code.trim().toUpperCase();
    const existing = await this.getRewardByCode(cleanCode);

    if (!existing) {
      return { success: false, error: `Reward code "${cleanCode}" not found.` };
    }

    if (existing.status === 'redeemed') {
      let cust: Customer | undefined;
      if (existing.customer_id) {
        cust = (await this.getCustomerById(existing.customer_id)) || undefined;
      }
      return {
        success: false,
        reward: existing,
        customer: cust,
        error: `Code "${cleanCode}" has already been redeemed on ${new Date(existing.redeemed_at || existing.created_at).toLocaleDateString()}.`,
      };
    }

    const redeemed = await this.redeemReward(existing.id);
    let cust: Customer | undefined;
    if (redeemed?.customer_id) {
      cust = (await this.getCustomerById(redeemed.customer_id)) || undefined;
    }

    return {
      success: true,
      reward: redeemed || undefined,
      customer: cust,
    };
  },

  async redeemReward(rewardId: string): Promise<Reward | null> {
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase
        .from('rewards')
        .update({
          status: 'redeemed',
          redeemed_at: new Date().toISOString(),
        })
        .eq('id', rewardId)
        .select()
        .single();
      if (!error && data) return data as Reward;
    }

    const store = loadLocalStore();
    const index = store.rewards.findIndex(r => r.id === rewardId);
    if (index === -1) return null;

    store.rewards[index].status = 'redeemed';
    store.rewards[index].redeemed_at = new Date().toISOString();
    saveLocalStore(store);
    return store.rewards[index];
  },

  async logReviewClick(cafeId: string, customerId?: string): Promise<void> {
    if (isSupabaseConfigured && supabase) {
      await supabase.from('reviews').insert({
        cafe_id: cafeId,
        customer_id: customerId || null,
        channel: 'google',
        requested_at: new Date().toISOString(),
        clicked_at: new Date().toISOString(),
      });
      return;
    }
    // Local mode: logged successfully
    console.log('[Review Logged]', { cafeId, customerId, time: new Date().toISOString() });
  },

  // Live order subscription (waits for DB/IDB readiness, then uses Supabase Realtime + 4s polling OR persistent IndexedDB + BroadcastChannel)
  subscribeToOrders(cafeId: string, callback: OrderListener): () => void {
    let active = true;
    let innerCleanup: (() => void) | null = null;

    ensureDatabaseReady().then(() => {
      if (!active) return;

      if (isSupabaseConfigured && supabase) {
        const channel = supabase
          .channel(`public:orders:${cafeId}:${Math.random().toString(36).slice(2, 7)}`)
          .on(
            'postgres_changes',
            { event: '*', schema: 'public', table: 'orders', filter: `cafe_id=eq.${cafeId}` },
            async () => {
              const orders = await this.getOrders(cafeId);
              if (active) callback(orders);
            }
          )
          .subscribe();

        this.getOrders(cafeId).then(orders => {
          if (active) callback(orders);
        });
        const pollInterval = setInterval(() => {
          this.getOrders(cafeId).then(orders => {
            if (active) callback(orders);
          });
        }, 4000);

        innerCleanup = () => {
          clearInterval(pollInterval);
          if (supabase) {
            supabase.removeChannel(channel);
          }
        };
        return;
      }

      // IndexedDB + BroadcastChannel persistent subscription
      orderListeners.add(callback);
      const store = loadLocalStore();
      callback([...store.orders].filter(o => o.cafe_id === cafeId));

      const handleWindowUpdate = () => {
        const current = loadLocalStore();
        callback([...current.orders].filter(o => o.cafe_id === cafeId));
      };
      window.addEventListener('cafeloop_store_update', handleWindowUpdate);

      innerCleanup = () => {
        orderListeners.delete(callback);
        window.removeEventListener('cafeloop_store_update', handleWindowUpdate);
      };
    });

    return () => {
      active = false;
      if (innerCleanup) innerCleanup();
    };
  },

  // Live customer subscription (waits for DB/IDB readiness, then Realtime + 5s polling OR IndexedDB + BroadcastChannel)
  subscribeToCustomers(cafeId: string, callback: CustomerListener): () => void {
    let active = true;
    let innerCleanup: (() => void) | null = null;

    ensureDatabaseReady().then(() => {
      if (!active) return;

      if (isSupabaseConfigured && supabase) {
        const channel = supabase
          .channel(`public:customers:${cafeId}:${Math.random().toString(36).slice(2, 7)}`)
          .on(
            'postgres_changes',
            { event: '*', schema: 'public', table: 'customers', filter: `cafe_id=eq.${cafeId}` },
            async () => {
              const custs = await this.getAllCustomers(cafeId);
              if (active) callback(custs);
            }
          )
          .subscribe();

        this.getAllCustomers(cafeId).then(custs => {
          if (active) callback(custs);
        });
        const pollInterval = setInterval(() => {
          this.getAllCustomers(cafeId).then(custs => {
            if (active) callback(custs);
          });
        }, 5000);

        innerCleanup = () => {
          clearInterval(pollInterval);
          if (supabase) {
            supabase.removeChannel(channel);
          }
        };
        return;
      }

      customerListeners.add(callback);
      this.getAllCustomers(cafeId).then(custs => {
        if (active) callback(custs);
      });

      const handleWindowUpdate = () => {
        this.getAllCustomers(cafeId).then(custs => {
          if (active) callback(custs);
        });
      };
      window.addEventListener('cafeloop_store_update', handleWindowUpdate);

      innerCleanup = () => {
        customerListeners.delete(callback);
        window.removeEventListener('cafeloop_store_update', handleWindowUpdate);
      };
    });

    return () => {
      active = false;
      if (innerCleanup) innerCleanup();
    };
  },

  // ================= OFFERS & COMEBACK =================
  async getOffers(cafeId: string = DEMO_CAFE_ID): Promise<Offer[]> {
    if (isSupabaseConfigured && supabase) {
      const { data } = await supabase
        .from('offers')
        .select('*')
        .eq('cafe_id', cafeId)
        .order('sent_at', { ascending: false });
      if (data) return data as Offer[];
    }
    const store = loadLocalStore();
    return (store.offers || []).filter(o => o.cafe_id === cafeId);
  },

  async logOffer(params: {
    cafe_id: string;
    customer_id: string;
    type: string;
    message: string;
    reward_code?: string;
  }): Promise<Offer> {
    const sentAt = new Date().toISOString();

    if (isSupabaseConfigured && supabase) {
      const { data: insertedOffer, error } = await supabase
        .from('offers')
        .insert({
          cafe_id: params.cafe_id,
          customer_id: params.customer_id,
          type: params.type || 'comeback',
          message: params.message,
          sent_at: sentAt,
        })
        .select()
        .single();

      if (params.reward_code) {
        await supabase.from('rewards').insert({
          cafe_id: params.cafe_id,
          customer_id: params.customer_id,
          code: params.reward_code,
          type: 'comeback_offer',
          status: 'active',
          expires_at: new Date(Date.now() + 14 * 86400 * 1000).toISOString(),
          created_at: sentAt,
        });
      }

      if (!error && insertedOffer) {
        return insertedOffer as Offer;
      }
    }

    const offerData: Offer = {
      id: `off_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      cafe_id: params.cafe_id,
      customer_id: params.customer_id,
      type: params.type || 'comeback',
      message: params.message,
      sent_at: sentAt,
      returned_at: null,
    };

    const store = loadLocalStore();
    if (!store.offers) store.offers = [];
    store.offers.unshift(offerData);

    if (params.reward_code) {
      const rewardObj: Reward = {
        id: `rw_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
        cafe_id: params.cafe_id,
        customer_id: params.customer_id,
        code: params.reward_code,
        type: 'comeback_offer',
        status: 'active',
        expires_at: new Date(Date.now() + 14 * 86400 * 1000).toISOString(),
        redeemed_at: null,
        created_at: sentAt,
      };
      store.rewards.push(rewardObj);
    }

    saveLocalStore(store);
    return offerData;
  },

  async sendWhatsApp(params: {
    customer_id: string;
    template_name?: string;
    variables?: Record<string, string>;
  }): Promise<{
    success: boolean;
    messageId?: string;
    offer?: Offer;
    code?: string;
    message?: string;
    error?: string;
    simulated?: boolean;
  }> {
    // 1. If Supabase is connected, call the Edge Function
    if (isSupabaseConfigured && supabase) {
      try {
        const { data, error } = await supabase.functions.invoke('send_whatsapp', {
          body: params,
        });

        if (error) {
          console.warn('Edge Function invoke error, using local fallback:', error);
        } else if (data) {
          return data;
        }
      } catch (invokeErr) {
        console.warn('Edge Function invoke exception, using local fallback:', invokeErr);
      }
    }

    // 2. Local Demo / Simulation Fallback
    const store = loadLocalStore();
    const customer = store.customers.find(c => c.id === params.customer_id);
    if (!customer) {
      return { success: false, error: 'Customer not found' };
    }

    if (!customer.marketing_consent) {
      return { success: false, error: 'Customer has not consented to WhatsApp marketing' };
    }

    const offerCode = params.variables?.code || `COMEBACK-${Math.random().toString(36).substring(2, 6).toUpperCase()}`;
    const custFirstName = params.variables?.name || customer.name.split(' ')[0];
    const favItem = params.variables?.favourite_item || customer.favourite_item || 'specialty coffee';
    const cafeName = params.variables?.cafe || store.cafe.name;
    const expiry = params.variables?.expiry || '14 days';

    let messageBody = params.variables?.message;
    if (!messageBody) {
      messageBody = `Hi ${custFirstName}! ☕ We've missed having you at ${cafeName}. Enjoy a complimentary ${favItem} on us! Use code ${offerCode} at the counter. Valid until ${expiry}. See you soon! ✨`;
    }

    const offer = await this.logOffer({
      cafe_id: customer.cafe_id,
      customer_id: customer.id,
      type: params.template_name || 'comeback',
      message: messageBody,
      reward_code: offerCode,
    });

    this.appendWhatsAppLog({
      cafe_id: customer.cafe_id,
      customer_id: customer.id,
      customer_name: customer.name,
      whatsapp_number: customer.whatsapp_number,
      template_name: params.template_name || 'comeback',
      message: messageBody,
      provider: 'Local Automation Engine',
      status: 'simulated',
      message_id: `SM_SIMULATED_${Date.now()}`,
    });

    return {
      success: true,
      messageId: `SM_SIMULATED_${Date.now()}`,
      offer,
      code: offerCode,
      message: messageBody,
      simulated: true,
    };
  },

  async getComebackEligibleCustomers(
    cafeId: string = DEMO_CAFE_ID,
    minDays: number = 21
  ): Promise<{
    customer: Customer;
    daysSinceLastVisit: number;
    lastOfferSentAt?: string;
    isCooldown: boolean;
  }[]> {
    let allCust: Customer[] = [];
    if (isSupabaseConfigured && supabase) {
      const { data } = await supabase
        .from('customers')
        .select('*')
        .eq('cafe_id', cafeId)
        .eq('marketing_consent', true);
      allCust = (data || []) as Customer[];
    } else {
      const store = loadLocalStore();
      allCust = store.customers.filter(c => c.cafe_id === cafeId && c.marketing_consent === true);
    }

    const offers = await this.getOffers(cafeId);
    const now = Date.now();
    const fourteenDaysMs = 14 * 86400 * 1000;

    const results = allCust
      .map(cust => {
        if (!cust.last_visit_at) return null;
        const lastVisitTime = new Date(cust.last_visit_at).getTime();
        const diffMs = now - lastVisitTime;
        const daysSinceLastVisit = Math.floor(diffMs / 86400000);

        if (daysSinceLastVisit < minDays) return null;

        // Check if sent an offer in the last 14 days
        const customerOffers = offers
          .filter(o => o.customer_id === cust.id)
          .sort((a, b) => new Date(b.sent_at).getTime() - new Date(a.sent_at).getTime());

        const lastOffer = customerOffers[0];
        const isCooldown = lastOffer
          ? (now - new Date(lastOffer.sent_at).getTime()) < fourteenDaysMs
          : false;

        return {
          customer: cust,
          daysSinceLastVisit,
          lastOfferSentAt: lastOffer?.sent_at,
          isCooldown,
        };
      })
      .filter((r): r is NonNullable<typeof r> => r !== null)
      .sort((a, b) => b.daysSinceLastVisit - a.daysSinceLastVisit);

    return results;
  },

  // ================= DAILY AUTOMATIONS & SCHEDULED JOBS =================
  async runDailyAutomations(cafeId: string = DEMO_CAFE_ID): Promise<{
    success: boolean;
    comeback_offers_sent: number;
    birthday_offers_sent: number;
    review_requests_sent: number;
    total_dispatched: number;
    details: { job: 'comeback' | 'birthday' | 'review_request'; customer: string; code?: string }[];
  }> {
    if (isSupabaseConfigured && supabase) {
      try {
        const { data, error } = await supabase.functions.invoke('daily_automations');
        if (!error && data) return data;
      } catch (err) {
        console.warn('Edge function invoke error, running locally:', err);
      }
    }

    // Local simulation of all three daily jobs in cafe timezone
    const store = loadLocalStore();
    const cafe = store.cafe;
    const now = new Date();
    const cafeTz = cafe.timezone || 'Europe/London';
    const tzDate = new Date(now.toLocaleDateString('en-US', { timeZone: cafeTz }));
    const currentDay = tzDate.getDate();
    const currentMonth = tzDate.getMonth() + 1;

    const comebackDays = cafe.comeback_days || 21;
    const threeHundredDaysMs = 300 * 86400 * 1000;
    const twoHoursMs = 2 * 3600 * 1000;

    let comebackSent = 0;
    let birthdaySent = 0;
    let reviewSent = 0;
    const details: { job: 'comeback' | 'birthday' | 'review_request'; customer: string; code?: string }[] = [];

    // Job (a): Comeback offers
    const eligibleComeback = await this.getComebackEligibleCustomers(cafeId, comebackDays);
    for (const item of eligibleComeback) {
      if (!item.isCooldown && item.customer.marketing_consent) {
        const res = await this.sendWhatsApp({
          customer_id: item.customer.id,
          template_name: `comeback_${comebackDays}`,
        });
        comebackSent++;
        details.push({ job: 'comeback', customer: item.customer.name, code: res.code });
      }
    }

    // Job (b): Birthday offers (matching today in cafe timezone)
    const bdayCandidates = store.customers.filter(c =>
      c.cafe_id === cafeId &&
      c.marketing_consent === true &&
      c.birthday_day === currentDay &&
      c.birthday_month === currentMonth
    );
    for (const cust of bdayCandidates) {
      const recentBday = (store.offers || []).find(o =>
        o.customer_id === cust.id &&
        o.type === 'birthday' &&
        (now.getTime() - new Date(o.sent_at).getTime()) < threeHundredDaysMs
      );
      if (!recentBday) {
        const bdayCode = `BDAY-${Math.random().toString(36).substring(2, 6).toUpperCase()}`;
        const msg = `Happy Birthday ${cust.name.split(' ')[0]}! 🎂 Wishing you a wonderful day from everyone at ${cafe.name}! Celebrate with a complimentary ${cust.favourite_item || 'birthday treat'} on us. Use code ${bdayCode}. Valid for 30 days! 🎉`;

        await this.logOffer({
          cafe_id: cafeId,
          customer_id: cust.id,
          type: 'birthday',
          message: msg,
          reward_code: bdayCode,
        });

        birthdaySent++;
        details.push({ job: 'birthday', customer: cust.name, code: bdayCode });
      }
    }

    // Job (c): Review request 2 hours after second visit (visit_count = 2)
    const reviewCandidates = store.customers.filter(c => {
      if (c.cafe_id !== cafeId || !c.marketing_consent || c.visit_count !== 2 || !c.last_visit_at) return false;
      const diff = now.getTime() - new Date(c.last_visit_at).getTime();
      return diff >= twoHoursMs;
    });

    for (const cust of reviewCandidates) {
      const alreadyReviewed = (store.offers || []).some(o => o.customer_id === cust.id && o.type === 'review_request');
      if (!alreadyReviewed) {
        const reviewLink = cafe.google_review_link || 'https://search.google.com/local/writereview';
        const msg = `Hi ${cust.name.split(' ')[0]}! ☕ Thanks for visiting ${cafe.name} again today! As a valued regular, would you mind leaving us a quick Google review? It helps our small independent cafe enormously: ${reviewLink} Thank you so much! ⭐`;

        await this.logOffer({
          cafe_id: cafeId,
          customer_id: cust.id,
          type: 'review_request',
          message: msg,
        });

        reviewSent++;
        details.push({ job: 'review_request', customer: cust.name });
      }
    }

    return {
      success: true,
      comeback_offers_sent: comebackSent,
      birthday_offers_sent: birthdaySent,
      review_requests_sent: reviewSent,
      total_dispatched: comebackSent + birthdaySent + reviewSent,
      details,
    };
  },

  // ================= INBOUND WHATSAPP STOP / START HANDLER =================
  async handleCustomerReply(phone: string, text: string): Promise<{
    success: boolean;
    customer_id?: string;
    customer_name?: string;
    marketing_consent?: boolean;
    reply: string;
  }> {
    let cleanPhone = phone.replace(/^whatsapp:/i, '').trim();
    if (cleanPhone && !cleanPhone.startsWith('+')) {
      cleanPhone = '+' + cleanPhone;
    }
    const keyword = text.trim().toUpperCase();

    if (isSupabaseConfigured && supabase) {
      try {
        const { data } = await supabase.rpc('handle_whatsapp_incoming', {
          p_phone: cleanPhone,
          p_body: keyword,
        });
        if (data && data.success) {
          return {
            success: true,
            customer_id: data.customer_id,
            customer_name: data.name,
            marketing_consent: data.marketing_consent,
            reply: data.reply_message,
          };
        }
      } catch (e) {
        console.warn('RPC handle_whatsapp_incoming failed, running local:', e);
      }
    }

    const store = loadLocalStore();
    const custIndex = store.customers.findIndex(c => c.whatsapp_number.replace(/\s+/g, '') === cleanPhone.replace(/\s+/g, ''));
    if (custIndex === -1) {
      return { success: false, reply: 'Customer not found.' };
    }

    const cust = store.customers[custIndex];
    let newConsent = cust.marketing_consent;
    let reply = '';

    if (['STOP', 'UNSUBSCRIBE', 'CANCEL', 'OPT OUT', 'OPTOUT', 'QUIT'].includes(keyword)) {
      newConsent = false;
      cust.marketing_consent = false;
      cust.consent_at = null;
      reply = 'You have been unsubscribed from WhatsApp offers. You will no longer receive promotional messages. Reply START at any time to opt back in.';
    } else if (['START', 'YES', 'UNSTOP', 'SUBSCRIBE'].includes(keyword)) {
      newConsent = true;
      cust.marketing_consent = true;
      cust.consent_at = new Date().toISOString();
      reply = "Welcome back! You are now subscribed to loyalty treats and offers from your cafe. Reply STOP at any time to opt out.";
    } else {
      reply = 'Thank you! Reply STOP to opt out of offers or START to subscribe.';
    }

    store.customers[custIndex] = cust;
    saveLocalStore(store);

    return {
      success: true,
      customer_id: cust.id,
      customer_name: cust.name,
      marketing_consent: newConsent,
      reply,
    };
  },

  // Offer templates configuration (stored in Supabase cafes.offer_templates or memoryStore)
  getOfferTemplates(cafeId: string = DEMO_CAFE_ID): OfferTemplates {
    if (cachedCafeConfig.offer_templates) {
      return { ...DEFAULT_OFFER_TEMPLATES, ...cachedCafeConfig.offer_templates };
    }
    const store = loadLocalStore();
    return { ...DEFAULT_OFFER_TEMPLATES, ...(store.cafe.offer_templates || {}) };
  },

  saveOfferTemplates(cafeId: string = DEMO_CAFE_ID, templates: Partial<OfferTemplates>): OfferTemplates {
    const current = this.getOfferTemplates(cafeId);
    const updated = { ...current, ...templates };
    cachedCafeConfig.offer_templates = updated;

    if (isSupabaseConfigured && supabase) {
      supabase
        .from('cafes')
        .update({ offer_templates: updated })
        .eq('id', cafeId)
        .then(({ error }) => {
          if (error) console.error('Failed saving offer_templates to DB:', error);
        });
    } else {
      const store = loadLocalStore();
      store.cafe.offer_templates = updated as unknown as Record<string, string>;
      saveLocalStore(store);
    }

    return updated;
  },

  // ================= FULL AUTOMATED WHATSAPP ENGINE =================
  getAutomationConfig(cafeId: string = DEMO_CAFE_ID): WhatsAppAutomationConfig {
    if (cachedCafeConfig.automation_config) {
      return { ...DEFAULT_AUTOMATION_CONFIG, ...cachedCafeConfig.automation_config };
    }
    const store = loadLocalStore();
    return { ...DEFAULT_AUTOMATION_CONFIG, ...(store.cafe.automation_config || {}) };
  },

  saveAutomationConfig(
    cafeId: string = DEMO_CAFE_ID,
    updates: Partial<WhatsAppAutomationConfig>
  ): WhatsAppAutomationConfig {
    const current = this.getAutomationConfig(cafeId);
    const updated = { ...current, ...updates };
    cachedCafeConfig.automation_config = updated;

    if (isSupabaseConfigured && supabase) {
      supabase
        .from('cafes')
        .update({ automation_config: updated })
        .eq('id', cafeId)
        .then(({ error }) => {
          if (error) console.error('Failed saving automation_config to DB:', error);
          else window.dispatchEvent(new Event('cafeloop_store_update'));
        });
    } else {
      const store = loadLocalStore();
      store.cafe.automation_config = updated;
      saveLocalStore(store);
    }

    return updated;
  },

  async getWhatsAppLogs(cafeId: string = DEMO_CAFE_ID): Promise<WhatsAppLog[]> {
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase
        .from('whatsapp_logs')
        .select('*')
        .eq('cafe_id', cafeId)
        .order('created_at', { ascending: false })
        .limit(250);
      if (!error && data) {
        return data as WhatsAppLog[];
      }
    }

    const store = loadLocalStore();
    return (store.whatsappLogs || [])
      .filter(l => l.cafe_id === cafeId)
      .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
  },

  async clearWhatsAppLogs(cafeId: string = DEMO_CAFE_ID): Promise<void> {
    if (isSupabaseConfigured && supabase) {
      await supabase.from('whatsapp_logs').delete().eq('cafe_id', cafeId);
      return;
    }
    const store = loadLocalStore();
    store.whatsappLogs = (store.whatsappLogs || []).filter(l => l.cafe_id !== cafeId);
    saveLocalStore(store);
  },

  async appendWhatsAppLog(logEntry: Omit<WhatsAppLog, 'id' | 'created_at'>): Promise<WhatsAppLog> {
    const nowIso = new Date().toISOString();

    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase
        .from('whatsapp_logs')
        .insert({
          cafe_id: logEntry.cafe_id,
          customer_id: logEntry.customer_id,
          customer_name: logEntry.customer_name,
          whatsapp_number: logEntry.whatsapp_number,
          template_name: logEntry.template_name,
          message: logEntry.message,
          provider: logEntry.provider,
          status: logEntry.status,
          message_id: logEntry.message_id || null,
          created_at: nowIso,
        })
        .select()
        .single();
      if (!error && data) {
        return data as WhatsAppLog;
      }
    }

    const store = loadLocalStore();
    if (!store.whatsappLogs) store.whatsappLogs = [];
    const newLog: WhatsAppLog = {
      ...logEntry,
      id: `walog_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      created_at: nowIso,
    };
    store.whatsappLogs.unshift(newLog);
    if (store.whatsappLogs.length > 250) {
      store.whatsappLogs = store.whatsappLogs.slice(0, 250);
    }
    saveLocalStore(store);
    return newLog;
  },

  async triggerAutomatedWhatsAppOrderEvent(
    cafeId: string,
    customerId: string,
    eventType: 'order_confirmation' | 'order_ready' | 'payment_receipt',
    order: Order,
    extra: { stamps?: string; stamp_target?: string; reward_code?: string } = {}
  ): Promise<{ dispatched: boolean; log?: WhatsAppLog }> {
    const cafe = await this.getCafe(cafeId);
    const config = this.getAutomationConfig(cafeId);

    if (eventType === 'order_confirmation' && !config.auto_order_confirmation) {
      return { dispatched: false };
    }
    if (eventType === 'order_ready' && !config.auto_order_ready) {
      return { dispatched: false };
    }

    const customer = await this.getCustomerById(customerId);
    if (!customer) return { dispatched: false };

    const templates = this.getOfferTemplates(cafeId);
    const firstName = customer.name.split(' ')[0];
    const orderShortId = order.id.slice(-4).toUpperCase();
    const currency = cafe.currency || '₹';
    const amountStr = `${currency}${Number(order.amount).toFixed(2)}`;
    const reviewLink = cafe.google_review_link || GLOBE_GOOGLE_REVIEW_URL;
    const instagramUrl = cafe.instagram_url || GLOBE_INSTAGRAM_URL;
    const rewardText = extra.reward_code
      ? ` 🎉 FREE TEA UNLOCKED! Code: ${extra.reward_code}.`
      : '';

    let message = '';
    if (eventType === 'order_confirmation') {
      const tpl = templates.order_confirmation || DEFAULT_OFFER_TEMPLATES.order_confirmation!;
      message = tpl
        .replace(/\{name\}/g, firstName)
        .replace(/\{order_id\}/g, orderShortId)
        .replace(/\{table\}/g, order.table_number)
        .replace(/\{amount\}/g, amountStr)
        .replace(/\{cafe_name\}/g, cafe.name);
    } else if (eventType === 'payment_receipt') {
      message = `Hi ${firstName}! ✅ Payment of ${amountStr} received at ${cafe.name} (Order #${orderShortId}). Thank you! ⭐ Review us on Google: ${reviewLink} | 📸 Instagram: ${instagramUrl}`;
    } else {
      const tpl = templates.order_ready || DEFAULT_OFFER_TEMPLATES.order_ready!;
      message = tpl
        .replace(/\{name\}/g, firstName)
        .replace(/\{order_id\}/g, orderShortId)
        .replace(/\{cafe_name\}/g, cafe.name)
        .replace(/\{stamps\}/g, extra.stamps || '1')
        .replace(/\{stamp_target\}/g, extra.stamp_target || String(cafe.stamp_target || 5))
        .replace(/\{reward_text\}/g, rewardText)
        .replace(/\{review_link\}/g, reviewLink)
        .replace(/\{instagram_url\}/g, instagramUrl);
    }

    let provider = isSupabaseConfigured ? 'Supabase Database Log' : 'Memory Automation Engine';
    let status: WhatsAppLog['status'] = 'simulated';
    let messageId = `AUTO_${Date.now()}`;

    if (isSupabaseConfigured && supabase) {
      try {
        const { data, error } = await supabase.functions.invoke('send_whatsapp', {
          body: {
            customer_id: customer.id,
            template_name: eventType,
            bypass_consent_for_transactional: true,
            variables: {
              name: firstName,
              cafe: cafe.name,
              order_id: orderShortId,
              table: order.table_number,
              amount: amountStr,
              review_link: reviewLink,
              instagram_url: instagramUrl,
              message,
            },
          },
        });
        if (!error && data?.success) {
          provider = data.simulated ? 'Supabase Edge (Simulated)' : 'Supabase + Twilio/Cloud Live';
          status = data.simulated ? 'simulated' : 'sent';
          messageId = data.messageId || messageId;
        }
      } catch (e) {
        console.warn('Edge auto-dispatch fallback:', e);
      }
    }

    if (config.webhook_endpoint && config.webhook_endpoint.startsWith('http')) {
      try {
        await fetch(config.webhook_endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            event: eventType,
            to: customer.whatsapp_number,
            customer_name: customer.name,
            message,
            order_id: order.id,
            cafe_id: cafeId,
          }),
        });
        provider = 'Custom Webhook API';
        status = 'sent';
      } catch (err) {
        console.warn('Custom webhook failed:', err);
      }
    }

    const log = await this.appendWhatsAppLog({
      cafe_id: cafeId,
      customer_id: customer.id,
      customer_name: customer.name,
      whatsapp_number: customer.whatsapp_number,
      template_name: eventType,
      message,
      provider,
      status,
      message_id: messageId,
    });

    return { dispatched: true, log };
  },

  async runAutoSchedulerIfDue(cafeId: string = DEMO_CAFE_ID): Promise<void> {
    const cafe = await this.getCafe(cafeId);
    const config = this.getAutomationConfig(cafeId);
    if (!config.auto_scheduler_enabled) return;

    const lastRunIso = cafe.last_autosweep_at || cachedCafeConfig.last_autosweep_at;
    const lastRun = lastRunIso ? new Date(lastRunIso).getTime() : 0;
    const twelveHoursMs = 12 * 3600 * 1000;
    if (Date.now() - lastRun < twelveHoursMs) return;

    const nowIso = new Date().toISOString();
    cachedCafeConfig.last_autosweep_at = nowIso;
    await this.updateCafe(cafeId, { last_autosweep_at: nowIso });

    const res = await this.runDailyAutomations(cafeId);
    if (res.total_dispatched > 0) {
      for (const d of res.details) {
        await this.appendWhatsAppLog({
          cafe_id: cafeId,
          customer_id: 'scheduler',
          customer_name: d.customer,
          whatsapp_number: 'Scheduled Auto-Job',
          template_name: `auto_${d.job}`,
          message: `Automated daily ${d.job} dispatched${d.code ? ` (Code: ${d.code})` : ''}.`,
          provider: isSupabaseConfigured ? 'Supabase Edge Scheduler' : 'Auto-Scheduler Engine',
          status: 'simulated',
        });
      }
    }
  },

  // ================= SUPER ADMIN OPERATIONS =================
  async updateCustomerDetails(
    customerId: string,
    updates: Partial<Customer>
  ): Promise<Customer | null> {
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase
        .from('customers')
        .update(updates)
        .eq('id', customerId)
        .select()
        .single();
      if (!error && data) return data as Customer;
    }

    const store = loadLocalStore();
    const index = store.customers.findIndex(c => c.id === customerId);
    if (index === -1) return null;
    store.customers[index] = { ...store.customers[index], ...updates };
    saveLocalStore(store);
    return store.customers[index];
  },

  async awardManualStamp(cafeId: string, customerId: string): Promise<{ stampsCount: number; rewardCreated?: string }> {
    const cafe = await this.getCafe(cafeId);

    if (isSupabaseConfigured && supabase) {
      const { error } = await supabase.from('stamps').insert({
        cafe_id: cafeId,
        customer_id: customerId,
      });
      if (error) throw new Error(error.message);
    } else {
      const store = loadLocalStore();
      store.stamps.push({
        id: `st_man_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
        cafe_id: cafeId,
        customer_id: customerId,
        order_id: null,
        created_at: new Date().toISOString(),
      });
      saveLocalStore(store);
    }

    const activeStamps = await this.getCustomerStampsSinceLastReward(cafeId, customerId);
    const target = cafe.stamp_target || 5;
    let rewardCode: string | undefined;

    if (activeStamps.length >= target) {
      const rew = await this.createManualReward(cafeId, customerId);
      rewardCode = rew.code;
    }

    return { stampsCount: activeStamps.length, rewardCreated: rewardCode };
  },

  async revokeLatestStamp(cafeId: string, customerId: string): Promise<number> {
    if (isSupabaseConfigured && supabase) {
      const { data } = await supabase
        .from('stamps')
        .select('id')
        .eq('cafe_id', cafeId)
        .eq('customer_id', customerId)
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle();

      if (data?.id) {
        await supabase.from('stamps').delete().eq('id', data.id);
      }
    } else {
      const store = loadLocalStore();
      const customerStamps = store.stamps
        .filter(s => s.cafe_id === cafeId && s.customer_id === customerId)
        .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());

      if (customerStamps.length > 0) {
        const latest = customerStamps[0];
        store.stamps = store.stamps.filter(s => s.id !== latest.id);
        saveLocalStore(store);
      }
    }

    const remaining = await this.getCustomerStampsSinceLastReward(cafeId, customerId);
    return remaining.length;
  },

  async createManualReward(cafeId: string, customerId: string, customCode?: string): Promise<Reward> {
    const code = (customCode?.trim() || `GLOBE-${Math.random().toString(36).substring(2, 6)}`).toUpperCase();
    const nowIso = new Date().toISOString();
    const expiresIso = new Date(Date.now() + 30 * 86400 * 1000).toISOString();

    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase
        .from('rewards')
        .insert({
          cafe_id: cafeId,
          customer_id: customerId,
          code,
          type: 'free_tea',
          status: 'active',
          expires_at: expiresIso,
          created_at: nowIso,
        })
        .select()
        .single();
      if (!error && data) return data as Reward;
    }

    const reward: Reward = {
      id: `rw_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      cafe_id: cafeId,
      customer_id: customerId,
      code,
      type: 'free_tea',
      status: 'active',
      expires_at: expiresIso,
      redeemed_at: null,
      created_at: nowIso,
    };
    const store = loadLocalStore();
    store.rewards.push(reward);
    saveLocalStore(store);
    return reward;
  },

  async fetchSuperAdminPasscode(cafeId: string = DEMO_CAFE_ID): Promise<string> {
    if (isSupabaseConfigured && supabase) {
      const { data } = await supabase
        .from('cafes')
        .select('super_admin_pin')
        .eq('id', cafeId)
        .maybeSingle();
      if (data?.super_admin_pin) {
        cachedCafeConfig.super_admin_pin = data.super_admin_pin;
        return data.super_admin_pin;
      }
    }
    return this.getSuperAdminPasscode();
  },

  getSuperAdminPasscode(): string {
    return cachedCafeConfig.super_admin_pin || loadLocalStore().cafe.super_admin_pin || '1969';
  },

  async setSuperAdminPasscode(newPin: string, cafeId: string = DEMO_CAFE_ID): Promise<void> {
    const clean = newPin.trim();
    if (clean.length < 4) return;
    cachedCafeConfig.super_admin_pin = clean;
    await this.updateCafe(cafeId, { super_admin_pin: clean });
  },

  async exportFullStoreJson(cafeId: string = DEMO_CAFE_ID): Promise<string> {
    if (isSupabaseConfigured && supabase) {
      const [cafe, menuItems, customers, orders, rewards, offers, whatsappLogs] = await Promise.all([
        this.getCafe(cafeId),
        this.getAllMenuItems(cafeId),
        this.getAllCustomers(cafeId),
        this.getOrders(cafeId),
        this.getAllRewards(cafeId),
        this.getOffers(cafeId),
        this.getWhatsAppLogs(cafeId),
      ]);
      return JSON.stringify(
        { cafe, menuItems, customers, orders, rewards, offers, whatsappLogs },
        null,
        2
      );
    }

    const store = loadLocalStore();
    return JSON.stringify(store, null, 2);
  },

  // Reset persistent local store
  resetDemoData(): void {
    const fresh = createInitialMemoryStore();
    saveLocalStore(fresh);
    notifyOrderListeners();
  },
};
