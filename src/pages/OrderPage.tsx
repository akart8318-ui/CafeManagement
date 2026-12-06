import React, { useState, useEffect, useMemo } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { useCafe } from '../context/CafeContext';
import { db } from '../lib/db';
import { MenuItem } from '../types/database';
import { Header } from '../components/Header';
import { MenuCard } from '../components/MenuCard';
import { CartModal } from '../components/CartModal';
import { PrivacyModal } from '../components/PrivacyModal';
import { GLOBE_INSTAGRAM_URL, GLOBE_GOOGLE_REVIEW_URL } from '../lib/mockData';
import {
  Coffee,
  ChevronRight,
  ShieldCheck,
  Search,
  Instagram,
  Star,
  X,
} from 'lucide-react';

export const OrderPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const {
    cafe,
    loading: cafeLoading,
    tableNumber,
    setTableNumber,
    cartTotal,
    cartCount,
    deviceCustomer,
  } = useCafe();

  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);
  const [loadingMenu, setLoadingMenu] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [dietaryFilter, setDietaryFilter] = useState<'all' | 'veg' | 'non_veg'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isPrivacyOpen, setIsPrivacyOpen] = useState(false);

  useEffect(() => {
    const tableParam = searchParams.get('table');
    if (tableParam) {
      setTableNumber(tableParam);
    }
  }, [searchParams, setTableNumber]);

  const fetchMenu = async () => {
    if (!cafe) return;
    try {
      setLoadingMenu(true);
      const items = await db.getMenuItems(cafe.id);
      setMenuItems(items);
    } catch (err) {
      console.error('Failed to load menu items:', err);
    } finally {
      setLoadingMenu(false);
    }
  };

  useEffect(() => {
    fetchMenu();

    const handleUpdate = () => {
      if (cafe?.id) {
        db.getMenuItems(cafe.id).then(setMenuItems).catch(() => {});
      }
    };
    window.addEventListener('cafeloop_store_update', handleUpdate);
    return () => window.removeEventListener('cafeloop_store_update', handleUpdate);
  }, [cafe?.id]);

  // Filter first by dietary and search
  const dietaryFilteredItems = useMemo(() => {
    return menuItems.filter(item => {
      if (dietaryFilter === 'veg' && (item.dietary || 'veg') !== 'veg') return false;
      if (dietaryFilter === 'non_veg' && item.dietary !== 'non_veg') return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        return item.name.toLowerCase().includes(q) || item.category.toLowerCase().includes(q);
      }
      return true;
    });
  }, [menuItems, dietaryFilter, searchQuery]);

  // Extract unique categories
  const categories = useMemo(() => {
    const set = new Set<string>();
    dietaryFilteredItems.forEach(item => set.add(item.category));
    return ['All', ...Array.from(set)];
  }, [dietaryFilteredItems]);

  // Reset category if selected category becomes empty in Veg/Non-Veg filter
  useEffect(() => {
    if (selectedCategory !== 'All' && !categories.includes(selectedCategory)) {
      setSelectedCategory('All');
    }
  }, [categories, selectedCategory]);

  const filteredItems = useMemo(() => {
    if (selectedCategory === 'All') return dietaryFilteredItems;
    return dietaryFilteredItems.filter(item => item.category === selectedCategory);
  }, [dietaryFilteredItems, selectedCategory]);

  const groupedItems = useMemo(() => {
    if (selectedCategory !== 'All') {
      return { [selectedCategory]: filteredItems };
    }
    const groups: Record<string, MenuItem[]> = {};
    filteredItems.forEach(item => {
      if (!groups[item.category]) groups[item.category] = [];
      groups[item.category].push(item);
    });
    return groups;
  }, [filteredItems, selectedCategory]);

  if (cafeLoading) {
    return (
      <div className="min-h-screen bg-[#FAF4E6] flex items-center justify-center p-4">
        <div className="text-center space-y-3">
          <div className="w-14 h-14 rounded-full border-4 border-[#D4A13E]/30 border-t-[#173A2C] animate-spin mx-auto" />
          <p className="text-sm font-bold text-[#173A2C]">Loading Globe Bakers & Cafe Menu...</p>
        </div>
      </div>
    );
  }

  const instagramUrl = cafe?.instagram_url || GLOBE_INSTAGRAM_URL;
  const googleReviewUrl = cafe?.google_review_link || GLOBE_GOOGLE_REVIEW_URL;

  return (
    <div className="min-h-screen bg-[#FAF4E6] pb-32">
      <Header showTableBadge={true} />

      <main className="max-w-md mx-auto px-4 pt-4 space-y-4">
        {/* Globe Heritage Hero Card */}
        <div className="bg-[#173A2C] text-[#FAF4E6] rounded-3xl p-5 border-2 border-[#D4A13E]/70 shadow-float relative overflow-hidden">
          <div className="flex items-start justify-between gap-3">
            <div className="space-y-1">
              <span className="inline-block text-[10px] font-extrabold uppercase tracking-widest text-[#D4A13E] bg-[#0F281E] px-2.5 py-0.5 rounded-full border border-[#D4A13E]/40">
                {cafe?.location || 'BKT, Lucknow'} • Table #{tableNumber}
              </span>
              <h2 className="text-xl font-serif font-bold text-[#FAF4E6] leading-snug">
                {cafe?.name || 'Globe Bakers & Cafe, BKT'}
              </h2>
              <p className="text-xs text-[#FAF4E6]/80">
                Fresh bakes, snacks, shakes, noodles & momos served hot to your table.
              </p>
            </div>

            <div className="w-14 h-14 rounded-full bg-[#FAF4E6] p-1 ring-2 ring-[#D4A13E] shrink-0 overflow-hidden shadow-gold">
              <img
                src={cafe?.logo_url || '/globe-logo.png'}
                alt="Globe Cafe Logo"
                className="w-full h-full object-cover rounded-full"
              />
            </div>
          </div>

          {/* Loyalty Card Teaser Pill */}
          <div
            className="mt-4 p-3 rounded-2xl border border-[#D4A13E]/50 bg-[#0F281E]/90 flex items-center justify-between text-xs cursor-pointer active:scale-98 transition-transform"
            onClick={() => navigate('/card')}
          >
            <div className="flex items-center gap-2">
              <Coffee className="w-4 h-4 text-[#D4A13E]" />
              <span className="font-bold text-[#FAF4E6]">
                {deviceCustomer
                  ? `Hi ${deviceCustomer.name.split(' ')[0]}, view your stamp card`
                  : `Order any item to earn 1 stamp`}
              </span>
            </div>
            <span className="font-extrabold text-[#D4A13E] flex items-center shrink-0">
              {cafe?.stamp_target || 5} = 1 Free Tea <ChevronRight className="w-3.5 h-3.5 ml-0.5" />
            </span>
          </div>
        </div>

        {/* Veg / Non-Veg Toggle & Search Bar */}
        <div className="space-y-2.5">
          <div className="grid grid-cols-3 gap-2 bg-white p-1 rounded-2xl border border-[#D4A13E]/30 shadow-2xs">
            <button
              type="button"
              onClick={() => setDietaryFilter('all')}
              className={`py-2 px-3 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                dietaryFilter === 'all'
                  ? 'bg-[#173A2C] text-[#FAF4E6] shadow-xs'
                  : 'text-[#173A2C]/70 hover:bg-[#FAF4E6]'
              }`}
            >
              All Menu ({menuItems.length})
            </button>
            <button
              type="button"
              onClick={() => setDietaryFilter('veg')}
              className={`py-2 px-3 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                dietaryFilter === 'veg'
                  ? 'bg-emerald-700 text-white shadow-xs'
                  : 'text-emerald-800 hover:bg-emerald-50'
              }`}
            >
              <span className="w-2.5 h-2.5 rounded-full bg-current" />
              <span>Pure Veg</span>
            </button>
            <button
              type="button"
              onClick={() => setDietaryFilter('non_veg')}
              className={`py-2 px-3 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                dietaryFilter === 'non_veg'
                  ? 'bg-red-600 text-white shadow-xs'
                  : 'text-red-700 hover:bg-red-50'
              }`}
            >
              <span className="w-2.5 h-2.5 rounded-full bg-current" />
              <span>Non-Veg</span>
            </button>
          </div>

          <div className="relative">
            <Search className="w-4 h-4 text-[#173A2C]/50 absolute left-3.5 top-3" />
            <input
              type="text"
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              placeholder="Search snacks, cold coffee, momo, noodles..."
              className="w-full pl-10 pr-9 py-2.5 bg-white border border-[#D4A13E]/40 rounded-2xl text-xs sm:text-sm text-[#173A2C] placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-[#D4A13E]"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-3 top-2.5 text-stone-400 hover:text-stone-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        {/* Category Horizontal Filter Pills */}
        <div className="sticky top-[88px] z-20 bg-[#FAF4E6]/95 backdrop-blur-md -mx-4 px-4 py-2 border-b border-[#D4A13E]/30 overflow-x-auto no-scrollbar flex items-center gap-2">
          {categories.map(cat => {
            const isSelected = selectedCategory === cat;
            return (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`px-3.5 py-2 rounded-full text-xs font-bold whitespace-nowrap transition-all active:scale-95 cursor-pointer shadow-2xs ${
                  isSelected
                    ? 'bg-[#173A2C] text-[#D4A13E] border border-[#D4A13E]'
                    : 'bg-white text-[#173A2C] border border-[#D4A13E]/30 hover:border-[#D4A13E]'
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>

        {/* Menu Items List Grouped by Category */}
        {loadingMenu ? (
          <div className="space-y-4">
            {[1, 2, 3, 4].map(n => (
              <div
                key={n}
                className="bg-white rounded-2xl p-4 border border-[#D4A13E]/20 shadow-xs flex items-center justify-between gap-3 animate-pulse"
              >
                <div className="space-y-2 flex-1">
                  <div className="h-4 w-3/5 bg-stone-200 rounded-md" />
                  <div className="h-4 w-16 bg-stone-200 rounded-md mt-1" />
                </div>
                <div className="w-10 h-10 rounded-xl bg-stone-200 shrink-0" />
              </div>
            ))}
          </div>
        ) : filteredItems.length === 0 ? (
          <div className="bg-white rounded-3xl p-8 border border-[#D4A13E]/30 text-center space-y-3">
            <Coffee className="w-10 h-10 text-[#D4A13E] mx-auto" />
            <h3 className="text-base font-bold text-[#173A2C]">No matching items</h3>
            <p className="text-xs text-stone-500">
              Try switching between All Menu, Veg, or clearing your search.
            </p>
            <button
              onClick={() => {
                setSelectedCategory('All');
                setDietaryFilter('all');
                setSearchQuery('');
              }}
              className="px-4 py-2 rounded-xl bg-[#173A2C] text-[#FAF4E6] text-xs font-bold transition-colors cursor-pointer"
            >
              Show Full Menu
            </button>
          </div>
        ) : (
          <div className="space-y-6">
            {Object.entries(groupedItems).map(([catName, items]) => (
              <div key={catName} className="space-y-2.5">
                <div className="flex items-center justify-between px-3 py-1.5 rounded-xl bg-[#173A2C] text-[#FAF4E6]">
                  <h3 className="font-bold text-xs uppercase tracking-widest text-[#D4A13E]">
                    {catName}
                  </h3>
                  <span className="text-[11px] text-[#FAF4E6]/80 font-semibold">
                    {items.length} item{items.length !== 1 ? 's' : ''}
                  </span>
                </div>

                <div className="space-y-2.5">
                  {items.map(item => (
                    <MenuCard key={item.id} item={item} />
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Connect & Review Card */}
        <div className="bg-white rounded-3xl p-4 border border-[#D4A13E]/40 shadow-xs space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-extrabold uppercase tracking-wider text-[#173A2C]">
              Connect with Globe Bakers &amp; Cafe
            </span>
            <span className="text-[10px] font-bold text-[#C48F2D]">Since 1969</span>
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            <a
              href={instagramUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="py-2.5 px-3 rounded-xl bg-gradient-to-r from-purple-600 via-pink-600 to-amber-500 text-white font-bold text-xs flex items-center justify-center gap-1.5 shadow-xs active:scale-95 transition-transform"
            >
              <Instagram className="w-4 h-4" />
              <span>@globe__cafe_bkt</span>
            </a>
            <a
              href={googleReviewUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="py-2.5 px-3 rounded-xl bg-[#173A2C] text-[#FAF4E6] font-bold text-xs flex items-center justify-center gap-1.5 shadow-xs border border-[#D4A13E]/60 active:scale-95 transition-transform"
            >
              <Star className="w-4 h-4 fill-[#D4A13E] text-[#D4A13E]" />
              <span>Google Review</span>
            </a>
          </div>
        </div>

        {/* Customer Privacy & Trust Footer */}
        <footer className="pt-2 pb-2 text-center space-y-2">
          <div className="flex items-center justify-center gap-3 text-xs text-[#173A2C]/70">
            <button
              type="button"
              onClick={() => setIsPrivacyOpen(true)}
              className="hover:text-[#173A2C] underline underline-offset-2 flex items-center gap-1 font-semibold cursor-pointer transition-colors"
            >
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-700" />
              <span>Privacy Notice</span>
            </button>
            <span>•</span>
            <span className="text-[11px]">Reply STOP to opt out</span>
          </div>
          <p className="text-[10px] text-stone-500">
            {cafe?.name || 'Globe Bakers & Cafe, BKT'} • All prices in ₹ • Secure contactless ordering
          </p>
        </footer>
      </main>

      <PrivacyModal isOpen={isPrivacyOpen} onClose={() => setIsPrivacyOpen(false)} />

      {/* Floating Bottom Cart Bar */}
      {cartCount > 0 && (
        <div className="fixed bottom-0 left-0 right-0 p-4 z-40 bg-gradient-to-t from-[#0F281E]/60 via-[#0F281E]/20 to-transparent pointer-events-none">
          <div className="max-w-md mx-auto pointer-events-auto">
            <button
              onClick={() => setIsCartOpen(true)}
              className="w-full py-4 px-5 rounded-2xl bg-[#173A2C] text-[#FAF4E6] border-2 border-[#D4A13E] font-extrabold text-base shadow-float flex items-center justify-between active:scale-[0.98] transition-all cursor-pointer"
            >
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-xl bg-[#D4A13E] text-[#0F281E] flex items-center justify-center font-black text-sm">
                  {cartCount}
                </div>
                <div className="text-left">
                  <span className="block leading-tight">View Cart</span>
                  <span className="text-xs text-[#D4A13E] font-semibold">Table {tableNumber}</span>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <span className="text-lg tracking-tight font-black text-[#D4A13E]">
                  {cafe?.currency || '₹'}
                  {cartTotal.toFixed(0)}
                </span>
                <ChevronRight className="w-5 h-5 stroke-[2.5] text-[#D4A13E]" />
              </div>
            </button>
          </div>
        </div>
      )}

      <CartModal isOpen={isCartOpen} onClose={() => setIsCartOpen(false)} />
    </div>
  );
};
