import React, { useState } from 'react';
import { useCafe } from '../context/CafeContext';
import { db } from '../lib/db';
import { CustomerForm, CustomerFormData } from './CustomerForm';
import { X, Plus, Minus, Trash2, Coffee, Sparkles, User, FileText, CheckCircle2, ShoppingBag, AlertCircle } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { formatPhoneDisplay } from '../lib/phone';

interface CartModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const CartModal: React.FC<CartModalProps> = ({ isOpen, onClose }) => {
  const {
    cafe,
    tableNumber,
    cart,
    cartTotal,
    updateQuantity,
    removeFromCart,
    clearCart,
    deviceCustomer,
    saveDeviceCustomer,
  } = useCafe();

  const navigate = useNavigate();
  const [orderNotes, setOrderNotes] = useState('');
  const [isEditingCustomer, setIsEditingCustomer] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const earnsStamp = cart.some(i => i.earns_stamp);

  const handleOrderSubmission = async (customerData?: CustomerFormData) => {
    if (!cafe) return;
    setError(null);
    setIsSubmitting(true);

    try {
      let customer = deviceCustomer;

      // If first visit or editing customer info, upsert customer first
      if (customerData || (!customer && isEditingCustomer)) {
        if (!customerData) {
          setError('Please complete your customer details');
          setIsSubmitting(false);
          return;
        }

        customer = await db.findOrCreateCustomer(cafe.id, {
          name: customerData.name,
          whatsapp_number: customerData.whatsapp_number,
          marketing_consent: customerData.marketing_consent,
          birthday_day: customerData.birthday_day,
          birthday_month: customerData.birthday_month,
        });

        saveDeviceCustomer(customer);
      }

      if (!customer) {
        setIsEditingCustomer(true);
        setIsSubmitting(false);
        return;
      }

      // Create order with status 'new'
      const newOrder = await db.createOrder({
        cafe_id: cafe.id,
        customer_id: customer.id,
        table_number: tableNumber,
        items: cart,
        amount: cartTotal,
        notes: orderNotes.trim() || null,
      });

      clearCart();
      onClose();

      // Navigate to Screen 2: /card
      navigate(`/card?cafe=${cafe.id}&orderId=${newOrder.id}`);
    } catch (err: any) {
      console.error('Order submission failed:', err);
      setError(err?.message || 'Failed to place order. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-xs p-0 sm:p-4 animate-in fade-in duration-200">
      <div 
        className="w-full max-w-md bg-white rounded-t-3xl sm:rounded-3xl max-h-[92vh] flex flex-col shadow-float overflow-hidden transition-all"
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-stone-100 flex items-center justify-between bg-stone-50/70">
          <div>
            <h2 className="text-lg font-bold text-stone-900 leading-tight">Your Cart</h2>
            <p className="text-xs text-stone-500 font-medium">Table {tableNumber} • {cart.length} item{cart.length !== 1 ? 's' : ''}</p>
          </div>
          <button
            onClick={onClose}
            className="w-9 h-9 rounded-full bg-stone-200/80 text-stone-600 hover:bg-stone-300 flex items-center justify-center transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-5">
          {error && (
            <div className="p-3.5 bg-red-50 border border-red-200 rounded-xl text-red-700 text-xs font-semibold flex items-start gap-2 animate-in fade-in duration-200">
              <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
              <div className="flex-1">
                <span className="block font-bold">Could not place order</span>
                <span className="font-normal text-[11px]">{error}</span>
              </div>
            </div>
          )}

          {cart.length === 0 ? (
            <div className="py-12 px-4 text-center space-y-4">
              <div
                className="w-16 h-16 rounded-3xl flex items-center justify-center text-white mx-auto shadow-soft"
                style={{ backgroundColor: 'var(--accent-color, #E06D53)' }}
              >
                <ShoppingBag className="w-8 h-8" />
              </div>
              <div>
                <h3 className="text-base font-bold text-stone-900">Your cart is empty</h3>
                <p className="text-xs text-stone-500 max-w-xs mx-auto mt-1 leading-relaxed">
                  Browse our menu and tap + to add your favourite coffees, pastries, and treats.
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="px-5 py-3 rounded-2xl text-white font-bold text-xs shadow-soft transition-all active:scale-95 cursor-pointer"
                style={{ backgroundColor: 'var(--accent-color, #E06D53)' }}
              >
                Explore Menu
              </button>
            </div>
          ) : (
            <>
              {/* Cart items list */}
              <div className="space-y-3">
                {cart.map(item => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between gap-3 p-3 bg-stone-50 rounded-2xl border border-stone-200/60"
                  >
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="font-bold text-stone-900 text-sm truncate">{item.name}</span>
                        {item.earns_stamp && (
                          <Coffee className="w-3.5 h-3.5 text-accent shrink-0" />
                        )}
                      </div>
                      <p className="text-xs font-bold text-stone-700 mt-0.5">
                        {cafe?.currency || '₹'}
                        {(item.price * item.quantity).toFixed(2)}
                      </p>
                    </div>

                    {/* Stepper with Large Tap Targets */}
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        onClick={() => updateQuantity(item.id, -1)}
                        className="w-8 h-8 rounded-xl bg-white border border-stone-200 text-stone-700 flex items-center justify-center active:scale-90 transition-transform cursor-pointer"
                        aria-label="Decrease quantity"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="w-6 text-center font-bold text-sm text-stone-900">
                        {item.quantity}
                      </span>
                      <button
                        onClick={() => updateQuantity(item.id, 1)}
                        className="w-8 h-8 rounded-xl text-white flex items-center justify-center active:scale-90 transition-transform cursor-pointer"
                        style={{ backgroundColor: 'var(--accent-color, #E06D53)' }}
                        aria-label="Increase quantity"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => removeFromCart(item.id)}
                        className="w-8 h-8 rounded-xl text-stone-400 hover:text-red-600 flex items-center justify-center transition-colors ml-1 cursor-pointer"
                        title="Remove item"
                        aria-label="Remove item"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              {/* Stamp Earning Banner */}
              {earnsStamp && (
                <div
                  className="p-3.5 rounded-2xl border flex items-center gap-3"
                  style={{
                    backgroundColor: 'var(--accent-light, #FDF2E9)',
                    borderColor: 'var(--accent-subtle, #FBE5DE)',
                  }}
                >
                  <div
                    className="w-9 h-9 rounded-xl flex items-center justify-center text-white shrink-0 shadow-2xs"
                    style={{ backgroundColor: 'var(--accent-color, #E06D53)' }}
                  >
                    <Coffee className="w-5 h-5" />
                  </div>
                  <div className="text-xs">
                    <span className="font-bold text-stone-900 block">
                      Earns a loyalty coffee stamp!
                    </span>
                    <span className="text-stone-600 block mt-0.5">
                      Collecting {cafe?.stamp_target || 5} stamps earns 1 free drink.
                    </span>
                  </div>
                </div>
              )}

              {/* Notes for Kitchen / Barista */}
              <div>
                <label className="text-xs font-bold text-stone-700 uppercase tracking-wider mb-1.5 flex items-center gap-1.5">
                  <FileText className="w-3.5 h-3.5 text-stone-500" />
                  Special Instructions / Notes
                </label>
                <input
                  type="text"
                  value={orderNotes}
                  onChange={e => setOrderNotes(e.target.value)}
                  placeholder="e.g. Extra hot, oat milk, sugar on the side..."
                  className="w-full px-4 py-3 bg-stone-50 border border-stone-300 rounded-xl text-stone-900 text-sm placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:bg-white"
                />
              </div>

              {/* Customer Identification Section */}
              <div className="pt-2 border-t border-stone-200">
                {deviceCustomer && !isEditingCustomer ? (
                  <div className="p-4 bg-stone-50 rounded-2xl border border-stone-200">
                    <div className="flex items-start justify-between">
                      <div className="flex items-center gap-2.5">
                        <div className="w-9 h-9 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center font-bold text-sm">
                          <User className="w-4 h-4" />
                        </div>
                        <div>
                          <p className="text-xs text-stone-500 font-medium">Ordering as</p>
                          <p className="text-sm font-bold text-stone-900">{deviceCustomer.name}</p>
                          <p className="text-xs text-stone-600 font-mono">
                            {formatPhoneDisplay(deviceCustomer.whatsapp_number)}
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => setIsEditingCustomer(true)}
                        className="text-xs font-bold underline hover:opacity-80 cursor-pointer"
                        style={{ color: 'var(--accent-color, #E06D53)' }}
                      >
                        Change
                      </button>
                    </div>

                    {deviceCustomer.marketing_consent && (
                      <div className="mt-3 pt-2.5 border-t border-stone-200/80 flex items-center gap-1.5 text-[11px] text-emerald-700 font-medium">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>WhatsApp perks & VIP offers active</span>
                      </div>
                    )}
                  </div>
                ) : (
                  <div>
                    <div className="mb-3">
                      <h3 className="text-sm font-bold text-stone-900">
                        {deviceCustomer ? 'Update Your Details' : 'First Visit: Who is ordering?'}
                      </h3>
                      <p className="text-xs text-stone-500">
                        Enter your name and WhatsApp number to collect digital stamps & receive table order updates.
                      </p>
                    </div>
                    <CustomerForm
                      initialData={deviceCustomer || undefined}
                      submitButtonText={`Place Order • ${cafe?.currency || '₹'}${cartTotal.toFixed(2)}`}
                      isSubmitting={isSubmitting}
                      onSubmit={handleOrderSubmission}
                    />
                  </div>
                )}
              </div>
            </>
          )}
        </div>

        {/* Footer Submit Button (if customer already known and cart not empty) */}
        {cart.length > 0 && deviceCustomer && !isEditingCustomer && (
          <div className="p-4 border-t border-stone-200 bg-stone-50/90 flex flex-col gap-2">
            <button
              onClick={() => handleOrderSubmission()}
              disabled={isSubmitting}
              className="w-full py-4 px-6 rounded-2xl text-white font-bold text-base shadow-soft hover:shadow-float active:scale-[0.98] transition-all flex items-center justify-center gap-2 cursor-pointer"
              style={{ backgroundColor: 'var(--accent-color, #E06D53)' }}
            >
              {isSubmitting ? (
                <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
              ) : (
                <>
                  <Sparkles className="w-5 h-5" />
                  <span>Place Order • {cafe?.currency || '₹'}{cartTotal.toFixed(2)}</span>
                </>
              )}
            </button>
            <p className="text-[11px] text-center text-stone-500">
              Orders are sent directly to the barista as status <span className="font-semibold text-stone-700">"new"</span>.
            </p>
          </div>
        )}
      </div>
    </div>
  );
};
