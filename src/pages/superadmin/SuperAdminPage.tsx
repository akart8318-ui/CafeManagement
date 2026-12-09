import React, { useState, useEffect, useMemo, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useCafe } from '../../context/CafeContext';
import { useAuth } from '../../context/AuthContext';
import { db, OfferTemplates, DEFAULT_OFFER_TEMPLATES, DEFAULT_AUTOMATION_CONFIG } from '../../lib/db';
import { setRuntimeSupabaseCredentials } from '../../lib/supabase';
import { GLOBE_DEFAULT_UPI_ID } from '../../lib/mockData';
import {
  MenuItem,
  Customer,
  Order,
  WhatsAppAutomationConfig,
  WhatsAppLog,
  DietaryType,
} from '../../types/database';
import { applyAccentColour } from '../../lib/theme';
import { formatPhoneDisplay, formatToInternational } from '../../lib/phone';
import { DeleteCustomerModal } from '../../components/owner/DeleteCustomerModal';
import { DietaryMark } from '../../components/MenuCard';
import {
  Shield,
  Store,
  UtensilsCrossed,
  Users,
  MessageSquare,
  KeyRound,
  Save,
  Plus,
  Edit2,
  Trash2,
  CheckCircle2,
  ExternalLink,
  LogOut,
  Upload,
  Search,
  Sparkles,
  Play,
  Download,
  RotateCcw,
  Coffee,
  Gift,
  Instagram,
  Star,
  Send,
  X,
  Eye,
  EyeOff,
  Database,
  AlertTriangle,
  RefreshCw,
  Receipt,
  Clock,
  Flame,
  CreditCard,
  Link2,
} from 'lucide-react';
import confetti from 'canvas-confetti';

type AdminTab = 'branding' | 'menu' | 'orders' | 'customers' | 'whatsapp' | 'system';

const THEME_PRESETS = [
  { name: 'Globe Forest Green', accent: '#173A2C', gold: '#D4A13E' },
  { name: 'Royal Heritage Pine', accent: '#0F281E', gold: '#E0AC43' },
  { name: 'Espresso Terracotta', accent: '#451A03', gold: '#D97706' },
  { name: 'Bistro Burgundy', accent: '#6B1D2F', gold: '#D4A13E' },
];

