import React, { useState, useEffect } from 'react';
import { useCafe } from '../../context/CafeContext';
import { db, OfferTemplates, DEFAULT_OFFER_TEMPLATES } from '../../lib/db';
import { GLOBE_DEFAULT_UPI_ID } from '../../lib/mockData';
import { Cafe, MenuItem, Customer } from '../../types/database';
import { OwnerNavbar } from '../../components/OwnerNavbar';
import { applyAccentColour } from '../../lib/theme';
import { DeleteCustomerModal } from '../../components/owner/DeleteCustomerModal';
import { formatPhoneDisplay } from '../../lib/phone';
import {
  Store,
  Palette,
  Coffee,
  Star,
  MessageSquare,
  UtensilsCrossed,
  Save,
  CheckCircle2,
  Plus,
  Edit2,
  Trash2,
  Eye,
  EyeOff,
  ExternalLink,
  RotateCcw,
  Clock,
  Globe,
  Tag,
  AlertCircle,
  HelpCircle,
  X,
  Sparkles,
  Users,
  Search,
} from 'lucide-react';

const ACCENT_PRESETS = [
  { name: 'Terracotta Cinnamon', hex: '#E06D53' },
  { name: 'Warm Amber Honey', hex: '#D97706' },
  { name: 'Forest Sage', hex: '#2E6B4F' },
  { name: 'Dark Espresso', hex: '#451A03' },
  { name: 'Berry Plum', hex: '#831843' },
  { name: 'Ocean Teal', hex: '#0F766E' },
  { name: 'Modern Violet', hex: '#7C3AED' },
  { name: 'Rose Latte', hex: '#DB2777' },
];

const CURRENCIES = [
  { symbol: '₹', label: '₹ - Indian Rupee' },
  { symbol: '$', label: '$ - US / CA / AU Dollar' },
  { symbol: '€', label: '€ - Euro' },
  { symbol: '£', label: '£ - British Pound' },
  { symbol: 'AED', label: 'AED - UAE Dirham' },
  { symbol: '¥', label: '¥ - Japanese Yen' },
];

const TIMEZONES = [
  'Asia/Kolkata',
  'Asia/Dubai',
  'Asia/Singapore',
  'Europe/London',
  'Europe/Paris',
  'Europe/Berlin',
  'America/New_York',
  'America/Chicago',
  'America/Los_Angeles',
  'Australia/Sydney',
];

