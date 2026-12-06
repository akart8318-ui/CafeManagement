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
    <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#173A2C] via-[#133024] to-[#0F281E] text-[#FAF4E6] p-6 shadow-float border-2 border-[#D4A13E]/70">
      {/* Background decorative watermark */}
      <div className="absolute -right-10 -bottom-10 opacity-10 pointer-events-none">
        <img src={cafe.logo_url || '/globe-logo.png'} alt="" className="w-52 h-52 rounded-full object-cover" />
      </div>

      {/* Top Card Branding & Greeting */}
      <div className="flex items-start justify-between relative z-10 mb-6">
        <div>
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-[#D4A13E]" />
            <span className="text-[11px] font-extrabold uppercase tracking-widest text-[#D4A13E]">
              {cafe.name} Club
            </span>
          </div>
          <h2 className="text-2xl font-serif font-bold mt-1 text-[#FAF4E6] tracking-tight">
            Hi {customer.name.split(' ')[0]} 👋
          </h2>
          <p className="text-xs text-[#FAF4E6]/70 mt-0.5">
            Member since{' '}
            {new Date(customer.created_at).toLocaleDateString(undefined, {
              month: 'short',
              year: 'numeric',
            })}{' '}
            • {customer.visit_count} visits
          </p>
        </div>

        <div className="px-3 py-1.5 rounded-full text-xs font-extrabold bg-[#D4A13E] text-[#0F281E] shadow-gold flex items-center gap-1.5 shrink-0">
          <Sparkles className="w-3.5 h-3.5" />
          <span>
            {currentStamps}/{stampTarget}
          </span>
        </div>
      </div>

      {/* STAMP CIRCLES CONTAINER */}
      <div className="bg-[#0F281E]/90 rounded-2xl p-4 border border-[#D4A13E]/40 backdrop-blur-xs relative z-10">
        <div className="flex items-center justify-between gap-2">
          {Array.from({ length: stampTarget }, (_, i) => {
            const isFilled = i < currentStamps;
            const isLast = i === stampTarget - 1;

            return (
              <div key={i} className="flex-1 flex flex-col items-center gap-1.5">
                <div
                  className={`w-10 h-10 sm:w-12 sm:h-12 aspect-square rounded-full flex items-center justify-center transition-all duration-300 relative select-none ${
                    isFilled
                      ? 'bg-[#D4A13E] text-[#0F281E] shadow-gold scale-105 ring-2 ring-[#FAF4E6]/50'
                      : 'border-2 border-dashed border-[#D4A13E]/40 bg-[#173A2C]/60 text-[#D4A13E]/60'
                  }`}
                >
                  {isFilled ? (
                    <div className="relative flex items-center justify-center animate-in zoom-in-75 duration-200">
                      <Coffee className="w-6 h-6 stroke-[2.3]" />
                      <div className="absolute -bottom-1 -right-1 w-4 h-4 rounded-full bg-[#173A2C] text-[#D4A13E] flex items-center justify-center border border-[#D4A13E]">
                        <Check className="w-3 h-3 stroke-[3]" />
                      </div>
                    </div>
                  ) : isLast ? (
                    <Gift className="w-5 h-5 text-[#D4A13E]" />
                  ) : (
                    <span className="text-xs font-extrabold text-[#FAF4E6]/70">
                      {i + 1}
                    </span>
                  )}
                </div>
                <span className="text-[10px] font-bold text-[#D4A13E]">
                  {isLast ? 'FREE' : `#${i + 1}`}
                </span>
              </div>
            );
          })}
        </div>

        {/* Progress Bar */}
        <div className="mt-4 pt-3 border-t border-white/10">
          <div className="w-full bg-[#173A2C] h-2 rounded-full overflow-hidden">
            <div
              className="h-full rounded-full transition-all duration-500 bg-[#D4A13E]"
              style={{ width: `${(currentStamps / stampTarget) * 100}%` }}
            />
          </div>
        </div>
      </div>

      {/* Bottom Motivational Text */}
      <div className="mt-5 text-center relative z-10">
        {isComplete ? (
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-2xl bg-[#D4A13E]/20 border border-[#D4A13E] text-[#D4A13E] text-sm font-bold">
            <Sparkles className="w-4 h-4" />
            <span>Target reached! 1 Free Tea reward unlocked!</span>
          </div>
        ) : (
          <p className="text-base font-extrabold text-[#FAF4E6] tracking-tight">
            <span className="underline decoration-2 underline-offset-4 decoration-[#D4A13E] text-[#D4A13E]">
              {remaining} more order{remaining === 1 ? '' : 's'}
            </span>{' '}
            = 1 Free Tea
          </p>
        )}
        <p className="text-xs text-[#FAF4E6]/70 mt-1">
          Order any item to earn 1 stamp • Complete {stampTarget} stamps for 1 Free Tea
        </p>
      </div>

      {onSimulateStamp && !isComplete && (
        <div className="mt-4 pt-3 border-t border-white/10 text-center relative z-10">
          <button
            onClick={onSimulateStamp}
            className="text-[11px] text-[#D4A13E]/90 hover:text-[#D4A13E] underline cursor-pointer"
          >
            ⚡ Test: Simulate Barista Stamping Order
          </button>
        </div>
      )}
    </div>
  );
};
