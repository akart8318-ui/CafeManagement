import React, { useState } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useCafe } from '../../context/CafeContext';
import { Coffee, Mail, Lock, Sparkles, ArrowRight, Shield } from 'lucide-react';

export const OwnerLoginPage: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { loginWithEmail, loginAsDemoOwner, isAuthenticated } = useAuth();
  const { cafe, isSupabase } = useCafe();

  const [email, setEmail] = useState('owner@globebakers.in');
  const [password, setPassword] = useState('since1969');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const redirectUrl = searchParams.get('redirect') || '/owner/dashboard';

  React.useEffect(() => {
    if (isAuthenticated) {
      navigate(redirectUrl, { replace: true });
    }
  }, [isAuthenticated, navigate, redirectUrl]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const res = await loginWithEmail(email, password);
      if (res.success) {
        navigate(redirectUrl, { replace: true });
      } else {
        setError(res.error || 'Failed to sign in');
      }
    } catch (err: any) {
      setError(err?.message || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  const handleDemoSignIn = () => {
    loginAsDemoOwner();
    navigate(redirectUrl, { replace: true });
  };

  return (
    <div className="min-h-screen bg-[#0F281E] flex flex-col justify-center items-center p-4">
      <div className="w-full max-w-sm space-y-6">
        {/* Brand header */}
        <div className="text-center space-y-2">
          <div className="w-16 h-16 rounded-full bg-[#FAF4E6] p-1 ring-2 ring-[#D4A13E] mx-auto shadow-gold overflow-hidden">
            <img
              src={cafe?.logo_url || '/globe-logo.png'}
              alt="Globe Bakers & Cafe"
              className="w-full h-full object-cover rounded-full"
            />
          </div>
          <h1 className="text-2xl font-serif font-bold text-[#FAF4E6] tracking-tight">
            {cafe?.name || 'Globe Bakers & Cafe, BKT'}
          </h1>
          <p className="text-xs text-[#D4A13E] font-semibold uppercase tracking-widest">
            Owner &amp; Kitchen Portal
          </p>
        </div>

        {/* Card */}
        <div className="bg-[#173A2C] rounded-3xl p-6 border-2 border-[#D4A13E]/60 shadow-float space-y-5">
          {error && (
            <div className="p-3 bg-red-950/70 border border-red-700 rounded-xl text-red-200 text-xs font-semibold">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-[#D4A13E] uppercase tracking-wider mb-1.5">
                Owner Email
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-[#D4A13E] absolute left-3.5 top-3.5" />
                <input
                  type="email"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  placeholder="owner@globebakers.in"
                  required
                  className="w-full pl-10 pr-4 py-3 bg-[#0F281E] border border-[#D4A13E]/40 rounded-xl text-[#FAF4E6] text-sm placeholder:text-stone-500 focus:outline-none focus:ring-2 focus:ring-[#D4A13E]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#D4A13E] uppercase tracking-wider mb-1.5">
                Password{' '}
                {isSupabase ? (
                  <span className="text-red-400">*</span>
                ) : (
                  <span className="text-[#FAF4E6]/60 font-normal">(demo mode: any)</span>
                )}
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-[#D4A13E] absolute left-3.5 top-3.5" />
                <input
                  type="password"
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pl-10 pr-4 py-3 bg-[#0F281E] border border-[#D4A13E]/40 rounded-xl text-[#FAF4E6] text-sm placeholder:text-stone-500 focus:outline-none focus:ring-2 focus:ring-[#D4A13E]"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3.5 px-4 rounded-xl bg-[#D4A13E] text-[#0F281E] font-extrabold text-sm shadow-gold active:scale-[0.98] transition-all flex items-center justify-center gap-2 cursor-pointer mt-2"
            >
              {loading ? (
                <div className="w-5 h-5 border-2 border-[#0F281E] border-t-transparent rounded-full animate-spin" />
              ) : (
                <>
                  <span>Sign In as Owner</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>

          <div className="pt-2 border-t border-white/10">
            <button
              type="button"
              onClick={handleDemoSignIn}
              className="w-full py-3 px-4 rounded-xl bg-[#0F281E] hover:bg-[#0B1E16] border border-[#D4A13E]/40 text-[#FAF4E6] font-bold text-xs flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <Sparkles className="w-4 h-4 text-[#D4A13E]" />
              <span>1-Click Demo Owner Sign In</span>
            </button>
          </div>
        </div>

        {/* Navigation links */}
        <div className="flex items-center justify-between text-xs px-1">
          <Link
            to="/order?table=4"
            className="text-[#FAF4E6]/75 hover:text-[#D4A13E] underline inline-flex items-center gap-1"
          >
            <Coffee className="w-3.5 h-3.5" />
            <span>Customer Menu</span>
          </Link>
          <Link
            to="/super-admin"
            className="text-[#D4A13E] hover:underline inline-flex items-center gap-1 font-bold"
          >
            <Shield className="w-3.5 h-3.5" />
            <span>Super Admin Portal</span>
          </Link>
        </div>
      </div>
    </div>
  );
};
