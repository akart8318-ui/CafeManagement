import React, { useState } from 'react';
import { useCafe } from '../context/CafeContext';
import { db } from '../lib/db';
import { PaymentMethod, PaymentStatus, Customer } from '../types/database';
import { CustomerForm, CustomerFormData } from './CustomerForm';
import { DietaryMark } from './MenuCard';
import { UpiPaymentModal, buildUpiPaymentUri, launchUpiPaymentApp } from './UpiPaymentModal';
import { GLOBE_DEFAULT_UPI_ID } from '../lib/mockData';
import {
  X,
  Plus,
  Minus,
  Trash2,
  Coffee,
  Sparkles,
  User,
  FileText,
  CheckCircle2,
  ShoppingBag,
  AlertCircle,
  Smartphone,
  Wallet,
  MessageSquare,
} from 'lucide-react';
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
  const [paymentChoice, setPaymentChoice] = useState<'pay_now_upi' | 'pay_at_counter'>('pay_now_upi');
  const [isEditingCustomer, setIsEditingCustomer] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isUpiModalOpen, setIsUpiModalOpen] = useState(false);
  const [activeOrderCustomer, setActiveOrderCustomer] = useState<Customer | null>(null);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const earnsStamp = cart.length > 0;

  const finalizeOrder = async (
    customerId: string,
    paymentStatus: PaymentStatus,
    paymentMethod: PaymentMethod,
    paymentRef?: string
  ) => {
    if (!cafe) return;
    setIsSubmitting(true);
    setError(null);
    try {
      const newOrder = await db.createOrder({
        cafe_id: cafe.id,
        customer_id: customerId,
        table_number: tableNumber,
        items: cart,
        amount: cartTotal,
        payment_status: paymentStatus,
        payment_method: paymentMethod,
        payment_ref: paymentRef || null,
        notes: orderNotes.trim() || null,
      });

      setIsUpiModalOpen(false);
      clearCart();
      onClose();

      navigate(`/card?cafe=${cafe.id}&orderId=${newOrder.id}${paymentStatus === 'paid' ? '&paid=1' : ''}`);
    } catch (err: any) {
      console.error('Order submission failed:', err);
      setIsUpiModalOpen(false);
      setError(err?.message || 'Failed to place order. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleOrderSubmission = async (customerData?: CustomerFormData) => {
    if (!cafe) return;
    setError(null);
    setIsSubmitting(true);

    try {
      let customer = deviceCustomer;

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
        setIsEditingCustomer(false);
      }

      if (!customer) {
        setIsEditingCustomer(true);
        setIsSubmitting(false);
        return;
      }

      if (paymentChoice === 'pay_now_upi') {
        setActiveOrderCustomer(customer);
        setIsSubmitting(false);
        const uri = buildUpiPaymentUri({
          upiId: cafe.upi_id || GLOBE_DEFAULT_UPI_ID,
          cafeName: cafe.name,
          amount: cartTotal,
          tableNumber,
        });
        launchUpiPaymentApp(uri);
        setIsUpiModalOpen(true);
        return;
      }

      await finalizeOrder(customer.id, 'pending', 'counter');
    } catch (err: any) {
      console.error('Order submission failed:', err);
      setError(err?.message || 'Failed to place order. Please try again.');
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/65 backdrop-blur-xs p-0 sm:p-4 animate-in fade-in duration-200">
      <div
        className="w-full max-w-md bg-[#FAF4E6] rounded-t-3xl sm:rounded-3xl max-h-[92vh] flex flex-col shadow-float overflow-hidden transition-all border-t-4 border-[#D4A13E]"
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-[#D4A13E]/30 flex items-center justify-between bg-[#173A2C] text-[#FAF4E6]">
          <div>
            <h2 className="text-lg font-serif font-bold text-[#FAF4E6] leading-tight">Your Order</h2>
            <p className="text-xs text-[#D4A13E] font-semibold">
              Table {tableNumber} • {cart.length} item{cart.length !== 1 ? 's' : ''}
            </p>
          </div>
          <button
            onClick={onClose}
            className="w-9 h-9 rounded-full bg-[#0F281E] text-[#FAF4E6] hover:bg-[#D4A13E] hover:text-[#0F281E] flex items-center justify-center transition-colors cursor-pointer"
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
                className="w-16 h-16 rounded-3xl flex items-center justify-center text-[#D4A13E] mx-auto shadow-soft"
                style={{ backgroundColor: 'var(--accent-color, #173A2C)' }}
              >
                <ShoppingBag className="w-8 h-8" />
              </div>
              <div>
                <h3 className="text-base font-bold text-[#173A2C]">Your cart is empty</h3>
                <p className="text-xs text-stone-600 max-w-xs mx-auto mt-1 leading-relaxed">
                  Explore Globe Bakers & Cafe menu and tap + to add snacks, noodles, momos & cold coffees.
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="px-5 py-3 rounded-2xl text-[#FAF4E6] font-bold text-xs shadow-soft transition-all active:scale-95 cursor-pointer"
                style={{ backgroundColor: 'var(--accent-color, #173A2C)' }}
              >
                Explore Menu
              </button>
            </div>
          ) : (
            <>
              {/* Cart items list */}
              <div className="space-y-2.5">
                {cart.map(item => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between gap-3 p-3 bg-white rounded-2xl border border-[#D4A13E]/30 shadow-2xs"
                  >
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-1.5">
                        <DietaryMark dietary={item.dietary} />
                        <span className="font-bold text-[#173A2C] text-sm truncate">{item.name}</span>
                        {item.earns_stamp && (
                          <Coffee className="w-3.5 h-3.5 text-[#C48F2D] shrink-0" />
                        )}
                      </div>
                      <p className="text-xs font-bold text-stone-700 mt-0.5 pl-5">
                        {cafe?.currency || '₹'}
                        {(item.price * item.quantity).toFixed(0)}
                      </p>
                    </div>

                    {/* Stepper with Large Tap Targets */}
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        onClick={() => updateQuantity(item.id, -1)}
                        className="w-8 h-8 rounded-xl bg-[#FAF4E6] border border-[#D4A13E]/40 text-[#173A2C] flex items-center justify-center active:scale-90 transition-transform cursor-pointer"
                        aria-label="Decrease quantity"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="w-6 text-center font-bold text-sm text-[#173A2C]">
                        {item.quantity}
                      </span>
                      <button
                        onClick={() => updateQuantity(item.id, 1)}
                        className="w-8 h-8 rounded-xl text-[#D4A13E] flex items-center justify-center active:scale-90 transition-transform cursor-pointer"
                        style={{ backgroundColor: 'var(--accent-color, #173A2C)' }}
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
                <div className="p-3.5 rounded-2xl border border-[#D4A13E]/60 bg-white flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-[#173A2C] text-[#D4A13E] flex items-center justify-center shrink-0">
                    <Coffee className="w-5 h-5" />
                  </div>
                  <div className="text-xs">
                    <span className="font-bold text-[#173A2C] block">
                      Earns 1 Globe Loyalty Stamp!
                    </span>
                    <span className="text-stone-600 block mt-0.5">
                      Collect {cafe?.stamp_target || 5} stamps to get 1 Free Tea!
                    </span>
                  </div>
                </div>
              )}

              {/* Notes for Kitchen / Barista */}
              <div>
                <label className="text-xs font-bold text-[#173A2C] uppercase tracking-wider mb-1.5 flex items-center gap-1.5">
                  <FileText className="w-3.5 h-3.5 text-[#C48F2D]" />
                  Special Instructions / Notes
                </label>
                <input
                  type="text"
                  value={orderNotes}
                  onChange={e => setOrderNotes(e.target.value)}
                  placeholder="e.g. Less spicy, extra cheese, less sugar..."
                  className="w-full px-4 py-3 bg-white border border-[#D4A13E]/40 rounded-xl text-[#173A2C] text-sm placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-[#D4A13E]"
                />
              </div>

              {/* Payment Method Choice */}
              <div className="space-y-2">
                <label className="text-xs font-bold text-[#173A2C] uppercase tracking-wider flex items-center gap-1.5">
                  <Wallet className="w-3.5 h-3.5 text-[#C48F2D]" />
                  Payment Method
                </label>
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => setPaymentChoice('pay_now_upi')}
                    className={`p-3 rounded-2xl border text-left transition-all cursor-pointer ${
                      paymentChoice === 'pay_now_upi'
                        ? 'bg-[#173A2C] text-[#FAF4E6] border-[#173A2C] shadow-soft'
                        : 'bg-white text-[#173A2C] border-[#D4A13E]/40 hover:border-[#D4A13E]'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <Smartphone
                        className={`w-4 h-4 ${
                          paymentChoice === 'pay_now_upi' ? 'text-[#D4A13E]' : 'text-[#173A2C]'
                        }`}
                      />
                      {paymentChoice === 'pay_now_upi' && (
                        <CheckCircle2 className="w-4 h-4 text-[#D4A13E]" />
                      )}
                    </div>
                    <span className="font-bold text-xs block">Pay UPI / Instant</span>
                    <span
                      className={`text-[10px] block mt-0.5 ${
                        paymentChoice === 'pay_now_upi' ? 'text-[#FAF4E6]/75' : 'text-stone-500'
                      }`}
                    >
                      Scan QR / GPay / PhonePe
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setPaymentChoice('pay_at_counter')}
                    className={`p-3 rounded-2xl border text-left transition-all cursor-pointer ${
                      paymentChoice === 'pay_at_counter'
                        ? 'bg-[#173A2C] text-[#FAF4E6] border-[#173A2C] shadow-soft'
                        : 'bg-white text-[#173A2C] border-[#D4A13E]/40 hover:border-[#D4A13E]'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <Wallet
                        className={`w-4 h-4 ${
                          paymentChoice === 'pay_at_counter' ? 'text-[#D4A13E]' : 'text-[#173A2C]'
                        }`}
                      />
                      {paymentChoice === 'pay_at_counter' && (
                        <CheckCircle2 className="w-4 h-4 text-[#D4A13E]" />
                      )}
                    </div>
                    <span className="font-bold text-xs block">Pay at Counter</span>
                    <span
                      className={`text-[10px] block mt-0.5 ${
                        paymentChoice === 'pay_at_counter' ? 'text-[#FAF4E6]/75' : 'text-stone-500'
                      }`}
                    >
                      Cash or UPI on table
                    </span>
                  </button>
                </div>
              </div>

              {/* Customer Identification Section */}
              <div className="pt-2 border-t border-[#D4A13E]/30">
                {deviceCustomer && !isEditingCustomer ? (
                  <div className="p-4 bg-white rounded-2xl border border-[#D4A13E]/40">
                    <div className="flex items-start justify-between">
                      <div className="flex items-center gap-2.5">
                        <div className="w-9 h-9 rounded-full bg-[#173A2C] text-[#D4A13E] flex items-center justify-center font-bold text-sm">
                          <User className="w-4 h-4" />
                        </div>
                        <div>
                          <p className="text-xs text-stone-500 font-medium">Ordering as</p>
                          <p className="text-sm font-bold text-[#173A2C]">{deviceCustomer.name}</p>
                          <p className="text-xs text-stone-600 font-mono">
                            {formatPhoneDisplay(deviceCustomer.whatsapp_number)}
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => setIsEditingCustomer(true)}
                        className="text-xs font-bold underline hover:opacity-80 cursor-pointer text-[#173A2C]"
                      >
                        Change
                      </button>
                    </div>

                    <div className="mt-3 pt-2.5 border-t border-stone-100 flex items-center gap-1.5 text-[11px] text-emerald-700 font-semibold">
                      <MessageSquare className="w-3.5 h-3.5" />
                      <span>
                        {deviceCustomer.marketing_consent
                          ? 'Automated WhatsApp order & stamp updates active'
                          : 'Order confirmation logged for table delivery'}
                      </span>
                    </div>
                  </div>
                ) : (
                  <div className="bg-white rounded-2xl p-4 border border-[#D4A13E]/40">
                    <div className="mb-3">
                      <h3 className="text-sm font-bold text-[#173A2C]">
                        {deviceCustomer ? 'Update Your Details' : 'First Visit: Who is ordering?'}
                      </h3>
                      <p className="text-xs text-stone-500">
                        Enter your name and WhatsApp number for digital stamps & automated order alerts.
                      </p>
                    </div>
                    <CustomerForm
                      initialData={deviceCustomer || undefined}
                      submitButtonText={
                        paymentChoice === 'pay_now_upi'
                          ? `Confirm UPI Payment • ${cafe?.currency || '₹'}${cartTotal.toFixed(0)}`
                          : `Place Order • ${cafe?.currency || '₹'}${cartTotal.toFixed(0)}`
                      }
                      isSubmitting={isSubmitting}
                      onSubmit={handleOrderSubmission}
                    />
                  </div>
                )}
              </div>
            </>
          )}
        </div>

        {/* Footer Submit Button */}
        {cart.length > 0 && deviceCustomer && !isEditingCustomer && (
          <div className="p-4 border-t border-[#D4A13E]/40 bg-white flex flex-col gap-2">
            <button
              onClick={() => handleOrderSubmission()}
              disabled={isSubmitting}
              className="w-full py-4 px-6 rounded-2xl text-[#FAF4E6] font-bold text-base shadow-soft hover:shadow-float active:scale-[0.98] transition-all flex items-center justify-center gap-2 cursor-pointer border border-[#D4A13E]/60"
              style={{ backgroundColor: 'var(--accent-color, #173A2C)' }}
            >
              {isSubmitting ? (
                <div className="w-5 h-5 border-2 border-[#D4A13E] border-t-transparent rounded-full animate-spin" />
              ) : (
                <>
                  <Sparkles className="w-5 h-5 text-[#D4A13E]" />
                  <span>
                    {paymentChoice === 'pay_now_upi'
                      ? `Confirm UPI Payment • ${cafe?.currency || '₹'}${cartTotal.toFixed(0)}`
                      : `Place Order • ${cafe?.currency || '₹'}${cartTotal.toFixed(0)}`}
                  </span>
                </>
              )}
            </button>
            <p className="text-[11px] text-center text-stone-500">
              {paymentChoice === 'pay_now_upi'
                ? `Redirects to UPI Payment Apps (${cafe?.upi_id || GLOBE_DEFAULT_UPI_ID}). Order confirms only after payment.`
                : 'Sent directly to Globe Bakers kitchen. Pay at table or counter.'}
            </p>
          </div>
        )}
      </div>

      <UpiPaymentModal
        isOpen={isUpiModalOpen}
        amount={cartTotal}
        currency={cafe?.currency || '₹'}
        cafeName={cafe?.name || 'Globe Bakers & Cafe, BKT'}
        upiId={cafe?.upi_id || GLOBE_DEFAULT_UPI_ID}
        tableNumber={tableNumber}
        autoLaunched
        isSubmitting={isSubmitting}
        onClose={() => setIsUpiModalOpen(false)}
        onConfirmPaid={async paymentRef => {
          const targetCust = activeOrderCustomer || deviceCustomer;
          if (!targetCust) return;
          await finalizeOrder(targetCust.id, 'paid', 'upi', paymentRef);
        }}
      />
    </div>
  );
};
