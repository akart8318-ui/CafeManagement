import React, { useState } from 'react';
import { MenuItem } from '../types/database';
import { useCafe } from '../context/CafeContext';
import { Plus, Minus, Coffee } from 'lucide-react';

interface MenuCardProps {
  item: MenuItem;
}

export const DietaryMark: React.FC<{ dietary?: 'veg' | 'non_veg' }> = ({ dietary = 'veg' }) => {
  const isNonVeg = dietary === 'non_veg';
  return (
    <span
      title={isNonVeg ? 'Non-Vegetarian' : '100% Vegetarian'}
      className={`inline-flex items-center justify-center w-4 h-4 rounded-[4px] border shrink-0 bg-white ${
        isNonVeg ? 'border-red-600' : 'border-emerald-700'
      }`}
    >
      <span
        className={`w-2 h-2 rounded-full ${
          isNonVeg ? 'bg-red-600' : 'bg-emerald-700'
        }`}
      />
    </span>
  );
};

export const MenuCard: React.FC<MenuCardProps> = ({ item }) => {
  const { cafe, cart, addToCart, updateQuantity } = useCafe();
  const hasHalfOption = typeof item.half_price === 'number' && item.half_price > 0;
  const [selectedVariant, setSelectedVariant] = useState<'half' | 'full'>(
    hasHalfOption ? 'half' : 'full'
  );

  const activeCartKey = hasHalfOption ? `${item.id}__${selectedVariant}` : item.id;
  const cartItem = cart.find(ci => ci.id === activeCartKey);
  const quantity = cartItem?.quantity || 0;

  const activePrice =
    hasHalfOption && selectedVariant === 'half' && item.half_price
      ? item.half_price
      : item.price;

  const currency = cafe?.currency || '₹';

  // Count total across half + full if item has variants
  const halfQty = hasHalfOption ? cart.find(ci => ci.id === `${item.id}__half`)?.quantity || 0 : 0;
  const fullQty = hasHalfOption ? cart.find(ci => ci.id === `${item.id}__full`)?.quantity || 0 : 0;

  return (
    <div className="bg-white rounded-2xl p-3.5 sm:p-4 border border-[#D4A13E]/30 shadow-xs hover:border-[#D4A13E] transition-all flex items-center justify-between gap-3">
      {/* Item Details */}
      <div className="flex-1 min-w-0 pr-1">
        <div className="flex items-center gap-2 flex-wrap mb-1">
          <DietaryMark dietary={item.dietary} />
          <h3 className="font-bold text-[#173A2C] text-sm sm:text-base leading-snug">
            {item.name}
          </h3>
          {item.earns_stamp && (
            <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full shrink-0 bg-[#FAF4E6] text-[#173A2C] border border-[#D4A13E]/60">
              <Coffee className="w-3 h-3 text-[#C48F2D]" />
              <span>Earns stamp</span>
            </span>
          )}
        </div>

        {/* Portion Selector for Half / Full items */}
        {hasHalfOption ? (
          <div className="flex items-center gap-1.5 mt-1.5 flex-wrap">
            <button
              type="button"
              onClick={() => setSelectedVariant('half')}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-all cursor-pointer flex items-center gap-1 ${
                selectedVariant === 'half'
                  ? 'bg-[#173A2C] text-[#FAF4E6] border-[#173A2C] shadow-xs'
                  : 'bg-[#FAF4E6]/70 text-[#173A2C]/80 border-[#D4A13E]/40 hover:border-[#D4A13E]'
              }`}
            >
              <span>Half {currency}{item.half_price}</span>
              {halfQty > 0 && (
                <span className="px-1.5 py-0.2 rounded-full bg-[#D4A13E] text-[#0F281E] text-[10px] font-black">
                  {halfQty}
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={() => setSelectedVariant('full')}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-all cursor-pointer flex items-center gap-1 ${
                selectedVariant === 'full'
                  ? 'bg-[#173A2C] text-[#FAF4E6] border-[#173A2C] shadow-xs'
                  : 'bg-[#FAF4E6]/70 text-[#173A2C]/80 border-[#D4A13E]/40 hover:border-[#D4A13E]'
              }`}
            >
              <span>Full {currency}{item.price}</span>
              {fullQty > 0 && (
                <span className="px-1.5 py-0.2 rounded-full bg-[#D4A13E] text-[#0F281E] text-[10px] font-black">
                  {fullQty}
                </span>
              )}
            </button>
          </div>
        ) : (
          <p className="text-sm font-extrabold text-[#173A2C]">
            {currency}
            {Number(activePrice).toFixed(0)}
          </p>
        )}
      </div>

      {/* Action / Stepper with Large Tap Targets */}
      <div className="shrink-0 flex items-center">
        {quantity === 0 ? (
          <button
            onClick={() =>
              addToCart(item, hasHalfOption ? { variant: selectedVariant } : undefined)
            }
            className="w-11 h-11 rounded-2xl flex items-center justify-center text-[#FAF4E6] shadow-soft active:scale-90 hover:brightness-110 transition-all cursor-pointer border border-[#D4A13E]/50"
            style={{ backgroundColor: 'var(--accent-color, #173A2C)' }}
            aria-label={`Add ${item.name} to cart`}
          >
            <Plus className="w-5 h-5 stroke-[2.5] text-[#D4A13E]" />
          </button>
        ) : (
          <div className="flex items-center gap-1 bg-[#FAF4E6] p-1 rounded-2xl border border-[#D4A13E]/60">
            <button
              onClick={() => updateQuantity(activeCartKey, -1)}
              className="w-9 h-9 rounded-xl bg-white text-[#173A2C] shadow-2xs flex items-center justify-center active:scale-90 hover:bg-stone-50 transition-all cursor-pointer"
              aria-label="Decrease quantity"
            >
              <Minus className="w-4 h-4 stroke-[2.5]" />
            </button>
            <span className="w-7 text-center font-extrabold text-sm text-[#173A2C]">
              {quantity}
            </span>
            <button
              onClick={() => updateQuantity(activeCartKey, 1)}
              className="w-9 h-9 rounded-xl text-white shadow-2xs flex items-center justify-center active:scale-90 transition-all cursor-pointer"
              style={{ backgroundColor: 'var(--accent-color, #173A2C)' }}
              aria-label="Increase quantity"
            >
              <Plus className="w-4 h-4 stroke-[2.5] text-[#D4A13E]" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
