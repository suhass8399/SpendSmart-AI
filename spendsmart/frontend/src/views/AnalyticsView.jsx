import React, { useState, useEffect } from 'react';
import {
  BarChart3,
  TrendingUp,
  TrendingDown,
  DollarSign,
  PieChart as PieIcon,
  CreditCard,
  Calendar,
  Award,
  Zap
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  PieChart,
  Pie,
  Cell,
  Legend
} from 'recharts';
import { analyticsService } from '../services/api';
import { useAuth } from '../context/AuthContext';

const AnalyticsView = () => {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  const currencySymbol = user?.currency === 'EUR' ? '€' : (user?.currency === 'GBP' ? '£' : (user?.currency === 'USD' ? '$' : '₹'));

  useEffect(() => {
    const fetchAnalytics = async () => {
      try {
        const res = await analyticsService.getAnalytics();
        setData(res);
      } catch (err) {
        console.error('Failed to load analytics:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchAnalytics();
  }, []);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-3">
        <div className="w-10 h-10 border-2 border-fintech-cyan border-t-transparent rounded-full animate-spin" />
        <p className="text-xs text-slate-400">Computing cross-period analytics...</p>
      </div>
    );
  }

  if (!data) return null;

  const {
    yearly_trend,
    category_breakdown,
    payment_breakdown,
    highest_spending_category,
    avg_daily_spend,
    total_spent_year,
    total_income_year,
    net_savings_year
  } = data;

  const CustomTooltip = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-dark-900/95 border border-dark-700 backdrop-blur-md px-3.5 py-2.5 rounded-xl shadow-card text-xs">
          <p className="font-semibold text-slate-200 mb-1">{label}</p>
          {payload.map((entry, index) => (
            <p key={index} className="flex items-center gap-2" style={{ color: entry.color || entry.fill }}>
              <span className="w-2 h-2 rounded-full" style={{ backgroundColor: entry.color || entry.fill }} />
              <span>{entry.name}:</span>
              <span className="font-bold">{currencySymbol}{Number(entry.value).toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
            </p>
          ))}
        </div>
      );
    }
    return null;
  };

  return (
    <div className="space-y-6">
      {/* Key Metric Highlights */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="glass-card p-5 rounded-2xl">
          <span className="text-xs text-slate-400 font-medium">Annual Outflow</span>
          <div className="text-2xl font-bold text-white mt-1">
            {currencySymbol}{total_spent_year.toLocaleString(undefined, { minimumFractionDigits: 2 })}
          </div>
          <span className="text-xs text-slate-400 mt-1 block">Full year cumulative</span>
        </div>

        <div className="glass-card p-5 rounded-2xl">
          <span className="text-xs text-slate-400 font-medium">Annual Inflow</span>
          <div className="text-2xl font-bold text-fintech-emerald mt-1">
            {currencySymbol}{total_income_year.toLocaleString(undefined, { minimumFractionDigits: 2 })}
          </div>
          <span className="text-xs text-slate-400 mt-1 block">Salaries + freelance + returns</span>
        </div>

        <div className="glass-card p-5 rounded-2xl">
          <span className="text-xs text-slate-400 font-medium">Net Annual Retained</span>
          <div className={`text-2xl font-bold mt-1 ${net_savings_year >= 0 ? 'text-fintech-cyan' : 'text-fintech-rose'}`}>
            {currencySymbol}{net_savings_year.toLocaleString(undefined, { minimumFractionDigits: 2 })}
          </div>
          <span className="text-xs text-slate-400 mt-1 block">Capital growth</span>
        </div>

        <div className="glass-card p-5 rounded-2xl">
          <span className="text-xs text-slate-400 font-medium">Primary Expense Weight</span>
          <div className="text-xl font-bold text-fintech-purpleLight mt-1 truncate">
            {highest_spending_category?.category || 'None'}
          </div>
          <span className="text-xs text-slate-400 mt-1 block">
            {currencySymbol}{highest_spending_category?.amount?.toFixed(2)} total
          </span>
        </div>
      </div>

      {/* 12-Month Inflow vs Outflow Area Chart */}
      <div className="glass-card p-5 rounded-2xl">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="text-sm font-semibold text-white">12-Month Financial Trajectory</h3>
            <p className="text-xs text-slate-400">Interactive comparison of monthly cash flow</p>
          </div>
          <div className="flex items-center gap-4 text-xs">
            <span className="flex items-center gap-1.5 text-slate-300">
              <span className="w-2.5 h-2.5 rounded bg-fintech-cyan" />
              <span>Income</span>
            </span>
            <span className="flex items-center gap-1.5 text-slate-300">
              <span className="w-2.5 h-2.5 rounded bg-fintech-purple" />
              <span>Expenses</span>
            </span>
          </div>
        </div>

        <div className="h-72 w-full">
          {total_spent_year > 0 || total_income_year > 0 ? (
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={yearly_trend} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorInc" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#06B6D4" stopOpacity={0.4} />
                    <stop offset="95%" stopColor="#06B6D4" stopOpacity={0.0} />
                  </linearGradient>
                  <linearGradient id="colorExp" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#8B5CF6" stopOpacity={0.4} />
                    <stop offset="95%" stopColor="#8B5CF6" stopOpacity={0.0} />
                  </linearGradient>
                </defs>
                <XAxis dataKey="month" stroke="#64748B" fontSize={11} tickLine={false} axisLine={false} />
                <YAxis stroke="#64748B" fontSize={11} tickLine={false} axisLine={false} tickFormatter={(v) => `${currencySymbol}${v >= 1000 ? `${(v/1000).toFixed(0)}k` : v}`} />
                <Tooltip content={<CustomTooltip />} />
                <Area type="monotone" dataKey="income" name="Income" stroke="#06B6D4" strokeWidth={2} fillOpacity={1} fill="url(#colorInc)" />
                <Area type="monotone" dataKey="expenses" name="Expenses" stroke="#8B5CF6" strokeWidth={2} fillOpacity={1} fill="url(#colorExp)" />
              </AreaChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-full flex flex-col items-center justify-center text-center border border-dashed border-dark-750 rounded-xl p-6">
              <BarChart3 className="w-9 h-9 text-slate-600 mb-2" />
              <p className="text-xs font-medium text-slate-300">No analytics data yet</p>
              <p className="text-[11px] text-slate-500 mt-1">Record income or expense transactions to unlock 12-month cash flow charts.</p>
            </div>
          )}
        </div>
      </div>

      {/* Category Breakdown & Payment Channels */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Category Ranked Bars (7 cols) */}
        <div className="lg:col-span-7 glass-card p-5 rounded-2xl">
          <h3 className="text-sm font-semibold text-white mb-4">Ranked Category Spending</h3>
          {category_breakdown.length > 0 ? (
            <div className="space-y-3.5">
              {category_breakdown.map((cat, idx) => (
                <div key={cat.category} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-300 font-medium flex items-center gap-2">
                      <span className="text-[10px] text-slate-500 font-mono">#{idx + 1}</span>
                      <span>{cat.category}</span>
                    </span>
                    <div className="flex items-center gap-2">
                      <span className="text-slate-400">{cat.percentage}%</span>
                      <span className="font-semibold text-white">{currencySymbol}{cat.amount.toFixed(2)}</span>
                    </div>
                  </div>
                  <div className="w-full h-1.5 bg-dark-750 rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-500"
                      style={{ width: `${cat.percentage}%`, backgroundColor: cat.color }}
                    />
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="py-10 text-center border border-dashed border-dark-750 rounded-xl">
              <p className="text-xs text-slate-400">No expense categories recorded yet.</p>
            </div>
          )}
        </div>

        {/* Right: Payment Channels (5 cols) */}
        <div className="lg:col-span-5 glass-card p-5 rounded-2xl flex flex-col justify-between">
          <div>
            <h3 className="text-sm font-semibold text-white mb-4">Payment Methods</h3>
            {payment_breakdown.length > 0 ? (
              <div className="space-y-3">
                {payment_breakdown.map((pm) => (
                  <div key={pm.method} className="flex items-center justify-between p-3 rounded-xl bg-dark-800/70 border border-dark-750">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-lg bg-dark-700 flex items-center justify-center text-fintech-cyan">
                        <CreditCard className="w-4 h-4" />
                      </div>
                      <div>
                        <h4 className="text-xs font-semibold text-white">{pm.method}</h4>
                        <span className="text-[11px] text-slate-400">{pm.percentage}% of all expenses</span>
                      </div>
                    </div>
                    <span className="text-xs font-bold text-white">
                      {currencySymbol}{pm.amount.toFixed(2)}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <div className="py-10 text-center border border-dashed border-dark-750 rounded-xl">
                <p className="text-xs text-slate-400">No payment method activity yet.</p>
              </div>
            )}
          </div>

          <div className="pt-4 mt-4 border-t border-dark-750 text-xs text-slate-400 flex items-center justify-between">
            <span>Daily spending velocity:</span>
            <span className="text-white font-bold">{currencySymbol}{avg_daily_spend} / day</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AnalyticsView;
