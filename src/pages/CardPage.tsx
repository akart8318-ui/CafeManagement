import React, { useState, useEffect } from 'react';
import { useSearchParams, useNavigate, Link } from 'react-router-dom';
import { useCafe } from '../context/CafeContext';
import { db } from '../lib/db';
import { Order, Stamp, Reward } from '../types/database';
import { Header } from '../components/Header';
import { StampCard } from '../components/StampCard';
import { CustomerForm, CustomerFormData } from '../components/CustomerForm';
import { UpiPaymentModal, buildUpiPaymentUri, launchUpiPaymentApp } from '../components/UpiPaymentModal';
import {
  GLOBE_GOOGLE_REVIEW_URL,
  GLOBE_INSTAGRAM_URL,
  GLOBE_DEFAULT_UPI_ID,
} from '../lib/mockData';
import {
  Coffee,
  ArrowRight,
  Clock,
  CheckCircle2,
  Gift,
  ShoppingBag,
  ExternalLink,
  Star,
  Instagram,
  Smartphone,
  Heart,
} from 'lucide-react';
import confetti from 'canvas-confetti';

export const CardPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { cafe, deviceCustomer, saveDeviceCustomer, clearDeviceCustomer, tableNumber } = useCafe();

  const [order, setOrder] = useState<Order | null>(null);
  const [stamps, setStamps] = useState<Stamp[]>([]);
  const [activeRewards, setActiveRewards] = useState<Reward[]>([]);
  const [loading, setLoading] = useState(true);
  const [isPaying, setIsPaying] = useState(false);
  const [isUpiModalOpen, setIsUpiModalOpen] = useState(false);
  const [reviewClicked, setReviewClicked] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const orderId = searchParams.get('orderId');
  const paidParam = searchParams.get('paid');

  const loadData = async () => {
    if (!cafe) return;
    setLoading(true);

    try {
      if (orderId) {
        const orderData = await db.getOrderById(orderId);
        if (orderData) {
          setOrder(orderData);
          if (!deviceCustomer && orderData.customer_id) {
            const cust = await db.getCustomerById(orderData.customer_id);
            if (cust) saveDeviceCustomer(cust);
          }
        }
      }

      if (deviceCustomer) {
        const [customerStamps, rewards] = await Promise.all([
          db.getCustomerStampsSinceLastReward(cafe.id, deviceCustomer.id),
          db.getCustomerRewards(cafe.id, deviceCustomer.id),
        ]);
        setStamps(customerStamps);
        setActiveRewards(rewards.filter(r => r.status === 'active'));

        if (customerStamps.length >= (cafe.stamp_target || 5)) {
          confetti({
            particleCount: 80,
            spread: 70,
            origin: { y: 0.6 },
          });
        }
      }
    } catch (err) {
      console.error('Failed to load card data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [cafe, deviceCustomer?.id, orderId]);

  useEffect(() => {
    if (paidParam === '1' && !statusMessage) {
      confetti({ particleCount: 75, spread: 70, origin: { y: 0.6 } });
      setStatusMessage('✅ Payment confirmed! Your receipt has been sent to Globe Bakers Owner & Super Admin.');
    }
  }, [paidParam]);

  // Keep order synced live if owner marks payment paid or order completed
  useEffect(() => {
    if (!cafe || !orderId) return;
    const unsubscribe = db.subscribeToOrders(cafe.id, orders => {
      const matched = orders.find(o => o.id === orderId);
      if (matched) {
        setOrder(matched);
      }
    });
    return () => unsubscribe();
  }, [cafe?.id, orderId]);

  const handleCustomerRegister = async (data: CustomerFormData) => {
    if (!cafe) return;
    try {
      const customer = await db.findOrCreateCustomer(cafe.id, data);
      saveDeviceCustomer(customer);
    } catch (err) {
      console.error('Failed to register/lookup customer:', err);
    }
  };

  const handleCompletePayment = async (paymentRef?: string) => {
    if (!order || !cafe) return;
    setIsPaying(true);
    try {
      const updated = await db.markOrderPaid(order.id, 'upi', paymentRef);
      if (updated) {
        setOrder(updated);
        setIsUpiModalOpen(false);
        confetti({ particleCount: 75, spread: 70, origin: { y: 0.6 } });
        setStatusMessage(
          `✅ Payment of ${cafe.currency || '₹'}${updated.amount.toFixed(0)} confirmed${
            updated.payment_ref ? ` (Ref: ${updated.payment_ref})` : ''
          }! Sent to Owner & Super Admin.`
        );
        if (updated.customer_id) {
          await db.triggerAutomatedWhatsAppOrderEvent(
            cafe.id,
            updated.customer_id,
            'payment_receipt',
            updated
          );
        }
      }
    } catch (err) {
      console.error('Payment failed:', err);
    } finally {
      setIsPaying(false);
    }
  };

  const handleGoogleReviewClick = async () => {
    if (!cafe) return;
    setReviewClicked(true);
    try {
      await db.logReviewClick(cafe.id, deviceCustomer?.id);
      const url = cafe.google_review_link || GLOBE_GOOGLE_REVIEW_URL;
      window.open(url, '_blank', 'noopener,noreferrer');
    } catch (err) {
      console.error('Failed to log review click:', err);
    }
  };

  const isPaymentDone =
    order?.payment_status === 'paid' || order?.status === 'completed' || paidParam === '1';
  const instagramUrl = cafe?.instagram_url || GLOBE_INSTAGRAM_URL;

  return (
    <div className="min-h-screen bg-[#FAF4E6] pb-28">
      <Header showTableBadge={false} />

      <main className="max-w-md mx-auto px-4 pt-5 space-y-5">
        {loading ? (
          <div className="rounded-3xl bg-[#173A2C] p-6 space-y-6 border-2 border-[#D4A13E]/50 shadow-float animate-pulse">
            <div className="h-6 w-40 bg-[#0F281E] rounded-md" />
            <div className="bg-[#0F281E] rounded-2xl p-4 h-20" />
            <div className="h-4 w-52 bg-[#0F281E] rounded mx-auto" />
          </div>
        ) : !deviceCustomer ? (
          <div className="bg-white rounded-3xl p-6 border border-[#D4A13E]/40 shadow-soft space-y-4">
            <div className="text-center space-y-2">
              <div className="w-16 h-16 rounded-full bg-[#FAF4E6] p-1 ring-2 ring-[#D4A13E] mx-auto shadow-gold overflow-hidden">
                <img
                  src={cafe?.logo_url || '/globe-logo.png'}
                  alt="Globe Bakers & Cafe"
                  className="w-full h-full object-cover rounded-full"
                />
              </div>
              <h2 className="text-xl font-serif font-bold text-[#173A2C]">
                Globe Loyalty Stamp Card
              </h2>
              <p className="text-xs text-stone-600">
                Enter your WhatsApp number to view your stamps, active rewards, and order status.
              </p>
            </div>

            <CustomerForm
              onSubmit={handleCustomerRegister}
              submitButtonText="View My Stamp Card"
            />
          </div>
        ) : (
          <>
            {/* SCREEN 2 CORE: STAMP CARD COMPONENT */}
            {cafe && (
              <StampCard
                cafe={cafe}
                customer={deviceCustomer}
                stamps={stamps}
              />
            )}

            {/* Notification / Toast Message */}
            {statusMessage && (
              <div className="p-3.5 bg-emerald-50 border border-emerald-300 rounded-2xl text-emerald-900 text-xs font-semibold flex items-center gap-2 animate-in fade-in duration-200">
                <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
                <span>{statusMessage}</span>
              </div>
            )}

            {/* Active Unlocked Rewards Banner */}
            {activeRewards.length > 0 && (
              <div
                className="p-4 rounded-3xl border-2 border-[#D4A13E] bg-[#173A2C] text-[#FAF4E6] shadow-float flex items-center justify-between gap-3 cursor-pointer active:scale-98 transition-all"
                onClick={() => navigate(`/reward?code=${activeRewards[0].code}`)}
              >
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-2xl bg-[#D4A13E] text-[#0F281E] flex items-center justify-center shrink-0">
                    <Gift className="w-6 h-6" />
                  </div>
                  <div>
                    <span className="text-[10px] font-extrabold uppercase tracking-widest text-[#D4A13E]">
                      Reward Unlocked
                    </span>
                    <h3 className="font-extrabold text-base leading-tight">
                      Free Tea: {activeRewards[0].code}
                    </h3>
                    <p className="text-xs text-[#FAF4E6]/80 mt-0.5">
                      Tap to view celebration &amp; voucher
                    </p>
                  </div>
                </div>
                <ArrowRight className="w-5 h-5 stroke-[2.5] text-[#D4A13E]" />
              </div>
            )}

            {/* RECENT TABLE ORDER + PAYMENT STATUS */}
            {order && (
              <div className="bg-white rounded-3xl p-5 border border-[#D4A13E]/40 shadow-xs space-y-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="text-[11px] font-bold uppercase tracking-wider text-[#C48F2D]">
                      Recent Table Order
                    </span>
                    <h3 className="text-base font-extrabold text-[#173A2C] mt-0.5">
                      Table {order.table_number} • Order #{order.id.slice(-4).toUpperCase()}
                    </h3>
                    <p className="text-xs text-stone-500">
                      Placed at{' '}
                      {new Date(order.created_at).toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </p>
                  </div>

                  <div className="flex flex-col items-end gap-1">
                    <span
                      className={`px-3 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider flex items-center gap-1.5 ${
                        order.status === 'completed'
                          ? 'bg-emerald-100 text-emerald-800'
                          : order.status === 'preparing'
                          ? 'bg-amber-100 text-amber-900'
                          : 'bg-[#173A2C] text-[#D4A13E]'
                      }`}
                    >
                      {order.status === 'completed' ? (
                        <CheckCircle2 className="w-3.5 h-3.5" />
                      ) : (
                        <Clock className="w-3.5 h-3.5 animate-spin" />
                      )}
                      <span>{order.status}</span>
                    </span>

                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase ${
                        isPaymentDone
                          ? 'bg-emerald-700 text-white'
                          : 'bg-amber-100 text-amber-800 border border-amber-300'
                      }`}
                    >
                      {isPaymentDone ? '✓ Payment Done' : 'Payment Pending'}
                    </span>
                  </div>
                </div>

                {/* Items Summary */}
                <div className="bg-[#FAF4E6]/80 rounded-2xl p-3 divide-y divide-[#D4A13E]/20 text-xs">
                  {order.items.map((item, idx) => (
                    <div
                      key={idx}
                      className="py-1.5 flex justify-between items-center first:pt-0 last:pb-0"
                    >
                      <span className="text-[#173A2C] font-semibold">
                        {item.quantity}x {item.name}
                      </span>
                      <span className="text-[#173A2C] font-bold">
                        {cafe?.currency || '₹'}
                        {(item.price * item.quantity).toFixed(0)}
                      </span>
                    </div>
                  ))}
                  <div className="pt-2 flex justify-between items-center font-extrabold text-sm text-[#173A2C]">
                    <span>Total Amount</span>
                    <span>
                      {cafe?.currency || '₹'}
                      {order.amount.toFixed(0)}
                    </span>
                  </div>
                  {order.notes && (
                    <div className="pt-2 text-stone-600 italic">Note: "{order.notes}"</div>
                  )}
                </div>

                {/* Payment Confirmation Receipt or Pay Now CTA */}
                {isPaymentDone ? (
                  <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-300 text-emerald-950 space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-extrabold flex items-center gap-1.5 text-emerald-800">
                        <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
                        <span>
                          Payment Confirmed ({cafe?.currency || '₹'}
                          {order.amount.toFixed(0)})
                        </span>
                      </span>
                      <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-emerald-200/70 text-emerald-900">
                        {order.payment_method === 'upi' ? 'UPI Online' : 'Counter'}
                      </span>
                    </div>
                    <p className="text-[11px] text-emerald-800">
                      {order.payment_method === 'upi'
                        ? `Paid to ${cafe?.upi_id || GLOBE_DEFAULT_UPI_ID}`
                        : 'Confirmed by cafe desk'}
                      {order.payment_ref ? ` • Ref: ${order.payment_ref}` : ''}
                      {order.paid_at
                        ? ` • ${new Date(order.paid_at).toLocaleTimeString([], {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}`
                        : ''}
                    </p>
                  </div>
                ) : (
                  <button
                    onClick={() => {
                      if (cafe) {
                        const uri = buildUpiPaymentUri({
                          upiId: cafe.upi_id || GLOBE_DEFAULT_UPI_ID,
                          cafeName: cafe.name,
                          amount: order.amount,
                          tableNumber: order.table_number,
                          orderRef: order.id.slice(-4).toUpperCase(),
                        });
                        launchUpiPaymentApp(uri);
                      }
                      setIsUpiModalOpen(true);
                    }}
                    disabled={isPaying}
                    className="w-full py-3.5 px-4 rounded-2xl bg-[#173A2C] text-[#FAF4E6] border border-[#D4A13E] font-extrabold text-xs flex items-center justify-center gap-2 shadow-soft active:scale-98 transition-all cursor-pointer"
                  >
                    <Smartphone className="w-4 h-4 text-[#D4A13E]" />
                    <span>
                      Confirm UPI Payment ({cafe?.currency || '₹'}
                      {order.amount.toFixed(0)})
                    </span>
                  </button>
                )}
              </div>
            )}

            {/* POST-PAYMENT GOOGLE REVIEW & INSTAGRAM CARD */}
            {isPaymentDone && (
              <div className="bg-white rounded-3xl p-5 border-2 border-[#D4A13E] shadow-float space-y-3.5 animate-in fade-in slide-in-from-bottom-3 duration-300">
                <div className="flex items-start gap-3">
                  <div className="w-11 h-11 rounded-2xl bg-[#173A2C] text-[#D4A13E] flex items-center justify-center shrink-0 shadow-xs">
                    <Star className="w-5 h-5 fill-[#D4A13E]" />
                  </div>
                  <div>
                    <span className="inline-block text-[10px] font-extrabold uppercase tracking-widest text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200 mb-1">
                      Payment Done • Thank You!
                    </span>
                    <h3 className="font-serif font-bold text-[#173A2C] text-base leading-snug">
                      Loved your visit at Globe Bakers &amp; Cafe?
                    </h3>
                    <p className="text-xs text-stone-600 mt-0.5 leading-relaxed">
                      Share your feedback on Google &amp; follow us on Instagram for daily BKT bakery specials!
                    </p>
                  </div>
                </div>

                <button
                  onClick={handleGoogleReviewClick}
                  className="w-full py-3.5 px-4 rounded-2xl bg-[#173A2C] text-[#FAF4E6] border border-[#D4A13E] font-extrabold text-sm shadow-soft active:scale-[0.98] transition-all flex items-center justify-center gap-2 cursor-pointer"
                >
                  <div className="flex items-center gap-0.5">
                    {Array.from({ length: 5 }).map((_, i) => (
                      <Star key={i} className="w-4 h-4 fill-[#D4A13E] text-[#D4A13E]" />
                    ))}
                  </div>
                  <span className="ml-1">Leave a Google Review</span>
                  <ExternalLink className="w-4 h-4 text-[#D4A13E] ml-0.5" />
                </button>

                <a
                  href={instagramUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full py-3 px-4 rounded-2xl bg-gradient-to-r from-purple-600 via-pink-600 to-amber-500 text-white font-extrabold text-xs shadow-xs active:scale-[0.98] transition-all flex items-center justify-center gap-2"
                >
                  <Instagram className="w-4 h-4" />
                  <span>Follow @globe__cafe_bkt on Instagram</span>
                  <ExternalLink className="w-3.5 h-3.5 opacity-80" />
                </a>

                {reviewClicked && (
                  <div className="p-2.5 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-800 text-xs font-semibold flex items-center gap-2">
                    <Heart className="w-4 h-4 text-rose-500 fill-rose-500 shrink-0" />
                    <span>Thank you! Your review click means a lot to our team since 1969.</span>
                  </div>
                )}
              </div>
            )}

            {/* Quick Actions */}
            <div className="space-y-2.5">
              <Link
                to={`/order?table=${tableNumber}`}
                className="w-full py-4 px-6 rounded-2xl bg-white border border-[#D4A13E]/40 shadow-xs text-[#173A2C] font-bold text-sm flex items-center justify-between active:scale-98 transition-all hover:border-[#D4A13E]"
              >
                <div className="flex items-center gap-2.5">
                  <ShoppingBag className="w-5 h-5 text-[#C48F2D]" />
                  <span>Order More Food &amp; Coffee</span>
                </div>
                <ArrowRight className="w-4 h-4 text-[#173A2C]" />
              </Link>

              {!isPaymentDone && (
                <a
                  href={instagramUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full py-3 px-5 rounded-2xl bg-white border border-[#D4A13E]/40 text-[#173A2C] font-bold text-xs flex items-center justify-center gap-2 hover:border-[#D4A13E]"
                >
                  <Instagram className="w-4 h-4 text-pink-600" />
                  <span>Follow @globe__cafe_bkt on Instagram</span>
                </a>
              )}

              <div className="flex items-center justify-between px-2 pt-2 text-xs text-stone-600">
                <span>Saved on device as {deviceCustomer.name}</span>
                <button
                  onClick={clearDeviceCustomer}
                  className="text-[#173A2C] font-semibold hover:underline cursor-pointer"
                >
                  Not you? Switch
                </button>
              </div>
            </div>
          </>
        )}
      </main>

      {order && (
        <UpiPaymentModal
          isOpen={isUpiModalOpen}
          amount={order.amount}
          currency={cafe?.currency || '₹'}
          cafeName={cafe?.name || 'Globe Bakers & Cafe, BKT'}
          upiId={cafe?.upi_id || GLOBE_DEFAULT_UPI_ID}
          tableNumber={order.table_number}
          orderRef={order.id.slice(-4).toUpperCase()}
          autoLaunched
          isSubmitting={isPaying}
          onClose={() => setIsUpiModalOpen(false)}
          onConfirmPaid={handleCompletePayment}
        />
      )}
    </div>
  );
};
