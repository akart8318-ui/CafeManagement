import React, { useState } from 'react';
import { NavLink, Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useCafe } from '../context/CafeContext';
import { RedeemModal } from './owner/RedeemModal';
import { AutomationsModal } from './owner/AutomationsModal';
import {
  UtensilsCrossed,
  Users,
  Settings,
  QrCode,
  LogOut,
  ExternalLink,
  Gift,
  Calendar,
  Shield,
} from 'lucide-react';

export const OwnerNavbar: React.FC = () => {
  const { logout } = useAuth();
  const { cafe, isSupabase } = useCafe();
  const navigate = useNavigate();
  const [isRedeemOpen, setIsRedeemOpen] = useState(false);
  const [isAutomationsOpen, setIsAutomationsOpen] = useState(false);

  const handleLogout = async () => {
    await logout();
    navigate('/owner/login');
  };

  const navLinks = [
    { to: '/owner/dashboard', label: 'Live Orders & Board', icon: UtensilsCrossed },
    { to: '/owner/comeback', label: 'Come-Back Winbacks', icon: Users },
    { to: '/owner/settings', label: 'Settings', icon: Settings },
    { to: '/owner/qr', label: 'Table QRs', icon: QrCode },
  ];

  return (
    <>
      <header className="bg-[#0F281E] border-b-2 border-[#D4A13E]/60 sticky top-0 z-30 text-[#FAF4E6]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="flex items-center justify-between h-16">
            {/* Brand & Cafe Name */}
            <div className="flex items-center gap-3">
              <Link to="/owner/dashboard" className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-full bg-[#FAF4E6] p-0.5 ring-2 ring-[#D4A13E] overflow-hidden shrink-0">
                  <img
                    src={cafe?.logo_url || '/globe-logo.png'}
                    alt={cafe?.name || 'Globe Bakers & Cafe'}
                    className="w-full h-full object-cover rounded-full"
                  />
                </div>
                <div>
                  <span className="font-serif font-bold text-base tracking-tight block leading-tight text-[#FAF4E6]">
                    {cafe?.name || 'Globe Bakers & Cafe, BKT'}
                  </span>
                  <span className="text-[10px] uppercase font-bold text-[#D4A13E] tracking-widest">
                    Owner Portal
                  </span>
                </div>
              </Link>

              <span className="hidden lg:inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#173A2C] text-[11px] font-semibold text-[#FAF4E6]/90 border border-[#D4A13E]/40 ml-2">
                <span className={`w-2 h-2 rounded-full ${isSupabase ? 'bg-emerald-400 animate-pulse' : 'bg-[#D4A13E]'}`} />
                <span>{isSupabase ? 'Supabase Live' : 'Demo Store'}</span>
              </span>
            </div>

            {/* Desktop Navigation Links */}
            <nav className="hidden md:flex items-center gap-1">
              {navLinks.map(({ to, label, icon: Icon }) => (
                <NavLink
                  key={to}
                  to={to}
                  className={({ isActive }) =>
                    `flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-bold transition-all ${
                      isActive
                        ? 'bg-[#173A2C] text-[#D4A13E] border border-[#D4A13E]/50 shadow-inner'
                        : 'text-[#FAF4E6]/75 hover:text-white hover:bg-[#173A2C]/60'
                    }`
                  }
                >
                  <Icon className="w-4 h-4" />
                  <span>{label}</span>
                </NavLink>
              ))}
            </nav>

            {/* Right Actions */}
            <div className="flex items-center gap-2">
              <Link
                to="/super-admin"
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#173A2C] hover:bg-[#1E4A39] text-[#D4A13E] border border-[#D4A13E]/50 text-xs font-bold transition-all"
                title="Open Super Admin Portal"
              >
                <Shield className="w-3.5 h-3.5" />
                <span className="hidden xl:inline">Super Admin</span>
              </Link>

              <button
                onClick={() => setIsAutomationsOpen(true)}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#173A2C] hover:bg-[#1E4A39] text-[#FAF4E6] border border-white/15 text-xs font-bold transition-all cursor-pointer"
                title="Manage daily scheduled WhatsApp automations"
              >
                <Calendar className="w-3.5 h-3.5 text-[#D4A13E]" />
                <span className="hidden sm:inline">Automations</span>
              </button>

              <button
                onClick={() => setIsRedeemOpen(true)}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#D4A13E] hover:brightness-105 text-[#0F281E] text-xs font-extrabold transition-all cursor-pointer shadow-gold"
                title="Redeem customer reward voucher"
              >
                <Gift className="w-3.5 h-3.5" />
                <span>Redeem Code</span>
              </button>

              <Link
                to="/order?table=1"
                target="_blank"
                className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#173A2C] hover:bg-[#1E4A39] text-[#FAF4E6]/90 text-xs font-semibold border border-white/15 transition-colors"
                title="Open customer order page"
              >
                <span>Customer View</span>
                <ExternalLink className="w-3.5 h-3.5 text-[#D4A13E]" />
              </Link>

              <button
                onClick={handleLogout}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#173A2C]/60 hover:bg-red-950/70 text-stone-300 hover:text-red-300 text-xs font-semibold transition-colors cursor-pointer"
                title="Sign Out"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Logout</span>
              </button>
            </div>
          </div>

          {/* Mobile Navigation Bar */}
          <div className="md:hidden flex items-center justify-around py-2 border-t border-white/10 overflow-x-auto no-scrollbar gap-1">
            {navLinks.map(({ to, label, icon: Icon }) => (
              <NavLink
                key={to}
                to={to}
                className={({ isActive }) =>
                  `flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap ${
                    isActive
                      ? 'bg-[#173A2C] text-[#D4A13E]'
                      : 'text-[#FAF4E6]/70 hover:text-white'
                  }`
                }
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{label.split(' ')[0]}</span>
              </NavLink>
            ))}
          </div>
        </div>
      </header>

      <RedeemModal isOpen={isRedeemOpen} onClose={() => setIsRedeemOpen(false)} />
      <AutomationsModal isOpen={isAutomationsOpen} onClose={() => setIsAutomationsOpen(false)} />
    </>
  );
};
