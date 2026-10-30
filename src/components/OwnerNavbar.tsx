import React, { useState } from 'react';
import { NavLink, Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useCafe } from '../context/CafeContext';
import { RedeemModal } from './owner/RedeemModal';
import { AutomationsModal } from './owner/AutomationsModal';
import {
  UtensilsCrossed,
  Sparkles,
  Users,
  Settings,
  QrCode,
  LogOut,
  ExternalLink,
  Store,
  Clock,
  Gift,
  Calendar,
} from 'lucide-react';

export const OwnerNavbar: React.FC = () => {
  const { ownerUser, logout } = useAuth();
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
      <header className="bg-stone-900 border-b border-stone-800 sticky top-0 z-30 text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="flex items-center justify-between h-16">
            {/* Brand & Cafe Name */}
            <div className="flex items-center gap-3">
              <Link to="/owner/dashboard" className="flex items-center gap-2.5">
                <div
                  className="w-9 h-9 rounded-xl flex items-center justify-center font-black text-white shadow-soft"
                  style={{ backgroundColor: 'var(--accent-color, #E06D53)' }}
                >
                  <Store className="w-5 h-5" />
                </div>
                <div>
                  <span className="font-extrabold text-base tracking-tight block leading-tight">
                    {cafe?.name || 'CafeLoop'}
                  </span>
                  <span className="text-[10px] uppercase font-bold text-stone-400 tracking-wider">
                    Owner Portal
                  </span>
                </div>
              </Link>

              <span className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-stone-800 text-[11px] font-semibold text-stone-300 border border-stone-700 ml-2">
                <span className={`w-2 h-2 rounded-full ${isSupabase ? 'bg-emerald-400 animate-pulse' : 'bg-amber-400'}`} />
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
                    `flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition-all ${
                      isActive
                        ? 'bg-stone-800 text-white shadow-inner'
                        : 'text-stone-400 hover:text-stone-200 hover:bg-stone-850'
                    }`
                  }
                >
                  <Icon className="w-4 h-4" />
                  <span>{label}</span>
                </NavLink>
              ))}
            </nav>

            {/* Right Actions: Automations, Redeem Voucher, Customer view & Logout */}
            <div className="flex items-center gap-2">
              <button
                onClick={() => setIsAutomationsOpen(true)}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-stone-800 hover:bg-stone-750 text-stone-300 hover:text-white border border-stone-700 text-xs font-bold transition-all cursor-pointer shadow-soft"
                title="Manage daily scheduled automations (Jobs A, B, C & STOP opt-out)"
              >
                <Calendar className="w-3.5 h-3.5 text-blue-400" />
                <span className="hidden sm:inline">Automations</span>
              </button>

              <button
                onClick={() => setIsRedeemOpen(true)}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-500/40 text-xs font-bold transition-all cursor-pointer shadow-soft"
                title="Redeem customer reward voucher"
              >
                <Gift className="w-3.5 h-3.5 text-amber-400" />
                <span>Redeem Code</span>
              </button>

              <Link
                to="/order?table=1"
                target="_blank"
                className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-stone-800 hover:bg-stone-750 text-stone-300 text-xs font-semibold border border-stone-700 transition-colors"
                title="Open customer order page"
              >
                <span>Customer View</span>
                <ExternalLink className="w-3.5 h-3.5 text-stone-400" />
              </Link>

              <button
                onClick={handleLogout}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-stone-800/80 hover:bg-stone-800 text-stone-400 hover:text-red-400 text-xs font-semibold transition-colors cursor-pointer"
                title="Sign Out"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Logout</span>
              </button>
            </div>
          </div>

          {/* Mobile Navigation Bar */}
          <div className="md:hidden flex items-center justify-around py-2 border-t border-stone-800/80 overflow-x-auto no-scrollbar gap-1">
            {navLinks.map(({ to, label, icon: Icon }) => (
              <NavLink
                key={to}
                to={to}
                className={({ isActive }) =>
                  `flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap ${
                    isActive
                      ? 'bg-stone-800 text-white'
                      : 'text-stone-400 hover:text-stone-200'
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

      {/* Redeem Voucher Modal */}
      <RedeemModal isOpen={isRedeemOpen} onClose={() => setIsRedeemOpen(false)} />

      {/* Daily Scheduled Automations Modal */}
      <AutomationsModal isOpen={isAutomationsOpen} onClose={() => setIsAutomationsOpen(false)} />
    </>
  );
};
