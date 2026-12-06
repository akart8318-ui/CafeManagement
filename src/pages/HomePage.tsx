import React from 'react';
import { Link } from 'react-router-dom';
import { useCafe } from '../context/CafeContext';
import { GLOBE_INSTAGRAM_URL, GLOBE_GOOGLE_REVIEW_URL } from '../lib/mockData';
import {
  QrCode,
  Sparkles,
  Store,
  ArrowRight,
  CheckCircle2,
  Gift,
  Shield,
  Instagram,
  Star,
} from 'lucide-react';

export const HomePage: React.FC = () => {
  const { cafe, isSupabase } = useCafe();
  const instagramUrl = cafe?.instagram_url || GLOBE_INSTAGRAM_URL;
  const googleReviewUrl = cafe?.google_review_link || GLOBE_GOOGLE_REVIEW_URL;

  return (
    <div className="min-h-screen bg-[#FAF4E6] flex flex-col justify-between p-4 py-8 max-w-md mx-auto">
      <div className="space-y-5">
        {/* Brand Header */}
        <div className="bg-[#173A2C] text-[#FAF4E6] rounded-3xl p-6 text-center space-y-3 border-2 border-[#D4A13E] shadow-float relative overflow-hidden">
          <div className="w-20 h-20 rounded-full bg-[#FAF4E6] p-1 ring-2 ring-[#D4A13E] mx-auto shadow-gold overflow-hidden">
            <img
              src={cafe?.logo_url || '/globe-logo.png'}
              alt="Globe Bakers & Cafe Logo"
              className="w-full h-full object-cover rounded-full"
            />
          </div>
          <div>
            <p className="text-[10px] font-extrabold uppercase tracking-[0.22em] text-[#D4A13E]">
              {cafe?.tagline || 'BAKERS & CAFE · BKT · SINCE 1969'}
            </p>
            <h1 className="text-2xl font-serif font-bold text-[#FAF4E6] tracking-tight mt-1">
              {cafe?.name || 'Globe Bakers & Cafe, BKT'}
            </h1>
            <p className="text-xs text-[#FAF4E6]/80 font-medium mt-1">
              QR Table Ordering • Digital Stamp Card • Automated WhatsApp
            </p>
          </div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#0F281E] border border-[#D4A13E]/40 text-[#FAF4E6] text-[11px] font-semibold">
            <span
              className={`w-2 h-2 rounded-full ${
                isSupabase ? 'bg-emerald-400 animate-pulse' : 'bg-[#D4A13E]'
              }`}
            />
            <span>{isSupabase ? 'Supabase Cloud Connected' : 'Globe Live Mode (117 Items • ₹ INR)'}</span>
          </div>

          <div className="flex items-center justify-center gap-2 pt-1">
            <a
              href={instagramUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="px-3 py-1.5 rounded-full bg-[#0F281E] border border-[#D4A13E]/50 text-[#FAF4E6] text-[11px] font-bold inline-flex items-center gap-1.5 hover:bg-[#D4A13E] hover:text-[#0F281E] transition-colors"
            >
              <Instagram className="w-3.5 h-3.5" />
              <span>@globe__cafe_bkt</span>
            </a>
            <a
              href={googleReviewUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="px-3 py-1.5 rounded-full bg-[#0F281E] border border-[#D4A13E]/50 text-[#D4A13E] text-[11px] font-bold inline-flex items-center gap-1.5 hover:bg-[#D4A13E] hover:text-[#0F281E] transition-colors"
            >
              <Star className="w-3.5 h-3.5 fill-current" />
              <span>Google Review</span>
            </a>
          </div>
        </div>

        {/* Portals & Screens */}
        <div className="space-y-2.5">
          <div className="text-xs font-extrabold text-[#173A2C]/70 uppercase tracking-wider px-1">
            Customer Screens
          </div>

          <Link
            to="/order?table=4"
            className="p-4 bg-white rounded-2xl border border-[#D4A13E]/50 shadow-xs hover:border-[#173A2C] active:scale-98 transition-all flex items-center justify-between group"
          >
            <div className="flex items-center gap-3.5">
              <div className="w-11 h-11 rounded-2xl bg-[#173A2C] text-[#D4A13E] flex items-center justify-center shrink-0 shadow-soft">
                <QrCode className="w-5 h-5" />
              </div>
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#C48F2D] block">
                  Customer View • Table QR Menu
                </span>
                <h3 className="font-extrabold text-[#173A2C] text-sm">
                  /order?table=4
                </h3>
                <p className="text-xs text-stone-500 mt-0.5">
                  Veg / Non-Veg menu, Half &amp; Full portions, UPI payment &amp; Google Review
                </p>
              </div>
            </div>
            <ArrowRight className="w-5 h-5 text-stone-400 group-hover:text-[#173A2C] transition-colors shrink-0" />
          </Link>

          <Link
            to="/card"
            className="p-4 bg-white rounded-2xl border border-[#D4A13E]/50 shadow-xs hover:border-[#173A2C] active:scale-98 transition-all flex items-center justify-between group"
          >
            <div className="flex items-center gap-3.5">
              <div className="w-11 h-11 rounded-2xl bg-[#0F281E] text-[#D4A13E] flex items-center justify-center shrink-0 shadow-soft">
                <Sparkles className="w-5 h-5" />
              </div>
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#C48F2D] block">
                  Customer View • Loyalty &amp; Payment
                </span>
                <h3 className="font-extrabold text-[#173A2C] text-sm">
                  /card (Globe Coffee Club)
                </h3>
                <p className="text-xs text-stone-500 mt-0.5">
                  Digital stamp card, live order tracker &amp; post-payment Google review
                </p>
              </div>
            </div>
            <ArrowRight className="w-5 h-5 text-stone-400 group-hover:text-[#173A2C] transition-colors shrink-0" />
          </Link>

          <Link
            to="/reward?code=FREE-8492"
            className="p-4 bg-white rounded-2xl border border-[#D4A13E]/50 shadow-xs hover:border-[#173A2C] active:scale-98 transition-all flex items-center justify-between group"
          >
            <div className="flex items-center gap-3.5">
              <div className="w-11 h-11 rounded-2xl bg-[#D4A13E] text-[#0F281E] flex items-center justify-center shrink-0 shadow-soft">
                <Gift className="w-5 h-5" />
              </div>
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#C48F2D] block">
                  Customer View • Rewards
                </span>
                <h3 className="font-extrabold text-[#173A2C] text-sm">
                  /reward (Free Drink Voucher)
                </h3>
                <p className="text-xs text-stone-500 mt-0.5">
                  Voucher celebration, Google review CTA &amp; Instagram follow
                </p>
              </div>
            </div>
            <ArrowRight className="w-5 h-5 text-stone-400 group-hover:text-[#173A2C] transition-colors shrink-0" />
          </Link>

          <div className="text-xs font-extrabold text-[#173A2C]/70 uppercase tracking-wider px-1 pt-2">
            Staff, Owner &amp; Super Admin Portals
          </div>

          <Link
            to="/owner/dashboard"
            className="p-4 bg-[#173A2C] rounded-2xl border border-[#D4A13E]/70 shadow-soft text-[#FAF4E6] active:scale-98 transition-all flex items-center justify-between group"
          >
            <div className="flex items-center gap-3.5">
              <div className="w-11 h-11 rounded-2xl bg-[#D4A13E] text-[#0F281E] flex items-center justify-center shrink-0">
                <Store className="w-5 h-5" />
              </div>
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#D4A13E] block">
                  Owner &amp; Kitchen Portal
                </span>
                <h3 className="font-extrabold text-white text-sm">
                  /owner/dashboard
                </h3>
                <p className="text-xs text-[#FAF4E6]/75 mt-0.5">
                  Live orders board, KPIs, QR codes, comeback offers &amp; settings
                </p>
              </div>
            </div>
            <ArrowRight className="w-5 h-5 text-[#D4A13E] shrink-0" />
          </Link>

          <Link
            to="/super-admin"
            className="p-4 bg-gradient-to-r from-[#0F281E] to-[#173A2C] rounded-2xl border-2 border-[#D4A13E] shadow-float text-[#FAF4E6] active:scale-98 transition-all flex items-center justify-between group"
          >
            <div className="flex items-center gap-3.5">
              <div className="w-11 h-11 rounded-2xl bg-[#D4A13E] text-[#0F281E] flex items-center justify-center shrink-0 font-black">
                <Shield className="w-5 h-5" />
              </div>
              <div>
                <span className="text-[10px] font-extrabold uppercase tracking-widest text-[#D4A13E] block">
                  Master Control • Passcode: 1969
                </span>
                <h3 className="font-extrabold text-white text-sm">
                  /super-admin (Super Admin Portal)
                </h3>
                <p className="text-xs text-[#FAF4E6]/80 mt-0.5">
                  Edit cafe branding, logo, 117+ menu items, stamps &amp; full automated WhatsApp
                </p>
              </div>
            </div>
            <ArrowRight className="w-5 h-5 text-[#D4A13E] shrink-0" />
          </Link>
        </div>

        {/* Checklist */}
        <div className="bg-white rounded-2xl p-4 border border-[#D4A13E]/40 text-xs space-y-1.5 text-[#173A2C]/80">
          <p className="font-bold text-[#173A2C]">Globe Bakers &amp; Cafe Features Ready:</p>
          <div className="flex items-center gap-2 text-emerald-800">
            <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-700" />
            <span>117 Veg &amp; Non-Veg items with Half/Full pricing</span>
          </div>
          <div className="flex items-center gap-2 text-emerald-800">
            <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-700" />
            <span>Google Review prompt after payment + Instagram link</span>
          </div>
          <div className="flex items-center gap-2 text-emerald-800">
            <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-700" />
            <span>Automated WhatsApp (Order Confirm, Ready, Stamps &amp; Daily Jobs)</span>
          </div>
        </div>
      </div>

      <div className="pt-6 text-center text-xs text-[#173A2C]/60 font-medium">
        Globe Bakers &amp; Cafe, BKT • Since 1969
      </div>
    </div>
  );
};
