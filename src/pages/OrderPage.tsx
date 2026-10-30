import React, { useState, useEffect, useMemo } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { useCafe } from '../context/CafeContext';
import { db } from '../lib/db';
import { MenuItem } from '../types/database';
import { Header } from '../components/Header';
import { MenuCard } from '../components/MenuCard';
import { CartModal } from '../components/CartModal';
import { PrivacyModal } from '../components/PrivacyModal';
import { ShoppingBag, Coffee, Sparkles, Filter, ChevronRight, HelpCircle, ShieldCheck } from 'lucide-react';

export const OrderPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const {
    cafe,
    loading: cafeLoading,
    tableNumber,
    setTableNumber,
    cart,
    cartTotal,
    cartCount,
    deviceCustomer,
  } = useCafe();

  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);
  const [loadingMenu, setLoadingMenu] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isPrivacyOpen, setIsPrivacyOpen] = useState(false);

  // Sync table parameter from URL
  useEffect(() => {
    const tableParam = searchParams.get('table');
    if (tableParam) {
      setTableNumber(tableParam);
    }
  }, [searchParams, setTableNumber]);

  // Load menu items
  useEffect(() => {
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

    fetchMenu();
  }, [cafe]);

  // Extract unique categories
  const categories = useMemo(() => {
    const set = new Set<string>();
    menuItems.forEach(item => set.add(item.category));
    return ['All', ...Array.from(set)];
  }, [menuItems]);

  // Filter items by category
  const filteredItems = useMemo(() => {
    if (selectedCategory === 'All') return menuItems;
    return menuItems.filter(item => item.category === selectedCategory);
  }, [menuItems, selectedCategory]);

  // Group items by category for 'All' view
  const groupedItems = useMemo(() => {
    if (selectedCategory !== 'All') {
      return { [selectedCategory]: filteredItems };
    }
    const groups: Record<string, MenuItem[]> = {};
    menuItems.forEach(item => {
      if (!groups[item.category]) groups[item.category] = [];
      groups[item.category].push(item);
    });
    return groups;
  }, [menuItems, selectedCategory, filteredItems]);

  if (cafeLoading) {
    return (
      <div className="min-h-screen bg-stone-50 flex items-center justify-center p-4">
        <div className="text-center space-y-3">
          <div
            className="w-12 h-12 rounded-full border-4 border-stone-200 border-t-accent animate-spin mx-auto"
            style={{ borderTopColor: 'var(--accent-color, #E06D53)' }}
          />
          <p className="text-sm font-semibold text-stone-600">Loading CafeLoop...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-stone-100/60 pb-32">
      {/* Top Header */}
      <Header showTableBadge={true} />

      <main className="max-w-md mx-auto px-4 pt-4 space-y-4">
        {/* Welcome / Table Hero Card */}
        <div className="bg-white rounded-3xl p-5 border border-stone-200/80 shadow-xs relative overflow-hidden">
          <div className="flex items-start justify-between">
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-stone-400">
                Table Ordering
              </span>
              <h2 className="text-xl font-black text-stone-900 mt-0.5">
                {cafe?.name} • Table {tableNumber}
              </h2>
              <p className="text-xs text-stone-600 mt-1">
                Order directly from your table. No app install needed.
              </p>
            </div>

            <div
              className="w-12 h-12 rounded-2xl flex items-center justify-center text-white font-black text-lg shadow-soft shrink-0"
              style={{ backgroundColor: 'var(--accent-color, #E06D53)' }}
            >
              #{tableNumber}
            </div>
          </div>

          {/* Loyalty Teaser Pill */}
          <div
            className="mt-4 p-3 rounded-2xl border flex items-center justify-between text-xs cursor-pointer active:scale-98 transition-transform"
            style={{
              backgroundColor: 'var(--accent-light, #FDF2E9)',
              borderColor: 'var(--accent-subtle, #FBE5DE)',
            }}
            onClick={() => navigate('/card')}
          >
            <div className="flex items-center gap-2">
              <Coffee className="w-4 h-4 text-accent" />
              <span className="font-bold text-stone-900">
                {deviceCustomer
                  ? `Hi ${deviceCustomer.name.split(' ')[0]}, check your stamp card`
                  : `Collect digital stamps on every coffee`}
              </span>
            </div>
            <span
              className="font-extrabold flex items-center"
              style={{ color: 'var(--accent-dark, #A2422C)' }}
            >
              {cafe?.stamp_target || 5} = 1 Free <ChevronRight className="w-3.5 h-3.5 ml-0.5" />
            </span>
          </div>
        </div>

        {/* Category Horizontal Filter Pills */}
        <div className="sticky top-14 z-20 bg-stone-100/90 backdrop-blur-md -mx-4 px-4 py-2 border-b border-stone-200/60 overflow-x-auto no-scrollbar flex items-center gap-2">
          {categories.map(cat => {
            const isSelected = selectedCategory === cat;
            return (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`px-4 py-2.5 rounded-full text-xs font-bold whitespace-nowrap transition-all active:scale-95 cursor-pointer shadow-2xs ${
                  isSelected
                    ? 'text-white shadow-soft'
                    : 'bg-white text-stone-600 border border-stone-200 hover:bg-stone-50'
                }`}
                style={{
                  backgroundColor: isSelected ? 'var(--accent-color, #E06D53)' : undefined,
                }}
              >
                {cat}
              </button>
            );
          })}
        </div>

        {/* Menu Items List Grouped by Category */}
        {loadingMenu ? (
          <div className="space-y-4">
            <div className="flex items-center justify-between px-1">
              <div className="h-4 w-28 bg-stone-200 rounded-md animate-pulse" />
              <div className="h-3 w-14 bg-stone-200 rounded-md animate-pulse" />
            </div>
            {[1, 2, 3, 4].map(n => (
              <div
                key={n}
                className="bg-white rounded-2xl p-4 border border-stone-200/80 shadow-xs flex items-center justify-between gap-3 animate-pulse"
              >
                <div className="space-y-2 flex-1">
                  <div className="h-4 w-3/5 bg-stone-200 rounded-md" />
                  <div className="h-3 w-2/5 bg-stone-150 rounded-md" />
                  <div className="h-4 w-16 bg-stone-200 rounded-md mt-1" />
                </div>
                <div className="w-10 h-10 rounded-xl bg-stone-200 shrink-0" />
              </div>
            ))}
          </div>
        ) : filteredItems.length === 0 ? (
          <div className="bg-white rounded-3xl p-8 border border-stone-200 text-center space-y-3">
            <Coffee className="w-10 h-10 text-stone-400 mx-auto" />
            <h3 className="text-base font-bold text-stone-900">No items found</h3>
            <p className="text-xs text-stone-500">
              No available items found in "{selectedCategory}".
            </p>
            <button
              onClick={() => setSelectedCategory('All')}
              className="px-4 py-2 rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-700 text-xs font-bold transition-colors cursor-pointer"
            >
              View All Items
            </button>
          </div>
        ) : (
          <div className="space-y-6">
            {Object.entries(groupedItems).map(([catName, items]) => (
              <div key={catName} className="space-y-2.5">
                <div className="flex items-center justify-between px-1">
                  <h3 className="font-extrabold text-sm text-stone-700 uppercase tracking-wider">
                    {catName}
                  </h3>
                  <span className="text-xs text-stone-400 font-medium">{items.length} items</span>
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

        {/* Customer Privacy & Trust Footer */}
        <footer className="pt-6 pb-2 text-center space-y-2">
          <div className="flex items-center justify-center gap-3 text-xs text-stone-500">
            <button
              type="button"
              onClick={() => setIsPrivacyOpen(true)}
              className="hover:text-stone-800 underline underline-offset-2 flex items-center gap-1 font-semibold cursor-pointer transition-colors"
            >
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
              <span>Privacy Notice</span>
            </button>
            <span>•</span>
            <span className="text-[11px] text-stone-400">Reply STOP to opt out</span>
          </div>
          <p className="text-[10px] text-stone-400">
            {cafe?.name || 'CafeLoop'} • Secure contactless table ordering
          </p>
        </footer>
      </main>

      {/* Privacy Notice Modal */}
      <PrivacyModal isOpen={isPrivacyOpen} onClose={() => setIsPrivacyOpen(false)} />

      {/* Floating Bottom Cart Bar (Large Tap Target) */}
      {cartCount > 0 && (
        <div className="fixed bottom-0 left-0 right-0 p-4 z-40 bg-linear-to-t from-stone-900/40 via-stone-900/10 to-transparent pointer-events-none">
          <div className="max-w-md mx-auto pointer-events-auto">
            <button
              onClick={() => setIsCartOpen(true)}
              className="w-full py-4 px-5 rounded-2xl text-white font-extrabold text-base shadow-float flex items-center justify-between active:scale-[0.98] transition-all cursor-pointer animate-in slide-in-from-bottom-4 duration-200"
              style={{ backgroundColor: 'var(--accent-color, #E06D53)' }}
            >
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-xl bg-black/20 flex items-center justify-center font-bold text-sm">
                  {cartCount}
                </div>
                <div className="text-left">
                  <span className="block leading-tight">View Cart</span>
                  <span className="text-xs text-white/80 font-normal">Table {tableNumber}</span>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <span className="text-lg tracking-tight">
                  {cafe?.currency || '₹'}
                  {cartTotal.toFixed(2)}
                </span>
                <ChevronRight className="w-5 h-5 stroke-[2.5]" />
              </div>
            </button>
          </div>
        </div>
      )}

      {/* Cart Sheet Modal */}
      <CartModal isOpen={isCartOpen} onClose={() => setIsCartOpen(false)} />
    </div>
  );
};
