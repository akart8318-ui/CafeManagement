import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useCafe } from '../../context/CafeContext';
import { db } from '../../lib/db';
import { Order, Customer, Stamp, Reward, OrderStatus } from '../../types/database';
import {
  UtensilsCrossed,
  Clock,
  CheckCircle2,
  AlertCircle,
  Coffee,
  Sparkles,
  Phone,
  MessageSquare,
  ArrowRight,
  RefreshCw,
  Plus,
  Volume2,
  VolumeX,
  User,
  ShoppingBag,
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { formatPhoneDisplay } from '../../lib/phone';

export const LiveOrdersBoard: React.FC = () => {
  const { cafe, isSupabase } = useCafe();
  const [orders, setOrders] = useState<Order[]>([]);
  const [customers, setCustomers] = useState<Record<string, Customer>>({});
  const [customerStamps, setCustomerStamps] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(true);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [toastMessage, setToastMessage] = useState<{
    title: string;
    description: string;
    type: 'stamp' | 'reward' | 'info';
  } | null>(null);
  const seenPaidOrderIdsRef = useRef<Set<string> | null>(null);

  // Tab selection for mobile screens
  const [mobileTab, setMobileTab] = useState<'new' | 'preparing' | 'completed'>('new');

  // Load orders and subscribe to real-time changes
  useEffect(() => {
    if (!cafe) return;
    setLoading(true);

    const unsubscribe = db.subscribeToOrders(cafe.id, async updatedOrders => {
      const currentPaid = updatedOrders.filter(o => o.payment_status === 'paid');
      if (seenPaidOrderIdsRef.current === null) {
        seenPaidOrderIdsRef.current = new Set(currentPaid.map(o => o.id));
      } else {
        const newlyPaid = currentPaid.find(o => !seenPaidOrderIdsRef.current!.has(o.id));
        currentPaid.forEach(o => seenPaidOrderIdsRef.current!.add(o.id));
        if (newlyPaid) {
          playChime();
          setToastMessage({
            title: '💳 Payment Confirmed!',
            description: `Order #${newlyPaid.id.slice(-4).toUpperCase()} (Table ${newlyPaid.table_number}) • ${cafe.currency || '₹'}${newlyPaid.amount.toFixed(0)} paid via ${
              newlyPaid.payment_method === 'upi' ? 'UPI' : 'Counter'
            }${newlyPaid.payment_ref ? ` (Ref: ${newlyPaid.payment_ref})` : ''}.`,
            type: 'stamp',
          });
        }
      }

      setOrders(updatedOrders);

      // Fetch customer details for all orders
      const custIds = Array.from(new Set(updatedOrders.map(o => o.customer_id).filter(Boolean))) as string[];
      const custMap: Record<string, Customer> = {};
      const stampMap: Record<string, number> = {};

      await Promise.all(
        custIds.map(async id => {
          const cust = await db.getCustomerById(id);
          if (cust) {
            custMap[id] = cust;
            const stamps = await db.getCustomerStampsSinceLastReward(cafe.id, id);
            stampMap[id] = stamps.length;
          }
        })
      );

      setCustomers(custMap);
      setCustomerStamps(stampMap);
      setLoading(false);
    });

    return () => {
      unsubscribe();
    };
  }, [cafe]);

  // Audio chime when order arrives or completes
  const playChime = () => {
    if (!soundEnabled) return;
    try {
      const ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.type = 'sine';
      osc.frequency.setValueAtTime(587.33, ctx.currentTime); // D5
      osc.frequency.setValueAtTime(880, ctx.currentTime + 0.1); // A5
      gain.gain.setValueAtTime(0.2, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.35);
      osc.start();
      osc.stop(ctx.currentTime + 0.35);
    } catch (e) {
      // Audio autoplay policy fallback
    }
  };

  // Group today's orders into New / Preparing / Completed
  const columns = useMemo(() => {
    const today = new Date().toDateString();
    // Prioritize today's orders or recent orders
    const relevant = orders.filter(o => {
      const isToday = new Date(o.created_at).toDateString() === today;
      return isToday || o.status === 'new' || o.status === 'preparing';
    });

    return {
      new: relevant.filter(o => o.status === 'new'),
      preparing: relevant.filter(o => o.status === 'preparing'),
      completed: relevant.filter(o => o.status === 'completed'),
    };
  }, [orders]);

  // Handle status transitions
  const handleUpdateStatus = async (order: Order, newStatus: OrderStatus) => {
    const prevCustStamps = order.customer_id ? customerStamps[order.customer_id] || 0 : 0;
    const cust = order.customer_id ? customers[order.customer_id] : null;

    const res = await db.updateOrderStatus(order.id, newStatus);
    if (!res.success) return;

    playChime();

    if (newStatus === 'completed') {
      const newStamps = order.customer_id ? (await db.getCustomerStampsSinceLastReward(cafe!.id, order.customer_id)).length : 0;
      const target = cafe?.stamp_target || 5;

      if (res.reward_created) {
        confetti({ particleCount: 120, spread: 80, origin: { y: 0.6 } });
        setToastMessage({
          title: '🎉 FREE TEA UNLOCKED!',
          description: `${cust?.name || 'Customer'} reached ${target} stamps! Free Tea Code: ${res.reward_created}`,
          type: 'reward',
        });
      } else if (res.stamp_awarded) {
        setToastMessage({
          title: '☕ Stamp Awarded & Visit Counted!',
          description: `${cust?.name || 'Customer'}: visits +1, stamp count changed from ${prevCustStamps} ➔ ${newStamps}/${target}.`,
          type: 'stamp',
        });
      } else {
        setToastMessage({
          title: '✓ Order Marked Completed',
          description: `Order #${order.id.slice(-4)} marked completed. Visit recorded.`,
          type: 'info',
        });
      }
    }
  };

  const handleMarkOrderPaid = async (order: Order) => {
    const updated = await db.markOrderPaid(order.id, 'counter');
    if (updated) {
      if (updated.customer_id && cafe) {
        db.triggerAutomatedWhatsAppOrderEvent(cafe.id, updated.customer_id, 'payment_receipt', updated).catch(() => {});
      }
      playChime();
      setToastMessage({
        title: '✓ Payment Confirmed',
        description: `Order #${order.id.slice(-4).toUpperCase()} (${cafe?.currency || '₹'}${order.amount.toFixed(0)}) marked Paid. Customer & Super Admin screens updated.`,
        type: 'info',
      });
    }
  };

  // Sample Order Creation Helper to test live transitions
  const handleCreateSampleOrder = async () => {
    if (!cafe) return;

    const testCust = Object.values(customers)[0] || {
      id: 'c0000000-0000-0000-0000-000000000002',
      name: 'Ananya Patel',
      whatsapp_number: '+919876500002',
    };

    const newOrder = await db.createOrder({
      cafe_id: cafe.id,
      customer_id: testCust.id,
      table_number: (Math.floor(Math.random() * 8) + 1).toString(),
      items: [
        { id: 'm0000000-0000-0000-0000-000000000022', name: 'Cold Coffee', price: 70, quantity: 1, earns_stamp: true, dietary: 'veg' },
        { id: 'm0000000-0000-0000-0000-000000000005', name: 'Bun Makkhan', price: 30, quantity: 1, earns_stamp: false, dietary: 'veg' },
      ],
      amount: 100,
      payment_status: 'pending',
      payment_method: 'counter',
      notes: 'Less sugar please, table 3',
    });

    playChime();
    setToastMessage({
      title: '⚡ Sample Order Placed!',
      description: `New order #${newOrder.id.slice(-4)} for ${testCust.name} (Table ${newOrder.table_number}). Ready for Barista.`,
      type: 'info',
    });
  };

  const stampTarget = cafe?.stamp_target || 5;

  return (
    <div className="space-y-6">
      {/* Toast Notification Banner */}
      {toastMessage && (
        <div
          className={`p-4 rounded-2xl border shadow-soft flex items-start justify-between gap-3 animate-in fade-in slide-in-from-top-3 duration-200 ${
            toastMessage.type === 'reward'
              ? 'bg-amber-950/70 border-amber-500/80 text-amber-200'
              : toastMessage.type === 'stamp'
              ? 'bg-emerald-950/70 border-emerald-500/80 text-emerald-200'
              : 'bg-stone-800 border-stone-700 text-stone-200'
          }`}
        >
          <div className="flex items-start gap-3">
            {toastMessage.type === 'reward' ? (
              <Sparkles className="w-5 h-5 text-amber-400 shrink-0 mt-0.5 animate-bounce" />
            ) : toastMessage.type === 'stamp' ? (
              <Coffee className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
            ) : (
              <CheckCircle2 className="w-5 h-5 text-blue-400 shrink-0 mt-0.5" />
            )}
            <div>
              <h4 className="font-extrabold text-sm">{toastMessage.title}</h4>
              <p className="text-xs opacity-90 mt-0.5">{toastMessage.description}</p>
            </div>
          </div>
          <button
            onClick={() => setToastMessage(null)}
            className="text-xs opacity-60 hover:opacity-100 p-1 cursor-pointer"
          >
            ✕
          </button>
        </div>
      )}

      {/* Board Controls & Fast Action Bar */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-stone-850 p-4 rounded-2xl border border-stone-800">
        <div>
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse" />
            <h2 className="font-extrabold text-base text-white tracking-tight">
              Live Orders & Barista Board
            </h2>
          </div>
          <p className="text-xs text-stone-400 mt-0.5">
            Auto-syncs across customer phones and kitchen screen.
          </p>
        </div>

        <div className="flex items-center gap-2.5 w-full sm:w-auto">
          {/* Sound toggle */}
          <button
            onClick={() => setSoundEnabled(!soundEnabled)}
            className={`p-2.5 rounded-xl border text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer ${
              soundEnabled
                ? 'bg-stone-800 border-stone-700 text-stone-300 hover:bg-stone-750'
                : 'bg-stone-800/40 border-stone-800 text-stone-500'
            }`}
            title="Toggle notification chime"
          >
            {soundEnabled ? <Volume2 className="w-4 h-4 text-emerald-400" /> : <VolumeX className="w-4 h-4 text-stone-500" />}
          </button>

          {/* Test Order Trigger Button */}
          <button
            onClick={handleCreateSampleOrder}
            className="flex-1 sm:flex-none py-2.5 px-4 rounded-xl text-white font-bold text-xs flex items-center justify-center gap-2 shadow-soft active:scale-95 transition-all cursor-pointer"
            style={{ backgroundColor: 'var(--accent-color, #E06D53)' }}
          >
            <Plus className="w-4 h-4" />
            <span>+ Place Test Sample Order</span>
          </button>
        </div>
      </div>

      {/* Mobile Column Switcher Tabs */}
      <div className="flex lg:hidden rounded-xl bg-stone-850 p-1 border border-stone-800">
        {(['new', 'preparing', 'completed'] as const).map(tab => (
          <button
            key={tab}
            onClick={() => setMobileTab(tab)}
            className={`flex-1 py-2 text-xs font-bold rounded-lg capitalize transition-all cursor-pointer ${
              mobileTab === tab
                ? 'bg-stone-750 text-white shadow-inner'
                : 'text-stone-400 hover:text-stone-200'
            }`}
          >
            {tab} ({columns[tab].length})
          </button>
        ))}
      </div>

      {/* THREE LIVE COLUMNS: NEW / PREPARING / COMPLETED */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* ================= COLUMN 1: NEW ================= */}
        <div className={`space-y-3.5 ${mobileTab !== 'new' ? 'hidden lg:block' : ''}`}>
          <div className="flex items-center justify-between px-2">
            <div className="flex items-center gap-2">
              <span className="w-3 h-3 rounded-full bg-amber-500 animate-ping" />
              <h3 className="font-extrabold text-sm uppercase tracking-wider text-amber-400">
                1. New ({columns.new.length})
              </h3>
            </div>
            <span className="text-xs text-stone-500 font-medium">Needs acceptance</span>
          </div>

          <div className="space-y-3">
            {loading ? (
              <div className="space-y-3">
                {[1, 2].map(n => (
                  <div key={n} className="bg-stone-850 rounded-2xl p-4 border border-stone-800 space-y-3 animate-pulse">
                    <div className="flex justify-between items-center">
                      <div className="h-6 w-20 bg-stone-750 rounded-lg" />
                      <div className="h-3 w-16 bg-stone-800 rounded" />
                    </div>
                    <div className="h-10 bg-stone-800 rounded-xl" />
                    <div className="space-y-1.5">
                      <div className="h-3 w-3/4 bg-stone-750 rounded" />
                      <div className="h-3 w-1/2 bg-stone-800 rounded" />
                    </div>
                    <div className="h-9 bg-stone-800 rounded-xl" />
                  </div>
                ))}
              </div>
            ) : columns.new.length === 0 ? (
              <div className="p-8 text-center bg-stone-850/60 rounded-2xl border border-stone-800/80 border-dashed text-stone-400 text-xs space-y-3">
                <Coffee className="w-8 h-8 text-stone-600 mx-auto" />
                <div>
                  <p className="font-bold text-stone-300">All caught up!</p>
                  <p className="text-stone-500 mt-0.5">No new orders waiting for kitchen approval.</p>
                </div>
                <button
                  type="button"
                  onClick={handleCreateSampleOrder}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-stone-800 hover:bg-stone-750 text-stone-200 text-xs font-semibold border border-stone-700 transition-colors cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Place Demo Order</span>
                </button>
              </div>
            ) : (
              columns.new.map(order => {
                const cust = order.customer_id ? customers[order.customer_id] : null;
                const stamps = order.customer_id ? customerStamps[order.customer_id] || 0 : 0;
                const earnsStamp = order.items.length > 0;

                return (
                  <div
                    key={order.id}
                    className="bg-stone-850 rounded-2xl p-4 border-2 border-amber-500/40 shadow-soft space-y-3 transition-all hover:border-amber-500/80"
                  >
                    {/* Header: Table & Time */}
                    <div className="flex items-start justify-between">
                      <div className="flex items-center gap-2">
                        <span className="px-2.5 py-1 rounded-lg bg-amber-500 text-stone-950 font-black text-sm">
                          Table {order.table_number}
                        </span>
                        <span className="text-xs text-stone-400 font-mono">
                          #{order.id.slice(-4)}
                        </span>
                        {order.payment_status === 'paid' ? (
                          <span
                            className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 text-[10px] font-bold"
                            title={order.payment_ref ? `UPI Ref: ${order.payment_ref}` : 'Payment confirmed'}
                          >
                            PAID ✓ {order.payment_method === 'upi' ? 'UPI' : ''}
                            {order.payment_ref ? ` (${order.payment_ref})` : ''}
                          </span>
                        ) : (
                          <button
                            onClick={() => handleMarkOrderPaid(order)}
                            className="px-2 py-0.5 rounded-full bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-500/40 text-[10px] font-bold cursor-pointer"
                            title="Confirm payment received"
                          >
                            Mark Paid ₹
                          </button>
                        )}
                      </div>
                      <span className="text-xs text-stone-400 flex items-center gap-1 font-medium">
                        <Clock className="w-3.5 h-3.5" />
                        {new Date(order.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>

                    {/* Customer & Current Stamp Progress Indicator */}
                    <div className="p-2.5 bg-stone-900/80 rounded-xl border border-stone-800 flex items-center justify-between text-xs">
                      <div>
                        <p className="font-bold text-white flex items-center gap-1.5">
                          <User className="w-3.5 h-3.5 text-stone-400" />
                          <span>{cust?.name || 'Walk-in Guest'}</span>
                        </p>
                        {cust?.whatsapp_number && (
                          <p className="text-[11px] text-stone-400 font-mono mt-0.5">
                            {formatPhoneDisplay(cust.whatsapp_number)}
                          </p>
                        )}
                      </div>

                      {/* Stamp badge */}
                      {cust && (
                        <div
                          className="px-2.5 py-1 rounded-lg border text-[11px] font-bold text-right"
                          style={{
                            backgroundColor: 'rgba(224, 109, 83, 0.1)',
                            borderColor: 'rgba(224, 109, 83, 0.3)',
                            color: 'var(--accent-color, #E06D53)',
                          }}
                        >
                          <div className="flex items-center gap-1">
                            <Coffee className="w-3 h-3" />
                            <span>{stamps}/{stampTarget} stamps</span>
                          </div>
                          <span className="text-[9px] text-stone-400 block font-normal">
                            {cust.visit_count} visits
                          </span>
                        </div>
                      )}
                    </div>

                    {/* Items */}
                    <div className="divide-y divide-stone-800 text-xs">
                      {order.items.map((item, idx) => (
                        <div key={idx} className="py-1.5 flex items-center justify-between">
                          <span className="font-medium text-stone-200">
                            {item.quantity}x {item.name}
                          </span>
                          <span className="text-stone-400 font-semibold">
                            {cafe?.currency || '₹'}
                            {(item.price * item.quantity).toFixed(2)}
                          </span>
                        </div>
                      ))}
                    </div>

                    {/* Special Notes */}
                    {order.notes && (
                      <div className="p-2 bg-amber-950/40 border border-amber-900/60 rounded-lg text-xs text-amber-200 italic">
                        Note: "{order.notes}"
                      </div>
                    )}

                    {/* Stamp Earning Tag */}
                    {earnsStamp && (
                      <div className="text-[11px] font-medium text-stone-400 flex items-center gap-1.5">
                        <Coffee className="w-3.5 h-3.5 text-amber-400" />
                        <span>Order qualifies for 1 loyalty stamp (Free Tea target)</span>
                      </div>
                    )}

                    {/* Actions with Large Tap Targets */}
                    <div className="grid grid-cols-2 gap-2 pt-1 border-t border-stone-800">
                      <button
                        onClick={() => handleUpdateStatus(order, 'preparing')}
                        className="py-3 px-3 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                      >
                        <Clock className="w-4 h-4" />
                        <span>Start Prep</span>
                      </button>

                      <button
                        onClick={() => handleUpdateStatus(order, 'completed')}
                        className="py-3 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                      >
                        <CheckCircle2 className="w-4 h-4" />
                        <span>Complete & Stamp</span>
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* ================= COLUMN 2: PREPARING ================= */}
        <div className={`space-y-3.5 ${mobileTab !== 'preparing' ? 'hidden lg:block' : ''}`}>
          <div className="flex items-center justify-between px-2">
            <div className="flex items-center gap-2">
              <span className="w-3 h-3 rounded-full bg-blue-500" />
              <h3 className="font-extrabold text-sm uppercase tracking-wider text-blue-400">
                2. Preparing ({columns.preparing.length})
              </h3>
            </div>
            <span className="text-xs text-stone-500 font-medium">At espresso machine</span>
          </div>

          <div className="space-y-3">
            {loading ? (
              <div className="space-y-3">
                {[1, 2].map(n => (
                  <div key={n} className="bg-stone-850 rounded-2xl p-4 border border-stone-800 space-y-3 animate-pulse">
                    <div className="flex justify-between items-center">
                      <div className="h-6 w-20 bg-stone-750 rounded-lg" />
                      <div className="h-3 w-16 bg-stone-800 rounded" />
                    </div>
                    <div className="h-10 bg-stone-800 rounded-xl" />
                    <div className="h-9 bg-stone-800 rounded-xl" />
                  </div>
                ))}
              </div>
            ) : columns.preparing.length === 0 ? (
              <div className="p-8 text-center bg-stone-850/60 rounded-2xl border border-stone-800/80 border-dashed text-stone-400 text-xs space-y-2">
                <Clock className="w-8 h-8 text-stone-600 mx-auto" />
                <p className="font-bold text-stone-300">Espresso bar is clear</p>
                <p className="text-stone-500">Orders moved to "Start Prep" appear here while brewing.</p>
              </div>
            ) : (
              columns.preparing.map(order => {
                const cust = order.customer_id ? customers[order.customer_id] : null;
                const stamps = order.customer_id ? customerStamps[order.customer_id] || 0 : 0;

                return (
                  <div
                    key={order.id}
                    className="bg-stone-850 rounded-2xl p-4 border border-blue-500/40 shadow-soft space-y-3 transition-all"
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex items-center gap-2">
                        <span className="px-2.5 py-1 rounded-lg bg-blue-600 text-white font-black text-sm">
                          Table {order.table_number}
                        </span>
                        <span className="text-xs text-stone-400 font-mono">
                          #{order.id.slice(-4)}
                        </span>
                        {order.payment_status === 'paid' ? (
                          <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 text-[10px] font-bold">
                            PAID ✓ {order.payment_method === 'upi' ? 'UPI' : ''}
                            {order.payment_ref ? ` (${order.payment_ref})` : ''}
                          </span>
                        ) : (
                          <button
                            onClick={() => handleMarkOrderPaid(order)}
                            className="px-2 py-0.5 rounded-full bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-500/40 text-[10px] font-bold cursor-pointer"
                            title="Confirm payment received"
                          >
                            Mark Paid ₹
                          </button>
                        )}
                      </div>
                      <span className="text-xs text-blue-300 flex items-center gap-1 font-semibold animate-pulse">
                        <Clock className="w-3.5 h-3.5" />
                        Preparing...
                      </span>
                    </div>

                    <div className="p-2.5 bg-stone-900/80 rounded-xl border border-stone-800 flex items-center justify-between text-xs">
                      <div>
                        <p className="font-bold text-white">{cust?.name || 'Customer'}</p>
                        <p className="text-[11px] text-stone-400 font-mono">
                          {formatPhoneDisplay(cust?.whatsapp_number || '')}
                        </p>
                      </div>
                      <div className="text-right text-[11px] text-stone-300 font-bold">
                        <span>Current Stamps: {stamps}/{stampTarget}</span>
                      </div>
                    </div>

                    <div className="divide-y divide-stone-800 text-xs">
                      {order.items.map((item, idx) => (
                        <div key={idx} className="py-1.5 flex items-center justify-between">
                          <span className="font-medium text-stone-200">
                            {item.quantity}x {item.name}
                          </span>
                          <span className="text-stone-400">
                            {cafe?.currency || '₹'}
                            {(item.price * item.quantity).toFixed(2)}
                          </span>
                        </div>
                      ))}
                    </div>

                    {order.notes && (
                      <div className="p-2 bg-stone-900 border border-stone-700 rounded-lg text-xs text-amber-200 italic">
                        Note: "{order.notes}"
                      </div>
                    )}

                    {/* Action */}
                    <button
                      onClick={() => handleUpdateStatus(order, 'completed')}
                      className="w-full py-3.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center justify-center gap-2 transition-colors cursor-pointer shadow-soft"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      <span>Mark Completed & Stamp Card ☕</span>
                    </button>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* ================= COLUMN 3: COMPLETED ================= */}
        <div className={`space-y-3.5 ${mobileTab !== 'completed' ? 'hidden lg:block' : ''}`}>
          <div className="flex items-center justify-between px-2">
            <div className="flex items-center gap-2">
              <span className="w-3 h-3 rounded-full bg-emerald-500" />
              <h3 className="font-extrabold text-sm uppercase tracking-wider text-emerald-400">
                3. Completed ({columns.completed.length})
              </h3>
            </div>
            <span className="text-xs text-stone-500 font-medium">Served today</span>
          </div>

          <div className="space-y-3">
            {loading ? (
              <div className="space-y-3">
                {[1, 2].map(n => (
                  <div key={n} className="bg-stone-850 rounded-2xl p-4 border border-stone-800 space-y-2 animate-pulse">
                    <div className="flex justify-between items-center">
                      <div className="h-5 w-20 bg-stone-750 rounded" />
                      <div className="h-3 w-14 bg-stone-800 rounded" />
                    </div>
                    <div className="h-3 w-3/4 bg-stone-750 rounded" />
                  </div>
                ))}
              </div>
            ) : columns.completed.length === 0 ? (
              <div className="p-8 text-center bg-stone-850/60 rounded-2xl border border-stone-800/80 border-dashed text-stone-400 text-xs space-y-2">
                <CheckCircle2 className="w-8 h-8 text-stone-600 mx-auto" />
                <p className="font-bold text-stone-300">No completed orders yet today</p>
                <p className="text-stone-500">Orders marked done will be logged here with customer stamps.</p>
              </div>
            ) : (
              columns.completed.slice(0, 10).map(order => {
                const cust = order.customer_id ? customers[order.customer_id] : null;
                const stamps = order.customer_id ? customerStamps[order.customer_id] || 0 : 0;
                const earnsStamp = order.items.length > 0;

                return (
                  <div
                    key={order.id}
                    className="bg-stone-850/80 rounded-2xl p-4 border border-stone-800 space-y-2.5 transition-all opacity-95"
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex items-center gap-2">
                        <span className="px-2.5 py-0.5 rounded-md bg-stone-800 text-emerald-400 border border-stone-700 font-bold text-xs">
                          Table {order.table_number}
                        </span>
                        <span className="text-xs text-stone-400 font-mono">
                          #{order.id.slice(-4)}
                        </span>
                        {order.payment_status === 'paid' && (
                          <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 text-[10px] font-bold">
                            PAID ✓ {order.payment_method === 'upi' ? 'UPI' : ''}
                          </span>
                        )}
                      </div>
                      <span className="text-[11px] text-emerald-400 font-semibold flex items-center gap-1">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Completed
                      </span>
                    </div>

                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-stone-300">{cust?.name || 'Customer'}</span>
                      <span className="font-bold text-stone-200">
                        {cafe?.currency || '₹'}
                        {order.amount.toFixed(2)}
                      </span>
                    </div>

                    {/* Stamp Awarded Badge */}
                    {earnsStamp && (
                      <div className="p-2 bg-emerald-950/40 border border-emerald-900/60 rounded-xl flex items-center justify-between text-[11px] text-emerald-300">
                        <div className="flex items-center gap-1.5">
                          <Coffee className="w-3.5 h-3.5" />
                          <span>Loyalty Stamp Credited</span>
                        </div>
                        <span className="font-bold">
                          {stamps}/{stampTarget} stamps
                        </span>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
