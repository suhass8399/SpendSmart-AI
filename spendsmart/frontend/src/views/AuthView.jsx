import React, { useState } from 'react';
import {
  Wallet,
  Sparkles,
  Lock,
  Mail,
  User,
  ArrowRight,
  ShieldCheck,
  CheckCircle2,
  DollarSign
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const AuthView = () => {
  const { login, register } = useAuth();
  const [isLogin, setIsLogin] = useState(true);

  // Form fields
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [currency, setCurrency] = useState('INR');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      if (isLogin) {
        await login({ email: email.trim(), password });
      } else {
        await register({
          username: username.trim(),
          email: email.trim(),
          password,
          full_name: fullName.trim() || username.trim(),
          currency,
        });
      }
    } catch (err) {
      setError(err.response?.data?.error || 'Authentication failed. Please verify credentials.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-dark-950 flex items-center justify-center p-4 relative overflow-hidden">
      {/* Background glow orbs */}
      <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-fintech-purple/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-fintech-cyan/10 rounded-full blur-3xl pointer-events-none" />

      <div className="w-full max-w-md relative z-10">
        {/* Brand header */}
        <div className="text-center mb-8">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-fintech-purple to-fintech-cyan p-[2px] mx-auto shadow-glow-purple mb-4">
            <div className="w-full h-full rounded-2xl bg-dark-900 flex items-center justify-center">
              <Wallet className="w-7 h-7 text-fintech-cyan" />
            </div>
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-white">
            SPEND<span className="text-fintech-purpleLight">SMART</span> 2.0
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            AI-Powered Wealth & Cash Flow Intelligence
          </p>
        </div>

        {/* Card */}
        <div className="glass-card p-6 sm:p-8 rounded-2xl border border-dark-750 shadow-card">
          <div className="flex items-center justify-between mb-6 border-b border-dark-750 pb-3">
            <div className="flex gap-4">
              <button
                type="button"
                onClick={() => {
                  setIsLogin(true);
                  setError('');
                }}
                className={`text-sm font-semibold pb-1 transition-all ${
                  isLogin
                    ? 'text-white border-b-2 border-fintech-cyan'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsLogin(false);
                  setError('');
                }}
                className={`text-sm font-semibold pb-1 transition-all ${
                  !isLogin
                    ? 'text-white border-b-2 border-fintech-purple'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                Create Account
              </button>
            </div>
          </div>

          {error && (
            <div className="p-3 mb-4 rounded-xl bg-fintech-rose/10 border border-fintech-rose/20 text-xs text-fintech-rose">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {!isLogin && (
              <>
                <div>
                  <label className="block text-xs font-medium text-slate-400 mb-1.5">
                    Full Name
                  </label>
                  <div className="relative">
                    <User className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                    <input
                      type="text"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="e.g. Alex Rivera"
                      className="w-full pl-10 pr-3.5 py-2.5 rounded-xl bg-dark-800 border border-dark-750 text-white text-xs focus:outline-none focus:border-fintech-purple"
                      required
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-400 mb-1.5">
                      Username
                    </label>
                    <input
                      type="text"
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      placeholder="alex_fintech"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-dark-800 border border-dark-750 text-white text-xs focus:outline-none focus:border-fintech-purple"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-400 mb-1.5">
                      Currency
                    </label>
                    <select
                      value={currency}
                      onChange={(e) => setCurrency(e.target.value)}
                      className="w-full px-3 py-2.5 rounded-xl bg-dark-800 border border-dark-750 text-white text-xs focus:outline-none focus:border-fintech-purple"
                    >
                      <option value="USD">USD ($)</option>
                      <option value="EUR">EUR (€)</option>
                      <option value="GBP">GBP (£)</option>
                      <option value="INR">INR (₹)</option>
                    </select>
                  </div>
                </div>
              </>
            )}

            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1.5">
                {isLogin ? 'Email or Username' : 'Email Address'}
              </label>
              <div className="relative">
                <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                <input
                  type={isLogin ? "text" : "email"}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder={isLogin ? "Enter your email or username" : "alex@spendsmart.io"}
                  className="w-full pl-10 pr-3.5 py-2.5 rounded-xl bg-dark-800 border border-dark-750 text-white text-xs focus:outline-none focus:border-fintech-purple"
                  required
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1.5">
                Password
              </label>
              <div className="relative">
                <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••••••"
                  className="w-full pl-10 pr-3.5 py-2.5 rounded-xl bg-dark-800 border border-dark-750 text-white text-xs focus:outline-none focus:border-fintech-purple"
                  required
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 rounded-xl bg-gradient-to-r from-fintech-purple to-fintech-cyan hover:opacity-95 text-white font-semibold text-xs shadow-glow-purple flex items-center justify-center gap-2 transition-all mt-2"
            >
              <span>{loading ? 'Authenticating...' : isLogin ? 'Access Platform' : 'Initialize Account'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          {/* Features highlight */}
          <div className="mt-6 pt-5 border-t border-dark-750/70 grid grid-cols-2 gap-2 text-[11px] text-slate-400">
            <div className="flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 text-fintech-emerald" />
              <span>MongoDB Atlas</span>
            </div>
            <div className="flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 text-fintech-purpleLight" />
              <span>Gemini 2.5 AI</span>
            </div>
            <div className="flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 text-fintech-cyan" />
              <span>Deep Learning ML</span>
            </div>
            <div className="flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 text-fintech-blue" />
              <span>Private & Scoped</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AuthView;
