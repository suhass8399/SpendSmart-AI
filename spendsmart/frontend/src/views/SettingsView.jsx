import React, { useState } from 'react';
import {
  Database,
  Sparkles,
  ShieldCheck,
  CheckCircle,
  Save,
  AlertCircle
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { authService } from '../services/api';

const SettingsView = ({ onRefreshData }) => {
  const { user, refreshProfile } = useAuth();
  const [fullName, setFullName] = useState(user?.full_name || '');
  const [currency, setCurrency] = useState(user?.currency || 'INR');
  const [monthlyIncomeGoal, setMonthlyIncomeGoal] = useState(user?.monthly_income_goal ?? 0);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState(null);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setMessage(null);
    try {
      await authService.updateProfile({
        full_name: fullName,
        currency,
        monthly_income_goal: parseFloat(monthlyIncomeGoal) || 0,
      });
      await refreshProfile();
      setMessage({ type: 'success', text: 'Profile updated successfully!' });
      if (onRefreshData) onRefreshData();
    } catch (err) {
      setMessage({ type: 'error', text: err.response?.data?.error || 'Failed to update profile' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6 max-w-4xl">
      {/* Settings Form */}
      <div className="glass-card p-6 rounded-2xl">
        <h3 className="text-base font-semibold text-white mb-1">Personal Wealth Profile</h3>
        <p className="text-xs text-slate-400 mb-6">Customize your display preferences, currency, and financial targets</p>

        {message && (
          <div
            className={`p-3.5 mb-5 rounded-xl text-xs flex items-center gap-2 ${
              message.type === 'success'
                ? 'bg-fintech-emerald/10 border border-fintech-emerald/20 text-fintech-emerald'
                : 'bg-fintech-rose/10 border border-fintech-rose/20 text-fintech-rose'
            }`}
          >
            {message.type === 'success' ? <CheckCircle className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />}
            <span>{message.text}</span>
          </div>
        )}

        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1.5">
                Full Display Name
              </label>
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-dark-800 border border-dark-750 text-white text-sm focus:outline-none focus:border-fintech-purple"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1.5">
                Registered Email (Read-only)
              </label>
              <input
                type="email"
                value={user?.email || ''}
                disabled
                className="w-full px-3.5 py-2.5 rounded-xl bg-dark-900 border border-dark-750 text-slate-500 text-sm cursor-not-allowed"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1.5">
                Preferred Currency
              </label>
              <select
                value={currency}
                onChange={(e) => setCurrency(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl bg-dark-800 border border-dark-750 text-white text-sm focus:outline-none focus:border-fintech-purple"
              >
                <option value="USD">USD ($ - US Dollar)</option>
                <option value="EUR">EUR (€ - Euro)</option>
                <option value="GBP">GBP (£ - British Pound)</option>
                <option value="INR">INR (₹ - Indian Rupee)</option>
                <option value="CAD">CAD ($ - Canadian Dollar)</option>
                <option value="AUD">AUD ($ - Australian Dollar)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1.5">
                Monthly Income Target ({currency})
              </label>
              <input
                type="number"
                value={monthlyIncomeGoal}
                onChange={(e) => setMonthlyIncomeGoal(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-dark-800 border border-dark-750 text-white text-sm focus:outline-none focus:border-fintech-purple"
              />
            </div>
          </div>

          <div className="pt-3 flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-fintech-purple to-fintech-cyan hover:opacity-95 text-white text-xs font-semibold shadow-glow-purple transition-all"
            >
              <Save className="w-4 h-4" />
              <span>{saving ? 'Saving...' : 'Save Preferences'}</span>
            </button>
          </div>
        </form>
      </div>

      {/* Cloud & AI Integrations Status Card */}
      <div className="glass-card p-6 rounded-2xl space-y-4">
        <h3 className="text-base font-semibold text-white mb-1">Architecture & Integrations</h3>
        <p className="text-xs text-slate-400 mb-4">Underlying cloud, database, and machine learning infrastructure</p>

        <div className="space-y-3">
          <div className="flex items-center justify-between p-4 rounded-xl bg-dark-800/80 border border-dark-750">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-lg bg-fintech-emerald/20 text-fintech-emerald flex items-center justify-center">
                <Database className="w-4 h-4" />
              </div>
              <div>
                <h4 className="text-xs font-semibold text-white">MongoDB Atlas Database Layer</h4>
                <p className="text-[11px] text-slate-400">Collections: users, transactions, budgets, budget_history, ai_interactions</p>
              </div>
            </div>
            <span className="flex items-center gap-1.5 text-xs font-semibold text-fintech-emerald">
              <span className="w-2 h-2 rounded-full bg-fintech-emerald animate-pulse" />
              <span>Connected</span>
            </span>
          </div>

          <div className="flex items-center justify-between p-4 rounded-xl bg-dark-800/80 border border-dark-750">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-lg bg-fintech-purple/20 text-fintech-purple flex items-center justify-center">
                <Sparkles className="w-4 h-4" />
              </div>
              <div>
                <h4 className="text-xs font-semibold text-white">Google Gemini Generative AI</h4>
                <p className="text-[11px] text-slate-400">Model: Gemini 2.5 Flash • Context: authorized real-time ledger</p>
              </div>
            </div>
            <span className="px-2.5 py-1 rounded-full text-[10px] font-semibold bg-fintech-purple/20 text-fintech-purple border border-fintech-purple/30">
              Active
            </span>
          </div>

          <div className="flex items-center justify-between p-4 rounded-xl bg-dark-800/80 border border-dark-750">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-lg bg-fintech-cyan/20 text-fintech-cyan flex items-center justify-center">
                <ShieldCheck className="w-4 h-4" />
              </div>
              <div>
                <h4 className="text-xs font-semibold text-white">Data Scoping & JWT Authentication</h4>
                <p className="text-[11px] text-slate-400">Cryptographic tokens with PBKDF2 password salting</p>
              </div>
            </div>
            <span className="px-2.5 py-1 rounded-full text-[10px] font-semibold bg-fintech-cyan/20 text-fintech-cyan border border-fintech-cyan/30">
              Enforced
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SettingsView;
