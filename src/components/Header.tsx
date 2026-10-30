import React from 'react';
import { useCafe } from '../context/CafeContext';
import { Coffee, MapPin, User, Sparkles } from 'lucide-react';
import { Link } from 'react-router-dom';

interface HeaderProps {
  showTableBadge?: boolean;
}

export const Header: React.FC<HeaderProps> = ({ showTableBadge = true }) => {
  const { cafe, tableNumber, deviceCustomer, isSupabase } = useCafe();

  return (
    <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-stone-200/80 shadow-xs transition-colors">
      <div className="max-w-md mx-auto px-4 py-3 flex items-center justify-between">
        {/* Cafe Logo & Name */}
        <Link to={`/order?table=${tableNumber}`} className="flex items-center gap-2.5 active:scale-98 transition-transform min-w-0 flex-1 mr-2">
          <div 
            className="w-10 h-10 rounded-xl flex items-center justify-center text-white font-bold shadow-sm overflow-hidden shrink-0"
            style={{ backgroundColor: 'var(--accent-color, #E06D53)' }}
          >
            {cafe?.logo_url ? (
              <img src={cafe.logo_url} alt={cafe.name} className="w-full h-full object-cover" />
            ) : (
              <Coffee className="w-5 h-5 text-white" />
            )}
          </div>
          <div className="min-w-0">
            <h1 className="font-bold text-stone-900 leading-tight text-sm sm:text-base truncate">
              {cafe?.name || 'CafeLoop'}
            </h1>
            <p className="text-[11px] text-stone-500 font-medium truncate">Table Ordering & Loyalty</p>
          </div>
        </Link>

        {/* Right Action / Badges */}
        <div className="flex items-center gap-2">
          {showTableBadge && tableNumber && (
            <div className="flex items-center gap-1 px-3 py-1.5 bg-stone-100 rounded-full border border-stone-200 text-stone-700 text-xs font-semibold">
              <MapPin className="w-3.5 h-3.5 text-stone-500" />
              <span>Table {tableNumber}</span>
            </div>
          )}

          {deviceCustomer && (
            <Link
              to="/card"
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold transition-all shadow-xs"
              style={{
                backgroundColor: 'var(--accent-light, #FDF2E9)',
                color: 'var(--accent-dark, #A2422C)',
                border: '1px solid var(--accent-subtle, #FBE5DE)',
              }}
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span className="truncate max-w-[80px]">{deviceCustomer.name.split(' ')[0]}</span>
            </Link>
          )}
        </div>
      </div>

      {/* Supabase connection indicator badge banner */}
      <div className="bg-stone-50 border-t border-stone-100 px-4 py-1 flex items-center justify-between text-[11px] text-stone-500 font-medium">
        <div className="flex items-center gap-1.5">
          <span className={`w-2 h-2 rounded-full ${isSupabase ? 'bg-emerald-500 animate-pulse' : 'bg-amber-400'}`} />
          <span>{isSupabase ? 'Supabase Live Connected' : 'Local Demo Store (Supabase Ready)'}</span>
        </div>
        <Link to="/owner/dashboard" className="text-stone-500 hover:text-stone-800 underline">
          Owner Portal →
        </Link>
      </div>
    </header>
  );
};