export const SettingsPage: React.FC = () => {
  const { cafe, refreshCafe, isSupabase } = useCafe();

  // Active navigation tab
  const [activeTab, setActiveTab] = useState<'profile' | 'loyalty' | 'menu' | 'templates' | 'customers'>('profile');

  // Cafe Profile & Details State
  const [name, setName] = useState('');
  const [logoUrl, setLogoUrl] = useState('');
  const [accentColour, setAccentColour] = useState('#E06D53');
  const [currency, setCurrency] = useState('₹');
  const [timezone, setTimezone] = useState('Asia/Kolkata');

  // Loyalty & Review State
  const [stampTarget, setStampTarget] = useState(5);
  const [comebackDays, setComebackDays] = useState(21);
  const [googleReviewLink, setGoogleReviewLink] = useState('');
  const [upiId, setUpiId] = useState(GLOBE_DEFAULT_UPI_ID);

  // Offer Templates State
  const [templates, setTemplates] = useState<OfferTemplates>(DEFAULT_OFFER_TEMPLATES);
  const [activeTemplatePreview, setActiveTemplatePreview] = useState<'comeback' | 'birthday' | 'review'>('comeback');

  // Menu Items State
  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [menuSearch, setMenuSearch] = useState('');
  const [menuLoading, setMenuLoading] = useState(false);

  // Customers State
  const [customersList, setCustomersList] = useState<Customer[]>([]);
  const [customerSearch, setCustomerSearch] = useState('');
  const [customersLoading, setCustomersLoading] = useState(false);
  const [customerToDelete, setCustomerToDelete] = useState<Customer | null>(null);

  // Menu Item Modal State (Create or Edit)
  const [editingItem, setEditingItem] = useState<MenuItem | null>(null);
  const [isItemModalOpen, setIsItemModalOpen] = useState(false);
  const [itemFormName, setItemFormName] = useState('');
  const [itemFormCategory, setItemFormCategory] = useState('');
  const [itemFormPrice, setItemFormPrice] = useState('3.80');
  const [itemFormEarnsStamp, setItemFormEarnsStamp] = useState(true);
  const [itemFormIsAvailable, setItemFormIsAvailable] = useState(true);
  const [itemDeleteConfirmId, setItemDeleteConfirmId] = useState<string | null>(null);

  // Feedback notifications
  const [toast, setToast] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  // Sync state with cafe when loaded
  useEffect(() => {
    if (cafe) {
      setName(cafe.name || '');
      setLogoUrl(cafe.logo_url || '');
      setAccentColour(cafe.accent_colour || '#E06D53');
      setCurrency(cafe.currency || '₹');
      setTimezone(cafe.timezone || 'Asia/Kolkata');
      setStampTarget(cafe.stamp_target || 5);
      setComebackDays(cafe.comeback_days || 21);
      setGoogleReviewLink(cafe.google_review_link || '');
      setUpiId(cafe.upi_id || GLOBE_DEFAULT_UPI_ID);

      // Load templates
      const savedTemplates = db.getOfferTemplates(cafe.id);
      setTemplates(savedTemplates);

      // Load menu items
      loadMenuItems(cafe.id);

      // Load customers
      loadCustomers(cafe.id);
    }
  }, [cafe]);

  useEffect(() => {
    if (!cafe) return;
    const unsubCustomers = db.subscribeToCustomers(cafe.id, custs => {
      setCustomersList(custs);
    });
    return () => unsubCustomers();
  }, [cafe]);

  const loadMenuItems = async (cafeId: string) => {
    setMenuLoading(true);
    try {
      const items = await db.getAllMenuItems(cafeId);
      setMenuItems(items);
    } catch (err) {
      console.error('Failed to load all menu items:', err);
    } finally {
      setMenuLoading(false);
    }
  };

  const loadCustomers = async (cafeId: string) => {
    setCustomersLoading(true);
    try {
      const custs = await db.getAllCustomers(cafeId);
      setCustomersList(custs);
    } catch (err) {
      console.error('Failed to load customers:', err);
    } finally {
      setCustomersLoading(false);
    }
  };

  const showToast = (message: string) => {
    setToast(message);
    setTimeout(() => setToast(null), 3500);
  };

  // Live accent color preview
  const handleAccentChange = (hex: string) => {
    setAccentColour(hex);
    applyAccentColour(hex);
  };

  // Save Cafe Profile & Loyalty Settings
  const handleSaveSettings = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!cafe) return;

    setIsSaving(true);
    try {
      await db.updateCafe(cafe.id, {
        name,
        logo_url: logoUrl.trim() || null,
        accent_colour: accentColour,
        currency,
        timezone,
        stamp_target: Number(stampTarget) || 5,
        comeback_days: Number(comebackDays) || 21,
        google_review_link: googleReviewLink.trim() || null,
        upi_id: upiId.trim() || GLOBE_DEFAULT_UPI_ID,
      });

      // Save templates
      db.saveOfferTemplates(cafe.id, templates);

      await refreshCafe();
      applyAccentColour(accentColour);
      showToast('Settings saved successfully!');
    } catch (err) {
      console.error('Failed to save settings:', err);
      showToast('Error saving settings. Please try again.');
    } finally {
      setIsSaving(false);
    }
  };

  // ================= MENU ACTIONS =================
  const openNewItemModal = () => {
    setEditingItem(null);
    setItemFormName('');
    setItemFormCategory(
      selectedCategory !== 'all' ? selectedCategory : 'Hot Coffee'
    );
    setItemFormPrice('3.50');
    setItemFormEarnsStamp(true);
    setItemFormIsAvailable(true);
    setIsItemModalOpen(true);
  };

  const openEditItemModal = (item: MenuItem) => {
    setEditingItem(item);
    setItemFormName(item.name);
    setItemFormCategory(item.category);
    setItemFormPrice(item.price.toFixed(2));
    setItemFormEarnsStamp(item.earns_stamp);
    setItemFormIsAvailable(item.is_available);
    setIsItemModalOpen(true);
  };

  const handleSaveMenuItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!cafe || !itemFormName.trim() || !itemFormCategory.trim()) return;

    const parsedPrice = parseFloat(itemFormPrice);
    if (isNaN(parsedPrice) || parsedPrice < 0) {
      alert('Please enter a valid price');
      return;
    }

    try {
      if (editingItem) {
        // Update
        const updated = await db.updateMenuItem(editingItem.id, {
          name: itemFormName.trim(),
          category: itemFormCategory.trim(),
          price: parsedPrice,
          earns_stamp: itemFormEarnsStamp,
          is_available: itemFormIsAvailable,
        });
        setMenuItems(prev => prev.map(i => (i.id === updated.id ? updated : i)));
        showToast(`Updated "${updated.name}"`);
      } else {
        // Create
        const created = await db.createMenuItem({
          cafe_id: cafe.id,
          name: itemFormName.trim(),
          category: itemFormCategory.trim(),
          price: parsedPrice,
          earns_stamp: itemFormEarnsStamp,
          is_available: itemFormIsAvailable,
        });
        setMenuItems(prev => [...prev, created]);
        showToast(`Added "${created.name}" to menu`);
      }
      setIsItemModalOpen(false);
    } catch (err) {
      console.error('Failed to save menu item:', err);
      showToast('Failed to save menu item.');
    }
  };

  // Quick 1-tap toggle for item availability (86'd out of stock)
  const handleToggleAvailable = async (item: MenuItem) => {
    try {
      const updated = await db.updateMenuItem(item.id, {
        is_available: !item.is_available,
      });
      setMenuItems(prev => prev.map(i => (i.id === item.id ? updated : i)));
      showToast(
        updated.is_available
          ? `"${item.name}" is back in stock`
          : `"${item.name}" marked as 86 / out of stock`
      );
    } catch (err) {
      console.error('Failed to toggle availability:', err);
    }
  };

  // Quick 1-tap toggle for item stamp eligibility
  const handleToggleStamp = async (item: MenuItem) => {
    try {
      const updated = await db.updateMenuItem(item.id, {
        earns_stamp: !item.earns_stamp,
      });
      setMenuItems(prev => prev.map(i => (i.id === item.id ? updated : i)));
      showToast(
        updated.earns_stamp
          ? `"${item.name}" now earns coffee stamps`
          : `"${item.name}" does not earn coffee stamps`
      );
    } catch (err) {
      console.error('Failed to toggle stamp eligibility:', err);
    }
  };

  // Delete item
  const handleDeleteItem = async (itemId: string) => {
    try {
      const success = await db.deleteMenuItem(itemId);
      if (success) {
        setMenuItems(prev => prev.filter(i => i.id !== itemId));
        showToast('Item deleted from menu');
      }
      setItemDeleteConfirmId(null);
    } catch (err) {
      console.error('Failed to delete menu item:', err);
    }
  };

  // Handle customer deleted callback
  const handleCustomerDeleted = (
    deletedCustomer: Customer,
    stats: { deletedOrders: number; deletedStamps: number; deletedRewards: number; deletedOffers: number }
  ) => {
    setCustomersList(prev => prev.filter(c => c.id !== deletedCustomer.id));
    showToast(
      `Deleted ${deletedCustomer.name} and all data (${stats.deletedOrders} orders, ${stats.deletedStamps} stamps, ${stats.deletedRewards} rewards, ${stats.deletedOffers} offers)`
    );
  };

  // Extract distinct categories from current items
  const categories = Array.from(new Set(menuItems.map(i => i.category))).sort();

  // Filtered menu items
  const filteredMenuItems = menuItems.filter(item => {
    const matchesCategory =
      selectedCategory === 'all' || item.category === selectedCategory;
    const matchesSearch =
      !menuSearch ||
      item.name.toLowerCase().includes(menuSearch.toLowerCase()) ||
      item.category.toLowerCase().includes(menuSearch.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  // Filtered customers
  const filteredCustomers = customersList.filter(cust => {
    if (!customerSearch.trim()) return true;
    const q = customerSearch.toLowerCase();
    return (
      cust.name.toLowerCase().includes(q) ||
      cust.whatsapp_number.toLowerCase().includes(q) ||
      (cust.favourite_item && cust.favourite_item.toLowerCase().includes(q))
    );
  });

  return (
    <div className="min-h-screen bg-stone-900 text-stone-100 flex flex-col">
      <OwnerNavbar />

      {/* Toast Notification */}
      {toast && (
        <div className="fixed bottom-6 right-6 z-50 bg-stone-800 text-white border border-stone-700 px-4 py-3 rounded-2xl shadow-xl flex items-center gap-3 animate-slide-up">
          <CheckCircle2 className="w-5 h-5 text-emerald-400" />
          <span className="text-sm font-semibold">{toast}</span>
        </div>
      )}

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6 pb-24">
        {/* Header with Title and Global Save button */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-stone-800">
          <div>
            <div className="flex items-center gap-2 text-stone-400 text-xs font-semibold mb-1">
              <span>Owner Portal</span>
              <span>/</span>
              <span className="text-stone-200">Settings & Cafe Management</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-white flex items-center gap-2.5">
              <span>Cafe Settings</span>
              <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-stone-800 text-stone-400 border border-stone-700">
                {isSupabase ? 'Supabase Sync' : 'Demo Memory'}
              </span>
            </h1>
            <p className="text-xs sm:text-sm text-stone-400 mt-1">
              Customize branding, loyalty rules, menu catalogue, customers, and automated WhatsApp copy.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => handleSaveSettings()}
              disabled={isSaving}
              className="w-full sm:w-auto flex items-center justify-center gap-2 px-5 py-3 rounded-xl font-bold text-sm text-white shadow-soft transition-all cursor-pointer hover:opacity-95 disabled:opacity-50"
              style={{ backgroundColor: 'var(--accent-color, #E06D53)' }}
            >
              <Save className="w-4 h-4" />
              <span>{isSaving ? 'Saving Changes...' : 'Save All Changes'}</span>
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar py-4 border-b border-stone-800/80 mb-6">
          <button
            onClick={() => setActiveTab('profile')}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold whitespace-nowrap transition-all cursor-pointer ${
              activeTab === 'profile'
                ? 'bg-stone-800 text-white shadow-inner border border-stone-700'
                : 'text-stone-400 hover:text-stone-200 hover:bg-stone-850'
            }`}
          >
            <Store className="w-4 h-4 text-amber-400" />
            <span>Profile & Branding</span>
          </button>

          <button
            onClick={() => setActiveTab('loyalty')}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold whitespace-nowrap transition-all cursor-pointer ${
              activeTab === 'loyalty'
                ? 'bg-stone-800 text-white shadow-inner border border-stone-700'
                : 'text-stone-400 hover:text-stone-200 hover:bg-stone-850'
            }`}
          >
            <Coffee className="w-4 h-4 text-emerald-400" />
            <span>Loyalty & Review Links</span>
          </button>

          <button
            onClick={() => setActiveTab('menu')}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold whitespace-nowrap transition-all cursor-pointer ${
              activeTab === 'menu'
                ? 'bg-stone-800 text-white shadow-inner border border-stone-700'
                : 'text-stone-400 hover:text-stone-200 hover:bg-stone-850'
            }`}
          >
            <UtensilsCrossed className="w-4 h-4 text-sky-400" />
            <span>Menu Catalogue ({menuItems.length})</span>
          </button>

          <button
            onClick={() => setActiveTab('templates')}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold whitespace-nowrap transition-all cursor-pointer ${
              activeTab === 'templates'
                ? 'bg-stone-800 text-white shadow-inner border border-stone-700'
                : 'text-stone-400 hover:text-stone-200 hover:bg-stone-850'
            }`}
          >
            <MessageSquare className="w-4 h-4 text-purple-400" />
            <span>Offer Templates</span>
          </button>

          <button
            onClick={() => setActiveTab('customers')}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold whitespace-nowrap transition-all cursor-pointer ${
              activeTab === 'customers'
                ? 'bg-stone-800 text-white shadow-inner border border-stone-700'
                : 'text-stone-400 hover:text-stone-200 hover:bg-stone-850'
            }`}
          >
            <Users className="w-4 h-4 text-rose-400" />
            <span>Customers ({customersList.length})</span>
          </button>
        </div>

        {/* TAB 1: Profile & Branding */}
        {activeTab === 'profile' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 animate-fade-in">
            <div className="lg:col-span-2 space-y-6">
              {/* Basic Cafe Information */}
              <div className="bg-stone-850 border border-stone-800 rounded-2xl p-5 sm:p-6 shadow-soft space-y-5">
                <div className="flex items-center gap-2.5 pb-3 border-b border-stone-800">
                  <Store className="w-5 h-5 text-amber-400" />
                  <h2 className="text-base font-bold text-white">Cafe Information</h2>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-semibold text-stone-300 mb-1.5">
                      Cafe Name
                    </label>
                    <input
                      type="text"
                      value={name}
                      onChange={e => setName(e.target.value)}
                      placeholder="e.g. Artisan Roast & Co"
                      className="w-full bg-stone-900 border border-stone-700 rounded-xl px-3.5 py-2.5 text-sm font-medium text-white placeholder-stone-500 focus:outline-none focus:border-amber-500"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block text-xs font-semibold text-stone-300 mb-1.5">
                      Logo Image URL
                    </label>
                    <input
                      type="url"
                      value={logoUrl}
                      onChange={e => setLogoUrl(e.target.value)}
                      placeholder="https://example.com/logo.jpg"
                      className="w-full bg-stone-900 border border-stone-700 rounded-xl px-3.5 py-2.5 text-sm font-medium text-white placeholder-stone-500 focus:outline-none focus:border-amber-500"
                    />
                    <p className="text-[11px] text-stone-500 mt-1">
                      Direct link to an image (JPEG, PNG, WebP or SVG).
                    </p>
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block text-xs font-semibold text-stone-300 mb-1.5">
                      Online UPI Payment Gateway ID (Merchant VPA)
                    </label>
                    <input
                      type="text"
                      value={upiId}
                      onChange={e => setUpiId(e.target.value)}
                      placeholder="e.g. 8318505249-2@ybl"
                      className="w-full bg-stone-900 border border-stone-700 rounded-xl px-3.5 py-2.5 text-sm font-mono font-medium text-white placeholder-stone-500 focus:outline-none focus:border-amber-500"
                    />
                    <p className="text-[11px] text-stone-500 mt-1">
                      Customers scan a live QR code or pay via GPay/PhonePe directly to this UPI ID. Update here anytime.
                    </p>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-stone-300 mb-1.5">
                      Currency Symbol
                    </label>
                    <select
                      value={currency}
                      onChange={e => setCurrency(e.target.value)}
                      className="w-full bg-stone-900 border border-stone-700 rounded-xl px-3.5 py-2.5 text-sm font-medium text-white focus:outline-none focus:border-amber-500"
                    >
                      {CURRENCIES.map(c => (
                        <option key={c.symbol} value={c.symbol}>
                          {c.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-stone-300 mb-1.5">
                      Cafe Timezone
                    </label>
                    <select
                      value={timezone}
                      onChange={e => setTimezone(e.target.value)}
                      className="w-full bg-stone-900 border border-stone-700 rounded-xl px-3.5 py-2.5 text-sm font-medium text-white focus:outline-none focus:border-amber-500"
                    >
                      {TIMEZONES.map(tz => (
                        <option key={tz} value={tz}>
                          {tz}
                        </option>
                      ))}
                    </select>
                    <p className="text-[11px] text-stone-500 mt-1">
                      Automated daily jobs run at 9:00 AM in this timezone.
                    </p>
                  </div>
                </div>
              </div>

              {/* Accent Colour Customizer */}
              <div className="bg-stone-850 border border-stone-800 rounded-2xl p-5 sm:p-6 shadow-soft space-y-5">
                <div className="flex items-center justify-between pb-3 border-b border-stone-800">
                  <div className="flex items-center gap-2.5">
                    <Palette className="w-5 h-5 text-amber-400" />
                    <div>
                      <h2 className="text-base font-bold text-white">Accent Colour</h2>
                      <p className="text-xs text-stone-400">
                        The entire app adapts to this single signature tone.
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-mono font-bold text-stone-300">{accentColour}</span>
                    <div
                      className="w-6 h-6 rounded-lg border border-white/20 shadow-sm"
                      style={{ backgroundColor: accentColour }}
                    />
                  </div>
                </div>

                {/* Preset palettes */}
                <div>
                  <label className="block text-xs font-semibold text-stone-300 mb-2.5">
                    Curated Cafe Presets
                  </label>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                    {ACCENT_PRESETS.map(preset => {
                      const isSelected = accentColour.toLowerCase() === preset.hex.toLowerCase();
                      return (
                        <button
                          key={preset.hex}
                          type="button"
                          onClick={() => handleAccentChange(preset.hex)}
                          className={`flex items-center gap-2.5 p-2 rounded-xl border text-left transition-all cursor-pointer ${
                            isSelected
                              ? 'bg-stone-800 border-white text-white ring-2 ring-white/30'
                              : 'bg-stone-900/60 border-stone-800 text-stone-300 hover:border-stone-700'
                          }`}
                        >
                          <div
                            className="w-5 h-5 rounded-lg shrink-0 shadow-sm"
                            style={{ backgroundColor: preset.hex }}
                          />
                          <span className="text-xs font-semibold truncate">{preset.name}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Custom Hex & Native Color Picker */}
                <div className="pt-2 flex flex-col sm:flex-row items-center gap-3">
                  <div className="w-full sm:w-auto flex items-center gap-2">
                    <input
                      type="color"
                      value={accentColour}
                      onChange={e => handleAccentChange(e.target.value)}
                      className="w-11 h-11 rounded-xl bg-transparent border-0 cursor-pointer"
                    />
                    <div className="flex-1 sm:w-36">
                      <input
                        type="text"
                        value={accentColour}
                        onChange={e => handleAccentChange(e.target.value)}
                        placeholder="#E06D53"
                        className="w-full bg-stone-900 border border-stone-700 rounded-xl px-3 py-2 text-xs font-mono font-bold text-white uppercase focus:outline-none focus:border-amber-500"
                      />
                    </div>
                  </div>
                  <p className="text-xs text-stone-400">
                    Changes apply immediately to this browser so you can preview in real time!
                  </p>
                </div>
              </div>
            </div>

            {/* Live Customer Experience Preview */}
            <div className="space-y-4">
              <div className="bg-stone-850 border border-stone-800 rounded-2xl p-5 shadow-soft">
                <div className="flex items-center gap-2 pb-3 border-b border-stone-800 mb-4">
                  <Sparkles className="w-4 h-4 text-amber-400" />
                  <h3 className="text-sm font-bold text-white">Live Customer Preview</h3>
                </div>

                {/* Mini mobile frame preview */}
                <div className="bg-stone-950 border border-stone-800 rounded-2xl p-4 space-y-4">
                  {/* Mini Cafe Header */}
                  <div className="flex items-center gap-3 pb-3 border-b border-stone-850">
                    {logoUrl ? (
                      <img
                        src={logoUrl}
                        alt="Logo"
                        className="w-10 h-10 rounded-xl object-cover border border-stone-700"
                        onError={e => {
                          (e.target as HTMLElement).style.display = 'none';
                        }}
                      />
                    ) : (
                      <div
                        className="w-10 h-10 rounded-xl flex items-center justify-center font-black text-white"
                        style={{ backgroundColor: accentColour }}
                      >
                        <Store className="w-5 h-5" />
                      </div>
                    )}
                    <div>
                      <h4 className="font-extrabold text-sm text-white">{name || 'Your Cafe'}</h4>
                      <p className="text-[10px] text-stone-400">Table 4 • Order Online</p>
                    </div>
                  </div>

                  {/* Mini Stamp Card Preview */}
                  <div className="bg-stone-900 border border-stone-800 rounded-xl p-3 space-y-2">
                    <div className="flex justify-between items-center text-xs font-bold">
                      <span className="text-stone-300">Coffee Stamp Card</span>
                      <span style={{ color: accentColour }}>3 / {stampTarget}</span>
                    </div>
                    <div className="flex items-center gap-1.5 justify-center py-1">
                      {Array.from({ length: Math.min(stampTarget, 8) }).map((_, i) => (
                        <div
                          key={i}
                          className="w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-bold"
                          style={{
                            backgroundColor: i < 3 ? accentColour : '#292524',
                            color: i < 3 ? '#ffffff' : '#78716c',
                          }}
                        >
                          {i < 3 ? '☕' : i + 1}
                        </div>
                      ))}
                    </div>
                    <p className="text-[10px] text-center text-stone-400">
                      {Math.max(0, stampTarget - 3)} more coffees = 1 free drink!
                    </p>
                  </div>

                  {/* Sample CTA Button */}
                  <button
                    type="button"
                    className="w-full py-2.5 rounded-xl font-bold text-xs text-white shadow-soft transition-all"
                    style={{ backgroundColor: accentColour }}
                  >
                    View Menu & Order ({currency}240)
                  </button>
                </div>

                <p className="text-[11px] text-stone-500 mt-3 text-center">
                  This is how buttons and stamps look to customers scanning table QR codes.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: Loyalty & Review Links */}
        {activeTab === 'loyalty' && (
          <div className="max-w-3xl space-y-6 animate-fade-in">
            {/* Loyalty Rules Card */}
            <div className="bg-stone-850 border border-stone-800 rounded-2xl p-5 sm:p-6 shadow-soft space-y-5">
              <div className="flex items-center gap-2.5 pb-3 border-b border-stone-800">
                <Coffee className="w-5 h-5 text-emerald-400" />
                <div>
                  <h2 className="text-base font-bold text-white">Loyalty Stamp Rules</h2>
                  <p className="text-xs text-stone-400">
                    Control how quickly customers earn free coffees and vouchers.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div>
                  <label className="block text-xs font-semibold text-stone-300 mb-1.5">
                    Stamp Target (Free Drink Threshold)
                  </label>
                  <div className="flex items-center gap-3">
                    <input
                      type="number"
                      min={2}
                      max={20}
                      value={stampTarget}
                      onChange={e => setStampTarget(parseInt(e.target.value) || 5)}
                      className="w-24 bg-stone-900 border border-stone-700 rounded-xl px-3.5 py-2.5 text-base font-bold text-white text-center focus:outline-none focus:border-amber-500"
                    />
                    <span className="text-xs text-stone-400">
                      stamps earned since last reward = 1 free coffee
                    </span>
                  </div>
                  <p className="text-[11px] text-stone-500 mt-2">
                    Default is 5. When reached, CafeLoop automatically generates a unique{' '}
                    <code className="text-amber-300">FREE-XXXX</code> voucher.
                  </p>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-stone-300 mb-1.5">
                    Inactive Comeback Days Threshold
                  </label>
                  <div className="flex items-center gap-3">
                    <input
                      type="number"
                      min={7}
                      max={180}
                      value={comebackDays}
                      onChange={e => setComebackDays(parseInt(e.target.value) || 21)}
                      className="w-24 bg-stone-900 border border-stone-700 rounded-xl px-3.5 py-2.5 text-base font-bold text-white text-center focus:outline-none focus:border-amber-500"
                    />
                    <span className="text-xs text-stone-400">days without a visit</span>
                  </div>
                  <p className="text-[11px] text-stone-500 mt-2">
                    Customers who haven't visited in {comebackDays} days are highlighted in the{' '}
                    <strong className="text-stone-300">Come-Back Winbacks</strong> screen.
                  </p>
                </div>
              </div>
            </div>

            {/* Google Review Link Card */}
            <div className="bg-stone-850 border border-stone-800 rounded-2xl p-5 sm:p-6 shadow-soft space-y-5">
              <div className="flex items-center gap-2.5 pb-3 border-b border-stone-800">
                <Star className="w-5 h-5 text-amber-400" />
                <div>
                  <h2 className="text-base font-bold text-white">Google Review Direct Link</h2>
                  <p className="text-xs text-stone-400">
                    Customers can leave reviews from the reward celebration screen and automated WhatsApp messages.
                  </p>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-stone-300 mb-1.5">
                  Direct Google Review URL
                </label>
                <div className="flex gap-2">
                  <input
                    type="url"
                    value={googleReviewLink}
                    onChange={e => setGoogleReviewLink(e.target.value)}
                    placeholder="https://search.google.com/local/writereview?placeid=..."
                    className="flex-1 bg-stone-900 border border-stone-700 rounded-xl px-3.5 py-2.5 text-sm font-medium text-white placeholder-stone-500 focus:outline-none focus:border-amber-500"
                  />
                  {googleReviewLink && (
                    <a
                      href={googleReviewLink}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-3.5 py-2.5 rounded-xl bg-stone-800 hover:bg-stone-750 text-stone-300 border border-stone-700 text-xs font-bold flex items-center gap-1.5 transition-colors"
                    >
                      <span>Test Link</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  )}
                </div>
                <div className="mt-3 p-3 bg-stone-900/80 rounded-xl border border-stone-800 text-xs text-stone-400 space-y-1">
                  <p className="font-semibold text-stone-300">💡 How to find your direct Google Review link:</p>
                  <p>1. Open Google Business Profile Manager, or search your cafe on Google.</p>
                  <p>2. Click "Ask for reviews" and copy the short direct link.</p>
                  <p className="text-amber-400/90 pt-1">
                    Note: By business rule, customer rewards are completely unconditional — customers get their free voucher regardless of whether they leave a review!
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: Menu Catalogue Editor */}
        {activeTab === 'menu' && (
          <div className="space-y-6 animate-fade-in">
            {/* Top Toolbar: Search, Category Filter, and Add Item Button */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
              <div className="flex items-center gap-2 flex-1">
                <input
                  type="text"
                  value={menuSearch}
                  onChange={e => setMenuSearch(e.target.value)}
                  placeholder="Search menu items..."
                  className="w-full sm:max-w-xs bg-stone-850 border border-stone-700 rounded-xl px-3.5 py-2 text-xs font-medium text-white placeholder-stone-500 focus:outline-none focus:border-amber-500"
                />
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={openNewItemModal}
                  className="w-full sm:w-auto flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition-colors cursor-pointer shadow-soft"
                >
                  <Plus className="w-4 h-4" />
                  <span>Add Menu Item</span>
                </button>
              </div>
            </div>

            {/* Category Filter Pills */}
            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
              <button
                type="button"
                onClick={() => setSelectedCategory('all')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                  selectedCategory === 'all'
                    ? 'bg-stone-700 text-white'
                    : 'bg-stone-850 text-stone-400 hover:text-stone-200'
                }`}
              >
                All Items ({menuItems.length})
              </button>
              {categories.map(cat => {
                const count = menuItems.filter(i => i.category === cat).length;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setSelectedCategory(cat)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                      selectedCategory === cat
                        ? 'bg-stone-700 text-white'
                        : 'bg-stone-850 text-stone-400 hover:text-stone-200'
                    }`}
                  >
                    {cat} ({count})
                  </button>
                );
              })}
            </div>

            {/* Menu Items Table / Cards */}
            {menuLoading ? (
              <div className="py-12 text-center text-stone-400 text-sm">
                Loading menu catalogue...
              </div>
            ) : filteredMenuItems.length === 0 ? (
              <div className="bg-stone-850 border border-stone-800 rounded-2xl p-12 text-center text-stone-400 space-y-3">
                <UtensilsCrossed className="w-10 h-10 mx-auto text-stone-600" />
                <p className="text-sm font-semibold text-stone-300">No menu items found</p>
                <p className="text-xs text-stone-500">
                  {menuSearch ? 'Try a different search query' : 'Add your first menu item using the button above'}
                </p>
              </div>
            ) : (
              <div className="bg-stone-850 border border-stone-800 rounded-2xl overflow-hidden shadow-soft">
                <div className="divide-y divide-stone-800">
                  {filteredMenuItems.map(item => (
                    <div
                      key={item.id}
                      className={`p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-colors ${
                        item.is_available ? 'hover:bg-stone-800/50' : 'bg-stone-900/40 opacity-75'
                      }`}
                    >
                      {/* Left: Name, Category & Badges */}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h4 className="font-bold text-sm sm:text-base text-white tracking-tight truncate">
                            {item.name}
                          </h4>
                          <span className="px-2 py-0.5 rounded-md bg-stone-800 text-[11px] font-semibold text-stone-400 border border-stone-750">
                            {item.category}
                          </span>
                          {!item.is_available && (
                            <span className="px-2 py-0.5 rounded-md bg-red-500/20 text-red-400 text-[11px] font-bold border border-red-500/30">
                              86'd / Sold Out
                            </span>
                          )}
                        </div>

                        <div className="flex items-center gap-4 mt-1.5 text-xs text-stone-400">
                          <span className="font-bold text-stone-200">
                            {currency}
                            {item.price.toFixed(2)}
                          </span>
                          <span>•</span>
                          <span className="flex items-center gap-1">
                            <Coffee className={`w-3.5 h-3.5 ${item.earns_stamp ? 'text-amber-400' : 'text-stone-600'}`} />
                            <span>{item.earns_stamp ? 'Earns Loyalty Stamp' : 'No Stamp'}</span>
                          </span>
                        </div>
                      </div>

                      {/* Right: Quick Toggles and Action Buttons */}
                      <div className="flex items-center gap-2 self-start sm:self-center flex-wrap sm:flex-nowrap shrink-0">
                        {/* 1-Tap Availability Switch */}
                        <button
                          type="button"
                          onClick={() => handleToggleAvailable(item)}
                          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                            item.is_available
                              ? 'bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-300 border-emerald-500/30'
                              : 'bg-stone-800 hover:bg-stone-750 text-stone-400 border-stone-700'
                          }`}
                          title={item.is_available ? 'Click to mark as Sold Out' : 'Click to make Available'}
                        >
                          {item.is_available ? (
                            <>
                              <Eye className="w-3.5 h-3.5 text-emerald-400" />
                              <span>In Stock</span>
                            </>
                          ) : (
                            <>
                              <EyeOff className="w-3.5 h-3.5 text-red-400" />
                              <span>Sold Out</span>
                            </>
                          )}
                        </button>

                        {/* 1-Tap Stamp Toggle */}
                        <button
                          type="button"
                          onClick={() => handleToggleStamp(item)}
                          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                            item.earns_stamp
                              ? 'bg-amber-500/10 hover:bg-amber-500/20 text-amber-300 border-amber-500/30'
                              : 'bg-stone-800 hover:bg-stone-750 text-stone-400 border-stone-700'
                          }`}
                          title="Toggle whether ordering this item earns a loyalty stamp"
                        >
                          <Coffee className="w-3.5 h-3.5" />
                          <span className="hidden sm:inline">Stamp:</span>
                          <span>{item.earns_stamp ? 'Yes' : 'No'}</span>
                        </button>

                        {/* Edit Button */}
                        <button
                          type="button"
                          onClick={() => openEditItemModal(item)}
                          className="p-2 rounded-xl bg-stone-800 hover:bg-stone-750 text-stone-300 hover:text-white border border-stone-700 transition-colors cursor-pointer"
                          title="Edit item details"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>

                        {/* Delete Button */}
                        {itemDeleteConfirmId === item.id ? (
                          <div className="flex items-center gap-1 bg-red-950/80 p-1 rounded-xl border border-red-800">
                            <button
                              type="button"
                              onClick={() => handleDeleteItem(item.id)}
                              className="px-2 py-1 rounded-lg bg-red-600 hover:bg-red-500 text-white text-[10px] font-bold"
                            >
                              Confirm
                            </button>
                            <button
                              type="button"
                              onClick={() => setItemDeleteConfirmId(null)}
                              className="px-1.5 py-1 text-stone-400 hover:text-white text-[10px]"
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setItemDeleteConfirmId(item.id)}
                            className="p-2 rounded-xl bg-stone-800 hover:bg-red-500/20 text-stone-400 hover:text-red-400 border border-stone-700 transition-colors cursor-pointer"
                            title="Delete item"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* TAB 4: Offer Templates */}
        {activeTab === 'templates' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 animate-fade-in">
            <div className="lg:col-span-2 space-y-6">
              {/* Come-Back Inactivity Template */}
              <div className="bg-stone-850 border border-stone-800 rounded-2xl p-5 sm:p-6 shadow-soft space-y-4">
                <div className="flex items-center justify-between pb-3 border-b border-stone-800">
                  <div className="flex items-center gap-2.5">
                    <MessageSquare className="w-5 h-5 text-amber-400" />
                    <div>
                      <h3 className="text-sm font-bold text-white">Come-Back Winback Message</h3>
                      <p className="text-xs text-stone-400">
                        Used on /owner/comeback and daily job (a) for customers inactive {comebackDays}+ days.
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setTemplates(prev => ({ ...prev, comeback: DEFAULT_OFFER_TEMPLATES.comeback }));
                      showToast('Reset to default template');
                    }}
                    className="flex items-center gap-1 text-[11px] font-semibold text-stone-400 hover:text-stone-200"
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>Reset</span>
                  </button>
                </div>

                <div>
                  <textarea
                    rows={4}
                    value={templates.comeback}
                    onChange={e => {
                      setTemplates(prev => ({ ...prev, comeback: e.target.value }));
                      setActiveTemplatePreview('comeback');
                    }}
                    onFocus={() => setActiveTemplatePreview('comeback')}
                    className="w-full bg-stone-900 border border-stone-700 rounded-xl p-3 text-xs sm:text-sm font-medium text-white focus:outline-none focus:border-amber-500"
                  />
                  <div className="flex flex-wrap gap-1.5 mt-2">
                    {['{name}', '{favourite_item}', '{cafe_name}', '{code}', '{expiry}'].map(tag => (
                      <span
                        key={tag}
                        className="px-2 py-0.5 rounded-md bg-stone-800 text-[10px] font-mono font-semibold text-amber-300 border border-stone-700"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              {/* Birthday Offer Template */}
              <div className="bg-stone-850 border border-stone-800 rounded-2xl p-5 sm:p-6 shadow-soft space-y-4">
                <div className="flex items-center justify-between pb-3 border-b border-stone-800">
                  <div className="flex items-center gap-2.5">
                    <Sparkles className="w-5 h-5 text-purple-400" />
                    <div>
                      <h3 className="text-sm font-bold text-white">Birthday Gift Message</h3>
                      <p className="text-xs text-stone-400">
                        Dispatched by daily job (b) on the customer's birthday month & day.
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setTemplates(prev => ({ ...prev, birthday: DEFAULT_OFFER_TEMPLATES.birthday }));
                      showToast('Reset to default template');
                    }}
                    className="flex items-center gap-1 text-[11px] font-semibold text-stone-400 hover:text-stone-200"
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>Reset</span>
                  </button>
                </div>

                <div>
                  <textarea
                    rows={3}
                    value={templates.birthday}
                    onChange={e => {
                      setTemplates(prev => ({ ...prev, birthday: e.target.value }));
                      setActiveTemplatePreview('birthday');
                    }}
                    onFocus={() => setActiveTemplatePreview('birthday')}
                    className="w-full bg-stone-900 border border-stone-700 rounded-xl p-3 text-xs sm:text-sm font-medium text-white focus:outline-none focus:border-amber-500"
                  />
                  <div className="flex flex-wrap gap-1.5 mt-2">
                    {['{name}', '{cafe_name}', '{code}', '{expiry}'].map(tag => (
                      <span
                        key={tag}
                        className="px-2 py-0.5 rounded-md bg-stone-800 text-[10px] font-mono font-semibold text-purple-300 border border-stone-700"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              {/* Post-Visit Review Request Template */}
              <div className="bg-stone-850 border border-stone-800 rounded-2xl p-5 sm:p-6 shadow-soft space-y-4">
                <div className="flex items-center justify-between pb-3 border-b border-stone-800">
                  <div className="flex items-center gap-2.5">
                    <Star className="w-5 h-5 text-amber-400" />
                    <div>
                      <h3 className="text-sm font-bold text-white">Post-Visit Review Request</h3>
                      <p className="text-xs text-stone-400">
                        Sent by job (c) 2 hours after a customer's second completed order.
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setTemplates(prev => ({ ...prev, review: DEFAULT_OFFER_TEMPLATES.review }));
                      showToast('Reset to default template');
                    }}
                    className="flex items-center gap-1 text-[11px] font-semibold text-stone-400 hover:text-stone-200"
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>Reset</span>
                  </button>
                </div>

                <div>
                  <textarea
                    rows={3}
                    value={templates.review}
                    onChange={e => {
                      setTemplates(prev => ({ ...prev, review: e.target.value }));
                      setActiveTemplatePreview('review');
                    }}
                    onFocus={() => setActiveTemplatePreview('review')}
                    className="w-full bg-stone-900 border border-stone-700 rounded-xl p-3 text-xs sm:text-sm font-medium text-white focus:outline-none focus:border-amber-500"
                  />
                  <div className="flex flex-wrap gap-1.5 mt-2">
                    {['{name}', '{cafe_name}', '{review_link}'].map(tag => (
                      <span
                        key={tag}
                        className="px-2 py-0.5 rounded-md bg-stone-800 text-[10px] font-mono font-semibold text-sky-300 border border-stone-700"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* WhatsApp Live Bubble Preview */}
            <div>
              <div className="bg-stone-850 border border-stone-800 rounded-2xl p-5 shadow-soft space-y-4 sticky top-24">
                <div className="flex items-center gap-2 pb-3 border-b border-stone-800">
                  <MessageSquare className="w-4 h-4 text-emerald-400" />
                  <h3 className="text-sm font-bold text-white">WhatsApp Chat Preview</h3>
                </div>

                {/* Simulated WhatsApp screen */}
                <div className="bg-[#0b141a] rounded-2xl p-4 border border-stone-800 space-y-3 font-sans">
                  {/* WhatsApp contact header */}
                  <div className="flex items-center gap-2.5 pb-2 border-b border-stone-800 text-stone-300 text-xs font-semibold">
                    <div className="w-7 h-7 rounded-full bg-emerald-600 flex items-center justify-center text-white text-xs font-black">
                      ☕
                    </div>
                    <div>
                      <div className="text-white font-bold text-xs">{name || 'Your Cafe'}</div>
                      <div className="text-[10px] text-emerald-400">Verified Business Account</div>
                    </div>
                  </div>

                  {/* Message bubble */}
                  <div className="bg-[#005c4b] text-[#e9edef] rounded-2xl rounded-tl-sm p-3.5 text-xs shadow-md leading-relaxed whitespace-pre-wrap">
                    {(() => {
                      let text = templates[activeTemplatePreview] || '';
                      text = text
                        .replace(/{name}/g, 'Sophie')
                        .replace(/{favourite_item}/g, 'Flat White')
                        .replace(/{cafe_name}/g, name || 'Artisan Roast & Co')
                        .replace(/{code}/g, 'COMEBACK-7X9B')
                        .replace(/{expiry}/g, '7 days')
                        .replace(/{review_link}/g, googleReviewLink || 'https://g.page/r/...');
                      return text;
                    })()}
                    <div className="text-[9px] text-stone-300/80 text-right mt-1.5 flex items-center justify-end gap-1">
                      <span>09:00 AM</span>
                      <span className="text-sky-300 font-bold">✓✓</span>
                    </div>
                  </div>
                </div>

                <div className="text-[11px] text-stone-400 space-y-1">
                  <p className="font-semibold text-stone-300">🛡️ Anti-Spam Compliance:</p>
                  <p>• Only customers with marketing consent receive automated messages.</p>
                  <p>• If a customer replies <strong>STOP</strong>, they are automatically unsubscribed immediately.</p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 5: Customers Directory & Deletion */}
        {activeTab === 'customers' && (
          <div className="space-y-6 animate-fade-in">
            {/* Top Toolbar */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
              <div className="relative flex-1 max-w-sm">
                <Search className="w-4 h-4 text-stone-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={customerSearch}
                  onChange={e => setCustomerSearch(e.target.value)}
                  placeholder="Search by customer name or phone..."
                  className="w-full bg-stone-850 border border-stone-700 rounded-xl pl-10 pr-4 py-2.5 text-xs font-medium text-white placeholder-stone-500 focus:outline-none focus:border-amber-500"
                />
              </div>

              <div className="flex items-center gap-2 text-xs text-stone-400">
                <span>Showing {filteredCustomers.length} of {customersList.length} registered customers</span>
              </div>
            </div>

            {/* Customers List */}
            {customersLoading ? (
              <div className="py-12 text-center text-stone-400 text-sm">
                Loading customer directory...
              </div>
            ) : filteredCustomers.length === 0 ? (
              <div className="bg-stone-850 border border-stone-800 rounded-2xl p-12 text-center text-stone-400 space-y-3">
                <Users className="w-10 h-10 mx-auto text-stone-600" />
                <p className="text-sm font-semibold text-stone-300">No customers found</p>
                <p className="text-xs text-stone-500">
                  {customerSearch ? 'Try a different search query' : 'Customers will appear here when they order from tables'}
                </p>
              </div>
            ) : (
              <div className="bg-stone-850 border border-stone-800 rounded-2xl overflow-hidden shadow-soft">
                <div className="divide-y divide-stone-800">
                  {filteredCustomers.map(cust => (
                    <div
                      key={cust.id}
                      className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-stone-800/40 transition-colors"
                    >
                      {/* Left: Customer Info */}
                      <div className="space-y-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h4 className="font-bold text-sm sm:text-base text-white">
                            {cust.name}
                          </h4>
                          <span className="px-2 py-0.5 rounded-md bg-stone-800 text-[11px] font-semibold text-stone-300 border border-stone-750">
                            {cust.visit_count} visits
                          </span>
                          {cust.marketing_consent ? (
                            <span className="px-2 py-0.5 rounded-md bg-emerald-500/20 text-emerald-400 text-[10px] font-bold border border-emerald-500/30">
                              WhatsApp Opted-in
                            </span>
                          ) : (
                            <span className="px-2 py-0.5 rounded-md bg-stone-800 text-stone-500 text-[10px] font-medium border border-stone-750">
                              Unticked
                            </span>
                          )}
                        </div>

                        <div className="flex items-center gap-3 text-xs text-stone-400 flex-wrap">
                          <span className="font-mono text-stone-300">
                            {formatPhoneDisplay(cust.whatsapp_number)}
                          </span>
                          <span>•</span>
                          <span>
                            Last visit: {cust.last_visit_at ? new Date(cust.last_visit_at).toLocaleDateString() : 'Never'}
                          </span>
                          {cust.favourite_item && (
                            <>
                              <span>•</span>
                              <span className="text-amber-400/90 font-medium">
                                Fav: {cust.favourite_item}
                              </span>
                            </>
                          )}
                        </div>
                      </div>

                      {/* Right: Delete Customer Action Button */}
                      <div className="flex items-center gap-2 self-start sm:self-center shrink-0">
                        <button
                          type="button"
                          onClick={() => setCustomerToDelete(cust)}
                          className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-stone-800 hover:bg-red-500/20 text-stone-400 hover:text-red-400 border border-stone-700 hover:border-red-500/40 text-xs font-bold transition-all cursor-pointer"
                          title={`Permanently delete ${cust.name} and all data`}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Delete Customer</span>
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </main>

      {/* Menu Item Create/Edit Modal */}
      {isItemModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-stone-850 border border-stone-700 rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-5 animate-slide-up">
            <div className="flex items-center justify-between pb-3 border-b border-stone-800">
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <UtensilsCrossed className="w-5 h-5 text-amber-400" />
                <span>{editingItem ? 'Edit Menu Item' : 'Add New Menu Item'}</span>
              </h3>
              <button
                type="button"
                onClick={() => setIsItemModalOpen(false)}
                className="text-stone-400 hover:text-white p-1 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveMenuItem} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-stone-300 mb-1.5">
                  Item Name
                </label>
                <input
                  type="text"
                  required
                  value={itemFormName}
                  onChange={e => setItemFormName(e.target.value)}
                  placeholder="e.g. Single Origin Flat White"
                  className="w-full bg-stone-900 border border-stone-700 rounded-xl px-3.5 py-2.5 text-sm font-medium text-white placeholder-stone-500 focus:outline-none focus:border-amber-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-stone-300 mb-1.5">
                    Category
                  </label>
                  <input
                    type="text"
                    required
                    value={itemFormCategory}
                    onChange={e => setItemFormCategory(e.target.value)}
                    placeholder="Hot Coffee"
                    list="category-suggestions"
                    className="w-full bg-stone-900 border border-stone-700 rounded-xl px-3.5 py-2.5 text-sm font-medium text-white placeholder-stone-500 focus:outline-none focus:border-amber-500"
                  />
                  <datalist id="category-suggestions">
                    {categories.map(c => (
                      <option key={c} value={c} />
                    ))}
                  </datalist>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-stone-300 mb-1.5">
                    Price ({currency})
                  </label>
                  <input
                    type="number"
                    step="0.05"
                    min="0"
                    required
                    value={itemFormPrice}
                    onChange={e => setItemFormPrice(e.target.value)}
                    className="w-full bg-stone-900 border border-stone-700 rounded-xl px-3.5 py-2.5 text-sm font-bold text-white focus:outline-none focus:border-amber-500"
                  />
                </div>
              </div>

              <div className="space-y-3 pt-2">
                <label className="flex items-center gap-3 p-3 rounded-xl bg-stone-900 border border-stone-800 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={itemFormEarnsStamp}
                    onChange={e => setItemFormEarnsStamp(e.target.checked)}
                    className="w-4 h-4 rounded text-amber-500 bg-stone-800 border-stone-700"
                  />
                  <div className="text-xs">
                    <span className="font-bold text-white block">Eligible for Coffee Stamp</span>
                    <span className="text-stone-400">
                      When ordered, awards 1 stamp toward the customer's free drink reward.
                    </span>
                  </div>
                </label>

                <label className="flex items-center gap-3 p-3 rounded-xl bg-stone-900 border border-stone-800 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={itemFormIsAvailable}
                    onChange={e => setItemFormIsAvailable(e.target.checked)}
                    className="w-4 h-4 rounded text-emerald-500 bg-stone-800 border-stone-700"
                  />
                  <div className="text-xs">
                    <span className="font-bold text-white block">In Stock / Available to Order</span>
                    <span className="text-stone-400">
                      Uncheck to immediately hide from customer menu (86'd).
                    </span>
                  </div>
                </label>
              </div>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-stone-800">
                <button
                  type="button"
                  onClick={() => setIsItemModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl bg-stone-800 hover:bg-stone-750 text-stone-300 text-xs font-bold transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition-colors cursor-pointer shadow-soft"
                >
                  {editingItem ? 'Save Changes' : 'Create Item'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Customer Confirmation Modal */}
      <DeleteCustomerModal
        isOpen={Boolean(customerToDelete)}
        customer={customerToDelete}
        onClose={() => setCustomerToDelete(null)}
        onCustomerDeleted={handleCustomerDeleted}
      />
    </div>
  );
};
