import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { Cafe, Customer, MenuItem, OrderCartItem } from '../types/database';
import { db } from '../lib/db';
import { applyAccentColour } from '../lib/theme';
import { DEMO_CAFE_ID } from '../lib/mockData';

interface CafeContextType {
  cafe: Cafe | null;
  loading: boolean;
  tableNumber: string;
  setTableNumber: (table: string) => void;
  cart: OrderCartItem[];
  addToCart: (item: MenuItem, notes?: string) => void;
  removeFromCart: (itemId: string) => void;
  updateQuantity: (itemId: string, delta: number) => void;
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

  // Load active cafe and customer from device storage
  const loadCafeData = async () => {
    try {
      // Check query param for cafe ID if in browser
      const params = new URLSearchParams(window.location.search);
      const urlCafeId = params.get('cafe') || DEMO_CAFE_ID;
      const urlTable = params.get('table');
      if (urlTable) {
        setTableNumber(urlTable);
      }

      const cafeData = await db.getCafe(urlCafeId);
      setCafe(cafeData);

      // Apply dynamic accent color
      if (cafeData.accent_colour) {
        applyAccentColour(cafeData.accent_colour);
      }

      // Check device memory for customer
      const storedCust = localStorage.getItem(`cafeloop_customer_${cafeData.id}`);
      if (storedCust) {
        try {
          const parsed = JSON.parse(storedCust);
          // verify customer still exists / fetch latest stats
          const fresh = await db.getCustomerById(parsed.id);
          setDeviceCustomerState(fresh || parsed);
        } catch (e) {
          console.warn('Failed parsing stored customer', e);
        }
      }
    } catch (err) {
      console.error('Failed to load cafe data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCafeData();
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

  // Cart operations
  const addToCart = (item: MenuItem, notes?: string) => {
    setCart(prev => {
      const existing = prev.find(i => i.id === item.id);
      if (existing) {
        return prev.map(i =>
          i.id === item.id ? { ...i, quantity: i.quantity + 1, notes: notes || i.notes } : i
        );
      }
      return [
        ...prev,
        {
          id: item.id,
          name: item.name,
          price: item.price,
          quantity: 1,
          earns_stamp: item.earns_stamp,
          notes: notes || '',
        },
      ];
    });
  };

  const updateQuantity = (itemId: string, delta: number) => {
    setCart(prev => {
      return prev
        .map(i => {
          if (i.id === itemId) {
            const newQty = i.quantity + delta;
            return newQty > 0 ? { ...i, quantity: newQty } : null;
          }
          return i;
        })
        .filter((i): i is OrderCartItem => i !== null);
    });
  };

  const removeFromCart = (itemId: string) => {
    setCart(prev => prev.filter(i => i.id !== itemId));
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
