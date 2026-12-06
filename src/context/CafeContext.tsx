import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { Cafe, Customer, MenuItem, OrderCartItem } from '../types/database';
import { db } from '../lib/db';
import { applyAccentColour } from '../lib/theme';
import { DEMO_CAFE_ID } from '../lib/mockData';

export interface AddToCartOptions {
  notes?: string;
  variant?: 'half' | 'full' | null;
}

interface CafeContextType {
  cafe: Cafe | null;
  loading: boolean;
  tableNumber: string;
  setTableNumber: (table: string) => void;
  cart: OrderCartItem[];
  addToCart: (item: MenuItem, notesOrOptions?: string | AddToCartOptions) => void;
  removeFromCart: (cartItemId: string) => void;
  updateQuantity: (cartItemId: string, delta: number) => void;
  clearCart: () => void;
  cartTotal: number;
  cartCount: number;
  deviceCustomer: Customer | null;
  saveDeviceCustomer: (customer: Customer) => void;
  clearDeviceCustomer: () => void;
  refreshCafe: () => Promise<void>;
  isSupabase: boolean;
}

const CafeContext = createContext<CafeContextType | undefined>(undefined);

export const CafeProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [cafe, setCafe] = useState<Cafe | null>(null);
  const [loading, setLoading] = useState(true);
  const [tableNumber, setTableNumber] = useState<string>('1');
  const [cart, setCart] = useState<OrderCartItem[]>([]);
  const [deviceCustomer, setDeviceCustomerState] = useState<Customer | null>(null);

  const loadCafeData = async () => {
    try {
      const params = new URLSearchParams(window.location.search);
      const urlCafeId = params.get('cafe') || DEMO_CAFE_ID;
      const urlTable = params.get('table');
      if (urlTable) {
        setTableNumber(urlTable);
      }

      const cafeData = await db.getCafe(urlCafeId);
      setCafe(cafeData);

      if (cafeData.accent_colour) {
        applyAccentColour(cafeData.accent_colour, cafeData.gold_colour || '#D4A13E');
      }

      const storedCust = localStorage.getItem(`cafeloop_customer_${cafeData.id}`);
      if (storedCust) {
        try {
          const parsed = JSON.parse(storedCust);
          const fresh = await db.getCustomerById(parsed.id);
          setDeviceCustomerState(fresh || parsed);
        } catch (e) {
          console.warn('Failed parsing stored customer', e);
        }
      }

      // Run automated WhatsApp scheduler sweep if due
      db.runAutoSchedulerIfDue(cafeData.id).catch(() => {});
    } catch (err) {
      console.error('Failed to load cafe data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCafeData();

    const handleStoreUpdate = () => {
      db.getCafe(cafe?.id || DEMO_CAFE_ID).then(fresh => {
        setCafe(fresh);
        if (fresh.accent_colour) {
          applyAccentColour(fresh.accent_colour, fresh.gold_colour || '#D4A13E');
        }
      });
    };

    window.addEventListener('cafeloop_store_update', handleStoreUpdate);
    const interval = setInterval(() => {
      if (cafe?.id) {
        db.runAutoSchedulerIfDue(cafe.id).catch(() => {});
      }
    }, 15 * 60 * 1000);

    return () => {
      window.removeEventListener('cafeloop_store_update', handleStoreUpdate);
      clearInterval(interval);
    };
  }, []);

  const saveDeviceCustomer = (customer: Customer) => {
    setDeviceCustomerState(customer);
    if (cafe) {
      localStorage.setItem(`cafeloop_customer_${cafe.id}`, JSON.stringify(customer));
    }
  };

  const clearDeviceCustomer = () => {
    setDeviceCustomerState(null);
    if (cafe) {
      localStorage.removeItem(`cafeloop_customer_${cafe.id}`);
    }
  };

  // Cart operations supporting Half/Full variants cleanly
  const addToCart = (item: MenuItem, notesOrOptions?: string | AddToCartOptions) => {
    const opts: AddToCartOptions =
      typeof notesOrOptions === 'string' ? { notes: notesOrOptions } : notesOrOptions || {};

    const hasHalf = typeof item.half_price === 'number' && item.half_price > 0;
    const chosenVariant = hasHalf ? opts.variant || 'full' : null;
    const cartKey = chosenVariant ? `${item.id}__${chosenVariant}` : item.id;
    const unitPrice = chosenVariant === 'half' && item.half_price ? item.half_price : item.price;
    const displayName = chosenVariant
      ? `${item.name} (${chosenVariant === 'half' ? 'Half' : 'Full'})`
      : item.name;

    setCart(prev => {
      const existing = prev.find(i => i.id === cartKey);
      if (existing) {
        return prev.map(i =>
          i.id === cartKey ? { ...i, quantity: i.quantity + 1, notes: opts.notes || i.notes } : i
        );
      }
      return [
        ...prev,
        {
          id: cartKey,
          menu_item_id: item.id,
          name: displayName,
          price: unitPrice,
          quantity: 1,
          earns_stamp: item.earns_stamp,
          variant: chosenVariant,
          dietary: item.dietary || 'veg',
          notes: opts.notes || '',
        },
      ];
    });
  };

  const updateQuantity = (cartItemId: string, delta: number) => {
    setCart(prev => {
      return prev
        .map(i => {
          if (i.id === cartItemId) {
            const newQty = i.quantity + delta;
            return newQty > 0 ? { ...i, quantity: newQty } : null;
          }
          return i;
        })
        .filter((i): i is OrderCartItem => i !== null);
    });
  };

  const removeFromCart = (cartItemId: string) => {
    setCart(prev => prev.filter(i => i.id !== cartItemId));
  };

  const clearCart = () => setCart([]);

  const cartTotal = Number(
    cart.reduce((sum, item) => sum + item.price * item.quantity, 0).toFixed(2)
  );

  const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0);

  return (
    <CafeContext.Provider
      value={{
        cafe,
        loading,
        tableNumber,
        setTableNumber,
        cart,
        addToCart,
        removeFromCart,
        updateQuantity,
        clearCart,
        cartTotal,
        cartCount,
        deviceCustomer,
        saveDeviceCustomer,
        clearDeviceCustomer,
        refreshCafe: loadCafeData,
        isSupabase: db.isUsingSupabase(),
      }}
    >
      {children}
    </CafeContext.Provider>
  );
};

export const useCafe = () => {
  const context = useContext(CafeContext);
  if (!context) {
    throw new Error('useCafe must be used within a CafeProvider');
  }
  return context;
};
