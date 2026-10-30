import React, { useState, useEffect } from 'react';
import { useCafe } from '../../context/CafeContext';
import { db } from '../../lib/db';
import { Reward, Customer } from '../../types/database';
import {
  Gift,
  Search,
  CheckCircle2,
  AlertTriangle,
  X,
  Sparkles,
  User,
  Coffee,
  Clock,
  ArrowRight,
} from 'lucide-react';
import confetti from 'canvas-confetti';

interface RedeemModalProps {
  isOpen: boolean;
  onClose: () => void;
  onRewardRedeemed?: (reward: Reward) => void;
}

export const RedeemModal: React.FC<RedeemModalProps> = ({
  isOpen,
  onClose,
  onRewardRedeemed,
}) => {
  const { cafe } = useCafe();
  const [code, setCode] = useState('');
  const [isSearching, setIsSearching] = useState(false);
  const [result, setResult] = useState<{
    success: boolean;
    reward?: Reward;
    customer?: Customer;
    error?: string;
  } | null>(null);

  const [activeRewards, setActiveRewards] = useState<Reward[]>([]);

  // Load recently generated active rewards for easy 1-click test
  useEffect(() => {
    if (isOpen && cafe) {
      db.getAllRewards(cafe.id).then(all => {
        setActiveRewards(all.filter(r => r.status === 'active'));
      });
      setResult(null);
      setCode('');
    }
  }, [isOpen, cafe]);

  if (!isOpen) return null;

  const handleRedeem = async (codeToRedeem?: string) => {
    const targetCode = (codeToRedeem || code).trim().toUpperCase();
    if (!targetCode) return;

    setIsSearching(true);
    setResult(null);

    try {
      const res = await db.redeemRewardByCode(targetCode);
      setResult(res);

      if (res.success && res.reward) {
        confetti({ particleCount: 80, spread: 70, origin: { y: 0.6 } });
        if (onRewardRedeemed) onRewardRedeemed(res.reward);
        // Refresh list
        if (cafe) {
          const fresh = await db.getAllRewards(cafe.id);
          setActiveRewards(fresh.filter(r => r.status === 'active'));
        }
      }
    } catch (err: any) {
      setResult({ success: false, error: err?.message || 'Failed to process redemption' });
    } finally {
      setIsSearching(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-xs p-4 animate-in fade-in duration-150">
      <div
        className="w-full max-w-md bg-stone-850 rounded-3xl border border-stone-800 shadow-float overflow-hidden flex flex-col text-white"
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-stone-800 flex items-center justify-between bg-stone-900/60">
          <div className="flex items-center gap-2.5">
            <div
              className="w-9 h-9 rounded-xl flex items-center justify-center text-white"
              style={{ backgroundColor: 'var(--accent-color, #E06D53)' }}
            >
              <Gift className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-extrabold text-white leading-tight">
                Redeem Reward Code
              </h2>
              <p className="text-xs text-stone-400">Validate and mark customer free drink voucher</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-stone-800 text-stone-400 hover:text-white flex items-center justify-center transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Content */}
        <div className="p-5 space-y-4">
          {/* Input Form */}
          <form
            onSubmit={e => {
              e.preventDefault();
              handleRedeem();
            }}
            className="space-y-3"
          >
            <div>
              <label className="block text-xs font-bold text-stone-300 uppercase tracking-wider mb-1.5">
                Enter Voucher Code
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={code}
                  onChange={e => setCode(e.target.value.toUpperCase())}
                  placeholder="e.g. FREE-8492"
                  required
                  className="flex-1 px-4 py-3 bg-stone-900 border border-stone-700 rounded-xl text-white font-mono text-base tracking-wider placeholder:text-stone-500 placeholder:font-sans focus:outline-none focus:ring-2 focus:border-transparent uppercase"
                />
                <button
                  type="submit"
                  disabled={isSearching || !code.trim()}
                  className="py-3 px-5 rounded-xl font-bold text-xs text-white shadow-soft active:scale-95 transition-all flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                  style={{ backgroundColor: 'var(--accent-color, #E06D53)' }}
                >
                  {isSearching ? (
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  ) : (
                    <>
                      <span>Redeem</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </>
                  )}
                </button>
              </div>
            </div>
          </form>

          {/* Feedback Result Banner */}
          {result && (
            <div
              className={`p-4 rounded-2xl border text-xs animate-in zoom-in-95 duration-150 ${
                result.success
                  ? 'bg-emerald-950/60 border-emerald-500/80 text-emerald-200'
                  : 'bg-red-950/60 border-red-500/80 text-red-200'
              }`}
            >
              <div className="flex items-start gap-2.5">
                {result.success ? (
                  <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
                ) : (
                  <AlertTriangle className="w-5 h-5 text-red-400 shrink-0 mt-0.5" />
                )}
                <div className="space-y-1">
                  <p className="font-extrabold text-sm">
                    {result.success ? '✓ Code Successfully Redeemed!' : 'Redemption Failed'}
                  </p>
                  <p className="text-xs opacity-90">
                    {result.error ||
                      `Code "${result.reward?.code}" marked redeemed for ${
                        result.customer?.name || 'Customer'
                      }. Free drink confirmed!`}
                  </p>
                  {result.reward?.redeemed_at && (
                    <p className="text-[11px] opacity-75 font-mono">
                      Timestamp: {new Date(result.reward.redeemed_at).toLocaleTimeString()}
                    </p>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Quick Select from Active Customer Rewards */}
          {activeRewards.length > 0 && (
            <div className="space-y-2 pt-2 border-t border-stone-800">
              <span className="text-[11px] font-bold text-stone-400 uppercase tracking-wider block">
                Unclaimed Active Vouchers ({activeRewards.length})
              </span>
              <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
                {activeRewards.map(rew => (
                  <div
                    key={rew.id}
                    className="p-2.5 bg-stone-900 rounded-xl border border-stone-800 flex items-center justify-between text-xs hover:border-stone-700 transition-colors"
                  >
                    <div>
                      <span className="font-mono font-bold text-amber-400 text-sm tracking-wide">
                        {rew.code}
                      </span>
                      <p className="text-[11px] text-stone-400">
                        Unlocked {new Date(rew.created_at).toLocaleDateString()}
                      </p>
                    </div>
                    <button
                      onClick={() => handleRedeem(rew.code)}
                      className="py-1.5 px-3 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs transition-colors cursor-pointer"
                    >
                      Redeem Now
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
