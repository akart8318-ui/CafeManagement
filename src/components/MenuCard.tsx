import React from 'react';
import { MenuItem } from '../types/database';
import { useCafe } from '../context/CafeContext';
import { Plus, Minus, Coffee, Sparkles } from 'lucide-react';

interface MenuCardProps {
  item: MenuItem;
}

export const MenuCard: React.FC<MenuCardProps> = ({ item }) => {
  const { cafe, cart, addToCart, updateQuantity } = useCafe();
  const cartItem = cart.find(ci => ci.id === item.id);
  const quantity = cartItem?.quantity || 0;

  return (
    <div className="bg-white rounded-2xl p-4 border border-stone-200/80 shadow-xs hover:border-stone-300 transition-all flex items-center justify-between gap-3">
      {/* Item Details */}
      <div className="flex-1 min-w-0 pr-1">
        <div className="flex items-center gap-2 flex-wrap mb-1">
          <h3 className="font-bold text-stone-900 text-base leading-snug truncate">
            {item.name}
          </h3>
          {item.earns_stamp && (
            <span
              className="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-full shrink-0 shadow-2xs"
              style={{
                backgroundColor: 'var(--accent-light, #FDF2E9)',
                color: 'var(--accent-dark, #A2422C)',
                border: '1px solid var(--accent-subtle, #FBE5DE)',
              }}
            >
              <Coffee className="w-3 h-3 text-accent" />
              <span>Earns stamp</span>
            </span>
          )}
        </div>

        <p className="text-sm font-extrabold text-stone-800">
          {cafe?.currency || '₹'}
          {Number(item.price).toFixed(2)}
        </p>
      </div>

      {/* Action / Stepper with Large Tap Targets (44px min) */}
      <div className="shrink-0 flex items-center">
        {quantity === 0 ? (
          <button
            onClick={() => addToCart(item)}
            className="w-11 h-11 rounded-2xl flex items-center justify-center text-white shadow-soft active:scale-90 hover:opacity-95 transition-transform cursor-pointer"
            style={{ backgroundColor: 'var(--accent-color, #E06D53)' }}
            aria-label={`Add ${item.name} to cart`}
          >
            <Plus className="w-5 h-5 stroke-[2.5]" />
          </button>
        ) : (
          <div className="flex items-center gap-1 bg-stone-100 p-1 rounded-2xl border border-stone-200">
            <button
              onClick={() => updateQuantity(item.id, -1)}
              className="w-9 h-9 rounded-xl bg-white text-stone-700 shadow-2xs flex items-center justify-center active:scale-90 hover:bg-stone-50 transition-all cursor-pointer"
              aria-label="Decrease quantity"
            >
              <Minus className="w-4 h-4 stroke-[2.5]" />
            </button>
            <span className="w-7 text-center font-extrabold text-sm text-stone-900">
              {quantity}
            </span>
            <button
              onClick={() => updateQuantity(item.id, 1)}
              className="w-9 h-9 rounded-xl text-white shadow-2xs flex items-center justify-center active:scale-90 transition-all cursor-pointer"
              style={{ backgroundColor: 'var(--accent-color, #E06D53)' }}
              aria-label="Increase quantity"
            >
              <Plus className="w-4 h-4 stroke-[2.5]" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
