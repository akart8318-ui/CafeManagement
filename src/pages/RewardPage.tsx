import React, { useState, useEffect } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { useCafe } from '../context/CafeContext';
import { db } from '../lib/db';
import { Reward, Customer } from '../types/database';
import { Header } from '../components/Header';
import { GLOBE_GOOGLE_REVIEW_URL, GLOBE_INSTAGRAM_URL } from '../lib/mockData';
import {
  Sparkles,
  Gift,
  Copy,
  Check,
  Star,
  ExternalLink,
  Coffee,
  CheckCircle2,
  Heart,
  Instagram,
} from 'lucide-react';
import confetti from 'canvas-confetti';

export const RewardPage: React.FC = () => {
  const [searchParams] = useSearchParams();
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

        if (!matchedReward && deviceCustomer) {
          const custRewards = await db.getCustomerRewards(cafe.id, deviceCustomer.id);
          matchedReward = custRewards[0] || null;
        }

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

  useEffect(() => {
    if (reward && reward.status === 'active') {
      const end = Date.now() + 1.2 * 1000;
      const colors = ['#173A2C', '#D4A13E', '#10B981', '#FAF4E6'];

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

  const handleReviewClick = async () => {
    if (!cafe) return;
    setReviewClicked(true);

    try {
      await db.logReviewClick(cafe.id, customer?.id || deviceCustomer?.id);
      const targetUrl = cafe.google_review_link || GLOBE_GOOGLE_REVIEW_URL;
      window.open(targetUrl, '_blank', 'noopener,noreferrer');
    } catch (e) {
      console.error('Failed to log review click:', e);
    }
  };

  const isRedeemed = reward?.status === 'redeemed';
  const customerName = customer?.name || deviceCustomer?.name || 'Valued Guest';
  const instagramUrl = cafe?.instagram_url || GLOBE_INSTAGRAM_URL;

  return (
    <div className="min-h-screen bg-[#FAF4E6] pb-28">
      <Header showTableBadge={false} />

      <main className="max-w-md mx-auto px-4 pt-5 space-y-5">
        {loading ? (
          <div className="space-y-5 animate-pulse">
            <div className="rounded-3xl border border-[#D4A13E]/30 bg-white p-6 space-y-4">
              <div className="h-4 w-32 bg-stone-200 rounded mx-auto" />
              <div className="h-16 w-full bg-stone-100 rounded-2xl" />
            </div>
          </div>
        ) : !reward ? (
          <div className="bg-white rounded-3xl p-6 sm:p-8 border border-[#D4A13E]/40 shadow-soft text-center space-y-4">
            <div className="w-14 h-14 rounded-2xl bg-[#173A2C] text-[#D4A13E] flex items-center justify-center mx-auto shadow-soft">
              <Gift className="w-7 h-7" />
            </div>
            <div>
              <h3 className="text-base font-bold text-[#173A2C]">
                {codeParam ? `Voucher "${codeParam}" Not Found` : 'No Active Free Drink Reward Found'}
              </h3>
              <p className="text-xs text-stone-500 max-w-xs mx-auto mt-1 leading-relaxed">
                {codeParam
                  ? 'Double check the code provided by the cafe, or view your stamp card to see your current progress.'
                  : `Collect ${cafe?.stamp_target || 5} stamps on any orders to earn a FREE-XXXX voucher for 1 Free Tea!`}
              </p>
            </div>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-2 pt-2">
              <Link
                to="/card"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 py-3.5 px-5 rounded-2xl bg-[#173A2C] text-[#FAF4E6] font-bold text-xs shadow-soft"
              >
                <Coffee className="w-4 h-4 text-[#D4A13E]" />
                <span>View Stamp Card</span>
              </Link>
              <Link
                to="/order?table=1"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 py-3.5 px-5 rounded-2xl bg-stone-100 hover:bg-stone-200 text-[#173A2C] font-bold text-xs"
              >
                <span>Browse Menu</span>
              </Link>
            </div>
          </div>
        ) : (
          <>
            {/* CELEBRATION HEADER */}
            <div className="text-center space-y-1.5 pt-2">
              <div className="w-16 h-16 rounded-full bg-[#FAF4E6] p-1 ring-2 ring-[#D4A13E] mx-auto shadow-gold overflow-hidden">
                <img
                  src={cafe?.logo_url || '/globe-logo.png'}
                  alt="Globe Bakers & Cafe"
                  className="w-full h-full object-cover rounded-full"
                />
              </div>
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#173A2C] text-[#D4A13E] text-xs font-extrabold uppercase tracking-wider">
                <Sparkles className="w-3.5 h-3.5" />
                <span>Stamp Target Reached!</span>
              </div>
              <h1 className="text-2xl font-serif font-bold text-[#173A2C] tracking-tight">
                {isRedeemed ? 'Free Tea Voucher' : 'Your Free Tea is Ready!'}
              </h1>
              <p className="text-xs text-stone-600">
                Congratulations <span className="font-bold text-[#173A2C]">{customerName}</span>, thank you for loving {cafe?.name}.
              </p>
            </div>

            {/* VOUCHER CARD */}
            <div
              className={`relative overflow-hidden rounded-3xl border-2 p-6 text-center shadow-float transition-all ${
                isRedeemed
                  ? 'bg-stone-100 border-stone-300 text-stone-500'
                  : 'bg-gradient-to-b from-[#173A2C] via-[#123023] to-[#0F281E] border-[#D4A13E] text-[#FAF4E6]'
              }`}
            >
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold mb-4">
                {isRedeemed ? (
                  <span className="flex items-center gap-1.5 text-stone-600 bg-stone-200 px-3 py-1 rounded-full">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Redeemed on {new Date(reward.redeemed_at || reward.created_at).toLocaleDateString()}</span>
                  </span>
                ) : (
                  <span className="flex items-center gap-1.5 bg-[#D4A13E] text-[#0F281E] px-3 py-1 rounded-full shadow-inner animate-pulse font-extrabold">
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Active Voucher • Ready to Claim</span>
                  </span>
                )}
              </div>

              <div className="my-2">
                <p className="text-[11px] uppercase tracking-widest text-[#D4A13E] font-bold">
                  Voucher Code
                </p>
                <div
                  className={`mt-1 font-mono text-3xl sm:text-4xl font-black tracking-wider py-2 px-5 rounded-2xl select-all inline-block border-2 ${
                    isRedeemed
                      ? 'border-stone-300 bg-stone-200/60 line-through text-stone-400'
                      : 'border-dashed border-[#D4A13E] bg-[#0F281E] text-[#FAF4E6]'
                  }`}
                >
                  {reward.code}
                </div>
              </div>

              {!isRedeemed && (
                <button
                  onClick={handleCopyCode}
                  className="mt-3 px-4 py-2 rounded-xl bg-[#0F281E] hover:bg-[#D4A13E] hover:text-[#0F281E] border border-[#D4A13E]/60 text-[#FAF4E6] text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  {copied ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                      <span className="text-emerald-400">Code Copied!</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5 text-[#D4A13E]" />
                      <span>Copy Code</span>
                    </>
                  )}
                </button>
              )}

              <div className="mt-5 pt-4 border-t border-white/15 text-xs text-[#FAF4E6]/80 space-y-1">
                <p className="font-semibold text-[#D4A13E]">
                  {isRedeemed
                    ? 'This voucher has been redeemed at the counter.'
                    : 'Show this screen or quote this code at Globe Bakers counter.'}
                </p>
                <p className="text-[11px] text-[#FAF4E6]/65">
                  Valid for 1 Complimentary Tea (Hot Tea or Kulhad Tea)
                </p>
              </div>
            </div>

            {/* GOOGLE REVIEW & INSTAGRAM */}
            <div className="bg-white rounded-3xl p-5 border border-[#D4A13E]/50 shadow-xs space-y-3">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-2xl bg-[#FAF4E6] text-[#C48F2D] border border-[#D4A13E] flex items-center justify-center shrink-0">
                  <Star className="w-5 h-5 fill-[#D4A13E] text-[#C48F2D]" />
                </div>
                <div>
                  <h3 className="font-bold text-[#173A2C] text-sm">
                    Enjoying {cafe?.name}?
                  </h3>
                  <p className="text-xs text-stone-600 mt-0.5 leading-relaxed">
                    A quick 5-star Google review &amp; Instagram follow helps our BKT heritage cafe since 1969 grow!
                  </p>
                </div>
              </div>

              <button
                onClick={handleReviewClick}
                className="w-full py-3.5 px-4 rounded-2xl bg-[#173A2C] text-[#FAF4E6] border border-[#D4A13E] font-extrabold text-sm shadow-soft active:scale-[0.98] transition-all flex items-center justify-center gap-2 cursor-pointer"
              >
                <div className="flex items-center gap-0.5">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Star key={i} className="w-4 h-4 fill-[#D4A13E] text-[#D4A13E]" />
                  ))}
                </div>
                <span className="ml-1">Leave a Google review</span>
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
                <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-800 text-xs font-semibold flex items-center gap-2">
                  <Heart className="w-4 h-4 text-rose-500 fill-rose-500 shrink-0" />
                  <span>Thank you! Your click was recorded and means the world to our team.</span>
                </div>
              )}

              <p className="text-[11px] text-stone-400 text-center">
                * Note: Your reward is 100% free and never conditional on a review.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3 pt-1">
              <Link
                to="/order?table=1"
                className="py-3.5 px-4 rounded-2xl bg-white border border-[#D4A13E]/40 text-[#173A2C] font-bold text-xs flex items-center justify-center gap-1.5 shadow-2xs"
              >
                <Coffee className="w-4 h-4 text-[#C48F2D]" />
                <span>Order Drink</span>
              </Link>
              <Link
                to="/card"
                className="py-3.5 px-4 rounded-2xl bg-white border border-[#D4A13E]/40 text-[#173A2C] font-bold text-xs flex items-center justify-center gap-1.5 shadow-2xs"
              >
                <Sparkles className="w-4 h-4 text-[#C48F2D]" />
                <span>My Stamp Card</span>
              </Link>
            </div>
          </>
        )}
      </main>
    </div>
  );
};
