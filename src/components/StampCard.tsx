import React from 'react';
import { Coffee, Gift, Check, Sparkles } from 'lucide-react';
import { Cafe, Customer, Stamp } from '../types/database';

interface StampCardProps {
  cafe: Cafe;
  customer: Customer;
  stamps: Stamp[];
  onSimulateStamp?: () => void;
}

export const StampCard: React.FC<StampCardProps> = ({
  cafe,
  customer,
  stamps,
  onSimulateStamp,
}) => {
  const stampTarget = cafe.stamp_target || 5;
  const currentStamps = Math.min(stamps.length, stampTarget);
  const remaining = Math.max(0, stampTarget - currentStamps);
  const isComplete = currentStamps >= stampTarget;

  return (
    <div className="relative overflow-hidden rounded-3xl bg-linear-to-br from-stone-900 via-stone-850 to-stone-900 text-white p-6 shadow-float border border-stone-800">
      {/* Background decorative watermark */}
      <div className="absolute -right-12 -bottom-12 opacity-5 pointer-events-none">
        <Coffee className="w-64 h-64 text-white" />
      </div>

      {/* Top Card Branding & Greeting */}
      <div className="flex items-start justify-between relative z-10 mb-6">
        <div>
          <div className="flex items-center gap-2">
            <span
              className="w-2.5 h-2.5 rounded-full"
              style={{ backgroundColor: 'var(--accent-color, #E06D53)' }}
            />
            <span className="text-xs font-bold uppercase tracking-wider text-stone-400">
              {cafe.name} Club
            </span>
          </div>
          <h2 className="text-2xl font-black mt-1 text-white tracking-tight">
            Hi {customer.name.split(' ')[0]} 👋
          </h2>
          <p className="text-xs text-stone-400 mt-0.5">
            Member since {new Date(customer.created_at).toLocaleDateString(undefined, { month: 'short', year: 'numeric' })} • {customer.visit_count} visits
          </p>
        </div>

        <div
          className="px-3 py-1.5 rounded-full text-xs font-bold text-white shadow-inner flex items-center gap-1.5"
          style={{ backgroundColor: 'var(--accent-color, #E06D53)' }}
        >
          <Sparkles className="w-3.5 h-3.5" />
          <span>{currentStamps}/{stampTarget}</span>
        </div>
      </div>

      {/* STAMP CIRCLES CONTAINER */}
      <div className="bg-stone-800/80 rounded-2xl p-4 border border-stone-700/60 backdrop-blur-xs relative z-10">
        <div className="flex items-center justify-between gap-2">
          {Array.from({ length: stampTarget }, (_, i) => {
            const isFilled = i < currentStamps;
            const isLast = i === stampTarget - 1;

            return (
              <div key={i} className="flex-1 flex flex-col items-center gap-1.5">
                <div
                  className={`w-10 h-10 sm:w-12 sm:h-12 aspect-square rounded-full flex items-center justify-center transition-all duration-300 relative select-none ${
                    isFilled
                      ? 'shadow-md scale-105 text-white ring-2 ring-white/30'
                      : 'border-2 border-dashed border-stone-600 bg-stone-900/60 text-stone-500'
                  }`}
                  style={{
                    backgroundColor: isFilled
                      ? 'var(--accent-color, #E06D53)'
                      : undefined,
                  }}
                >
                  {isFilled ? (
                    <div className="relative flex items-center justify-center animate-in zoom-in-75 duration-200">
                      <Coffee className="w-6 h-6 stroke-[2.2]" />
                      <div className="absolute -bottom-1 -right-1 w-4 h-4 rounded-full bg-stone-900 text-emerald-400 flex items-center justify-center border border-emerald-500">
                        <Check className="w-3 h-3 stroke-[3]" />
                      </div>
                    </div>
                  ) : isLast ? (
                    <Gift className="w-5 h-5 text-stone-500" />
                  ) : (
                    <span className="text-xs font-extrabold text-stone-400">
                      {i + 1}
                    </span>
                  )}
                </div>
                <span className="text-[10px] font-bold text-stone-400">
                  {isLast ? 'FREE' : `#${i + 1}`}
                </span>
              </div>
            );
          })}
        </div>

        {/* Progress Bar */}
        <div className="mt-4 pt-3 border-t border-stone-700/60">
          <div className="w-full bg-stone-900 h-2 rounded-full overflow-hidden">
            <div
              className="h-full rounded-full transition-all duration-500"
              style={{
                width: `${(currentStamps / stampTarget) * 100}%`,
                backgroundColor: 'var(--accent-color, #E06D53)',
              }}
            />
          </div>
        </div>
      </div>

      {/* Bottom Motivational Text (Prompt Requirement: "X more coffees = 1 free") */}
      <div className="mt-5 text-center relative z-10">
        {isComplete ? (
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-2xl bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 text-sm font-bold">
            <Sparkles className="w-4 h-4" />
            <span>Target reached! 1 free coffee reward unlocked!</span>
          </div>
        ) : (
          <p className="text-base font-extrabold text-white tracking-tight">
            <span
              className="underline decoration-2 underline-offset-4"
              style={{ textDecorationColor: 'var(--accent-color, #E06D53)' }}
            >
              {remaining} more coffee{remaining === 1 ? '' : 's'}
            </span>{' '}
            = 1 free
          </p>
        )}
        <p className="text-xs text-stone-400 mt-1">
          Collect stamps automatically on every coffee & specialty drink order
        </p>
      </div>

      {/* Interactive simulation helper for demonstration */}
      {onSimulateStamp && !isComplete && (
        <div className="mt-4 pt-3 border-t border-stone-800 text-center relative z-10">
          <button
            onClick={onSimulateStamp}
            className="text-[11px] text-stone-400 hover:text-white underline cursor-pointer"
          >
            ⚡ Test: Simulate Barista Stamping Order
          </button>
        </div>
      )}
    </div>
  );
};
