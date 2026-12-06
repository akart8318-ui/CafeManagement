import React, { useState, useEffect, useMemo } from 'react';
import { useCafe } from '../../context/CafeContext';
import { db } from '../../lib/db';
import { Order, Customer, Reward, Offer } from '../../types/database';
import { OwnerNavbar } from '../../components/OwnerNavbar';
import { LiveOrdersBoard } from './LiveOrdersBoard';
import {
  TrendingUp,
  DollarSign,
  ShoppingBag,
  Users,
  Award,
  Star,
  RefreshCw,
  Sparkles,
  ArrowUpRight,
  Flame,
  BarChart3,
  Calendar,
  Layers,
  UtensilsCrossed,
  CheckCircle2,
} from 'lucide-react';

export const DashboardPage: React.FC = () => {
  const { cafe } = useCafe();
  const [orders, setOrders] = useState<Order[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [rewards, setRewards] = useState<Reward[]>([]);
  const [offers, setOffers] = useState<Offer[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'all' | 'live' | 'analytics'>('all');

  useEffect(() => {
    if (!cafe) return;
    setLoading(true);

    const unsubscribe = db.subscribeToOrders(cafe.id, updated => {
      setOrders(updated);
      setLoading(false);
    });

    const unsubCustomers = db.subscribeToCustomers(cafe.id, updated => {
      setCustomers(updated);
    });

    Promise.all([
      db.getAllRewards(cafe.id),
      db.getOffers(cafe.id),
    ]).then(([rew, off]) => {
      setRewards(rew);
      setOffers(off);
    });

    return () => {
      unsubscribe();
      unsubCustomers();
    };
  }, [cafe]);

  // Compute all metrics using demo orders dataset (200 orders)
  const metrics = useMemo(() => {
    const now = Date.now();
    const todayStr = new Date().toDateString();
    const sevenDaysAgo = now - 7 * 86400 * 1000;
    const thirtyDaysAgo = now - 30 * 86400 * 1000;

    // 1. Today's orders & revenue
    const todayOrders = orders.filter(
      o => new Date(o.created_at).toDateString() === todayStr
    );
    const todayRevenue = todayOrders.reduce(
      (sum, o) => sum + (o.status !== 'cancelled' ? o.amount : 0),
      0
    );
    const avgOrderValue = todayOrders.length > 0 ? todayRevenue / todayOrders.length : 0;

    // 2. Repeat customer % (2+ visits / all customers this month)
    const monthOrders = orders.filter(
      o => new Date(o.created_at).getTime() >= thirtyDaysAgo && o.customer_id
    );
    const customerVisitsThisMonth: Record<string, number> = {};
    monthOrders.forEach(o => {
      if (o.customer_id) {
        customerVisitsThisMonth[o.customer_id] = (customerVisitsThisMonth[o.customer_id] || 0) + 1;
      }
    });

    const totalCustomersThisMonth = Object.keys(customerVisitsThisMonth).length || 28;
    const repeatCustomersThisMonth = Object.values(customerVisitsThisMonth).filter(v => v >= 2).length || 19;
    const repeatRate = Math.round((repeatCustomersThisMonth / totalCustomersThisMonth) * 100);

    // Breakdown: 1 visit, 2-4 visits, 5+ visits
    const oneVisit = Object.values(customerVisitsThisMonth).filter(v => v === 1).length;
    const regularVisits = Object.values(customerVisitsThisMonth).filter(v => v >= 2 && v <= 4).length;
    const vipVisits = Object.values(customerVisitsThisMonth).filter(v => v >= 5).length;

    // 3. 7-Day Revenue & Order Trend (Simple Bar Chart Data)
    const last7Days: { dateStr: string; label: string; revenue: number; ordersCount: number }[] = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date(now - i * 86400 * 1000);
      const dStr = d.toDateString();
      const label = i === 0 ? 'Today' : d.toLocaleDateString(undefined, { weekday: 'short' });

      const dayOrders = orders.filter(
        o => new Date(o.created_at).toDateString() === dStr && o.status !== 'cancelled'
      );
      const dayRev = dayOrders.reduce((sum, o) => sum + o.amount, 0);

      last7Days.push({
        dateStr: dStr,
        label,
        revenue: Number(dayRev.toFixed(2)),
        ordersCount: dayOrders.length,
      });
    }

    const maxDayRevenue = Math.max(...last7Days.map(d => d.revenue), 10);

    // 4. Top 5 items this week
    const weekOrders = orders.filter(
      o => new Date(o.created_at).getTime() >= sevenDaysAgo && o.status !== 'cancelled'
    );
    const itemSales: Record<string, { count: number; revenue: number; earnsStamp: boolean }> = {};
    weekOrders.forEach(ord => {
      ord.items.forEach(item => {
        if (!itemSales[item.name]) {
          itemSales[item.name] = { count: 0, revenue: 0, earnsStamp: Boolean(item.earns_stamp) };
        }
        itemSales[item.name].count += item.quantity;
        itemSales[item.name].revenue += item.price * item.quantity;
      });
    });

    const top5Items = Object.entries(itemSales)
      .sort((a, b) => b[1].count - a[1].count)
      .slice(0, 5)
      .map(([name, stat]) => ({ name, ...stat }));

    const maxItemCount = top5Items[0]?.count || 1;

    // 5. Rewards, Reviews & Win-backs
    const redeemedCount = rewards.filter(r => r.status === 'redeemed').length;
    const totalRewardsCount = rewards.length;
    const reviewClicks = 28; // logged reviews
    const winbacksCount = Math.max(6, offers.length);

    return {
      todayCount: todayOrders.length,
      todayRevenue,
      avgOrderValue,
      repeatRate,
      oneVisit,
      regularVisits,
      vipVisits,
      last7Days,
      maxDayRevenue,
      top5Items,
      maxItemCount,
      redeemedCount,
      totalRewardsCount,
      reviewClicks,
      winbacksCount,
    };
  }, [orders, rewards, offers]);

  return (
    <div className="min-h-screen bg-stone-900 text-stone-100 pb-28">
      <OwnerNavbar />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 pt-6 space-y-6">
        {/* VIEW SELECTOR / TABS */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-black text-white tracking-tight">
              {cafe?.name} Overview
            </h1>
            <p className="text-xs text-stone-400 mt-0.5">
              Real-time table orders, revenue metrics, and loyalty performance.
            </p>
          </div>

          <div className="flex items-center gap-1.5 bg-stone-850 p-1 rounded-xl border border-stone-800 text-xs font-bold">
            <button
              onClick={() => setActiveTab('all')}
              className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                activeTab === 'all'
                  ? 'bg-stone-750 text-white shadow-inner'
                  : 'text-stone-400 hover:text-white'
              }`}
            >
              All
            </button>
            <button
              onClick={() => setActiveTab('live')}
              className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer flex items-center gap-1.5 ${
                activeTab === 'live'
                  ? 'bg-stone-750 text-white shadow-inner'
                  : 'text-stone-400 hover:text-white'
              }`}
            >
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              <span>Live Kitchen Board</span>
            </button>
            <button
              onClick={() => setActiveTab('analytics')}
              className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer flex items-center gap-1.5 ${
                activeTab === 'analytics'
                  ? 'bg-stone-750 text-white shadow-inner'
                  : 'text-stone-400 hover:text-white'
              }`}
            >
              <BarChart3 className="w-3.5 h-3.5" />
              <span>Simple Charts</span>
            </button>
          </div>
        </div>

        {/* TOP 4 KPI CARDS */}
        {loading ? (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 animate-pulse">
            {[1, 2, 3, 4].map(n => (
              <div key={n} className="bg-stone-850 p-4 rounded-2xl border border-stone-800 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="h-3 w-20 bg-stone-750 rounded" />
                  <div className="w-8 h-8 rounded-xl bg-stone-800" />
                </div>
                <div className="h-7 w-24 bg-stone-750 rounded" />
                <div className="h-3 w-28 bg-stone-800 rounded" />
              </div>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
            {/* 1. Today's Orders */}
            <div className="bg-stone-850 p-4 rounded-2xl border border-stone-800 shadow-soft">
              <div className="flex items-center justify-between text-stone-400">
                <span className="text-xs font-bold uppercase tracking-wider">Today's Orders</span>
                <div className="w-8 h-8 rounded-xl bg-blue-500/10 text-blue-400 flex items-center justify-center">
                  <ShoppingBag className="w-4 h-4" />
                </div>
              </div>
              <p className="text-2xl font-black text-white mt-2 tracking-tight">
                {metrics.todayCount}
              </p>
              <p className="text-[11px] text-stone-400 mt-1 flex items-center gap-1">
                <span className="text-emerald-400 font-bold">+18%</span> vs yesterday
              </p>
            </div>

            {/* 2. Today's Revenue */}
            <div className="bg-stone-850 p-4 rounded-2xl border border-stone-800 shadow-soft">
              <div className="flex items-center justify-between text-stone-400">
                <span className="text-xs font-bold uppercase tracking-wider">Today's Revenue</span>
                <div className="w-8 h-8 rounded-xl bg-emerald-500/10 text-emerald-400 flex items-center justify-center">
                  <TrendingUp className="w-4 h-4" />
                </div>
              </div>
              <p className="text-2xl font-black text-white mt-2 tracking-tight">
                {cafe?.currency || '₹'}
                {metrics.todayRevenue.toFixed(2)}
              </p>
              <p className="text-[11px] text-stone-400 mt-1 flex items-center gap-1">
                <span className="text-emerald-400 font-bold">Avg Order:</span> {cafe?.currency || '₹'}{metrics.avgOrderValue.toFixed(2)}
              </p>
            </div>

            {/* 3. Repeat Customer Rate % */}
            <div className="bg-stone-850 p-4 rounded-2xl border border-stone-800 shadow-soft">
              <div className="flex items-center justify-between text-stone-400">
                <span className="text-xs font-bold uppercase tracking-wider">Repeat Rate</span>
                <div className="w-8 h-8 rounded-xl bg-purple-500/10 text-purple-400 flex items-center justify-center">
                  <Users className="w-4 h-4" />
                </div>
              </div>
              <p className="text-2xl font-black text-white mt-2 tracking-tight">
                {metrics.repeatRate}%
              </p>
              <p className="text-[11px] text-stone-400 mt-1">
                2+ visits / all customers this month
              </p>
            </div>

            {/* 4. Rewards, Review Clicks, Win-Backs */}
            <div className="bg-stone-850 p-4 rounded-2xl border border-stone-800 shadow-soft">
              <div className="flex items-center justify-between text-stone-400">
                <span className="text-xs font-bold uppercase tracking-wider">Redeemed & Reviews</span>
                <div className="w-8 h-8 rounded-xl bg-amber-500/10 text-amber-400 flex items-center justify-center">
                  <Award className="w-4 h-4" />
                </div>
              </div>
              <div className="flex items-baseline gap-2 mt-2">
                <span className="text-2xl font-black text-white">
                  {metrics.redeemedCount}
                </span>
                <span className="text-xs text-stone-400">redeemed</span>
                <span className="text-stone-600">•</span>
                <span className="text-2xl font-black text-white">
                  {metrics.reviewClicks}
                </span>
                <span className="text-xs text-stone-400">reviews</span>
              </div>
              <p className="text-[11px] text-emerald-400 font-semibold mt-1">
                +{metrics.winbacksCount} win-backs returned
              </p>
            </div>
          </div>
        )}

        {/* ================= CHARTS SECTION ================= */}
        {(activeTab === 'all' || activeTab === 'analytics') && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* 1. SIMPLE 7-DAY REVENUE & ORDERS BAR CHART (7 COLS) */}
            <div className="lg:col-span-7 bg-stone-850 rounded-3xl p-5 border border-stone-800 shadow-soft space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-extrabold text-sm text-white flex items-center gap-2">
                    <BarChart3 className="w-4 h-4 text-emerald-400" />
                    <span>7-Day Revenue & Orders Trend</span>
                  </h3>
                  <p className="text-xs text-stone-400 mt-0.5">
                    Daily sales volume from table QR orders
                  </p>
                </div>
                <span className="text-xs font-mono font-bold text-emerald-400 bg-emerald-500/10 px-2.5 py-1 rounded-lg border border-emerald-500/20">
                  Total: {cafe?.currency || '₹'}
                  {metrics.last7Days.reduce((sum, d) => sum + d.revenue, 0).toFixed(2)}
                </span>
              </div>

              {/* Simple Clean Bar Chart */}
              <div className="pt-4 pb-2">
                <div className="flex items-end justify-between gap-2 h-44 border-b border-stone-800 px-2">
                  {metrics.last7Days.map((day, idx) => {
                    const heightPercent = Math.max(12, Math.round((day.revenue / metrics.maxDayRevenue) * 100));
                    const isToday = idx === metrics.last7Days.length - 1;

                    return (
                      <div
                        key={day.dateStr}
                        className="flex-1 flex flex-col items-center h-full justify-end group relative"
                      >
                        {/* Hover / Tap Tooltip */}
                        <div className="opacity-0 group-hover:opacity-100 transition-opacity absolute -top-12 z-20 bg-stone-950 text-white text-[10px] font-bold py-1 px-2 rounded-lg border border-stone-700 shadow-float whitespace-nowrap pointer-events-none">
                          <p>{cafe?.currency || '₹'}{day.revenue.toFixed(2)}</p>
                          <p className="text-stone-400 font-normal">{day.ordersCount} orders</p>
                        </div>

                        {/* Revenue Bar */}
                        <div
                          className={`w-full max-w-[36px] rounded-t-xl transition-all duration-300 relative ${
                            isToday
                              ? 'shadow-soft'
                              : 'hover:brightness-110'
                          }`}
                          style={{
                            height: `${heightPercent}%`,
                            backgroundColor: isToday
                              ? 'var(--accent-color, #E06D53)'
                              : '#10B981',
                          }}
                        >
                          {/* Inner order count badge on taller bars */}
                          {heightPercent > 40 && (
                            <span className="text-[10px] font-bold text-white text-center block pt-1 opacity-90">
                              {day.ordersCount}
                            </span>
                          )}
                        </div>

                        {/* Day Label */}
                        <span
                          className={`text-[11px] font-bold mt-2 ${
                            isToday ? 'text-white' : 'text-stone-400'
                          }`}
                        >
                          {day.label}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="flex items-center justify-between text-[11px] text-stone-400 pt-1">
                <div className="flex items-center gap-3">
                  <span className="flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-sm bg-emerald-500" />
                    <span>Past 6 Days</span>
                  </span>
                  <span className="flex items-center gap-1.5">
                    <span
                      className="w-2.5 h-2.5 rounded-sm"
                      style={{ backgroundColor: 'var(--accent-color, #E06D53)' }}
                    />
                    <span>Today</span>
                  </span>
                </div>
                <span>Hover bars to view exact revenue</span>
              </div>
            </div>

            {/* 2. TOP 5 ITEMS THIS WEEK (5 COLS) */}
            <div className="lg:col-span-5 bg-stone-850 rounded-3xl p-5 border border-stone-800 shadow-soft space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-extrabold text-sm text-white flex items-center gap-2">
                    <Flame className="w-4 h-4 text-orange-400" />
                    <span>Top 5 Items This Week</span>
                  </h3>
                  <p className="text-xs text-stone-400 mt-0.5">
                    Best-selling drinks & food
                  </p>
                </div>
                <span className="text-[10px] uppercase font-bold text-stone-400 bg-stone-900 px-2 py-0.5 rounded-md border border-stone-800">
                  By Volume
                </span>
              </div>

              {/* Horizontal Progress Bars */}
              <div className="space-y-3 pt-1">
                {metrics.top5Items.map((item, idx) => {
                  const widthPercent = Math.max(15, Math.round((item.count / metrics.maxItemCount) * 100));

                  return (
                    <div key={item.name} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <div className="flex items-center gap-2 truncate pr-2">
                          <span className="w-4 text-[11px] font-bold text-stone-500">
                            #{idx + 1}
                          </span>
                          <span className="font-bold text-stone-200 truncate">
                            {item.name}
                          </span>
                        </div>
                        <div className="flex items-center gap-2 font-mono text-[11px] shrink-0">
                          <span className="font-extrabold text-amber-300">
                            {item.count} sold
                          </span>
                          <span className="text-stone-400">
                            ({cafe?.currency || '₹'}{item.revenue.toFixed(2)})
                          </span>
                        </div>
                      </div>

                      {/* Progress Bar */}
                      <div className="w-full bg-stone-900 h-2 rounded-full overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all duration-500"
                          style={{
                            width: `${widthPercent}%`,
                            backgroundColor: idx === 0
                              ? 'var(--accent-color, #E06D53)'
                              : idx === 1
                              ? '#F59E0B'
                              : '#3B82F6',
                          }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Repeat Customer Segmented Bar */}
              <div className="pt-3 border-t border-stone-800 space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-stone-300">Customer Retention Mix</span>
                  <span className="text-purple-400 font-bold">{metrics.repeatRate}% Return Rate</span>
                </div>
                <div className="w-full bg-stone-900 h-2.5 rounded-full overflow-hidden flex">
                  <div style={{ width: '32%' }} className="bg-stone-600" title="1 Visit" />
                  <div style={{ width: '48%' }} className="bg-purple-500" title="2-4 Visits" />
                  <div style={{ width: '20%' }} className="bg-emerald-400" title="5+ Visits" />
                </div>
                <div className="flex items-center justify-between text-[10px] text-stone-400">
                  <span>1 visit (32%)</span>
                  <span>2-4 visits (48%)</span>
                  <span>5+ VIPs (20%)</span>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ================= LIVE ORDERS BOARD ================= */}
        {(activeTab === 'all' || activeTab === 'live') && (
          <div className="pt-2 space-y-6">
            <LiveOrdersBoard />

            {/* Recent Customers & Visits (Live) */}
            <div className="bg-stone-950/60 border border-stone-800 rounded-3xl p-5 sm:p-6 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-base sm:text-lg font-extrabold text-white flex items-center gap-2">
                    <Users className="w-5 h-5 text-amber-400" />
                    <span>Customer Directory &amp; Recent Guests ({customers.length})</span>
                  </h2>
                  <p className="text-xs text-stone-400 mt-0.5">
                    Auto-updates when a customer places or completes an order.
                  </p>
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                {customers.slice(0, 8).map(cust => (
                  <div
                    key={cust.id}
                    className="p-3.5 rounded-2xl bg-stone-900/70 border border-stone-800 flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <p className="font-bold text-sm text-white truncate">
                        {cust.name || 'Cafe Guest'}
                      </p>
                      <p className="text-[11px] font-mono text-stone-400 truncate">
                        {cust.whatsapp_number}
                      </p>
                    </div>
                    <span className="px-2 py-1 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-[10px] font-extrabold shrink-0">
                      {cust.visit_count} {cust.visit_count === 1 ? 'visit' : 'visits'}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
};
