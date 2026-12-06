import React from 'react';
import { useCafe } from '../context/CafeContext';
import { Coffee, MapPin, Sparkles, Instagram, Shield } from 'lucide-react';
import { Link } from 'react-router-dom';
import { GLOBE_INSTAGRAM_URL } from '../lib/mockData';

interface HeaderProps {
  showTableBadge?: boolean;
}

export const Header: React.FC<HeaderProps> = ({ showTableBadge = true }) => {
  const { cafe, tableNumber, deviceCustomer, isSupabase } = useCafe();
  const instagramUrl = cafe?.instagram_url || GLOBE_INSTAGRAM_URL;

  return (
    <header className="sticky top-0 z-30 bg-[#173A2C] text-[#FAF4E6] border-b-2 border-[#D4A13E]/80 shadow-soft transition-colors">
      <div className="max-w-md mx-auto px-4 py-2.5 flex items-center justify-between gap-2">
        {/* Globe Logo & Brand Name */}
        <Link
          to={`/order?table=${tableNumber}`}
          className="flex items-center gap-2.5 active:scale-98 transition-transform min-w-0 flex-1"
        >
          <div className="w-11 h-11 rounded-full bg-[#FAF4E6] p-0.5 ring-2 ring-[#D4A13E] shadow-gold overflow-hidden shrink-0 flex items-center justify-center">
            {cafe?.logo_url ? (
              <img
                src={cafe.logo_url}
                alt={cafe.name}
                className="w-full h-full object-cover rounded-full"
              />
            ) : (
              <Coffee className="w-5 h-5 text-[#173A2C]" />
            )}
          </div>
          <div className="min-w-0">
            <h1 className="font-serif font-bold text-[#FAF4E6] leading-tight text-sm sm:text-base truncate tracking-wide">
              {cafe?.name || 'Globe Bakers & Cafe, BKT'}
            </h1>
            <p className="text-[10px] text-[#D4A13E] font-bold uppercase tracking-widest truncate">
              {cafe?.tagline || 'BKT, Lucknow · Since 1969'}
            </p>
          </div>
        </Link>

        {/* Right Badges & Instagram */}
        <div className="flex items-center gap-1.5 shrink-0">
          <a
            href={instagramUrl}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Follow Globe Bakers & Cafe on Instagram"
            title="Follow @globe__cafe_bkt on Instagram"
            className="w-8 h-8 rounded-full bg-[#0F281E] border border-[#D4A13E]/50 text-[#D4A13E] hover:bg-[#D4A13E] hover:text-[#173A2C] flex items-center justify-center transition-colors"
          >
            <Instagram className="w-4 h-4" />
          </a>

          {showTableBadge && tableNumber && (
            <div className="flex items-center gap-1 px-2.5 py-1 bg-[#0F281E] rounded-full border border-[#D4A13E]/60 text-[#FAF4E6] text-[11px] font-bold">
              <MapPin className="w-3 h-3 text-[#D4A13E]" />
              <span>T-{tableNumber}</span>
            </div>
          )}

          {deviceCustomer && (
            <Link
              to="/card"
              className="flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-[#D4A13E] text-[#0F281E] shadow-xs hover:brightness-105 transition-all"
            >
              <Sparkles className="w-3 h-3" />
              <span className="truncate max-w-[68px]">{deviceCustomer.name.split(' ')[0]}</span>
            </Link>
          )}
        </div>
      </div>

      {/* Heritage & Quick Portals Sub-bar */}
      <div className="bg-[#0F281E] border-t border-white/10 px-4 py-1 flex items-center justify-between text-[10px] text-[#FAF4E6]/80 font-medium">
        <div className="max-w-md mx-auto w-full flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            <span
              className={`w-1.5 h-1.5 rounded-full ${
                isSupabase ? 'bg-emerald-400 animate-pulse' : 'bg-[#D4A13E]'
              }`}
            />
            <span>{isSupabase ? 'Live Kitchen Connected' : 'Globe Express Table Ordering'}</span>
          </div>
          <div className="flex items-center gap-2.5">
            <Link to="/owner/dashboard" className="text-[#FAF4E6]/75 hover:text-[#D4A13E] underline">
              Owner
            </Link>
            <span className="text-white/30">•</span>
            <Link
              to="/super-admin"
              className="text-[#D4A13E] hover:underline inline-flex items-center gap-0.5 font-bold"
            >
              <Shield className="w-2.5 h-2.5" />
              <span>Admin</span>
            </Link>
          </div>
        </div>
      </div>
    </header>
  );
};
