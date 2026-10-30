import React from 'react';
import { Link } from 'react-router-dom';
import { useCafe } from '../context/CafeContext';
import { Coffee, QrCode, Sparkles, Store, ArrowRight, CheckCircle2, Gift } from 'lucide-react';

export const HomePage: React.FC = () => {
  const { cafe, isSupabase } = useCafe();

  return (
    <div className="min-h-screen bg-stone-100 flex flex-col justify-between p-4 py-8 max-w-md mx-auto">
      <div className="space-y-6">
        {/* Brand Header */}
        <div className="text-center space-y-3 pt-6">
          <div
            className="w-16 h-16 rounded-3xl flex items-center justify-center text-white mx-auto shadow-float"
            style={{ backgroundColor: 'var(--accent-color, #E06D53)' }}
          >
            <Coffee className="w-9 h-9" />
          </div>
          <div>
            <h1 className="text-3xl font-black text-stone-900 tracking-tight">CafeLoop</h1>
            <p className="text-sm text-stone-600 font-medium mt-1">
              Table QR Ordering & Loyalty Stamp Platform
            </p>
          </div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-stone-200/80 text-stone-700 text-xs font-semibold">
            <span className={`w-2 h-2 rounded-full ${isSupabase ? 'bg-emerald-500 animate-pulse' : 'bg-amber-400'}`} />
            <span>{isSupabase ? 'Supabase Connected' : 'Demo Mode (40 Customers • 200 Orders)'}</span>
          </div>
        </div>

        {/* Cafe Info Banner */}
        <div className="bg-white rounded-3xl p-5 border border-stone-200/80 shadow-xs">
          <div className="flex items-center gap-3">
            <div
              className="w-10 h-10 rounded-xl flex items-center justify-center text-white font-bold shrink-0"
              style={{ backgroundColor: 'var(--accent-color, #E06D53)' }}
            >
              ☕
            </div>
            <div>
              <h2 className="font-bold text-stone-900 text-base">{cafe?.name || 'Artisan Roast & Co'}</h2>
              <p className="text-xs text-stone-500">
                Accent: <span className="font-mono">{cafe?.accent_colour}</span> • Currency: {cafe?.currency} • Stamp Target: {cafe?.stamp_target}
              </p>
            </div>
          </div>
        </div>

        {/* Primary Screen Links */}
        <div className="space-y-3">
          <div className="text-xs font-bold text-stone-400 uppercase tracking-wider px-1">
            Ready to Test (Built Screens)
          </div>

          {/* Screen 1: Customer Order */}
          <Link
            to="/order?table=4"
            className="p-4 bg-white rounded-2xl border border-stone-200/80 shadow-xs hover:border-stone-400 active:scale-98 transition-all flex items-center justify-between group"
          >
            <div className="flex items-center gap-3.5">
              <div
                className="w-12 h-12 rounded-2xl flex items-center justify-center text-white shrink-0 shadow-soft"
                style={{ backgroundColor: 'var(--accent-color, #E06D53)' }}
              >
                <QrCode className="w-6 h-6" />
              </div>
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-accent block">
                  Screen 1 • Customer View
                </span>
                <h3 className="font-extrabold text-stone-900 text-base">
                  /order?cafe=ID&table=4
                </h3>
                <p className="text-xs text-stone-500 mt-0.5">
                  Menu with categories, cart with notes, first-visit WhatsApp form & unticked checkbox
                </p>
              </div>
            </div>
            <ArrowRight className="w-5 h-5 text-stone-400 group-hover:text-stone-900 transition-colors shrink-0" />
          </Link>

          {/* Screen 2: Customer Stamp Card */}
          <Link
            to="/card"
            className="p-4 bg-white rounded-2xl border border-stone-200/80 shadow-xs hover:border-stone-400 active:scale-98 transition-all flex items-center justify-between group"
          >
            <div className="flex items-center gap-3.5">
              <div className="w-12 h-12 rounded-2xl bg-stone-900 flex items-center justify-center text-white shrink-0 shadow-soft">
                <Sparkles className="w-6 h-6 text-amber-400" />
              </div>
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-stone-500 block">
                  Screen 2 • Customer View
                </span>
                <h3 className="font-extrabold text-stone-900 text-base">
                  /card (Loyalty Stamp Card)
                </h3>
                <p className="text-xs text-stone-500 mt-0.5">
                  "Hi &#123;name&#125;", {cafe?.stamp_target || 5} circles filled for stamps earned, "X more coffees = 1 free"
                </p>
              </div>
            </div>
            <ArrowRight className="w-5 h-5 text-stone-400 group-hover:text-stone-900 transition-colors shrink-0" />
          </Link>

          {/* Screen 3: Reward Celebration & Google Review */}
          <Link
            to="/reward?code=FREE-8492"
            className="p-4 bg-white rounded-2xl border border-stone-200/80 shadow-xs hover:border-stone-400 active:scale-98 transition-all flex items-center justify-between group"
          >
            <div className="flex items-center gap-3.5">
              <div
                className="w-12 h-12 rounded-2xl flex items-center justify-center text-white shrink-0 shadow-soft"
                style={{ backgroundColor: 'var(--accent-color, #E06D53)' }}
              >
                <Gift className="w-6 h-6" />
              </div>
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-accent block">
                  Screen 3 • Customer View
                </span>
                <h3 className="font-extrabold text-stone-900 text-base">
                  /reward?code=FREE-8492
                </h3>
                <p className="text-xs text-stone-500 mt-0.5">
                  Celebration screen, FREE-XXXX voucher code, and separate Google review click logger
                </p>
              </div>
            </div>
            <ArrowRight className="w-5 h-5 text-stone-400 group-hover:text-stone-900 transition-colors shrink-0" />
          </Link>

          {/* Screen 4: Owner Come-back Offers */}
          <Link
            to="/owner/comeback"
            className="p-4 bg-white rounded-2xl border border-stone-200/80 shadow-xs hover:border-stone-400 active:scale-98 transition-all flex items-center justify-between group"
          >
            <div className="flex items-center gap-3.5">
              <div
                className="w-12 h-12 rounded-2xl flex items-center justify-center text-white shrink-0 shadow-soft"
                style={{ backgroundColor: 'var(--accent-color, #E06D53)' }}
              >
                <Sparkles className="w-6 h-6" />
              </div>
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-accent block">
                  Screen 4 • Owner View
                </span>
                <h3 className="font-extrabold text-stone-900 text-base">
                  /owner/comeback
                </h3>
                <p className="text-xs text-stone-500 mt-0.5">
                  Audience filters (21/30/60 days), template interpolator, and send offers
                </p>
              </div>
            </div>
            <ArrowRight className="w-5 h-5 text-stone-400 group-hover:text-stone-900 transition-colors shrink-0" />
          </Link>

          {/* Screen 5: Owner Login & Live Orders Board */}
          <Link
            to="/owner/dashboard"
            className="p-4 bg-stone-900 rounded-2xl border border-stone-800 shadow-float text-white active:scale-98 transition-all flex items-center justify-between group"
          >
            <div className="flex items-center gap-3.5">
              <div
                className="w-12 h-12 rounded-2xl flex items-center justify-center text-white shrink-0 shadow-soft"
                style={{ backgroundColor: 'var(--accent-color, #E06D53)' }}
              >
                <Store className="w-6 h-6" />
              </div>
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-amber-400 block">
                  Screen 5 • Owner Portal
                </span>
                <h3 className="font-extrabold text-white text-base">
                  /owner/dashboard
                </h3>
                <p className="text-xs text-stone-400 mt-0.5">
                  Live orders columns (New / Preparing / Completed), real-time stamp awards, KPI metrics
                </p>
              </div>
            </div>
            <ArrowRight className="w-5 h-5 text-stone-400 group-hover:text-white transition-colors shrink-0" />
          </Link>

          {/* Settings & Menu Editor */}
          <Link
            to="/owner/settings"
            className="p-4 bg-white rounded-2xl border border-stone-200/80 shadow-xs hover:border-stone-400 active:scale-98 transition-all flex items-center justify-between group"
          >
            <div className="flex items-center gap-3.5">
              <div className="w-12 h-12 rounded-2xl bg-stone-800 flex items-center justify-center text-white shrink-0 shadow-soft">
                <Store className="w-6 h-6 text-amber-400" />
              </div>
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-stone-500 block">
                  Owner Management
                </span>
                <h3 className="font-extrabold text-stone-900 text-base">
                  /owner/settings
                </h3>
                <p className="text-xs text-stone-500 mt-0.5">
                  Cafe details, accent colour picker, menu editor with 86 toggles, stamp target & templates
                </p>
              </div>
            </div>
            <ArrowRight className="w-5 h-5 text-stone-400 group-hover:text-stone-900 transition-colors shrink-0" />
          </Link>

          {/* Printable Table QRs */}
          <Link
            to="/owner/qr"
            className="p-4 bg-white rounded-2xl border border-stone-200/80 shadow-xs hover:border-stone-400 active:scale-98 transition-all flex items-center justify-between group"
          >
            <div className="flex items-center gap-3.5">
              <div
                className="w-12 h-12 rounded-2xl flex items-center justify-center text-white shrink-0 shadow-soft"
                style={{ backgroundColor: 'var(--accent-color, #E06D53)' }}
              >
                <QrCode className="w-6 h-6" />
              </div>
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-accent block">
                  Print & Operations
                </span>
                <h3 className="font-extrabold text-stone-900 text-base">
                  /owner/qr
                </h3>
                <p className="text-xs text-stone-500 mt-0.5">
                  Printable scannable table QR cards for tables 1 to N with cut lines & Wi-Fi details
                </p>
              </div>
            </div>
            <ArrowRight className="w-5 h-5 text-stone-400 group-hover:text-stone-900 transition-colors shrink-0" />
          </Link>
        </div>

        {/* Feature Checklist */}
        <div className="bg-stone-50 rounded-2xl p-4 border border-stone-200 text-xs space-y-2 text-stone-600">
          <p className="font-bold text-stone-900">Completed Features:</p>
          <div className="flex items-center gap-2 text-emerald-700">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>Owner Authentication & Route Guard (`/owner/login`)</span>
          </div>
          <div className="flex items-center gap-2 text-emerald-700">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>Live Orders Board: New ➔ Preparing ➔ Completed (Real-time sync)</span>
          </div>
          <div className="flex items-center gap-2 text-emerald-700">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>Business Rules: visit_count +1, last_visit = now, favourite item updated</span>
          </div>
          <div className="flex items-center gap-2 text-emerald-700">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>Stamp award: +1 stamp if any item earns_stamp, FREE-XXXX voucher when target reached</span>
          </div>
        </div>
      </div>

      <div className="pt-6 text-center text-xs text-stone-400">
        CafeLoop • Mobile-First Table Ordering & Loyalty Platform
      </div>
    </div>
  );
};
