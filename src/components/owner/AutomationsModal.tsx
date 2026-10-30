import React, { useState } from 'react';
import { useCafe } from '../../context/CafeContext';
import { db } from '../../lib/db';
import { Customer } from '../../types/database';
import {
  Calendar,
  Clock,
  Sparkles,
  Play,
  CheckCircle2,
  AlertCircle,
  X,
  MessageSquare,
  Gift,
  Star,
  Users,
  Shield,
  ArrowRight,
  Send,
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { formatPhoneDisplay } from '../../lib/phone';

interface AutomationsModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAutomationsRun?: () => void;
}

export const AutomationsModal: React.FC<AutomationsModalProps> = ({
  isOpen,
  onClose,
  onAutomationsRun,
}) => {
  const { cafe } = useCafe();
  const [isRunning, setIsRunning] = useState(false);
  const [report, setReport] = useState<any | null>(null);

  // Inbound WhatsApp Simulator State
  const [simPhone, setSimPhone] = useState('+919876500001');
  const [simText, setSimText] = useState('STOP');
  const [simResult, setSimResult] = useState<any | null>(null);
  const [isSimulating, setIsSimulating] = useState(false);

  if (!isOpen) return null;

  const handleRunJobs = async () => {
    if (!cafe) return;
    setIsRunning(true);
    setReport(null);

    try {
      const res = await db.runDailyAutomations(cafe.id);
      setReport(res);
      confetti({ particleCount: 70, spread: 60 });
      if (onAutomationsRun) onAutomationsRun();
    } catch (err: any) {
      setReport({ success: false, error: err?.message || 'Execution error' });
    } finally {
      setIsRunning(false);
    }
  };

  const handleSimulateReply = async () => {
    setIsSimulating(true);
    setSimResult(null);

    try {
      const res = await db.handleCustomerReply(simPhone, simText);
      setSimResult(res);
      if (onAutomationsRun) onAutomationsRun();
    } catch (e: any) {
      setSimResult({ success: false, reply: e?.message || 'Simulation failed' });
    } finally {
      setIsSimulating(false);
    }
  };

  const cafeTimezone = cafe?.timezone || 'Europe/London';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-xs p-4 animate-in fade-in duration-150">
      <div
        className="w-full max-w-2xl bg-stone-850 rounded-3xl border border-stone-800 shadow-float overflow-hidden flex flex-col text-white max-h-[90vh]"
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-4 border-b border-stone-800 flex items-center justify-between bg-stone-900/60">
          <div className="flex items-center gap-3">
            <div
              className="w-10 h-10 rounded-2xl flex items-center justify-center text-white"
              style={{ backgroundColor: 'var(--accent-color, #E06D53)' }}
            >
              <Calendar className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-extrabold text-white leading-tight">
                Daily Scheduled Automations
              </h2>
              <p className="text-xs text-stone-400">
                Runs automatically in {cafeTimezone} timezone at 09:00 AM daily
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-stone-800 text-stone-400 hover:text-white flex items-center justify-center transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="p-6 overflow-y-auto space-y-6">
          {/* THE 3 SCHEDULED JOBS CARDS */}
          <div className="space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-stone-400">
              Active Daily Scheduled Jobs (Timezone: {cafeTimezone})
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {/* Job (a) */}
              <div className="p-4 bg-stone-900 rounded-2xl border border-stone-800 space-y-2">
                <div className="flex items-center gap-2 text-amber-400 font-bold text-xs">
                  <Clock className="w-4 h-4" />
                  <span>Job (a): Come-back</span>
                </div>
                <h4 className="font-extrabold text-sm text-white">
                  Inactive {cafe?.comeback_days || 21}+ Days
                </h4>
                <p className="text-[11px] text-stone-400 leading-relaxed">
                  Dispatches a free coffee on favourite item. Skips anyone messaged in past 14 days.
                </p>
                <span className="inline-block px-2 py-0.5 rounded-md bg-stone-800 text-[10px] font-bold text-emerald-400">
                  Consent = true only
                </span>
              </div>

              {/* Job (b) */}
              <div className="p-4 bg-stone-900 rounded-2xl border border-stone-800 space-y-2">
                <div className="flex items-center gap-2 text-rose-400 font-bold text-xs">
                  <Gift className="w-4 h-4" />
                  <span>Job (b): Birthday</span>
                </div>
                <h4 className="font-extrabold text-sm text-white">
                  Customer Birthdays
                </h4>
                <p className="text-[11px] text-stone-400 leading-relaxed">
                  Sends personalized treat on customer's birthday (in {cafeTimezone}). 30-day voucher validity.
                </p>
                <span className="inline-block px-2 py-0.5 rounded-md bg-stone-800 text-[10px] font-bold text-emerald-400">
                  1x per year max
                </span>
              </div>

              {/* Job (c) */}
              <div className="p-4 bg-stone-900 rounded-2xl border border-stone-800 space-y-2">
                <div className="flex items-center gap-2 text-blue-400 font-bold text-xs">
                  <Star className="w-4 h-4" />
                  <span>Job (c): Review 2h</span>
                </div>
                <h4 className="font-extrabold text-sm text-white">
                  2nd Visit Follow-up
                </h4>
                <p className="text-[11px] text-stone-400 leading-relaxed">
                  Dispatches 2 hours after a customer's 2nd completed visit. Links to Google Review.
                </p>
                <span className="inline-block px-2 py-0.5 rounded-md bg-stone-800 text-[10px] font-bold text-emerald-400">
                  visit_count = 2
                </span>
              </div>
            </div>
          </div>

          {/* TRIGGER JOBS NOW BUTTON */}
          <div className="p-4 bg-stone-900/90 rounded-2xl border border-stone-800 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div>
              <p className="font-bold text-sm text-white">Trigger Scheduled Jobs Engine</p>
              <p className="text-xs text-stone-400">
                Executes all three daily jobs right now and logs results into offers/reviews.
              </p>
            </div>
            <button
              onClick={handleRunJobs}
              disabled={isRunning}
              className="py-3 px-5 rounded-xl font-bold text-xs text-white shadow-soft active:scale-95 transition-all flex items-center gap-2 cursor-pointer disabled:opacity-50 shrink-0"
              style={{ backgroundColor: 'var(--accent-color, #E06D53)' }}
            >
              {isRunning ? (
                <>
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  <span>Executing Jobs...</span>
                </>
              ) : (
                <>
                  <Play className="w-4 h-4 fill-white" />
                  <span>⚡ Run Daily Automations Now</span>
                </>
              )}
            </button>
          </div>

          {/* REPORT RESULTS */}
          {report && (
            <div className="p-4 bg-stone-900 rounded-2xl border border-stone-700 text-xs space-y-3 animate-in fade-in">
              <div className="flex items-center justify-between">
                <span className="font-extrabold text-sm text-emerald-400 flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Automations Executed Successfully!</span>
                </span>
                <span className="text-[11px] text-stone-400 font-mono">
                  {new Date(report.timestamp || Date.now()).toLocaleTimeString()}
                </span>
              </div>

              <div className="grid grid-cols-3 gap-2 text-center">
                <div className="p-2 bg-stone-950 rounded-xl">
                  <span className="text-lg font-black text-white">{report.comeback_offers_sent || 0}</span>
                  <span className="block text-[10px] text-stone-400 uppercase font-bold">Comeback Sent</span>
                </div>
                <div className="p-2 bg-stone-950 rounded-xl">
                  <span className="text-lg font-black text-white">{report.birthday_offers_sent || 0}</span>
                  <span className="block text-[10px] text-stone-400 uppercase font-bold">Birthdays Sent</span>
                </div>
                <div className="p-2 bg-stone-950 rounded-xl">
                  <span className="text-lg font-black text-white">{report.review_requests_sent || 0}</span>
                  <span className="block text-[10px] text-stone-400 uppercase font-bold">Reviews Asked</span>
                </div>
              </div>

              {report.details && report.details.length > 0 && (
                <div className="pt-2 border-t border-stone-800 space-y-1">
                  <span className="text-[10px] font-bold text-stone-400 uppercase">Recent Dispatches</span>
                  {report.details.slice(0, 4).map((d: any, idx: number) => (
                    <div key={idx} className="flex items-center justify-between text-[11px] text-stone-300">
                      <span>• {d.customer} ({d.job})</span>
                      <span className="font-mono text-amber-400">{d.code || 'Google link'}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* INBOUND WHATSAPP "STOP" REPLY SIMULATOR */}
          <div className="p-5 bg-stone-900 rounded-3xl border border-stone-800 space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h4 className="font-extrabold text-sm text-white flex items-center gap-2">
                  <Shield className="w-4 h-4 text-emerald-400" />
                  <span>Inbound WhatsApp Opt-Out Simulator ("STOP")</span>
                </h4>
                <p className="text-xs text-stone-400 mt-0.5">
                  Rule: If a customer replies <strong>STOP</strong>, their marketing consent is set to <strong>false</strong> immediately.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 pt-1">
              <div className="sm:col-span-5">
                <label className="block text-[10px] font-bold text-stone-400 uppercase mb-1">
                  Customer Phone
                </label>
                <input
                  type="text"
                  value={simPhone}
                  onChange={e => setSimPhone(e.target.value)}
                  placeholder="+919876500001"
                  className="w-full px-3 py-2 bg-stone-950 border border-stone-700 rounded-xl text-white font-mono text-xs"
                />
              </div>

              <div className="sm:col-span-4">
                <label className="block text-[10px] font-bold text-stone-400 uppercase mb-1">
                  Incoming Message Body
                </label>
                <input
                  type="text"
                  value={simText}
                  onChange={e => setSimText(e.target.value)}
                  placeholder="STOP"
                  className="w-full px-3 py-2 bg-stone-950 border border-stone-700 rounded-xl text-white font-mono font-bold text-xs"
                />
              </div>

              <div className="sm:col-span-3 flex items-end">
                <button
                  onClick={handleSimulateReply}
                  disabled={isSimulating}
                  className="w-full py-2.5 px-3 rounded-xl bg-stone-800 hover:bg-stone-750 text-white font-bold text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer border border-stone-700"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Simulate Reply</span>
                </button>
              </div>
            </div>

            {simResult && (
              <div
                className={`p-3.5 rounded-xl border text-xs space-y-1 animate-in fade-in ${
                  simResult.success && simResult.marketing_consent === false
                    ? 'bg-rose-950/60 border-rose-500/80 text-rose-200'
                    : 'bg-emerald-950/60 border-emerald-500/80 text-emerald-200'
                }`}
              >
                <p className="font-bold flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4" />
                  <span>
                    {simResult.marketing_consent === false
                      ? `Opt-out Verified: ${simResult.customer_name || 'Customer'}'s marketing_consent set to FALSE`
                      : `Opt-in Verified: ${simResult.customer_name || 'Customer'}'s marketing_consent set to TRUE`}
                  </span>
                </p>
                <p className="text-[11px] opacity-90 pl-5">
                  Automated WhatsApp reply: "{simResult.reply}"
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
