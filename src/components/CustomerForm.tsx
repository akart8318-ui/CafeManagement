import React, { useState } from 'react';
import { POPULAR_COUNTRIES, formatToInternational, isValidInternationalPhone } from '../lib/phone';
import { Sparkles, MessageSquare, Check, ShieldCheck, Gift, AlertCircle, Info } from 'lucide-react';
import { PrivacyModal } from './PrivacyModal';

export interface CustomerFormData {
  name: string;
  whatsapp_number: string;
  marketing_consent: boolean;
  birthday_day?: number | null;
  birthday_month?: number | null;
}

interface CustomerFormProps {
  initialData?: Partial<CustomerFormData>;
  onSubmit: (data: CustomerFormData) => void;
  submitButtonText?: string;
  isSubmitting?: boolean;
}

export const CustomerForm: React.FC<CustomerFormProps> = ({
  initialData,
  onSubmit,
  submitButtonText = 'Save & Continue',
  isSubmitting = false,
}) => {
  const [name, setName] = useState(initialData?.name || '');
  const [countryCode, setCountryCode] = useState('+91');
  const [phoneRaw, setPhoneRaw] = useState(
    initialData?.whatsapp_number ? initialData.whatsapp_number.replace(/^\+\d{1,3}/, '') : ''
  );
  // Requirement: UNTICKED checkbox "Send me offers on WhatsApp"
  const [marketingConsent, setMarketingConsent] = useState(
    initialData?.marketing_consent ?? false
  );
  const [showBirthday, setShowBirthday] = useState(false);
  const [birthdayDay, setBirthdayDay] = useState<number | undefined>(initialData?.birthday_day || undefined);
  const [birthdayMonth, setBirthdayMonth] = useState<number | undefined>(initialData?.birthday_month || undefined);
  const [error, setError] = useState<string | null>(null);
  const [isPrivacyOpen, setIsPrivacyOpen] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!name.trim()) {
      setError('Please enter your name so the barista knows who this order is for.');
      return;
    }

    if (!phoneRaw.trim()) {
      setError('Please enter your mobile phone number to collect your digital stamps.');
      return;
    }

    const internationalPhone = formatToInternational(phoneRaw, countryCode);
    if (!isValidInternationalPhone(internationalPhone)) {
      setError(
        `Please enter a valid mobile number for ${countryCode} (e.g. 7700 900001). We use this to save your stamps.`
      );
      return;
    }

    onSubmit({
      name: name.trim(),
      whatsapp_number: internationalPhone,
      marketing_consent: marketingConsent,
      birthday_day: birthdayDay,
      birthday_month: birthdayMonth,
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {error && (
        <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-red-700 text-xs font-semibold flex items-start gap-2 animate-in fade-in duration-200">
          <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {/* Name Input */}
      <div>
        <label className="block text-xs font-bold text-stone-700 mb-1.5 uppercase tracking-wider">
          Your Name <span className="text-red-500">*</span>
        </label>
        <input
          type="text"
          value={name}
          onChange={e => setName(e.target.value)}
          placeholder="e.g. Alex Miller"
          required
          className="w-full px-4 py-3.5 bg-stone-50 border border-stone-300 rounded-xl text-stone-900 text-base placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:bg-white transition-all shadow-inner"
          style={{ '--tw-ring-color': 'var(--accent-color, #E06D53)' } as React.CSSProperties}
        />
      </div>

      {/* WhatsApp Number with Country Code */}
      <div>
        <div className="flex items-center justify-between mb-1.5">
          <label className="text-xs font-bold text-stone-700 uppercase tracking-wider flex items-center gap-1.5">
            <MessageSquare className="w-3.5 h-3.5 text-emerald-600" />
            WhatsApp Number <span className="text-red-500">*</span>
          </label>
          <span className="text-[11px] text-stone-400">For stamps & rewards</span>
        </div>

        <div className="flex gap-2">
          {/* Country Code Dropdown */}
          <select
            value={countryCode}
            onChange={e => setCountryCode(e.target.value)}
            className="w-28 px-2 py-3.5 bg-stone-50 border border-stone-300 rounded-xl text-stone-800 text-sm font-semibold focus:outline-none focus:ring-2 focus:bg-white shrink-0"
          >
            {POPULAR_COUNTRIES.map(c => (
              <option key={c.code} value={c.code}>
                {c.flag} {c.code}
              </option>
            ))}
          </select>

          {/* Phone Input */}
          <input
            type="tel"
            value={phoneRaw}
            onChange={e => setPhoneRaw(e.target.value)}
            placeholder="98765 43210"
            required
            className="flex-1 px-4 py-3.5 bg-stone-50 border border-stone-300 rounded-xl text-stone-900 text-base placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:bg-white transition-all shadow-inner"
          />
        </div>
        <p className="mt-1 text-[11px] text-stone-500">
          Stored in international format: <span className="font-mono text-stone-700">{formatToInternational(phoneRaw, countryCode) || `${countryCode}...`}</span>
        </p>
      </div>

      {/* Unticked Checkbox for WhatsApp Marketing Consent */}
      <div className="pt-2 pb-1 space-y-1.5">
        <label className="flex items-start gap-3 p-3.5 bg-stone-50 rounded-xl border border-stone-200 cursor-pointer hover:bg-stone-100/70 active:scale-[0.99] transition-all select-none">
          <div className="relative flex items-center mt-0.5">
            <input
              type="checkbox"
              checked={marketingConsent}
              onChange={e => setMarketingConsent(e.target.checked)}
              className="w-5 h-5 rounded-md border-2 border-stone-300 text-accent focus:ring-accent accent-accent transition-all cursor-pointer"
              style={{ accentColor: 'var(--accent-color, #E06D53)' }}
            />
          </div>
          <div className="flex-1 text-xs">
            <span className="font-bold text-stone-900 block leading-tight">
              Send me offers on WhatsApp
            </span>
            <span className="text-stone-500 mt-0.5 block leading-relaxed">
              Receive free coffee vouchers, secret discounts & come-back treats. Never spam.
            </span>
          </div>
        </label>

        {/* Privacy Notice Link */}
        <div className="flex items-center justify-between px-1 text-[11px] text-stone-500">
          <span className="flex items-center gap-1">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
            <span>Zero spam • Reply STOP anytime</span>
          </span>
          <button
            type="button"
            onClick={() => setIsPrivacyOpen(true)}
            className="text-stone-600 hover:text-stone-900 font-semibold underline underline-offset-2 flex items-center gap-1 cursor-pointer transition-colors"
          >
            <span>Privacy Notice</span>
          </button>
        </div>
      </div>

      {/* Optional Birthday expander */}
      <div className="pt-1">
        {!showBirthday ? (
          <button
            type="button"
            onClick={() => setShowBirthday(true)}
            className="text-xs text-stone-500 hover:text-stone-800 flex items-center gap-1 font-medium transition-colors"
          >
            <Gift className="w-3.5 h-3.5 text-amber-500" />
            <span>+ Add birthday for a free birthday coffee</span>
          </button>
        ) : (
          <div className="p-3 bg-amber-50/60 border border-amber-200/80 rounded-xl space-y-2">
            <div className="flex items-center gap-1.5 text-xs font-bold text-amber-900">
              <Gift className="w-4 h-4 text-amber-600" />
              <span>Birthday Treat Club</span>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[11px] font-semibold text-amber-800 mb-1">Day</label>
                <select
                  value={birthdayDay || ''}
                  onChange={e => setBirthdayDay(e.target.value ? Number(e.target.value) : undefined)}
                  className="w-full px-2 py-2 bg-white border border-amber-200 rounded-lg text-xs"
                >
                  <option value="">Select day</option>
                  {Array.from({ length: 31 }, (_, i) => i + 1).map(d => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-amber-800 mb-1">Month</label>
                <select
                  value={birthdayMonth || ''}
                  onChange={e => setBirthdayMonth(e.target.value ? Number(e.target.value) : undefined)}
                  className="w-full px-2 py-2 bg-white border border-amber-200 rounded-lg text-xs"
                >
                  <option value="">Select month</option>
                  {[
                    'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
                    'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'
                  ].map((m, idx) => (
                    <option key={m} value={idx + 1}>
                      {m}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Device Memory Notice */}
      <div className="flex items-center gap-2 text-[11px] text-stone-500 px-1">
        <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
        <span>We will remember you on this phone for 1-tap ordering next time.</span>
      </div>

      {/* Large Tap Target Button */}
      <button
        type="submit"
        disabled={isSubmitting}
        className="w-full py-4 px-6 rounded-2xl text-white font-bold text-base shadow-soft hover:shadow-float active:scale-[0.98] transition-all flex items-center justify-center gap-2 mt-4 cursor-pointer"
        style={{ backgroundColor: 'var(--accent-color, #E06D53)' }}
      >
        {isSubmitting ? (
          <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
        ) : (
          <>
            <Sparkles className="w-5 h-5" />
            <span>{submitButtonText}</span>
          </>
        )}
      </button>
      {/* Privacy Notice Modal */}
      <PrivacyModal isOpen={isPrivacyOpen} onClose={() => setIsPrivacyOpen(false)} />
    </form>
  );
};
