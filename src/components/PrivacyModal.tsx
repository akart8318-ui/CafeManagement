import React from 'react';
import { X, ShieldCheck, Lock, MessageSquare, HeartHandshake, CheckCircle2 } from 'lucide-react';
import { useCafe } from '../context/CafeContext';

interface PrivacyModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const PrivacyModal: React.FC<PrivacyModalProps> = ({ isOpen, onClose }) => {
  const { cafe } = useCafe();

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-xs p-0 sm:p-4 animate-in fade-in duration-200">
      <div
        className="w-full max-w-md bg-white rounded-t-3xl sm:rounded-3xl max-h-[88vh] flex flex-col shadow-float overflow-hidden"
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-stone-100 flex items-center justify-between bg-stone-50/80">
          <div className="flex items-center gap-2.5">
            <div
              className="w-9 h-9 rounded-xl flex items-center justify-center text-white font-bold"
              style={{ backgroundColor: 'var(--accent-color, #E06D53)' }}
            >
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-stone-900 leading-tight">Privacy Notice</h3>
              <p className="text-[11px] text-stone-500 font-medium">{cafe?.name || 'CafeLoop'} • Zero-Spam Policy</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-9 h-9 rounded-full bg-stone-200/80 hover:bg-stone-300 text-stone-600 flex items-center justify-center transition-colors cursor-pointer"
            aria-label="Close privacy notice"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4 text-xs text-stone-600 leading-relaxed">
          {/* Section 1 */}
          <div className="p-3.5 bg-stone-50 rounded-2xl border border-stone-200/70 space-y-1">
            <div className="flex items-center gap-2 font-bold text-stone-900 text-xs">
              <MessageSquare className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>Why We Ask for Your WhatsApp Number</span>
            </div>
            <p className="text-stone-600 text-[11px]">
              We use your international phone number to identify your digital coffee stamp card across visits without requiring passwords or app downloads, and to match your order with table #{cafe?.id ? '' : '1'}.
            </p>
          </div>

          {/* Section 2 */}
          <div className="p-3.5 bg-stone-50 rounded-2xl border border-stone-200/70 space-y-1">
            <div className="flex items-center gap-2 font-bold text-stone-900 text-xs">
              <Lock className="w-4 h-4 text-amber-600 shrink-0" />
              <span>Unticked Marketing Consent by Default</span>
            </div>
            <p className="text-stone-600 text-[11px]">
              The "Send me offers on WhatsApp" checkbox is <strong>unticked by default</strong>. If left unticked, you will still earn stamps and receive free coffee rewards, but you will never receive promotional messages.
            </p>
          </div>

          {/* Section 3 */}
          <div className="p-3.5 bg-stone-50 rounded-2xl border border-stone-200/70 space-y-1">
            <div className="flex items-center gap-2 font-bold text-stone-900 text-xs">
              <CheckCircle2 className="w-4 h-4 text-blue-600 shrink-0" />
              <span>Instant 1-Word Unsubscribe</span>
            </div>
            <p className="text-stone-600 text-[11px]">
              If you opt in, you can unsubscribe at any moment. Simply reply <strong className="text-stone-900 font-mono">STOP</strong> to any WhatsApp message to instantly revoke your marketing consent. Reply <strong className="text-stone-900 font-mono">START</strong> to opt back in.
            </p>
          </div>

          {/* Section 4 */}
          <div className="p-3.5 bg-stone-50 rounded-2xl border border-stone-200/70 space-y-1">
            <div className="flex items-center gap-2 font-bold text-stone-900 text-xs">
              <HeartHandshake className="w-4 h-4 text-rose-600 shrink-0" />
              <span>No Third-Party Sharing or Selling</span>
            </div>
            <p className="text-stone-600 text-[11px]">
              Your details are stored strictly for <strong>{cafe?.name || 'this cafe'}</strong> using secure Supabase database storage with Row-Level Security. We will never sell, rent, or share your contact info with advertisers or data brokers.
            </p>
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-stone-100 bg-stone-50/90">
          <button
            onClick={onClose}
            className="w-full py-3.5 px-5 rounded-2xl text-white font-bold text-sm shadow-soft active:scale-[0.98] transition-all cursor-pointer"
            style={{ backgroundColor: 'var(--accent-color, #E06D53)' }}
          >
            I Understand
          </button>
        </div>
      </div>
    </div>
  );
};
