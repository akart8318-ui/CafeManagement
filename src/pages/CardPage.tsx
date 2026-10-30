import React, { useState, useEffect } from 'react';
import { useSearchParams, useNavigate, Link } from 'react-router-dom';
import { useCafe } from '../context/CafeContext';
import { db } from '../lib/db';
import { Order, Stamp, Reward } from '../types/database';
import { Header } from '../components/Header';
import { StampCard } from '../components/StampCard';
import { CustomerForm, CustomerFormData } from '../components/CustomerForm';
import {
  Coffee,
  Sparkles,
  ArrowRight,
  Clock,
  CheckCircle2,
  Gift,
  Plus,
  RefreshCw,
  ShoppingBag,
  ExternalLink,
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
  const [isSimulatingBarista, setIsSimulatingBarista] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const orderId = searchParams.get('orderId');

  // Load order and customer stamps
  const loadData = async () => {
    if (!cafe) return;
    setLoading(true);

    try {
      // If orderId is present in URL
      if (orderId) {
        const orderData = await db.getOrderById(orderId);
        if (orderData) {
          setOrder(orderData);
          // If customer not loaded on device yet, load from order
          if (!deviceCustomer && orderData.customer_id) {
            const cust = await db.getCustomerById(orderData.customer_id);
            if (cust) saveDeviceCustomer(cust);
          }
        }
      }

      // If customer is known, fetch their stamps & rewards
      if (deviceCustomer) {
        const [customerStamps, rewards] = await Promise.all([
          db.getCustomerStampsSinceLastReward(cafe.id, deviceCustomer.id),
          db.getCustomerRewards(cafe.id, deviceCustomer.id),
        ]);
        setStamps(customerStamps);
        setActiveRewards(rewards.filter(r => r.status === 'active'));

        // If target reached, trigger celebration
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

  // Handle first-time customer lookup / registration on this screen
  const handleCustomerRegister = async (data: CustomerFormData) => {
    if (!cafe) return;
    try {
      const customer = await db.findOrCreateCustomer(cafe.id, data);
      saveDeviceCustomer(customer);
    } catch (err) {
      console.error('Failed to register/lookup customer:', err);
    }
  };

  // Simulate barista marking the order completed (demonstrates business rules live)
  const handleSimulateBaristaComplete = async () => {
    if (!order) return;
    setIsSimulatingBarista(true);
    setStatusMessage(null);

    try {
      const result = await db.completeOrder(order.id);
      if (result.success) {
        // Refresh order
        const updated = await db.getOrderById(order.id);
        if (updated) setOrder(updated);

        // Refresh stamps & rewards
        await loadData();

        if (result.stamp_awarded) {
          setStatusMessage('☕ Order completed! 1 stamp added to your card.');
        }

        if (result.reward_created) {
          confetti({
            particleCount: 120,
            spread: 90,
            origin: { y: 0.5 },
          });
          setStatusMessage(`🎉 Target reached! Free coffee reward created: ${result.reward_created}`);
        }
      }
    } catch (err) {
      console.error('Simulate order error:', err);
    } finally {
      setIsSimulatingBarista(false);
    }
  };

  // Fast demo stamp simulator
  const handleSimulateSingleStamp = async () => {
    if (!cafe || !deviceCustomer) return;
    try {
      // Create a quick order and complete it
      const tempOrder = await db.createOrder({
        cafe_id: cafe.id,
        customer_id: deviceCustomer.id,
        table_number: tableNumber,
        items: [{ id: 'm0000000-0000-0000-0000-000000000005', name: 'Cappuccino', price: 75, quantity: 1, earns_stamp: true }],
        amount: 75,
      });
      const res = await db.completeOrder(tempOrder.id);
      await loadData();
      if (res.reward_created) {
        confetti({ particleCount: 100, spread: 80 });
      }
    } catch (e) {
      console.error(e);
    }
  };

  const stampTarget = cafe?.stamp_target || 5;
  const currentStamps = stamps.length;
  const targetReached = currentStamps >= stampTarget;

  return (
    <div className="min-h-screen bg-stone-100/60 pb-28">
      <Header showTableBadge={false} />

      <main className="max-w-md mx-auto px-4 pt-5 space-y-5">
        {loading ? (
          <div className="rounded-3xl bg-stone-900 p-6 space-y-6 border border-stone-800 shadow-float animate-pulse">
            <div className="flex items-start justify-between">
              <div className="space-y-2">
                <div className="h-3 w-28 bg-stone-800 rounded-md" />
                <div className="h-6 w-40 bg-stone-750 rounded-md" />
                <div className="h-3 w-48 bg-stone-800 rounded-md" />
              </div>
              <div className="h-7 w-16 bg-stone-800 rounded-full" />
            </div>

            <div className="bg-stone-850 rounded-2xl p-4 flex items-center justify-between gap-2">
              {[1, 2, 3, 4, 5].map(n => (
                <div key={n} className="flex-1 flex flex-col items-center gap-2">
                  <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-stone-750" />
                  <div className="h-2 w-6 bg-stone-800 rounded" />
                </div>
              ))}
            </div>

            <div className="h-4 w-52 bg-stone-800 rounded mx-auto" />
          </div>
        ) : !deviceCustomer ? (
          <div className="bg-white rounded-3xl p-6 border border-stone-200/80 shadow-soft space-y-4">
            <div className="text-center space-y-2">
              <div
                className="w-14 h-14 rounded-2xl flex items-center justify-center text-white mx-auto shadow-md"
                style={{ backgroundColor: 'var(--accent-color, #E06D53)' }}
              >
                <Coffee className="w-7 h-7" />
              </div>
              <h2 className="text-xl font-bold text-stone-900">Digital Loyalty Card</h2>
              <p className="text-xs text-stone-500">
                Enter your WhatsApp number to view your stamp card, earned rewards, and recent table orders.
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
                onSimulateStamp={handleSimulateSingleStamp}
              />
            )}

            {/* Notification / Toast Message */}
            {statusMessage && (
              <div className="p-3.5 bg-emerald-50 border border-emerald-200 rounded-2xl text-emerald-800 text-xs font-semibold flex items-center gap-2 animate-in fade-in duration-200">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>{statusMessage}</span>
              </div>
            )}

            {/* Active Unlocked Rewards Banner (leads to Screen 3 /reward) */}
            {activeRewards.length > 0 && (
              <div
                className="p-4 rounded-3xl border shadow-soft flex items-center justify-between gap-3 text-white cursor-pointer active:scale-98 transition-all"
                style={{ backgroundColor: 'var(--accent-color, #E06D53)' }}
                onClick={() => navigate(`/reward?code=${activeRewards[0].code}`)}
              >
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-2xl bg-white/20 backdrop-blur-xs flex items-center justify-center shrink-0">
                    <Gift className="w-6 h-6 text-white" />
                  </div>
                  <div>
                    <span className="text-[11px] font-bold uppercase tracking-wider text-white/80">
                      Reward Unlocked
                    </span>
                    <h3 className="font-extrabold text-base leading-tight">
                      Free Coffee: {activeRewards[0].code}
                    </h3>
                    <p className="text-xs text-white/90 mt-0.5">
                      Tap to view celebration & voucher
                    </p>
                  </div>
                </div>
                <ArrowRight className="w-5 h-5 stroke-[2.5]" />
              </div>
            )}

            {/* RECENT TABLE ORDER CARD (Shown right after customer places order) */}
            {order && (
              <div className="bg-white rounded-3xl p-5 border border-stone-200/80 shadow-xs space-y-4">
                <div className="flex items-start justify-between">
                  <div>
                    <span className="text-[11px] font-bold uppercase tracking-wider text-stone-400">
                      Recent Table Order
                    </span>
                    <h3 className="text-base font-extrabold text-stone-900 mt-0.5">
                      Table {order.table_number} • Order #{order.id.slice(-4)}
                    </h3>
                    <p className="text-xs text-stone-500">
                      Placed at {new Date(order.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </p>
                  </div>

                  {/* Status Badge */}
                  <span
                    className={`px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 ${
                      order.status === 'completed'
                        ? 'bg-emerald-100 text-emerald-800'
                        : order.status === 'preparing'
                        ? 'bg-amber-100 text-amber-800'
                        : 'bg-blue-100 text-blue-800'
                    }`}
                  >
                    {order.status === 'completed' ? (
                      <CheckCircle2 className="w-3.5 h-3.5" />
                    ) : (
                      <Clock className="w-3.5 h-3.5 animate-spin" />
                    )}
                    <span>{order.status}</span>
                  </span>
                </div>

                {/* Items Summary */}
                <div className="bg-stone-50 rounded-2xl p-3 divide-y divide-stone-200/60 text-xs">
                  {order.items.map((item, idx) => (
                    <div key={idx} className="py-1.5 flex justify-between items-center first:pt-0 last:pb-0">
                      <span className="text-stone-700 font-medium">
                        {item.quantity}x {item.name}
                      </span>
                      <span className="text-stone-900 font-bold">
                        {cafe?.currency || '₹'}
                        {(item.price * item.quantity).toFixed(2)}
                      </span>
                    </div>
                  ))}
                  {order.notes && (
                    <div className="pt-2 text-stone-500 italic">
                      Note: "{order.notes}"
                    </div>
                  )}
                </div>

                {/* Barista Simulation Helper (Allows testing completion rule live) */}
                {order.status !== 'completed' && (
                  <div className="pt-2 border-t border-stone-100">
                    <button
                      onClick={handleSimulateBaristaComplete}
                      disabled={isSimulatingBarista}
                      className="w-full py-3 px-4 rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-700 text-xs font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer"
                    >
                      {isSimulatingBarista ? (
                        <div className="w-4 h-4 border-2 border-stone-600 border-t-transparent rounded-full animate-spin" />
                      ) : (
                        <>
                          <RefreshCw className="w-3.5 h-3.5 text-stone-600" />
                          <span>Barista View: Mark Order Completed (Awards Stamp)</span>
                        </>
                      )}
                    </button>
                    <p className="text-[11px] text-stone-400 text-center mt-1.5">
                      Simulates barista completing order to trigger business rules: visit count +1 & stamp awarded.
                    </p>
                  </div>
                )}
              </div>
            )}

            {/* Quick Actions */}
            <div className="space-y-2.5">
              <Link
                to={`/order?table=${tableNumber}`}
                className="w-full py-4 px-6 rounded-2xl bg-white border border-stone-200/80 shadow-xs text-stone-900 font-bold text-sm flex items-center justify-between active:scale-98 transition-all hover:border-stone-300"
              >
                <div className="flex items-center gap-2.5">
                  <ShoppingBag className="w-5 h-5 text-stone-500" />
                  <span>Order More Drinks & Treats</span>
                </div>
                <ArrowRight className="w-4 h-4 text-stone-400" />
              </Link>

              <div className="flex items-center justify-between px-2 pt-2 text-xs text-stone-500">
                <span>Saved on device as {deviceCustomer.name}</span>
                <button
                  onClick={clearDeviceCustomer}
                  className="text-stone-400 hover:text-stone-700 underline cursor-pointer"
                >
                  Not you? Switch
                </button>
              </div>
            </div>
          </>
        )}
      </main>
    </div>
  );
};
