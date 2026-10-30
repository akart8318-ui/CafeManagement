import React, { useState } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useCafe } from '../../context/CafeContext';
import { Coffee, ShieldCheck, Mail, Lock, Sparkles, ArrowRight, Store } from 'lucide-react';

export const OwnerLoginPage: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { loginWithEmail, loginAsDemoOwner, isAuthenticated } = useAuth();
  const { cafe, isSupabase } = useCafe();

  const [email, setEmail] = useState('owner@artisanroast.co.uk');
  const [password, setPassword] = useState('password123');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const redirectUrl = searchParams.get('redirect') || '/owner/dashboard';

  // If already authenticated, redirect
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
    <div className="min-h-screen bg-stone-900 flex flex-col justify-center items-center p-4">
      <div className="w-full max-w-sm space-y-6">
        {/* Brand header */}
        <div className="text-center space-y-2">
          <div
            className="w-14 h-14 rounded-2xl flex items-center justify-center text-white mx-auto shadow-float"
            style={{ backgroundColor: 'var(--accent-color, #E06D53)' }}
          >
            <Store className="w-7 h-7" />
          </div>
          <h1 className="text-2xl font-black text-white tracking-tight">CafeLoop Owner Portal</h1>
          <p className="text-xs text-stone-400">
            Sign in to manage live orders board, customer stamps, and win-back offers.
          </p>
        </div>

        {/* Card */}
        <div className="bg-stone-850 rounded-3xl p-6 border border-stone-800 shadow-float space-y-5">
          {error && (
            <div className="p-3 bg-red-950/60 border border-red-800 rounded-xl text-red-300 text-xs font-semibold">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-stone-300 uppercase tracking-wider mb-1.5">
                Owner Email
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-stone-500 absolute left-3.5 top-3.5" />
                <input
                  type="email"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  placeholder="owner@cafe.com"
                  required
                  className="w-full pl-10 pr-4 py-3 bg-stone-900 border border-stone-700 rounded-xl text-white text-sm placeholder:text-stone-500 focus:outline-none focus:ring-2 focus:border-transparent transition-all"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-stone-300 uppercase tracking-wider mb-1.5">
                Password {isSupabase ? <span className="text-red-400">*</span> : <span className="text-stone-500 font-normal">(demo mode: any)</span>}
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-stone-500 absolute left-3.5 top-3.5" />
                <input
                  type="password"
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pl-10 pr-4 py-3 bg-stone-900 border border-stone-700 rounded-xl text-white text-sm placeholder:text-stone-500 focus:outline-none focus:ring-2 focus:border-transparent transition-all"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3.5 px-4 rounded-xl text-white font-bold text-sm shadow-soft active:scale-[0.98] transition-all flex items-center justify-center gap-2 cursor-pointer mt-2"
              style={{ backgroundColor: 'var(--accent-color, #E06D53)' }}
            >
              {loading ? (
                <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
              ) : (
                <>
                  <span>Sign In as Owner</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>

          {/* Quick 1-Click Demo Login Button */}
          <div className="pt-2 border-t border-stone-800">
            <button
              type="button"
              onClick={handleDemoSignIn}
              className="w-full py-3 px-4 rounded-xl bg-stone-800 hover:bg-stone-750 border border-stone-700 text-stone-200 font-bold text-xs flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <Sparkles className="w-4 h-4 text-amber-400" />
              <span>1-Click Demo Owner Sign In</span>
            </button>
          </div>
        </div>

        {/* Back to Customer Order */}
        <div className="text-center">
          <Link
            to="/order?table=4"
            className="text-xs text-stone-400 hover:text-white underline inline-flex items-center gap-1.5"
          >
            <Coffee className="w-3.5 h-3.5" />
            <span>Switch to Customer Table Ordering (Screen 1)</span>
          </Link>
        </div>
      </div>
    </div>
  );
};
