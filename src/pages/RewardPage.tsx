import React, { useState, useEffect } from 'react';
import { useSearchParams, useNavigate, Link } from 'react-router-dom';
import { useCafe } from '../context/CafeContext';
import { db } from '../lib/db';
import { Reward, Customer } from '../types/database';
import { Header } from '../components/Header';
import {
  Sparkles,
  Gift,
  Copy,
  Check,
  Star,
  ExternalLink,
  Coffee,
  ArrowRight,
  ShieldCheck,
  CheckCircle2,
  Clock,
  Heart,
} from 'lucide-react';
import confetti from 'canvas-confetti';

export const RewardPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { cafe, deviceCustomer } = useCafe();

  const [reward, setReward] = useState<Reward | null>(null);
  const [customer, setCustomer] = useState<Customer | null>(null);
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);
  const [reviewClicked, setReviewClicked] = useState(false);

  const codeParam = searchParams.get('code');

  useEffect(() => {
    const fetchReward = async () => {
      if (!cafe) return;
      setLoading(true);

      try {
        let matchedReward: Reward | null = null;

        if (codeParam) {
          matchedReward = await db.getRewardByCode(codeParam);
        }

        // If no code param or not found, check device customer's rewards
        if (!matchedReward && deviceCustomer) {
          const custRewards = await db.getCustomerRewards(cafe.id, deviceCustomer.id);
          matchedReward = custRewards[0] || null;
        }

        // Fallback: check any recent reward for demo
        if (!matchedReward) {
          const allRewards = await db.getAllRewards(cafe.id);
          matchedReward = allRewards[0] || null;
        }

        if (matchedReward) {
          setReward(matchedReward);
          if (matchedReward.customer_id) {
            const cust = await db.getCustomerById(matchedReward.customer_id);
            setCustomer(cust || deviceCustomer);
          }
        }
      } catch (err) {
        console.error('Failed to load reward:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchReward();
  }, [cafe, codeParam, deviceCustomer]);

  // Trigger celebration confetti on mount
  useEffect(() => {
    if (reward && reward.status === 'active') {
      const end = Date.now() + 1.2 * 1000;
      const colors = ['#E06D53', '#F59E0B', '#10B981', '#3B82F6'];

      (function frame() {
        confetti({
          particleCount: 3,
          angle: 60,
          spread: 55,
          origin: { x: 0 },
          colors,
        });
        confetti({
          particleCount: 3,
          angle: 120,
          spread: 55,
          origin: { x: 1 },
          colors,
        });

        if (Date.now() < end) {
          requestAnimationFrame(frame);
        }
      })();
    }
  }, [reward?.id]);

  const handleCopyCode = () => {
    if (!reward) return;
    navigator.clipboard.writeText(reward.code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  // Google Review Click Handler (opens link & logs click, never conditions reward)
  const handleReviewClick = async () => {
    if (!cafe) return;
    setReviewClicked(true);

    try {
      // 1. Log review click in reviews table
      await db.logReviewClick(cafe.id, customer?.id || deviceCustomer?.id);

      // 2. Open Google review link in new tab
      const targetUrl =
        cafe.google_review_link ||
        'https://search.google.com/local/writereview';
      window.open(targetUrl, '_blank', 'noopener,noreferrer');
    } catch (e) {
      console.error('Failed to log review click:', e);
    }
  };

  const isRedeemed = reward?.status === 'redeemed';
  const customerName = customer?.name || deviceCustomer?.name || 'Valued Guest';

  return (
    <div className="min-h-screen bg-stone-100/70 pb-28">
      <Header showTableBadge={false} />

      <main className="max-w-md mx-auto px-4 pt-5 space-y-5">
        {loading ? (
          <div className="space-y-5 animate-pulse">
            <div className="text-center space-y-2 pt-2">
              <div className="w-14 h-14 rounded-2xl bg-stone-200 mx-auto" />
              <div className="h-5 w-36 bg-stone-200 rounded-full mx-auto" />
              <div className="h-7 w-56 bg-stone-200 rounded-md mx-auto" />
              <div className="h-3 w-64 bg-stone-150 rounded mx-auto" />
            </div>

            <div className="rounded-3xl border border-stone-200 bg-white p-6 space-y-4">
              <div className="h-4 w-32 bg-stone-200 rounded mx-auto" />
              <div className="h-16 w-full bg-stone-100 rounded-2xl border-2 border-dashed border-stone-200" />
              <div className="h-3 w-44 bg-stone-150 rounded mx-auto" />
            </div>

            <div className="rounded-3xl border border-stone-200 bg-white p-5 space-y-3">
              <div className="h-4 w-44 bg-stone-200 rounded mx-auto" />
              <div className="h-11 w-full bg-stone-200 rounded-2xl" />
            </div>
          </div>
        ) : !reward ? (
          <div className="bg-white rounded-3xl p-6 sm:p-8 border border-stone-200 shadow-soft text-center space-y-4">
            <div
              className="w-14 h-14 rounded-2xl flex items-center justify-center text-white mx-auto shadow-soft"
              style={{ backgroundColor: 'var(--accent-color, #E06D53)' }}
            >
              <Gift className="w-7 h-7" />
            </div>
            <div>
              <h3 className="text-base font-bold text-stone-900">
                {codeParam ? `Voucher "${codeParam}" Not Found` : 'No Active Free Drink Reward Found'}
              </h3>
              <p className="text-xs text-stone-500 max-w-xs mx-auto mt-1 leading-relaxed">
                {codeParam
                  ? 'Double check the code provided by the cafe, or view your stamp card to see your current progress.'
                  : `Collect ${cafe?.stamp_target || 5} coffee stamps to automatically earn a FREE-XXXX voucher!`}
              </p>
            </div>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-2 pt-2">
              <Link
                to="/card"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 py-3.5 px-5 rounded-2xl text-white font-bold text-xs shadow-soft active:scale-95 transition-all"
                style={{ backgroundColor: 'var(--accent-color, #E06D53)' }}
              >
                <Coffee className="w-4 h-4" />
                <span>View Stamp Card</span>
              </Link>
              <Link
                to="/order?table=1"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 py-3.5 px-5 rounded-2xl bg-stone-100 hover:bg-stone-200 text-stone-700 font-bold text-xs transition-colors"
              >
                <span>Browse Menu</span>
              </Link>
            </div>
          </div>
        ) : (
          <>
            {/* CELEBRATION HEADER */}
            <div className="text-center space-y-1.5 pt-2">
              <div
                className="w-14 h-14 rounded-2xl flex items-center justify-center text-white mx-auto shadow-float animate-in zoom-in-50 duration-300"
                style={{ backgroundColor: 'var(--accent-color, #E06D53)' }}
              >
                <Gift className="w-7 h-7" />
              </div>
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-100 text-amber-900 text-xs font-extrabold uppercase tracking-wider">
                <Sparkles className="w-3.5 h-3.5 text-amber-600" />
                <span>Stamp Target Reached!</span>
              </div>
              <h1 className="text-2xl font-black text-stone-900 tracking-tight">
                {isRedeemed ? 'Free Coffee Voucher' : 'Your Free Coffee is Ready!'}
              </h1>
              <p className="text-xs text-stone-500">
                Congratulations <span className="font-bold text-stone-800">{customerName}</span>, thank you for being a loyal customer at {cafe?.name}.
              </p>
            </div>

            {/* VOUCHER CARD */}
            <div
              className={`relative overflow-hidden rounded-3xl border p-6 text-center shadow-float transition-all ${
                isRedeemed
                  ? 'bg-stone-100 border-stone-300 text-stone-500'
                  : 'bg-linear-to-b from-stone-900 via-stone-850 to-stone-900 border-stone-800 text-white'
              }`}
            >
              {/* Background badge icon */}
              <div className="absolute -right-8 -top-8 opacity-5 pointer-events-none">
                <Coffee className="w-48 h-48 text-white" />
              </div>

              {/* Status Pill */}
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold mb-4">
                {isRedeemed ? (
                  <span className="flex items-center gap-1.5 text-stone-500 bg-stone-200 px-3 py-1 rounded-full">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Redeemed on {new Date(reward.redeemed_at || reward.created_at).toLocaleDateString()}</span>
                  </span>
                ) : (
                  <span
                    className="flex items-center gap-1.5 text-white px-3 py-1 rounded-full shadow-inner animate-pulse"
                    style={{ backgroundColor: 'var(--accent-color, #E06D53)' }}
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Active Voucher • Ready to Claim</span>
                  </span>
                )}
              </div>

              {/* Huge Voucher Code */}
              <div className="my-2">
                <p className="text-[11px] uppercase tracking-widest text-stone-400 font-bold">
                  Voucher Code
                </p>
                <div
                  className={`mt-1 font-mono text-3xl sm:text-4xl font-black tracking-wider py-2 px-4 rounded-2xl select-all inline-block border-2 ${
                    isRedeemed
                      ? 'border-stone-300 bg-stone-200/60 line-through text-stone-400'
                      : 'border-dashed border-stone-700 bg-stone-950/80 text-white'
                  }`}
                >
                  {reward.code}
                </div>
              </div>

              {/* Copy Code button */}
              {!isRedeemed && (
                <button
                  onClick={handleCopyCode}
                  className="mt-3 px-4 py-2 rounded-xl bg-stone-800 hover:bg-stone-750 border border-stone-700 text-stone-200 text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  {copied ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                      <span className="text-emerald-400">Code Copied!</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5 text-stone-400" />
                      <span>Copy Code</span>
                    </>
                  )}
                </button>
              )}

              {/* Instructions */}
              <div className="mt-5 pt-4 border-t border-stone-800/80 text-xs text-stone-400 space-y-1">
                <p className="font-semibold text-stone-300">
                  {isRedeemed
                    ? 'This voucher has been redeemed at the till.'
                    : 'Show this screen or quote this code to your barista.'}
                </p>
                <p className="text-[11px] text-stone-500">
                  Valid for any specialty coffee, tea, or cold brew • No expiration hassle
                </p>
              </div>
            </div>

            {/* SEPARATE GOOGLE REVIEW BUTTON (PROMPT REQUIREMENT) */}
            <div className="bg-white rounded-3xl p-5 border border-stone-200/80 shadow-xs space-y-3">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-2xl bg-amber-50 text-amber-600 border border-amber-200 flex items-center justify-center shrink-0">
                  <Star className="w-5 h-5 fill-amber-400 text-amber-500" />
                </div>
                <div>
                  <h3 className="font-bold text-stone-900 text-sm">
                    Enjoying your coffee at {cafe?.name}?
                  </h3>
                  <p className="text-xs text-stone-500 mt-0.5 leading-relaxed">
                    A quick 5-star Google review helps our small independent cafe thrive and reach more coffee lovers.
                  </p>
                </div>
              </div>

              {/* Review Button */}
              <button
                onClick={handleReviewClick}
                className="w-full py-3.5 px-4 rounded-2xl bg-white hover:bg-stone-50 border-2 border-stone-300 text-stone-900 font-extrabold text-sm shadow-xs active:scale-[0.98] transition-all flex items-center justify-center gap-2 cursor-pointer"
              >
                <div className="flex items-center gap-0.5 text-amber-400">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Star key={i} className="w-4 h-4 fill-amber-400 text-amber-400" />
                  ))}
                </div>
                <span className="ml-1">Leave a Google review</span>
                <ExternalLink className="w-4 h-4 text-stone-400 ml-0.5" />
              </button>

              {reviewClicked && (
                <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-800 text-xs font-semibold flex items-center gap-2 animate-in fade-in duration-200">
                  <Heart className="w-4 h-4 text-rose-500 fill-rose-500 shrink-0" />
                  <span>Thank you! Your click was recorded and means the world to our small team.</span>
                </div>
              )}

              <p className="text-[11px] text-stone-400 text-center">
                * Note: Your reward is 100% free and never conditional on a review.
              </p>
            </div>

            {/* Quick Actions */}
            <div className="grid grid-cols-2 gap-3 pt-1">
              <Link
                to="/order?table=1"
                className="py-3.5 px-4 rounded-2xl bg-white border border-stone-200 text-stone-800 font-bold text-xs flex items-center justify-center gap-1.5 shadow-2xs hover:bg-stone-50 active:scale-95 transition-all"
              >
                <Coffee className="w-4 h-4" />
                <span>Order Drink</span>
              </Link>
              <Link
                to="/card"
                className="py-3.5 px-4 rounded-2xl bg-white border border-stone-200 text-stone-800 font-bold text-xs flex items-center justify-center gap-1.5 shadow-2xs hover:bg-stone-50 active:scale-95 transition-all"
              >
                <Sparkles className="w-4 h-4 text-amber-500" />
                <span>My Stamp Card</span>
              </Link>
            </div>
          </>
        )}
      </main>
    </div>
  );
};
