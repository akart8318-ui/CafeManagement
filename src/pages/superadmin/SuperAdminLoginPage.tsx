import React, { useState } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useCafe } from '../../context/CafeContext';
import { Shield, Mail, KeyRound, ArrowRight, Sparkles, Coffee, Store } from 'lucide-react';

export const SuperAdminLoginPage: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { loginSuperAdmin, loginAsDemoSuperAdmin, isSuperAdminAuthenticated } = useAuth();
  const { cafe } = useCafe();

  const [email, setEmail] = useState('superadmin@globebakers.in');
  const [passcode, setPasscode] = useState('1969');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const redirectUrl = searchParams.get('redirect') || '/super-admin';

  React.useEffect(() => {
    if (isSuperAdminAuthenticated) {
      navigate(redirectUrl, { replace: true });
    }
  }, [isSuperAdminAuthenticated, navigate, redirectUrl]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const res = await loginSuperAdmin(email, passcode);
      if (res.success) {
        navigate(redirectUrl, { replace: true });
      } else {
        setError(res.error || 'Authentication failed');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleDemoLogin = () => {
    loginAsDemoSuperAdmin();
    navigate(redirectUrl, { replace: true });
  };

  return (
    <div className="min-h-screen bg-[#0F281E] flex flex-col justify-center items-center p-4">
      <div className="w-full max-w-sm space-y-6">
        <div className="text-center space-y-2">
          <div className="w-16 h-16 rounded-full bg-[#FAF4E6] p-1 ring-2 ring-[#D4A13E] mx-auto shadow-gold overflow-hidden">
            <img
              src={cafe?.logo_url || '/globe-logo.png'}
              alt="Globe Bakers & Cafe"
              className="w-full h-full object-cover rounded-full"
            />
          </div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#173A2C] border border-[#D4A13E] text-[#D4A13E] text-[10px] font-extrabold uppercase tracking-widest">
            <Shield className="w-3 h-3" />
            <span>Master Control</span>
          </div>
          <h1 className="text-2xl font-serif font-bold text-[#FAF4E6] tracking-tight">
            Super Admin Portal
          </h1>
          <p className="text-xs text-[#FAF4E6]/70">
            Configure Globe Bakers &amp; Cafe details, menu items, loyalty rules &amp; automated WhatsApp engine.
          </p>
        </div>

        <div className="bg-[#173A2C] rounded-3xl p-6 border-2 border-[#D4A13E]/70 shadow-float space-y-5">
          {error && (
            <div className="p-3 bg-red-950/70 border border-red-700 rounded-xl text-red-200 text-xs font-semibold">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-[#D4A13E] uppercase tracking-wider mb-1.5">
                Admin Email
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-[#D4A13E] absolute left-3.5 top-3.5" />
                <input
                  type="email"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  required
                  className="w-full pl-10 pr-4 py-3 bg-[#0F281E] border border-[#D4A13E]/40 rounded-xl text-[#FAF4E6] text-sm focus:outline-none focus:ring-2 focus:ring-[#D4A13E]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#D4A13E] uppercase tracking-wider mb-1.5">
                Admin Passcode <span className="text-[#FAF4E6]/60 font-normal">(Default: 1969)</span>
              </label>
              <div className="relative">
                <KeyRound className="w-4 h-4 text-[#D4A13E] absolute left-3.5 top-3.5" />
                <input
                  type="password"
                  value={passcode}
                  onChange={e => setPasscode(e.target.value)}
                  placeholder="1969"
                  required
                  className="w-full pl-10 pr-4 py-3 bg-[#0F281E] border border-[#D4A13E]/40 rounded-xl text-[#FAF4E6] text-sm font-mono focus:outline-none focus:ring-2 focus:ring-[#D4A13E]"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3.5 px-4 rounded-xl bg-[#D4A13E] text-[#0F281E] font-extrabold text-sm shadow-gold active:scale-[0.98] transition-all flex items-center justify-center gap-2 cursor-pointer"
            >
              <span>Enter Super Admin Portal</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          <div className="pt-2 border-t border-white/10">
            <button
              type="button"
              onClick={handleDemoLogin}
              className="w-full py-3 px-4 rounded-xl bg-[#0F281E] hover:bg-[#0B1E16] border border-[#D4A13E]/40 text-[#FAF4E6] font-bold text-xs flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <Sparkles className="w-4 h-4 text-[#D4A13E]" />
              <span>1-Click Super Admin Access</span>
            </button>
          </div>
        </div>

        <div className="flex items-center justify-between text-xs px-1">
          <Link to="/order?table=1" className="text-[#FAF4E6]/75 hover:text-[#D4A13E] underline inline-flex items-center gap-1">
            <Coffee className="w-3.5 h-3.5" />
            <span>Customer Menu</span>
          </Link>
          <Link to="/owner/dashboard" className="text-[#D4A13E] hover:underline inline-flex items-center gap-1">
            <Store className="w-3.5 h-3.5" />
            <span>Owner Dashboard</span>
          </Link>
        </div>
      </div>
    </div>
  );
};