export const SuperAdminPage: React.FC = () => {
  const { cafe, refreshCafe, isSupabase } = useCafe();
  const { logoutSuperAdmin } = useAuth();
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState<AdminTab>('branding');
  const [toast, setToast] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 4000);
  };

  // ================= TAB 1: BRANDING & DETAILS STATE =================
  const [name, setName] = useState('');
  const [tagline, setTagline] = useState('');
  const [location, setLocation] = useState('');
  const [logoUrl, setLogoUrl] = useState('/globe-logo.png');
  const [accentColour, setAccentColour] = useState('#173A2C');
  const [goldColour, setGoldColour] = useState('#D4A13E');
  const [currency, setCurrency] = useState('₹');
  const [timezone, setTimezone] = useState('Asia/Kolkata');
  const [googleReviewLink, setGoogleReviewLink] = useState('');
  const [instagramUrl, setInstagramUrl] = useState('');
  const [upiId, setUpiId] = useState(GLOBE_DEFAULT_UPI_ID);
  const [stampTarget, setStampTarget] = useState(5);
  const [comebackDays, setComebackDays] = useState(21);
  const [tableCount, setTableCount] = useState(12);
  const [wifiSsid, setWifiSsid] = useState('');
  const [wifiPassword, setWifiPassword] = useState('');
  const [isSavingBrand, setIsSavingBrand] = useState(false);

  // ================= TAB 2: MENU STATE =================
  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);
  const [menuSearch, setMenuSearch] = useState('');
  const [menuDietaryFilter, setMenuDietaryFilter] = useState<'all' | 'veg' | 'non_veg'>('all');
  const [menuCategoryFilter, setMenuCategoryFilter] = useState('all');

  const [isMenuModalOpen, setIsMenuModalOpen] = useState(false);
  const [editingMenuItem, setEditingMenuItem] = useState<MenuItem | null>(null);
  const [itemName, setItemName] = useState('');
  const [itemCategory, setItemCategory] = useState('Snacks');
  const [itemDietary, setItemDietary] = useState<DietaryType>('veg');
  const [itemPrice, setItemPrice] = useState('50');
  const [itemHasHalf, setItemHasHalf] = useState(false);
  const [itemHalfPrice, setItemHalfPrice] = useState('');
  const [itemEarnsStamp, setItemEarnsStamp] = useState(false);
  const [itemAvailable, setItemAvailable] = useState(true);

  // ================= TAB 3: CUSTOMERS & STAMPS STATE =================
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [customerSearch, setCustomerSearch] = useState('');
  const [customerStampsMap, setCustomerStampsMap] = useState<Record<string, number>>({});
  const [customerToDelete, setCustomerToDelete] = useState<Customer | null>(null);
  const [isAddCustOpen, setIsAddCustOpen] = useState(false);
  const [newCustName, setNewCustName] = useState('');
  const [newCustPhone, setNewCustPhone] = useState('');
  const [newCustBdayDay, setNewCustBdayDay] = useState('');
  const [newCustBdayMonth, setNewCustBdayMonth] = useState('');
  const [newCustConsent, setNewCustConsent] = useState(true);

  // ================= TAB 4: WHATSAPP AUTOMATION STATE =================
  const [waConfig, setWaConfig] = useState<WhatsAppAutomationConfig>(DEFAULT_AUTOMATION_CONFIG);
  const [templates, setTemplates] = useState<OfferTemplates>(DEFAULT_OFFER_TEMPLATES);
  const [waLogs, setWaLogs] = useState<WhatsAppLog[]>([]);
  const [isRunningSweep, setIsRunningSweep] = useState(false);
  const [testCustomerId, setTestCustomerId] = useState('');
  const [testTemplate, setTestTemplate] = useState<'comeback' | 'birthday' | 'review'>('comeback');
  const [isSendingTest, setIsSendingTest] = useState(false);

  // ================= TAB 5: SYSTEM & DATABASE STATE =================
  const [newPasscode, setNewPasscode] = useState('');
  const [liveOrders, setLiveOrders] = useState<Order[]>([]);
  const [dbHealth, setDbHealth] = useState<{
    configured: boolean;
    connected: boolean;
    cafeExists: boolean;
    menuCount: number;
    customerCount: number;
    orderCount: number;
    logCount: number;
    error?: string;
  } | null>(null);
  const [isSeedingDb, setIsSeedingDb] = useState(false);
  const [runtimeUrl, setRuntimeUrl] = useState('');
  const [runtimeAnonKey, setRuntimeAnonKey] = useState('');
  const [isConnectingDb, setIsConnectingDb] = useState(false);
  const seenPaidIdsRef = useRef<Set<string> | null>(null);

  // Load initial data
  const loadAllData = async () => {
    if (!cafe) return;

    setName(cafe.name || '');
    setTagline(cafe.tagline || '');
    setLocation(cafe.location || '');
    setLogoUrl(cafe.logo_url || '/globe-logo.png');
    setAccentColour(cafe.accent_colour || '#173A2C');
    setGoldColour(cafe.gold_colour || '#D4A13E');
    setCurrency(cafe.currency || '₹');
    setTimezone(cafe.timezone || 'Asia/Kolkata');
    setGoogleReviewLink(cafe.google_review_link || '');
    setInstagramUrl(cafe.instagram_url || '');
    setUpiId(cafe.upi_id || GLOBE_DEFAULT_UPI_ID);
    setStampTarget(cafe.stamp_target || 5);
    setComebackDays(cafe.comeback_days || 21);
    setTableCount(cafe.table_count || 12);
    setWifiSsid(cafe.wifi_ssid || '');
    setWifiPassword(cafe.wifi_password || '');

    setWaConfig(db.getAutomationConfig(cafe.id));
    setTemplates(db.getOfferTemplates(cafe.id));

    const [items, custList, logs, health] = await Promise.all([
      db.getAllMenuItems(cafe.id),
      db.getAllCustomers(cafe.id),
      db.getWhatsAppLogs(cafe.id),
      db.getDatabaseHealth(cafe.id),
    ]);
    setMenuItems(items);
    setCustomers(custList);
    setWaLogs(logs);
    setDbHealth(health);
    if (custList.length > 0 && !testCustomerId) {
      setTestCustomerId(custList.find(c => c.marketing_consent)?.id || custList[0].id);
    }

    const stampMap: Record<string, number> = {};
    await Promise.all(
      custList.map(async c => {
        const s = await db.getCustomerStampsSinceLastReward(cafe.id, c.id);
        stampMap[c.id] = s.length;
      })
    );
    setCustomerStampsMap(stampMap);
  };

  useEffect(() => {
    loadAllData();
    if (!cafe) return;
    const unsubOrders = db.subscribeToOrders(cafe.id, orders => {
      const paidList = orders.filter(o => o.payment_status === 'paid');
      if (seenPaidIdsRef.current === null) {
        seenPaidIdsRef.current = new Set(paidList.map(o => o.id));
      } else {
        const newlyPaid = paidList.find(o => !seenPaidIdsRef.current!.has(o.id));
        paidList.forEach(o => seenPaidIdsRef.current!.add(o.id));
        if (newlyPaid) {
          showToast(
            `💳 Payment Confirmed: #${newlyPaid.id.slice(-4).toUpperCase()} (${cafe.currency || '₹'}${Number(
              newlyPaid.amount
            ).toFixed(0)}) via ${newlyPaid.payment_method === 'upi' ? 'UPI' : 'Counter'}${
              newlyPaid.payment_ref ? ` • Ref: ${newlyPaid.payment_ref}` : ''
            }`
          );
        }
      }
      setLiveOrders(orders);
    });
    const unsubCustomers = db.subscribeToCustomers(cafe.id, async custList => {
      setCustomers(custList);
      const stampMap: Record<string, number> = {};
      await Promise.all(
        custList.map(async c => {
          const s = await db.getCustomerStampsSinceLastReward(cafe.id, c.id);
          stampMap[c.id] = s.length;
        })
      );
      setCustomerStampsMap(stampMap);
    });
    return () => {
      unsubOrders();
      unsubCustomers();
    };
  }, [cafe?.id]);

  // Logo Upload Handler
  const handleLogoFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setLogoUrl(reader.result);
        showToast('Logo image loaded! Click "Save Brand & Cafe Details" to apply.');
      }
    };
    reader.readAsDataURL(file);
  };

  // Save Tab 1 Branding
  const handleSaveBranding = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!cafe) return;
    setIsSavingBrand(true);
    try {
      await db.updateCafe(cafe.id, {
        name: name.trim(),
        tagline: tagline.trim(),
        location: location.trim(),
        logo_url: logoUrl.trim(),
        accent_colour: accentColour,
        gold_colour: goldColour,
        currency,
        timezone,
        google_review_link: googleReviewLink.trim(),
        instagram_url: instagramUrl.trim(),
        upi_id: upiId.trim() || GLOBE_DEFAULT_UPI_ID,
        stamp_target: Number(stampTarget),
        comeback_days: Number(comebackDays),
        table_count: Number(tableCount),
        wifi_ssid: wifiSsid.trim(),
        wifi_password: wifiPassword.trim(),
      });
      applyAccentColour(accentColour, goldColour);
      await refreshCafe();
      showToast('Cafe branding, logo, Google Review & Instagram settings saved!');
    } finally {
      setIsSavingBrand(false);
    }
  };

  // Menu Helpers
  const menuCategories = useMemo(() => {
    const set = new Set<string>();
    menuItems.forEach(i => set.add(i.category));
    return Array.from(set);
  }, [menuItems]);

  const filteredMenu = useMemo(() => {
    return menuItems.filter(i => {
      if (menuDietaryFilter !== 'all' && (i.dietary || 'veg') !== menuDietaryFilter) return false;
      if (menuCategoryFilter !== 'all' && i.category !== menuCategoryFilter) return false;
      if (menuSearch.trim()) {
        const q = menuSearch.toLowerCase();
        return i.name.toLowerCase().includes(q) || i.category.toLowerCase().includes(q);
      }
      return true;
    });
  }, [menuItems, menuDietaryFilter, menuCategoryFilter, menuSearch]);

  const openMenuModal = (item?: MenuItem) => {
    if (item) {
      setEditingMenuItem(item);
      setItemName(item.name);
      setItemCategory(item.category);
      setItemDietary(item.dietary || 'veg');
      setItemPrice(String(item.price));
      const hasH = typeof item.half_price === 'number' && item.half_price > 0;
      setItemHasHalf(hasH);
      setItemHalfPrice(hasH ? String(item.half_price) : '');
      setItemEarnsStamp(item.earns_stamp);
      setItemAvailable(item.is_available);
    } else {
      setEditingMenuItem(null);
      setItemName('');
      setItemCategory(menuCategories[0] || 'Snacks');
      setItemDietary('veg');
      setItemPrice('60');
      setItemHasHalf(false);
      setItemHalfPrice('');
      setItemEarnsStamp(false);
      setItemAvailable(true);
    }
    setIsMenuModalOpen(true);
  };

  const handleSaveMenuItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!cafe) return;
    const fullP = Number(itemPrice);
    const halfP = itemHasHalf && Number(itemHalfPrice) > 0 ? Number(itemHalfPrice) : null;

    if (editingMenuItem) {
      await db.updateMenuItem(editingMenuItem.id, {
        name: itemName.trim(),
        category: itemCategory.trim(),
        dietary: itemDietary,
        price: fullP,
        half_price: halfP,
        earns_stamp: itemEarnsStamp,
        is_available: itemAvailable,
      });
      showToast(`Updated "${itemName.trim()}"`);
    } else {
      await db.createMenuItem({
        cafe_id: cafe.id,
        name: itemName.trim(),
        category: itemCategory.trim(),
        dietary: itemDietary,
        price: fullP,
        half_price: halfP,
        earns_stamp: itemEarnsStamp,
        is_available: itemAvailable,
      });
      showToast(`Added "${itemName.trim()}" to menu!`);
    }

    setIsMenuModalOpen(false);
    const refreshed = await db.getAllMenuItems(cafe.id);
    setMenuItems(refreshed);
  };

  const handleToggleItemAvailability = async (item: MenuItem) => {
    const updated = await db.updateMenuItem(item.id, { is_available: !item.is_available });
    setMenuItems(prev => prev.map(i => (i.id === item.id ? updated : i)));
  };

  const handleDeleteMenuItem = async (id: string, title: string) => {
    await db.deleteMenuItem(id);
    setMenuItems(prev => prev.filter(i => i.id !== id));
    showToast(`Deleted "${title}" from menu.`);
  };

  // Customers & Loyalty Helpers
  const filteredCustomers = useMemo(() => {
    if (!customerSearch.trim()) return customers;
    const q = customerSearch.toLowerCase();
    return customers.filter(
      c => c.name.toLowerCase().includes(q) || c.whatsapp_number.includes(q)
    );
  }, [customers, customerSearch]);

  const handleAddCustomer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!cafe || !newCustName.trim() || !newCustPhone.trim()) return;
    const intl = formatToInternational(newCustPhone, '+91');
    const created = await db.findOrCreateCustomer(cafe.id, {
      name: newCustName.trim(),
      whatsapp_number: intl,
      marketing_consent: newCustConsent,
      birthday_day: newCustBdayDay ? Number(newCustBdayDay) : null,
      birthday_month: newCustBdayMonth ? Number(newCustBdayMonth) : null,
    });
    setCustomers(prev => [created, ...prev.filter(c => c.id !== created.id)]);
    setCustomerStampsMap(prev => ({ ...prev, [created.id]: prev[created.id] || 0 }));
    setNewCustName('');
    setNewCustPhone('');
    setNewCustBdayDay('');
    setNewCustBdayMonth('');
    setIsAddCustOpen(false);
    showToast(`Customer "${created.name}" saved!`);
  };

  const handleAddStamp = async (cust: Customer) => {
    if (!cafe) return;
    const res = await db.awardManualStamp(cafe.id, cust.id);
    setCustomerStampsMap(prev => ({ ...prev, [cust.id]: res.stampsCount }));
    if (res.rewardCreated) {
      confetti({ particleCount: 90, spread: 70 });
      showToast(`${cust.name} reached stamp target! Reward Code: ${res.rewardCreated}`);
    } else {
      showToast(`Added +1 stamp for ${cust.name} (${res.stampsCount}/${stampTarget})`);
    }
  };

  const handleRevokeStamp = async (cust: Customer) => {
    if (!cafe) return;
    const remaining = await db.revokeLatestStamp(cafe.id, cust.id);
    setCustomerStampsMap(prev => ({ ...prev, [cust.id]: remaining }));
    showToast(`Removed 1 stamp from ${cust.name} (${remaining}/${stampTarget})`);
  };

  const handleIssueReward = async (cust: Customer) => {
    if (!cafe) return;
    const reward = await db.createManualReward(cafe.id, cust.id);
    showToast(`Issued VIP Reward Code ${reward.code} for ${cust.name}!`);
  };

  // WhatsApp Automation Helpers
  const handleSaveWhatsAppAutomation = () => {
    if (!cafe) return;
    db.saveAutomationConfig(cafe.id, waConfig);
    db.saveOfferTemplates(cafe.id, templates);
    showToast('Automated WhatsApp triggers & message templates saved!');
  };

  const handleRunDailySweep = async () => {
    if (!cafe) return;
    setIsRunningSweep(true);
    try {
      const res = await db.runDailyAutomations(cafe.id);
      if (res.total_dispatched > 0) {
        confetti({ particleCount: 80, spread: 60 });
      }
      setWaLogs(await db.getWhatsAppLogs(cafe.id));
      showToast(
        `Daily Automation Run Complete: ${res.comeback_offers_sent} Comeback, ${res.birthday_offers_sent} Birthday, ${res.review_requests_sent} Review requests sent!`
      );
    } finally {
      setIsRunningSweep(false);
    }
  };

  const handleTestWhatsAppSend = async () => {
    if (!cafe || !testCustomerId) return;
    setIsSendingTest(true);
    try {
      const res = await db.sendWhatsApp({
        customer_id: testCustomerId,
        template_name: testTemplate,
        variables: {
          cafe: cafe.name,
          review_link: googleReviewLink || cafe.google_review_link || '',
          instagram_url: instagramUrl || cafe.instagram_url || '',
        },
      });
      setWaLogs(await db.getWhatsAppLogs(cafe.id));
      if (res.success) {
        showToast(`WhatsApp sent (${res.simulated ? 'Simulated' : 'Twilio Live'})! Code: ${res.code || 'N/A'}`);
      } else {
        showToast(`Blocked: ${res.error}`);
      }
    } finally {
      setIsSendingTest(false);
    }
  };

  const handleExportBackup = async () => {
    if (!cafe) return;
    const json = await db.exportFullStoreJson(cafe.id);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `globe-cafe-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Full store JSON backup downloaded!');
  };

  const handleSeedDatabase = async () => {
    if (!cafe) return;
    setIsSeedingDb(true);
    try {
      const res = await db.seedSupabaseDatabase(cafe.id);
      if (res.success) {
        await refreshCafe();
        await loadAllData();
        showToast('Synced Globe Bakers cafe profile & 117 menu items into Supabase database!');
      } else {
        showToast(`Database seed note: ${res.error}`);
      }
    } finally {
      setIsSeedingDb(false);
    }
  };

  const handleConnectRuntimeSupabase = async (e: React.FormEvent) => {
    e.preventDefault();
    const url = runtimeUrl.trim();
    const key = runtimeAnonKey.trim();
    if (!url || !key) {
      showToast('Please paste both Supabase Project URL and Anon Key.');
      return;
    }
    setIsConnectingDb(true);
    try {
      const ok = setRuntimeSupabaseCredentials(url, key);
      if (!ok) {
        showToast('Invalid Supabase URL or Key format.');
        return;
      }
      await refreshCafe();
      await loadAllData();
      showToast('Connected to Supabase! Refreshing live cloud store...');
    } finally {
      setIsConnectingDb(false);
    }
  };

  const handleSuperStartPreparing = async (orderId: string) => {
    await db.updateOrderStatus(orderId, 'preparing');
    showToast('Order marked as Preparing.');
  };

  const handleSuperMarkPaid = async (orderId: string) => {
    const updated = await db.markOrderPaid(orderId, 'upi');
    if (updated?.customer_id && cafe) {
      db.triggerAutomatedWhatsAppOrderEvent(cafe.id, updated.customer_id, 'payment_receipt', updated).catch(() => {});
    }
    showToast('💳 Order payment confirmed & synced to Customer and Owner!');
  };

  const handleSuperCompleteOrder = async (orderId: string) => {
    const res = await db.completeOrder(orderId);
    await loadAllData();
    if (res.stamp_awarded) {
      if (res.reward_created) {
        confetti({ particleCount: 70, spread: 60 });
        showToast(`Order completed! +1 Stamp awarded & 🎉 FREE TEA unlocked (${res.reward_created})!`);
      } else {
        showToast('Order completed! Customer recorded & +1 loyalty stamp awarded.');
      }
    } else {
      showToast('Order marked completed & customer record updated.');
    }
  };

  const handleLogout = () => {
    logoutSuperAdmin();
    navigate('/super-admin/login');
  };

  return (
    <div className="min-h-screen bg-[#0F281E] text-[#FAF4E6] pb-24">
      {/* Top Navbar */}
      <header className="bg-[#173A2C] border-b-2 border-[#D4A13E] sticky top-0 z-30 shadow-float">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-[#FAF4E6] p-0.5 ring-2 ring-[#D4A13E] overflow-hidden shrink-0">
              <img
                src={logoUrl || '/globe-logo.png'}
                alt="Globe Bakers & Cafe"
                className="w-full h-full object-cover rounded-full"
              />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="font-serif font-bold text-base sm:text-lg text-[#FAF4E6] leading-tight">
                  {name || 'Globe Bakers & Cafe, BKT'}
                </h1>
                <span className="px-2 py-0.5 rounded-full bg-[#D4A13E] text-[#0F281E] text-[10px] font-black uppercase tracking-wider">
                  Super Admin
                </span>
              </div>
              <p className="text-[11px] text-[#D4A13E] font-medium">
                Master Control • {isSupabase ? 'Online Cloud Sync' : 'Online Sync Ready'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Link
              to="/owner/dashboard"
              className="px-3 py-1.5 rounded-xl bg-[#0F281E] hover:bg-[#0B1E16] border border-[#D4A13E]/40 text-xs font-bold text-[#FAF4E6] hidden sm:inline-flex items-center gap-1.5"
            >
              <Store className="w-3.5 h-3.5 text-[#D4A13E]" />
              <span>Owner Dashboard</span>
            </Link>
            <Link
              to="/order?table=1"
              target="_blank"
              className="px-3 py-1.5 rounded-xl bg-[#0F281E] hover:bg-[#0B1E16] border border-[#D4A13E]/40 text-xs font-bold text-[#D4A13E] inline-flex items-center gap-1.5"
            >
              <span>Customer View</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </Link>
            <button
              onClick={handleLogout}
              className="px-3 py-1.5 rounded-xl bg-red-950/60 hover:bg-red-900 text-red-200 border border-red-700/60 text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Exit</span>
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 pt-6 space-y-6">
        {/* Toast */}
        {toast && (
          <div className="p-4 rounded-2xl bg-[#D4A13E] text-[#0F281E] font-extrabold text-xs sm:text-sm flex items-center gap-2.5 shadow-float animate-in fade-in slide-in-from-top-2">
            <CheckCircle2 className="w-5 h-5 shrink-0" />
            <span>{toast}</span>
          </div>
        )}

        {/* Tab Bar */}
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
          {[
            { id: 'orders', label: `Live Orders (${liveOrders.length})`, icon: Receipt },
            { id: 'customers', label: `Customers & Stamps (${customers.length})`, icon: Users },
            { id: 'menu', label: `Menu Manager (${menuItems.length})`, icon: UtensilsCrossed },
            { id: 'branding', label: 'Brand, Logo & Links', icon: Store },
            { id: 'whatsapp', label: 'Automated WhatsApp', icon: MessageSquare },
            { id: 'system', label: 'Cloud Database & Security', icon: KeyRound },
          ].map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              onClick={() => setActiveTab(id as AdminTab)}
              className={`px-4 py-2.5 rounded-2xl text-xs font-extrabold whitespace-nowrap flex items-center gap-2 transition-all cursor-pointer border ${
                activeTab === id
                  ? 'bg-[#D4A13E] text-[#0F281E] border-[#D4A13E] shadow-gold'
                  : 'bg-[#173A2C] text-[#FAF4E6]/80 border-[#D4A13E]/30 hover:border-[#D4A13E]'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{label}</span>
            </button>
          ))}
        </div>

        {/* ================= TAB 1: BRANDING, LOGO & SOCIAL LINKS ================= */}
        {activeTab === 'branding' && (
          <form onSubmit={handleSaveBranding} className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 bg-[#173A2C] rounded-3xl p-6 border border-[#D4A13E]/50 space-y-5 shadow-soft">
              <h2 className="text-lg font-serif font-bold text-[#D4A13E] border-b border-white/10 pb-3">
                Cafe Identity, Google Review &amp; Instagram Settings
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-[#D4A13E] mb-1">Cafe / Restaurant Name</label>
                  <input
                    type="text"
                    value={name}
                    onChange={e => setName(e.target.value)}
                    required
                    className="w-full px-3.5 py-2.5 bg-[#0F281E] border border-[#D4A13E]/40 rounded-xl text-sm text-[#FAF4E6]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#D4A13E] mb-1">Heritage Tagline</label>
                  <input
                    type="text"
                    value={tagline}
                    onChange={e => setTagline(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-[#0F281E] border border-[#D4A13E]/40 rounded-xl text-sm text-[#FAF4E6]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#D4A13E] mb-1">Branch / Location</label>
                  <input
                    type="text"
                    value={location}
                    onChange={e => setLocation(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-[#0F281E] border border-[#D4A13E]/40 rounded-xl text-sm text-[#FAF4E6]"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-xs font-bold text-[#D4A13E] mb-1">Currency</label>
                    <input
                      type="text"
                      value={currency}
                      onChange={e => setCurrency(e.target.value)}
                      className="w-full px-3.5 py-2.5 bg-[#0F281E] border border-[#D4A13E]/40 rounded-xl text-sm text-[#FAF4E6]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#D4A13E] mb-1">Tables</label>
                    <input
                      type="number"
                      min={1}
                      max={100}
                      value={tableCount}
                      onChange={e => setTableCount(Number(e.target.value))}
                      className="w-full px-3.5 py-2.5 bg-[#0F281E] border border-[#D4A13E]/40 rounded-xl text-sm text-[#FAF4E6]"
                    />
                  </div>
                </div>
              </div>

              <div className="space-y-3 pt-2 border-t border-white/10">
                <div>
                  <label className="flex items-center gap-1.5 text-xs font-bold text-[#D4A13E] mb-1">
                    <Star className="w-3.5 h-3.5 fill-current" />
                    <span>Google Review URL (Shown to Customer After Payment)</span>
                  </label>
                  <input
                    type="url"
                    value={googleReviewLink}
                    onChange={e => setGoogleReviewLink(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-[#0F281E] border border-[#D4A13E]/40 rounded-xl text-xs font-mono text-[#FAF4E6]"
                  />
                </div>

                <div>
                  <label className="flex items-center gap-1.5 text-xs font-bold text-[#D4A13E] mb-1">
                    <Instagram className="w-3.5 h-3.5" />
                    <span>Instagram Account URL</span>
                  </label>
                  <input
                    type="url"
                    value={instagramUrl}
                    onChange={e => setInstagramUrl(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-[#0F281E] border border-[#D4A13E]/40 rounded-xl text-xs font-mono text-[#FAF4E6]"
                  />
                </div>

                <div>
                  <label className="flex items-center gap-1.5 text-xs font-bold text-[#D4A13E] mb-1">
                    <CreditCard className="w-3.5 h-3.5" />
                    <span>Online UPI Payment Gateway ID (Edit anytime)</span>
                  </label>
                  <input
                    type="text"
                    value={upiId}
                    onChange={e => setUpiId(e.target.value)}
                    placeholder="8318505249-2@ybl"
                    required
                    className="w-full px-3.5 py-2.5 bg-[#0F281E] border border-[#D4A13E]/40 rounded-xl text-xs font-mono text-[#FAF4E6]"
                  />
                  <p className="text-[11px] text-[#FAF4E6]/65 mt-1">
                    Live UPI QR codes and direct UPI app payments go to this ID. Change and save anytime.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2 border-t border-white/10">
                <div>
                  <label className="block text-xs font-bold text-[#D4A13E] mb-1">Stamp Target</label>
                  <input
                    type="number"
                    min={1}
                    max={20}
                    value={stampTarget}
                    onChange={e => setStampTarget(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-[#0F281E] border border-[#D4A13E]/40 rounded-xl text-sm text-[#FAF4E6]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#D4A13E] mb-1">Comeback Days</label>
                  <input
                    type="number"
                    min={7}
                    max={120}
                    value={comebackDays}
                    onChange={e => setComebackDays(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-[#0F281E] border border-[#D4A13E]/40 rounded-xl text-sm text-[#FAF4E6]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#D4A13E] mb-1">Wi-Fi SSID</label>
                  <input
                    type="text"
                    value={wifiSsid}
                    onChange={e => setWifiSsid(e.target.value)}
                    className="w-full px-3 py-2 bg-[#0F281E] border border-[#D4A13E]/40 rounded-xl text-sm text-[#FAF4E6]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#D4A13E] mb-1">Wi-Fi Password</label>
                  <input
                    type="text"
                    value={wifiPassword}
                    onChange={e => setWifiPassword(e.target.value)}
                    className="w-full px-3 py-2 bg-[#0F281E] border border-[#D4A13E]/40 rounded-xl text-sm text-[#FAF4E6]"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={isSavingBrand}
                className="px-6 py-3 rounded-2xl bg-[#D4A13E] text-[#0F281E] font-extrabold text-sm flex items-center gap-2 shadow-gold cursor-pointer"
              >
                <Save className="w-4 h-4" />
                <span>{isSavingBrand ? 'Saving...' : 'Save Brand & Cafe Details'}</span>
              </button>
            </div>

            {/* Right Column: Logo Uploader & Theme Colors */}
            <div className="bg-[#173A2C] rounded-3xl p-6 border border-[#D4A13E]/50 space-y-5 shadow-soft">
              <h3 className="text-base font-serif font-bold text-[#D4A13E] border-b border-white/10 pb-2">
                Logo &amp; Theme Palette
              </h3>

              <div className="flex flex-col items-center gap-3 p-4 rounded-2xl bg-[#0F281E] border border-[#D4A13E]/30">
                <div className="w-24 h-24 rounded-full bg-[#FAF4E6] p-1 ring-2 ring-[#D4A13E] overflow-hidden">
                  <img
                    src={logoUrl || '/globe-logo.png'}
                    alt="Logo Preview"
                    className="w-full h-full object-cover rounded-full"
                  />
                </div>
                <label className="px-4 py-2 rounded-xl bg-[#D4A13E] text-[#0F281E] font-bold text-xs cursor-pointer inline-flex items-center gap-1.5">
                  <Upload className="w-3.5 h-3.5" />
                  <span>Upload New Logo</span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleLogoFileUpload}
                    className="hidden"
                  />
                </label>
                <input
                  type="text"
                  value={logoUrl}
                  onChange={e => setLogoUrl(e.target.value)}
                  placeholder="Or paste Logo URL..."
                  className="w-full px-3 py-2 bg-[#173A2C] border border-white/15 rounded-xl text-[11px] font-mono text-[#FAF4E6]"
                />
              </div>

              <div className="space-y-2.5">
                <span className="block text-xs font-bold text-[#D4A13E]">Theme Presets</span>
                <div className="grid grid-cols-2 gap-2">
                  {THEME_PRESETS.map(p => (
                    <button
                      key={p.name}
                      type="button"
                      onClick={() => {
                        setAccentColour(p.accent);
                        setGoldColour(p.gold);
                      }}
                      className="p-2.5 rounded-xl bg-[#0F281E] border border-[#D4A13E]/40 text-left text-[11px] font-bold flex items-center gap-2 cursor-pointer hover:border-[#D4A13E]"
                    >
                      <span className="w-4 h-4 rounded-full border border-white/40" style={{ backgroundColor: p.accent }} />
                      <span className="truncate">{p.name}</span>
                    </button>
                  ))}
                </div>
                <div className="grid grid-cols-2 gap-2 pt-1">
                  <div>
                    <label className="block text-[11px] text-[#FAF4E6]/70 mb-1">Primary Color</label>
                    <input
                      type="color"
                      value={accentColour}
                      onChange={e => setAccentColour(e.target.value)}
                      className="w-full h-9 rounded-lg bg-[#0F281E] border border-white/20 cursor-pointer"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-[#FAF4E6]/70 mb-1">Gold Accent</label>
                    <input
                      type="color"
                      value={goldColour}
                      onChange={e => setGoldColour(e.target.value)}
                      className="w-full h-9 rounded-lg bg-[#0F281E] border border-white/20 cursor-pointer"
                    />
                  </div>
                </div>
              </div>
            </div>
          </form>
        )}

        {/* ================= TAB 2: FULL MENU MANAGER ================= */}
        {activeTab === 'menu' && (
          <div className="bg-[#173A2C] rounded-3xl p-5 sm:p-6 border border-[#D4A13E]/50 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-white/10 pb-4">
              <div>
                <h2 className="text-lg font-serif font-bold text-[#D4A13E]">
                  Globe Bakers &amp; Cafe Menu Catalogue ({filteredMenu.length} shown)
                </h2>
                <p className="text-xs text-[#FAF4E6]/70">
                  Add items, edit Half/Full prices, toggle Veg/Non-Veg, or mark items out of stock.
                </p>
              </div>
              <button
                onClick={() => openMenuModal()}
                className="px-4 py-2.5 rounded-xl bg-[#D4A13E] text-[#0F281E] font-extrabold text-xs inline-flex items-center gap-1.5 shadow-gold cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Add New Dish / Drink</span>
              </button>
            </div>

            {/* Filters */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="relative">
                <Search className="w-4 h-4 text-[#D4A13E] absolute left-3 top-3" />
                <input
                  type="text"
                  value={menuSearch}
                  onChange={e => setMenuSearch(e.target.value)}
                  placeholder="Search item name..."
                  className="w-full pl-9 pr-3 py-2.5 bg-[#0F281E] border border-[#D4A13E]/30 rounded-xl text-xs text-[#FAF4E6]"
                />
              </div>

              <select
                value={menuCategoryFilter}
                onChange={e => setMenuCategoryFilter(e.target.value)}
                className="px-3 py-2.5 bg-[#0F281E] border border-[#D4A13E]/30 rounded-xl text-xs text-[#FAF4E6]"
              >
                <option value="all">All Categories ({menuCategories.length})</option>
                {menuCategories.map(c => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>

              <div className="grid grid-cols-3 gap-1 bg-[#0F281E] p-1 rounded-xl border border-[#D4A13E]/30">
                {(['all', 'veg', 'non_veg'] as const).map(d => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => setMenuDietaryFilter(d)}
                    className={`py-1.5 rounded-lg text-[11px] font-bold uppercase cursor-pointer ${
                      menuDietaryFilter === d
                        ? 'bg-[#D4A13E] text-[#0F281E]'
                        : 'text-[#FAF4E6]/70 hover:text-white'
                    }`}
                  >
                    {d === 'non_veg' ? 'Non-Veg' : d}
                  </button>
                ))}
              </div>
            </div>

            {/* Items Table/List */}
            <div className="space-y-2 max-h-[540px] overflow-y-auto pr-1">
              {filteredMenu.map(item => (
                <div
                  key={item.id}
                  className="p-3.5 rounded-2xl bg-[#0F281E] border border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <DietaryMark dietary={item.dietary} />
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-bold text-sm text-[#FAF4E6]">{item.name}</span>
                        <span className="px-2 py-0.5 rounded-full bg-[#173A2C] border border-[#D4A13E]/30 text-[10px] text-[#D4A13E]">
                          {item.category}
                        </span>
                        {item.earns_stamp && (
                          <span className="px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 text-[10px] font-bold inline-flex items-center gap-1">
                            <Coffee className="w-3 h-3" /> Stamp
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-[#D4A13E] font-bold mt-0.5">
                        {item.half_price
                          ? `Half: ${currency}${item.half_price} • Full: ${currency}${item.price}`
                          : `${currency}${item.price}`}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      onClick={() => handleToggleItemAvailability(item)}
                      className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold flex items-center gap-1 cursor-pointer ${
                        item.is_available
                          ? 'bg-emerald-900/60 text-emerald-300 border border-emerald-700/50'
                          : 'bg-stone-800 text-stone-400 border border-stone-700'
                      }`}
                    >
                      {item.is_available ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                      <span>{item.is_available ? 'In Stock' : 'Hidden'}</span>
                    </button>

                    <button
                      onClick={() => openMenuModal(item)}
                      className="p-2 rounded-lg bg-[#173A2C] hover:bg-[#1E4A39] text-[#D4A13E] cursor-pointer"
                      title="Edit item"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>

                    <button
                      onClick={() => handleDeleteMenuItem(item.id, item.name)}
                      className="p-2 rounded-lg bg-red-950/60 hover:bg-red-900 text-red-300 cursor-pointer"
                      title="Delete item"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ================= TAB: LIVE ORDERS CONTROL ================= */}
        {activeTab === 'orders' && (
          <div className="bg-[#173A2C] rounded-3xl p-5 sm:p-6 border border-[#D4A13E]/50 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-white/10 pb-4">
              <div>
                <h2 className="text-lg font-serif font-bold text-[#D4A13E]">
                  Live Customer Orders &amp; Kitchen Control
                </h2>
                <p className="text-xs text-[#FAF4E6]/75">
                  Every order placed from customer phones appears here. Confirm &amp; complete orders to award +1 loyalty stamp (5 stamps = 1 Free Tea).
                </p>
              </div>
              <button
                onClick={loadAllData}
                className="px-3.5 py-2 rounded-xl bg-[#0F281E] border border-[#D4A13E]/40 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5 text-[#D4A13E]" />
                <span>Refresh Orders</span>
              </button>
            </div>

            {liveOrders.length === 0 ? (
              <div className="p-8 rounded-2xl bg-[#0F281E] border border-white/10 text-center text-xs text-[#FAF4E6]/70">
                No table orders received yet. Orders submitted from `/order` will show up here immediately.
              </div>
            ) : (
              <div className="space-y-3 max-h-[600px] overflow-y-auto pr-1">
                {liveOrders.slice(0, 50).map(order => {
                  const cust = customers.find(c => c.id === order.customer_id);
                  const orderStamps = cust ? customerStampsMap[cust.id] ?? 0 : 0;
                  return (
                    <div
                      key={order.id}
                      className="p-4 rounded-2xl bg-[#0F281E] border border-[#D4A13E]/25 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                    >
                      <div className="space-y-1.5 flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-mono text-xs font-black text-[#D4A13E]">
                            #{order.id.slice(-4).toUpperCase()}
                          </span>
                          <span className="px-2 py-0.5 rounded-full bg-white/10 text-[10px] font-bold text-white">
                            Table {order.table_number}
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase ${
                              order.status === 'new'
                                ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                                : order.status === 'preparing'
                                ? 'bg-sky-500/20 text-sky-300 border border-sky-500/40'
                                : 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                            }`}
                          >
                            {order.status}
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase ${
                              order.payment_status === 'paid'
                                ? 'bg-emerald-900/70 text-emerald-300 border border-emerald-500/40'
                                : 'bg-stone-800 text-stone-300'
                            }`}
                          >
                            {order.payment_status === 'paid'
                              ? `Payment Confirmed ✓ (${order.payment_method === 'upi' ? 'UPI' : 'Counter'}${
                                  order.payment_ref ? ` • Ref: ${order.payment_ref}` : ''
                                }${
                                  order.paid_at
                                    ? ` • ${new Date(order.paid_at).toLocaleTimeString([], {
                                        hour: '2-digit',
                                        minute: '2-digit',
                                      })}`
                                    : ''
                                })`
                              : 'Payment Pending'}
                          </span>
                        </div>

                        <div className="text-xs text-[#FAF4E6] font-semibold flex items-center gap-2 flex-wrap">
                          <span>{cust?.name || 'Guest Customer'}</span>
                          {cust?.whatsapp_number && (
                            <span className="font-mono text-[#D4A13E]">
                              • {formatPhoneDisplay(cust.whatsapp_number)}
                            </span>
                          )}
                          {cust && (
                            <span className="text-[11px] text-emerald-300 font-bold">
                              ({orderStamps}/{cafe?.stamp_target || 5} stamps • {cust.visit_count} visits)
                            </span>
                          )}
                        </div>

                        <div className="text-xs text-[#FAF4E6]/75">
                          {order.items.map(i => `${i.quantity}x ${i.name}`).join(', ')} —{' '}
                          <span className="font-extrabold text-[#D4A13E]">
                            {cafe?.currency || '₹'}
                            {Number(order.amount).toFixed(0)}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 flex-wrap shrink-0">
                        {order.payment_status !== 'paid' && (
                          <button
                            onClick={() => handleSuperMarkPaid(order.id)}
                            className="px-3 py-2 rounded-xl bg-emerald-950 hover:bg-emerald-900 border border-emerald-600/50 text-emerald-200 text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                          >
                            <CreditCard className="w-3.5 h-3.5" />
                            <span>Mark Paid</span>
                          </button>
                        )}
                        {order.status === 'new' && (
                          <button
                            onClick={() => handleSuperStartPreparing(order.id)}
                            className="px-3 py-2 rounded-xl bg-sky-950 hover:bg-sky-900 border border-sky-600/50 text-sky-200 text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Flame className="w-3.5 h-3.5" />
                            <span>Start Prep</span>
                          </button>
                        )}
                        {order.status !== 'completed' && (
                          <button
                            onClick={() => handleSuperCompleteOrder(order.id)}
                            className="px-3.5 py-2 rounded-xl bg-[#D4A13E] hover:bg-[#e5b34c] text-[#0F281E] text-xs font-extrabold inline-flex items-center gap-1 shadow-gold cursor-pointer"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>Complete &amp; +1 Stamp</span>
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* ================= TAB 3: CUSTOMERS & STAMPS CONTROL ================= */}
        {activeTab === 'customers' && (
          <div className="bg-[#173A2C] rounded-3xl p-5 sm:p-6 border border-[#D4A13E]/50 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-white/10 pb-4">
              <div>
                <h2 className="text-lg font-serif font-bold text-[#D4A13E]">
                  Customer Profiles, Loyalty Stamps &amp; Rewards
                </h2>
                <p className="text-xs text-[#FAF4E6]/70">
                  Customers are added automatically when they order. Adjust loyalty stamps (+1/-1 — 5 stamps = 1 Free Tea) or issue vouchers.
                </p>
              </div>
              <button
                onClick={() => setIsAddCustOpen(true)}
                className="px-4 py-2.5 rounded-xl bg-[#D4A13E] text-[#0F281E] font-extrabold text-xs inline-flex items-center gap-1.5 shadow-gold cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Add Customer</span>
              </button>
            </div>

            <div className="relative">
              <Search className="w-4 h-4 text-[#D4A13E] absolute left-3.5 top-3" />
              <input
                type="text"
                value={customerSearch}
                onChange={e => setCustomerSearch(e.target.value)}
                placeholder="Search customer by name or +91 WhatsApp number..."
                className="w-full pl-10 pr-4 py-2.5 bg-[#0F281E] border border-[#D4A13E]/30 rounded-xl text-xs text-[#FAF4E6]"
              />
            </div>

            <div className="space-y-2.5 max-h-[540px] overflow-y-auto pr-1">
              {filteredCustomers.map(cust => {
                const stCount = customerStampsMap[cust.id] ?? 0;
                return (
                  <div
                    key={cust.id}
                    className="p-4 rounded-2xl bg-[#0F281E] border border-white/10 flex flex-col md:flex-row md:items-center justify-between gap-3"
                  >
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-bold text-sm text-[#FAF4E6]">{cust.name}</span>
                        <span className="font-mono text-xs text-[#D4A13E]">
                          {formatPhoneDisplay(cust.whatsapp_number)}
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            cust.marketing_consent
                              ? 'bg-emerald-900/60 text-emerald-300'
                              : 'bg-red-950/60 text-red-300'
                          }`}
                        >
                          {cust.marketing_consent ? 'WhatsApp Opted-In' : 'Opted-Out'}
                        </span>
                      </div>
                      <p className="text-[11px] text-[#FAF4E6]/65 mt-1">
                        Visits: {cust.visit_count} • Stamps: <strong className="text-[#D4A13E]">{stCount}/{stampTarget}</strong>
                        {cust.favourite_item ? ` • Fav: ${cust.favourite_item}` : ''}
                      </p>
                    </div>

                    <div className="flex items-center gap-2 flex-wrap">
                      <button
                        onClick={() => handleAddStamp(cust)}
                        className="px-3 py-1.5 rounded-lg bg-[#173A2C] hover:bg-[#1E4A39] text-[#D4A13E] border border-[#D4A13E]/40 text-xs font-bold cursor-pointer"
                      >
                        +1 Stamp
                      </button>
                      <button
                        onClick={() => handleRevokeStamp(cust)}
                        className="px-2.5 py-1.5 rounded-lg bg-stone-800 hover:bg-stone-700 text-stone-300 text-xs font-bold cursor-pointer"
                      >
                        -1
                      </button>
                      <button
                        onClick={() => handleIssueReward(cust)}
                        className="px-3 py-1.5 rounded-lg bg-[#D4A13E] text-[#0F281E] text-xs font-extrabold inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Gift className="w-3.5 h-3.5" />
                        <span>Issue Voucher</span>
                      </button>
                      <button
                        onClick={() => setCustomerToDelete(cust)}
                        className="p-2 rounded-lg bg-red-950/60 hover:bg-red-900 text-red-300 cursor-pointer"
                        title="Delete customer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* ================= TAB 4: FULL AUTOMATED WHATSAPP ENGINE ================= */}
        {activeTab === 'whatsapp' && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Auto Triggers Config */}
              <div className="bg-[#173A2C] rounded-3xl p-6 border border-[#D4A13E]/50 space-y-4">
                <div className="flex items-center justify-between border-b border-white/10 pb-3">
                  <div>
                    <h2 className="text-lg font-serif font-bold text-[#D4A13E]">
                      Automated WhatsApp Triggers
                    </h2>
                    <p className="text-xs text-[#FAF4E6]/70">
                      Fully automated dispatch via Supabase Edge / Twilio / Custom Webhook
                    </p>
                  </div>
                  <Sparkles className="w-5 h-5 text-[#D4A13E]" />
                </div>

                <div className="space-y-2.5">
                  {[
                    {
                      key: 'auto_order_confirmation',
                      title: 'Instant Order Confirmation WhatsApp',
                      desc: 'Sends automated WhatsApp confirmation as soon as customer places a table order.',
                    },
                    {
                      key: 'auto_order_ready',
                      title: 'Order Completed + Stamp + Google Review',
                      desc: 'Auto-messages customer when barista marks order Completed with stamp progress, Google Review & Instagram link.',
                    },
                    {
                      key: 'auto_comeback',
                      title: `Daily Comeback Winback (${comebackDays}+ Days Inactive)`,
                      desc: 'Automatically sends comeback voucher codes to inactive guests with marketing consent.',
                    },
                    {
                      key: 'auto_birthday',
                      title: 'Daily Birthday Treat Automation',
                      desc: 'Automatically sends birthday vouchers in Asia/Kolkata timezone.',
                    },
                    {
                      key: 'auto_review_2h',
                      title: '2nd Visit Google Review Request (2h Delay)',
                      desc: 'Sends review invitation 2 hours after a customer finishes their 2nd visit.',
                    },
                    {
                      key: 'auto_scheduler_enabled',
                      title: 'Background Auto-Scheduler Enabled',
                      desc: 'Runs automated daily eligibility sweeps seamlessly without manual clicks.',
                    },
                  ].map(toggle => {
                    const checked = Boolean((waConfig as any)[toggle.key]);
                    return (
                      <label
                        key={toggle.key}
                        className="flex items-start justify-between gap-3 p-3 rounded-2xl bg-[#0F281E] border border-white/10 cursor-pointer"
                      >
                        <div>
                          <span className="font-bold text-xs text-[#FAF4E6] block">{toggle.title}</span>
                          <span className="text-[11px] text-[#FAF4E6]/65 block mt-0.5">{toggle.desc}</span>
                        </div>
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={e =>
                            setWaConfig(prev => ({ ...prev, [toggle.key]: e.target.checked }))
                          }
                          className="w-5 h-5 accent-[#D4A13E] mt-0.5 shrink-0 cursor-pointer"
                        />
                      </label>
                    );
                  })}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                  <div>
                    <label className="block text-xs font-bold text-[#D4A13E] mb-1">Delivery Provider</label>
                    <select
                      value={waConfig.whatsapp_provider}
                      onChange={e =>
                        setWaConfig(prev => ({ ...prev, whatsapp_provider: e.target.value as any }))
                      }
                      className="w-full px-3 py-2 bg-[#0F281E] border border-[#D4A13E]/40 rounded-xl text-xs text-[#FAF4E6]"
                    >
                      <option value="auto_edge_or_cloud">Supabase Edge + Twilio Auto</option>
                      <option value="twilio">Twilio WhatsApp API</option>
                      <option value="wa_web_fallback">Local Simulation / Webhook</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#D4A13E] mb-1">Custom Webhook URL (Optional)</label>
                    <input
                      type="url"
                      value={waConfig.webhook_endpoint || ''}
                      onChange={e =>
                        setWaConfig(prev => ({ ...prev, webhook_endpoint: e.target.value }))
                      }
                      placeholder="https://hook.make.com/..."
                      className="w-full px-3 py-2 bg-[#0F281E] border border-[#D4A13E]/40 rounded-xl text-xs font-mono text-[#FAF4E6]"
                    />
                  </div>
                </div>

                <div className="flex flex-wrap gap-3 pt-2">
                  <button
                    type="button"
                    onClick={handleSaveWhatsAppAutomation}
                    className="px-5 py-2.5 rounded-xl bg-[#D4A13E] text-[#0F281E] font-extrabold text-xs inline-flex items-center gap-1.5 shadow-gold cursor-pointer"
                  >
                    <Save className="w-4 h-4" />
                    <span>Save Automation Rules</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleRunDailySweep}
                    disabled={isRunningSweep}
                    className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold text-xs inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Play className="w-4 h-4" />
                    <span>{isRunningSweep ? 'Running...' : 'Run Daily Jobs Now'}</span>
                  </button>
                </div>
              </div>

              {/* Templates & Test Dispatch */}
              <div className="bg-[#173A2C] rounded-3xl p-6 border border-[#D4A13E]/50 space-y-4">
                <h2 className="text-lg font-serif font-bold text-[#D4A13E] border-b border-white/10 pb-3">
                  Automated Templates &amp; Instant Test
                </h2>

                <div className="space-y-3">
                  <div>
                    <label className="block text-[11px] font-bold text-[#D4A13E] mb-1">Order Confirmation Template</label>
                    <textarea
                      rows={2}
                      value={templates.order_confirmation || ''}
                      onChange={e => setTemplates(p => ({ ...p, order_confirmation: e.target.value }))}
                      className="w-full px-3 py-2 bg-[#0F281E] border border-white/15 rounded-xl text-xs text-[#FAF4E6]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-[#D4A13E] mb-1">Order Completed + Review + Instagram Template</label>
                    <textarea
                      rows={2}
                      value={templates.order_ready || ''}
                      onChange={e => setTemplates(p => ({ ...p, order_ready: e.target.value }))}
                      className="w-full px-3 py-2 bg-[#0F281E] border border-white/15 rounded-xl text-xs text-[#FAF4E6]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-[#D4A13E] mb-1">Comeback Winback Template</label>
                    <textarea
                      rows={2}
                      value={templates.comeback}
                      onChange={e => setTemplates(p => ({ ...p, comeback: e.target.value }))}
                      className="w-full px-3 py-2 bg-[#0F281E] border border-white/15 rounded-xl text-xs text-[#FAF4E6]"
                    />
                  </div>
                </div>

                {/* Test Single Automated Send */}
                <div className="p-4 rounded-2xl bg-[#0F281E] border border-[#D4A13E]/40 space-y-3">
                  <span className="text-xs font-extrabold text-[#D4A13E] block">
                    Test Live Automated WhatsApp Send
                  </span>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <select
                      value={testCustomerId}
                      onChange={e => setTestCustomerId(e.target.value)}
                      className="px-3 py-2 bg-[#173A2C] border border-white/15 rounded-xl text-xs text-[#FAF4E6]"
                    >
                      {customers.map(c => (
                        <option key={c.id} value={c.id}>
                          {c.name} ({c.whatsapp_number}) {c.marketing_consent ? '' : '[Opted Out]'}
                        </option>
                      ))}
                    </select>
                    <select
                      value={testTemplate}
                      onChange={e => setTestTemplate(e.target.value as any)}
                      className="px-3 py-2 bg-[#173A2C] border border-white/15 rounded-xl text-xs text-[#FAF4E6]"
                    >
                      <option value="comeback">Comeback Offer</option>
                      <option value="birthday">Birthday Treat</option>
                      <option value="review">Google Review + Insta</option>
                    </select>
                  </div>
                  <button
                    type="button"
                    onClick={handleTestWhatsAppSend}
                    disabled={isSendingTest}
                    className="w-full py-2.5 rounded-xl bg-[#D4A13E] text-[#0F281E] font-extrabold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>{isSendingTest ? 'Dispatching...' : 'Send Automated WhatsApp Test'}</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Live Dispatch Logs */}
            <div className="bg-[#173A2C] rounded-3xl p-6 border border-[#D4A13E]/50 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-serif font-bold text-[#D4A13E]">
                  WhatsApp Automation Delivery Log ({waLogs.length})
                </h3>
                {waLogs.length > 0 && (
                  <button
                    onClick={async () => {
                      if (cafe) await db.clearWhatsAppLogs(cafe.id);
                      setWaLogs([]);
                    }}
                    className="text-xs text-stone-400 hover:text-white underline cursor-pointer"
                  >
                    Clear Logs
                  </button>
                )}
              </div>

              {waLogs.length === 0 ? (
                <p className="text-xs text-[#FAF4E6]/65 py-6 text-center bg-[#0F281E] rounded-2xl border border-dashed border-white/15">
                  No automated WhatsApp messages logged yet. Place an order, complete an order, or run a test dispatch above!
                </p>
              ) : (
                <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
                  {waLogs.map(log => (
                    <div key={log.id} className="p-3 rounded-2xl bg-[#0F281E] border border-white/10 text-xs space-y-1">
                      <div className="flex items-center justify-between gap-2 flex-wrap">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-[#FAF4E6]">{log.customer_name}</span>
                          <span className="font-mono text-[11px] text-[#D4A13E]">{log.whatsapp_number}</span>
                          <span className="px-2 py-0.5 rounded-md bg-[#173A2C] text-[10px] font-bold uppercase text-emerald-300">
                            {log.template_name}
                          </span>
                        </div>
                        <span className="text-[10px] text-stone-400">
                          {new Date(log.created_at).toLocaleTimeString()} • {log.provider}
                        </span>
                      </div>
                      <p className="text-[#FAF4E6]/85 leading-relaxed">{log.message}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* ================= TAB 5: SECURITY, DATABASE & BACKUP ================= */}
        {activeTab === 'system' && (
          <div className="space-y-6">
            {/* Cross-Device Database Health & Sync */}
            <div className="bg-[#173A2C] rounded-3xl p-6 border border-[#D4A13E]/50 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-white/10 pb-3">
                <div className="flex items-center gap-2.5">
                  <Database className="w-5 h-5 text-[#D4A13E]" />
                  <div>
                    <h2 className="text-lg font-serif font-bold text-[#D4A13E]">
                      Cross-Device Database Sync (Supabase PostgreSQL)
                    </h2>
                    <p className="text-xs text-[#FAF4E6]/75">
                      Zero localStorage persistence — all customer orders, stamps, menu items &amp; logs live on your database.
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={loadAllData}
                    className="px-3 py-2 rounded-xl bg-[#0F281E] border border-[#D4A13E]/40 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <RefreshCw className="w-3.5 h-3.5 text-[#D4A13E]" />
                    <span>Check Status</span>
                  </button>
                  {isSupabase && (
                    <button
                      onClick={handleSeedDatabase}
                      disabled={isSeedingDb}
                      className="px-4 py-2 rounded-xl bg-[#D4A13E] text-[#0F281E] text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>{isSeedingDb ? 'Syncing...' : 'Sync 117 Globe Items to DB'}</span>
                    </button>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                <div className="p-3 rounded-2xl bg-[#0F281E] border border-white/10">
                  <span className="text-[10px] text-[#D4A13E] uppercase font-bold block">Status</span>
                  <span className={`text-sm font-extrabold ${dbHealth?.connected ? 'text-emerald-400' : 'text-[#D4A13E]'}`}>
                    {dbHealth?.connected ? 'Connected ✓' : dbHealth?.configured ? 'Run schema.sql' : 'Ready to Connect'}
                  </span>
                </div>
                <div className="p-3 rounded-2xl bg-[#0F281E] border border-white/10">
                  <span className="text-[10px] text-[#D4A13E] uppercase font-bold block">Menu Items</span>
                  <span className="text-lg font-black text-white">{dbHealth?.connected ? dbHealth.menuCount : menuItems.length}</span>
                </div>
                <div className="p-3 rounded-2xl bg-[#0F281E] border border-white/10">
                  <span className="text-[10px] text-[#D4A13E] uppercase font-bold block">Customers</span>
                  <span className="text-lg font-black text-white">{dbHealth?.connected ? dbHealth.customerCount : customers.length}</span>
                </div>
                <div className="p-3 rounded-2xl bg-[#0F281E] border border-white/10">
                  <span className="text-[10px] text-[#D4A13E] uppercase font-bold block">Live Orders</span>
                  <span className="text-lg font-black text-white">{dbHealth?.connected ? dbHealth.orderCount : liveOrders.length}</span>
                </div>
                <div className="p-3 rounded-2xl bg-[#0F281E] border border-white/10">
                  <span className="text-[10px] text-[#D4A13E] uppercase font-bold block">WA Logs</span>
                  <span className="text-lg font-black text-white">{dbHealth?.connected ? dbHealth.logCount : waLogs.length}</span>
                </div>
              </div>

              {!dbHealth?.connected && (
                <div className="p-5 rounded-2xl bg-[#0F281E] border border-[#D4A13E]/40 space-y-4">
                  <div className="space-y-1.5">
                    <h3 className="text-sm font-extrabold text-[#D4A13E] flex items-center gap-2">
                      <Link2 className="w-4 h-4" />
                      <span>Enable Multi-Device Online Database (Supabase)</span>
                    </h3>
                    <p className="text-xs text-[#FAF4E6]/80 leading-relaxed">
                      1. On your Vercel Project dashboard, open <strong>Storage → Add → Supabase</strong> and click Connect (Vercel sets <code>SUPABASE_URL</code> &amp; <code>SUPABASE_ANON_KEY</code> automatically — then redeploy).<br />
                      2. Run <code className="text-[#D4A13E]">supabase/schema.sql</code> and <code className="text-[#D4A13E]">supabase/seed.sql</code> in the Supabase SQL Editor.<br />
                      3. Or paste your Supabase URL &amp; Anon Key below to connect right now:
                    </p>
                  </div>

                  {dbHealth?.configured && dbHealth?.error && (
                    <div className="p-3.5 rounded-xl bg-amber-950/60 border border-amber-600/50 text-xs text-amber-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                      <span>Setup note: {dbHealth.error}</span>
                      <button
                        type="button"
                        onClick={async () => {
                          setIsSeedingDb(true);
                          try {
                            const res = await db.autoInitializeSupabaseSchema();
                            await refreshCafe();
                            await loadAllData();
                            if (res.ok) {
                              showToast('Supabase tables created & seeded automatically!');
                            } else {
                              showToast(
                                res.autoSetupAvailable === false
                                  ? 'Please run supabase/schema.sql once in your Supabase SQL Editor.'
                                  : `Auto-setup note: ${res.error}`
                              );
                            }
                          } finally {
                            setIsSeedingDb(false);
                          }
                        }}
                        disabled={isSeedingDb}
                        className="px-3.5 py-2 rounded-xl bg-[#D4A13E] text-[#0F281E] font-extrabold text-xs shrink-0 cursor-pointer"
                      >
                        {isSeedingDb ? 'Initializing...' : 'Auto-Create Tables Now'}
                      </button>
                    </div>
                  )}

                  <form onSubmit={handleConnectRuntimeSupabase} className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    <input
                      type="url"
                      value={runtimeUrl}
                      onChange={e => setRuntimeUrl(e.target.value)}
                      placeholder="https://your-project.supabase.co"
                      className="px-3.5 py-2.5 bg-[#173A2C] border border-[#D4A13E]/40 rounded-xl text-xs text-[#FAF4E6]"
                    />
                    <input
                      type="password"
                      value={runtimeAnonKey}
                      onChange={e => setRuntimeAnonKey(e.target.value)}
                      placeholder="Supabase Anon / Public Key"
                      className="px-3.5 py-2.5 bg-[#173A2C] border border-[#D4A13E]/40 rounded-xl text-xs text-[#FAF4E6]"
                    />
                    <button
                      type="submit"
                      disabled={isConnectingDb}
                      className="px-4 py-2.5 rounded-xl bg-[#D4A13E] text-[#0F281E] font-extrabold text-xs cursor-pointer"
                    >
                      {isConnectingDb ? 'Connecting...' : 'Connect & Test Database'}
                    </button>
                  </form>
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="bg-[#173A2C] rounded-3xl p-6 border border-[#D4A13E]/50 space-y-4">
                <h2 className="text-lg font-serif font-bold text-[#D4A13E]">Super Admin Passcode</h2>
                <p className="text-xs text-[#FAF4E6]/75">
                  Current passcode protects `/super-admin` across all devices. Default is <code className="text-[#D4A13E]">1969</code>.
                </p>
                <div className="flex gap-2">
                  <input
                    type="password"
                    value={newPasscode}
                    onChange={e => setNewPasscode(e.target.value)}
                    placeholder="Enter new 4+ digit passcode"
                    className="flex-1 px-3.5 py-2.5 bg-[#0F281E] border border-[#D4A13E]/40 rounded-xl text-sm text-[#FAF4E6]"
                  />
                  <button
                    onClick={async () => {
                      if (newPasscode.trim().length < 4) {
                        showToast('Passcode must be at least 4 characters.');
                        return;
                      }
                      if (cafe) await db.setSuperAdminPasscode(newPasscode, cafe.id);
                      setNewPasscode('');
                      showToast('Super Admin passcode updated in database!');
                    }}
                    className="px-4 py-2.5 rounded-xl bg-[#D4A13E] text-[#0F281E] font-extrabold text-xs cursor-pointer"
                  >
                    Update
                  </button>
                </div>
              </div>

              <div className="bg-[#173A2C] rounded-3xl p-6 border border-[#D4A13E]/50 space-y-4">
                <h2 className="text-lg font-serif font-bold text-[#D4A13E]">Backup &amp; Reset</h2>
                <div className="flex flex-wrap gap-3">
                  <button
                    onClick={handleExportBackup}
                    className="px-4 py-2.5 rounded-xl bg-[#D4A13E] text-[#0F281E] font-extrabold text-xs inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Download className="w-4 h-4" />
                    <span>Export Full JSON Backup</span>
                  </button>
                  <button
                    onClick={() => {
                      db.resetDemoData();
                      loadAllData();
                      refreshCafe();
                      showToast('In-memory preview reset to Globe Bakers & Cafe BKT defaults!');
                    }}
                    className="px-4 py-2.5 rounded-xl bg-red-950/70 hover:bg-red-900 border border-red-700/60 text-red-200 font-bold text-xs inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <RotateCcw className="w-4 h-4" />
                    <span>Reset In-Memory Data</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* MENU ADD / EDIT MODAL */}
      {isMenuModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
          <form
            onSubmit={handleSaveMenuItem}
            className="w-full max-w-md bg-[#173A2C] rounded-3xl border-2 border-[#D4A13E] p-6 space-y-4 shadow-float"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-serif font-bold text-lg text-[#D4A13E]">
                {editingMenuItem ? 'Edit Menu Item' : 'Add New Menu Item'}
              </h3>
              <button type="button" onClick={() => setIsMenuModalOpen(false)} className="text-stone-400 hover:text-white cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-[#D4A13E] mb-1">Item Name</label>
                <input
                  type="text"
                  value={itemName}
                  onChange={e => setItemName(e.target.value)}
                  required
                  className="w-full px-3.5 py-2.5 bg-[#0F281E] border border-[#D4A13E]/40 rounded-xl text-sm text-[#FAF4E6]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-[#D4A13E] mb-1">Category</label>
                  <input
                    type="text"
                    value={itemCategory}
                    onChange={e => setItemCategory(e.target.value)}
                    list="globe-cat-list"
                    required
                    className="w-full px-3.5 py-2.5 bg-[#0F281E] border border-[#D4A13E]/40 rounded-xl text-sm text-[#FAF4E6]"
                  />
                  <datalist id="globe-cat-list">
                    {menuCategories.map(c => (
                      <option key={c} value={c} />
                    ))}
                  </datalist>
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#D4A13E] mb-1">Dietary Type</label>
                  <select
                    value={itemDietary}
                    onChange={e => setItemDietary(e.target.value as DietaryType)}
                    className="w-full px-3.5 py-2.5 bg-[#0F281E] border border-[#D4A13E]/40 rounded-xl text-sm text-[#FAF4E6]"
                  >
                    <option value="veg">Veg (Green)</option>
                    <option value="non_veg">Non-Veg (Red)</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 items-end">
                <div>
                  <label className="block text-xs font-bold text-[#D4A13E] mb-1">
                    {itemHasHalf ? `Full Price (${currency})` : `Price (${currency})`}
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={itemPrice}
                    onChange={e => setItemPrice(e.target.value)}
                    required
                    className="w-full px-3.5 py-2.5 bg-[#0F281E] border border-[#D4A13E]/40 rounded-xl text-sm text-[#FAF4E6]"
                  />
                </div>
                {itemHasHalf && (
                  <div>
                    <label className="block text-xs font-bold text-[#D4A13E] mb-1">
                      Half Price ({currency})
                    </label>
                    <input
                      type="number"
                      min={1}
                      value={itemHalfPrice}
                      onChange={e => setItemHalfPrice(e.target.value)}
                      required={itemHasHalf}
                      className="w-full px-3.5 py-2.5 bg-[#0F281E] border border-[#D4A13E]/40 rounded-xl text-sm text-[#FAF4E6]"
                    />
                  </div>
                )}
              </div>

              <div className="flex flex-wrap gap-4 pt-1 text-xs">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={itemHasHalf}
                    onChange={e => setItemHasHalf(e.target.checked)}
                    className="accent-[#D4A13E]"
                  />
                  <span>Has Half &amp; Full Portions</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={itemEarnsStamp}
                    onChange={e => setItemEarnsStamp(e.target.checked)}
                    className="accent-[#D4A13E]"
                  />
                  <span>Earns Loyalty Stamp</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={itemAvailable}
                    onChange={e => setItemAvailable(e.target.checked)}
                    className="accent-[#D4A13E]"
                  />
                  <span>Available</span>
                </label>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setIsMenuModalOpen(false)} className="px-4 py-2 rounded-xl bg-stone-800 text-xs font-bold cursor-pointer">
                Cancel
              </button>
              <button type="submit" className="px-5 py-2 rounded-xl bg-[#D4A13E] text-[#0F281E] text-xs font-extrabold cursor-pointer">
                Save Item
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ADD CUSTOMER MODAL */}
      {isAddCustOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
          <form
            onSubmit={handleAddCustomer}
            className="w-full max-w-sm bg-[#173A2C] rounded-3xl border-2 border-[#D4A13E] p-6 space-y-4 shadow-float"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-serif font-bold text-lg text-[#D4A13E]">Add Customer</h3>
              <button type="button" onClick={() => setIsAddCustOpen(false)} className="text-stone-400 hover:text-white cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="space-y-3">
              <input
                type="text"
                placeholder="Customer Full Name"
                value={newCustName}
                onChange={e => setNewCustName(e.target.value)}
                required
                className="w-full px-3.5 py-2.5 bg-[#0F281E] border border-[#D4A13E]/40 rounded-xl text-sm text-[#FAF4E6]"
              />
              <input
                type="tel"
                placeholder="WhatsApp Number (e.g. 9876543210)"
                value={newCustPhone}
                onChange={e => setNewCustPhone(e.target.value)}
                required
                className="w-full px-3.5 py-2.5 bg-[#0F281E] border border-[#D4A13E]/40 rounded-xl text-sm text-[#FAF4E6]"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="number"
                  min={1}
                  max={31}
                  placeholder="B'Day Day"
                  value={newCustBdayDay}
                  onChange={e => setNewCustBdayDay(e.target.value)}
                  className="px-3 py-2 bg-[#0F281E] border border-[#D4A13E]/40 rounded-xl text-xs text-[#FAF4E6]"
                />
                <input
                  type="number"
                  min={1}
                  max={12}
                  placeholder="B'Day Month (1-12)"
                  value={newCustBdayMonth}
                  onChange={e => setNewCustBdayMonth(e.target.value)}
                  className="px-3 py-2 bg-[#0F281E] border border-[#D4A13E]/40 rounded-xl text-xs text-[#FAF4E6]"
                />
              </div>
              <label className="flex items-center gap-2 text-xs cursor-pointer">
                <input
                  type="checkbox"
                  checked={newCustConsent}
                  onChange={e => setNewCustConsent(e.target.checked)}
                  className="accent-[#D4A13E]"
                />
                <span>Opted in for automated WhatsApp offers</span>
              </label>
            </div>
            <button type="submit" className="w-full py-3 rounded-xl bg-[#D4A13E] text-[#0F281E] font-extrabold text-xs cursor-pointer">
              Save Customer
            </button>
          </form>
        </div>
      )}

      <DeleteCustomerModal
        isOpen={Boolean(customerToDelete)}
        customer={customerToDelete}
        onClose={() => setCustomerToDelete(null)}
        onCustomerDeleted={(deleted: Customer) => {
          setCustomers(prev => prev.filter(c => c.id !== deleted.id));
          showToast(`Deleted customer ${deleted.name}`);
        }}
      />
    </div>
  );
};
