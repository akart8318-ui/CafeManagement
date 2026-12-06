import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useCafe } from '../context/CafeContext';
import { GLOBE_INSTAGRAM_URL, GLOBE_GOOGLE_REVIEW_URL } from '../lib/mockData';
import {
  UtensilsCrossed,
  Sparkles,
  ArrowRight,
  Gift,
  Instagram,
  Star,
  MapPin,
} from 'lucide-react';

export const HomePage: React.FC = () => {
  const { cafe, tableNumber, setTableNumber } = useCafe();
  const [selectedTable, setSelectedTable] = useState(tableNumber || '1');
  const instagramUrl = cafe?.instagram_url || GLOBE_INSTAGRAM_URL;
  const googleReviewUrl = cafe?.google_review_link || GLOBE_GOOGLE_REVIEW_URL;
  const totalTables = cafe?.table_count || 12;

  return (
    <div className="min-h-screen bg-[#FAF4E6] flex flex-col justify-between p-4 py-8 max-w-md mx-auto">
      <div className="space-y-5">
        {/* Brand Header */}
        <div className="bg-[#173A2C] text-[#FAF4E6] rounded-3xl p-6 text-center space-y-3 border-2 border-[#D4A13E] shadow-float relative overflow-hidden">
          <div className="w-24 h-24 rounded-full bg-[#FAF4E6] p-1 ring-2 ring-[#D4A13E] mx-auto shadow-gold overflow-hidden">
            <img
              src={cafe?.logo_url || '/globe-logo.png'}
              alt="Globe Bakers & Cafe Logo"
              className="w-full h-full object-cover rounded-full"
            />
          </div>
          <div>
            <p className="text-[10px] font-extrabold uppercase tracking-[0.22em] text-[#D4A13E]">
              {cafe?.tagline || 'BAKERS & CAFE · BKT · SINCE 1969'}
            </p>
            <h1 className="text-2xl font-serif font-bold text-[#FAF4E6] tracking-tight mt-1">
              {cafe?.name || 'Globe Bakers & Cafe, BKT'}
            </h1>
            <p className="text-xs text-[#FAF4E6]/80 font-medium mt-1">
              {cafe?.location || 'BKT, Lucknow'} • Fresh Bakes, Snacks, Noodles &amp; Coffee
            </p>
          </div>

          <div className="flex items-center justify-center gap-2 pt-1">
            <a
              href={instagramUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="px-3 py-1.5 rounded-full bg-[#0F281E] border border-[#D4A13E]/50 text-[#FAF4E6] text-[11px] font-bold inline-flex items-center gap-1.5 hover:bg-[#D4A13E] hover:text-[#0F281E] transition-colors"
            >
              <Instagram className="w-3.5 h-3.5" />
              <span>@globe__cafe_bkt</span>
            </a>
            <a
              href={googleReviewUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="px-3 py-1.5 rounded-full bg-[#0F281E] border border-[#D4A13E]/50 text-[#D4A13E] text-[11px] font-bold inline-flex items-center gap-1.5 hover:bg-[#D4A13E] hover:text-[#0F281E] transition-colors"
            >
              <Star className="w-3.5 h-3.5 fill-current" />
              <span>Google Review</span>
            </a>
          </div>
        </div>

        {/* Table Selector + Primary Order CTA */}
        <div className="bg-white rounded-3xl p-5 border border-[#D4A13E]/50 shadow-soft space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-[#173A2C]">
              <MapPin className="w-4 h-4 text-[#C48F2D]" />
              <span className="text-xs font-extrabold uppercase tracking-wider">
                Select Your Table
              </span>
            </div>
            <select
              value={selectedTable}
              onChange={e => {
                setSelectedTable(e.target.value);
                setTableNumber(e.target.value);
              }}
              className="px-3 py-1.5 rounded-xl bg-[#FAF4E6] border border-[#D4A13E]/60 text-xs font-extrabold text-[#173A2C]"
            >
              {Array.from({ length: totalTables }, (_, i) => String(i + 1)).map(n => (
                <option key={n} value={n}>
                  Table {n}
                </option>
              ))}
            </select>
          </div>

          <Link
            to={`/order?table=${selectedTable}`}
            className="w-full py-4 px-5 rounded-2xl bg-[#173A2C] text-[#FAF4E6] border-2 border-[#D4A13E] shadow-float active:scale-98 transition-all flex items-center justify-between group"
          >
            <div className="flex items-center gap-3.5">
              <div className="w-11 h-11 rounded-2xl bg-[#D4A13E] text-[#0F281E] flex items-center justify-center shrink-0">
                <UtensilsCrossed className="w-5 h-5" />
              </div>
              <div>
                <h2 className="font-extrabold text-base text-[#FAF4E6]">
                  Explore Menu &amp; Order
                </h2>
                <p className="text-xs text-[#D4A13E]">
                  100% Veg &amp; Non-Veg • Order directly to Table {selectedTable}
                </p>
              </div>
            </div>
            <ArrowRight className="w-5 h-5 text-[#D4A13E] group-hover:translate-x-0.5 transition-transform shrink-0" />
          </Link>
        </div>

        {/* Customer Loyalty & Rewards */}
        <div className="space-y-2.5">
          <Link
            to="/card"
            className="p-4 bg-white rounded-2xl border border-[#D4A13E]/40 shadow-xs hover:border-[#173A2C] active:scale-98 transition-all flex items-center justify-between group"
          >
            <div className="flex items-center gap-3.5">
              <div className="w-11 h-11 rounded-2xl bg-[#0F281E] text-[#D4A13E] flex items-center justify-center shrink-0 shadow-soft">
                <Sparkles className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-extrabold text-[#173A2C] text-sm">
                  My Loyalty Stamp Card
                </h3>
                <p className="text-xs text-stone-500 mt-0.5">
                  Collect {cafe?.stamp_target || 5} coffee stamps for 1 free drink &amp; track orders
                </p>
              </div>
            </div>
            <ArrowRight className="w-5 h-5 text-stone-400 group-hover:text-[#173A2C] transition-colors shrink-0" />
          </Link>

          <Link
            to="/reward"
            className="p-4 bg-white rounded-2xl border border-[#D4A13E]/40 shadow-xs hover:border-[#173A2C] active:scale-98 transition-all flex items-center justify-between group"
          >
            <div className="flex items-center gap-3.5">
              <div className="w-11 h-11 rounded-2xl bg-[#D4A13E] text-[#0F281E] flex items-center justify-center shrink-0 shadow-soft">
                <Gift className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-extrabold text-[#173A2C] text-sm">
                  My Rewards &amp; Vouchers
                </h3>
                <p className="text-xs text-stone-500 mt-0.5">
                  View and redeem your unlocked free coffee vouchers
                </p>
              </div>
            </div>
            <ArrowRight className="w-5 h-5 text-stone-400 group-hover:text-[#173A2C] transition-colors shrink-0" />
          </Link>
        </div>
      </div>

      <div className="pt-8 text-center text-xs text-[#173A2C]/65 font-medium">
        {cafe?.name || 'Globe Bakers & Cafe, BKT'} • Since 1969
      </div>
    </div>
  );
};
