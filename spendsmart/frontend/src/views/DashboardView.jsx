import React, { useState, useEffect } from 'react';
import {
  Wallet,
  TrendingUp,
  TrendingDown,
  PiggyBank,
  ArrowUpRight,
  ArrowDownRight,
  Plus,
  Receipt,
  FileText,
  Sparkles,
  AlertTriangle,
  Clock,
  ShieldCheck,
  ChevronRight,
  CreditCard,
  Building,
  RefreshCw
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  PieChart,
  Pie,
  Cell,
  Legend,
  AreaChart,
  Area
} from 'recharts';
import { dashboardService } from '../services/api';
import { useAuth } from '../context/AuthContext';

const DashboardView = ({ onOpenTransactionModal, setActiveTab }) => {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchDashboardData = async () => {
    setLoading(true);
    try {
      const summary = await dashboardService.getSummary();
      setData(summary);
      setError(null);
    } catch (err) {
      console.error('Failed to load dashboard summary:', err);
      setError('Unable to load dashboard metrics. Ensure backend server is running.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, []);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-3">
        <div className="w-10 h-10 border-2 border-fintech-purple border-t-transparent rounded-full animate-spin" />
        <p className="text-xs text-slate-400">Loading your real-time financial ledger...</p>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="p-8 text-center bg-dark-900 border border-dark-750 rounded-2xl max-w-xl mx-auto my-12">
        <AlertTriangle className="w-12 h-12 text-fintech-rose mx-auto mb-3" />
        <h3 className="text-base font-semibold text-white mb-2">Connection Issue</h3>
        <p className="text-xs text-slate-400 mb-4">{error}</p>
        <button
          onClick={fetchDashboardData}
          className="px-4 py-2 rounded-xl text-xs font-semibold bg-dark-800 hover:bg-dark-750 text-white border border-dark-700 transition-all inline-flex items-center gap-2"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>Retry</span>
        </button>
      </div>
    );
  }

  const { metrics, monthly_spending_chart, category_expenses, day_to_day, recent_transactions, alerts } = data;
  const currencySymbol = metrics.currency === 'EUR' ? '€' : (metrics.currency === 'GBP' ? '£' : (metrics.currency === 'USD' ? '$' : '₹'));
  const hasMonthlyTrendData = monthly_spending_chart?.some(m => m.income > 0 || m.expenses > 0);
  const hasAnyTransactions = (recent_transactions && recent_transactions.length > 0) || metrics.all_time_income > 0 || metrics.all_time_expenses > 0;

  // Custom chart tooltip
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
      {/* 1. Top Metrics Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {/* Net Balance Card */}
        <div className="glass-card glass-card-hover p-5 rounded-2xl relative overflow-hidden">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-medium text-slate-400">Total Net Balance</span>
            <div className="w-9 h-9 rounded-xl bg-fintech-purple/20 flex items-center justify-center text-fintech-purpleLight border border-fintech-purple/30 shadow-glow-purple">
              <Wallet className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-bold text-white tracking-tight">
            {currencySymbol}{metrics.total_balance?.toLocaleString(undefined, { minimumFractionDigits: 2 })}
          </div>
          <div className="flex items-center gap-1.5 mt-2 text-xs">
            <span className="text-fintech-emerald flex items-center font-semibold">
              <ArrowUpRight className="w-3.5 h-3.5" />
              {metrics.savings_rate}%
            </span>
            <span className="text-slate-400">savings rate this month</span>
          </div>
        </div>

        {/* Monthly Income Card */}
        <div className="glass-card glass-card-hover p-5 rounded-2xl relative overflow-hidden">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-medium text-slate-400">Monthly Inflow</span>
            <div className="w-9 h-9 rounded-xl bg-fintech-emerald/20 flex items-center justify-center text-fintech-emeraldLight border border-fintech-emerald/30 shadow-glow-emerald">
              <TrendingUp className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-bold text-white tracking-tight">
            {currencySymbol}{metrics.total_income?.toLocaleString(undefined, { minimumFractionDigits: 2 })}
          </div>
          <div className="flex items-center gap-1.5 mt-2 text-xs text-slate-400">
            <span>All-time inflow:</span>
            <span className="text-slate-200 font-semibold">{currencySymbol}{metrics.all_time_income?.toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
          </div>
        </div>

        {/* Monthly Expenses Card */}
        <div className="glass-card glass-card-hover p-5 rounded-2xl relative overflow-hidden">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-medium text-slate-400">Monthly Expenses</span>
            <div className="w-9 h-9 rounded-xl bg-fintech-rose/20 flex items-center justify-center text-fintech-rose border border-fintech-rose/30">
              <TrendingDown className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-bold text-white tracking-tight">
            {currencySymbol}{metrics.total_expenses?.toLocaleString(undefined, { minimumFractionDigits: 2 })}
          </div>
          <div className="flex items-center gap-1.5 mt-2 text-xs text-slate-400">
            <span>Daily avg spend:</span>
            <span className="text-slate-200 font-semibold">{currencySymbol}{metrics.avg_daily_spend?.toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
          </div>
        </div>

        {/* Safe-to-Spend / Remaining Budget Card */}
        <div className="glass-card glass-card-hover p-5 rounded-2xl relative overflow-hidden">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-medium text-slate-400">Safe-to-Spend</span>
            <div className="w-9 h-9 rounded-xl bg-fintech-cyan/20 flex items-center justify-center text-fintech-cyan border border-fintech-cyan/30 shadow-glow-cyan">
              <PiggyBank className="w-4 h-4" />
            </div>
          </div>
          <div className={`text-2xl font-bold tracking-tight ${metrics.remaining_budget < 0 ? 'text-fintech-rose' : 'text-white'}`}>
            {currencySymbol}{(metrics.remaining_budget || 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}
          </div>
          <div className="mt-2.5">
            <div className="flex items-center justify-between text-[11px] text-slate-400 mb-1">
              <span>Limit: {currencySymbol}{metrics.total_budget?.toLocaleString()}</span>
              <span className={`font-semibold ${metrics.budget_utilization >= 100 ? 'text-fintech-rose' : (metrics.budget_utilization >= 80 ? 'text-fintech-amber' : 'text-fintech-emerald')}`}>
                {metrics.budget_utilization}%
              </span>
            </div>
            <div className="w-full h-1.5 bg-dark-750 rounded-full overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-500 ${
                  metrics.budget_utilization >= 100
                    ? 'bg-fintech-rose'
                    : metrics.budget_utilization >= 80
                    ? 'bg-fintech-amber'
                    : 'bg-gradient-to-r from-fintech-cyan to-fintech-purple'
                }`}
                style={{ width: `${Math.min(100, metrics.budget_utilization)}%` }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* 2. Quick Access Card (Directly inspired by user reference image!) */}
      <div className="glass-card p-5 rounded-2xl">
        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3.5">
          Quick Access
        </h3>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <button
            onClick={() => onOpenTransactionModal('expense')}
            className="flex items-center justify-center gap-2.5 p-3 rounded-xl bg-dark-800 hover:bg-dark-750 border border-dark-700/80 hover:border-fintech-rose/40 text-xs font-semibold text-slate-200 hover:text-white transition-all group"
          >
            <div className="w-6 h-6 rounded-full bg-fintech-rose/20 text-fintech-rose flex items-center justify-center group-hover:scale-110 transition-transform">
              <Plus className="w-3.5 h-3.5" />
            </div>
            <span>+ New Expense</span>
          </button>

          <button
            onClick={() => onOpenTransactionModal('income')}
            className="flex items-center justify-center gap-2.5 p-3 rounded-xl bg-dark-800 hover:bg-dark-750 border border-dark-700/80 hover:border-fintech-emerald/40 text-xs font-semibold text-slate-200 hover:text-white transition-all group"
          >
            <div className="w-6 h-6 rounded-full bg-fintech-emerald/20 text-fintech-emerald flex items-center justify-center group-hover:scale-110 transition-transform">
              <Plus className="w-3.5 h-3.5" />
            </div>
            <span>+ Add Income</span>
          </button>

          <button
            onClick={() => setActiveTab('budgets')}
            className="flex items-center justify-center gap-2.5 p-3 rounded-xl bg-dark-800 hover:bg-dark-750 border border-dark-700/80 hover:border-fintech-cyan/40 text-xs font-semibold text-slate-200 hover:text-white transition-all group"
          >
            <div className="w-6 h-6 rounded-full bg-fintech-cyan/20 text-fintech-cyan flex items-center justify-center group-hover:scale-110 transition-transform">
              <FileText className="w-3.5 h-3.5" />
            </div>
            <span>+ Set Budgets</span>
          </button>

          <button
            onClick={() => setActiveTab('ai-assistant')}
            className="flex items-center justify-center gap-2.5 p-3 rounded-xl bg-dark-800 hover:bg-dark-750 border border-dark-700/80 hover:border-fintech-purple/40 text-xs font-semibold text-slate-200 hover:text-white transition-all group"
          >
            <div className="w-6 h-6 rounded-full bg-fintech-purple/20 text-fintech-purple flex items-center justify-center group-hover:scale-110 transition-transform shadow-glow-purple">
              <Sparkles className="w-3.5 h-3.5" />
            </div>
            <span>AI Copilot</span>
          </button>
        </div>
      </div>

      {/* 3. Middle Section: Tasks / Alerts & Recent Expenses (Matching reference photo layout!) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Pending Tasks & Budget Watch (5 cols) */}
        <div className="lg:col-span-5 glass-card p-5 rounded-2xl flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm font-semibold text-white">Pending Tasks & Budget Watch</h3>
              <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded bg-dark-800 text-slate-400 border border-dark-700">
                Live Status
              </span>
            </div>

            <div className="space-y-3">
              <div className="flex items-center justify-between p-3 rounded-xl bg-dark-800/60 border border-dark-750">
                <div className="flex items-center gap-3">
                  <div className="w-7 h-7 rounded-lg bg-fintech-purple/20 text-fintech-purple flex items-center justify-center">
                    <Clock className="w-4 h-4" />
                  </div>
                  <span className="text-xs text-slate-300">Active Budget Tracks</span>
                </div>
                <span className="text-xs font-bold text-white bg-dark-700 px-2.5 py-0.5 rounded-full">
                  {category_expenses.length}
                </span>
              </div>

              <div className="flex items-center justify-between p-3 rounded-xl bg-dark-800/60 border border-dark-750">
                <div className="flex items-center gap-3">
                  <div className="w-7 h-7 rounded-lg bg-fintech-cyan/20 text-fintech-cyan flex items-center justify-center">
                    <ShieldCheck className="w-4 h-4" />
                  </div>
                  <span className="text-xs text-slate-300">Savings Target Pacing</span>
                </div>
                <span className={`text-xs font-bold ${!hasAnyTransactions ? 'text-slate-400' : metrics.savings_rate >= 20 ? 'text-fintech-emerald' : 'text-fintech-amber'}`}>
                  {!hasAnyTransactions ? 'No data yet' : metrics.savings_rate >= 20 ? 'Optimal' : 'Needs Review'}
                </span>
              </div>

              <div className="flex items-center justify-between p-3 rounded-xl bg-dark-800/60 border border-dark-750">
                <div className="flex items-center gap-3">
                  <div className="w-7 h-7 rounded-lg bg-fintech-amber/20 text-fintech-amber flex items-center justify-center">
                    <AlertTriangle className="w-4 h-4" />
                  </div>
                  <span className="text-xs text-slate-300">Category Overages</span>
                </div>
                <span className="text-xs font-bold text-fintech-amber bg-dark-700 px-2.5 py-0.5 rounded-full">
                  {alerts.length}
                </span>
              </div>

              {alerts.length > 0 && (
                <div className="p-3 rounded-xl bg-fintech-rose/10 border border-fintech-rose/20 text-xs space-y-1">
                  <p className="font-semibold text-fintech-rose">{alerts[0].title}</p>
                  <p className="text-slate-400 text-[11px]">{alerts[0].message}</p>
                </div>
              )}
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-dark-750">
            <button
              onClick={() => setActiveTab('budgets')}
              className="w-full flex items-center justify-between text-xs text-fintech-cyan hover:text-fintech-cyanLight font-medium py-1"
            >
              <span>Manage budget limits</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Right: Recent Expenses (7 cols - matches the recent expenses list in image) */}
        <div className="lg:col-span-7 glass-card p-5 rounded-2xl flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm font-semibold text-white">Recent Transactions</h3>
              <button
                onClick={() => setActiveTab('transactions')}
                className="text-xs text-fintech-cyan hover:underline flex items-center gap-1 font-medium"
              >
                <span>View all</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead>
                  <tr className="text-[11px] font-semibold text-slate-400 border-b border-dark-750 pb-2">
                    <th className="pb-2.5">Subject</th>
                    <th className="pb-2.5">Category</th>
                    <th className="pb-2.5">Date</th>
                    <th className="pb-2.5 text-right">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-dark-750/50 text-xs">
                  {recent_transactions && recent_transactions.length > 0 ? (
                    recent_transactions.slice(0, 5).map((t) => {
                      const isIncome = t.type === 'income';
                      return (
                        <tr key={t.id} className="hover:bg-dark-800/40 transition-colors">
                          <td className="py-2.5 font-medium text-white max-w-[150px] truncate">
                            {t.title}
                          </td>
                          <td className="py-2.5">
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-medium ${
                                t.category.includes('Food') || t.category.includes('Dining')
                                  ? 'bg-fintech-cyan/20 text-fintech-cyan'
                                  : t.category.includes('Housing') || t.category.includes('Rent')
                                  ? 'bg-fintech-purple/20 text-fintech-purpleLight'
                                  : t.category.includes('Salary') || t.category.includes('Freelance')
                                  ? 'bg-fintech-emerald/20 text-fintech-emerald'
                                  : t.category.includes('Shopping')
                                  ? 'bg-pink-500/20 text-pink-400'
                                  : 'bg-slate-700/40 text-slate-300'
                              }`}
                            >
                              {t.category}
                            </span>
                          </td>
                          <td className="py-2.5 text-slate-400 text-[11px] whitespace-nowrap">
                            {t.date}
                          </td>
                          <td className={`py-2.5 text-right font-bold whitespace-nowrap ${isIncome ? 'text-fintech-emerald' : 'text-slate-100'}`}>
                            {isIncome ? '+' : '-'}{currencySymbol}{Number(t.amount).toFixed(2)}
                          </td>
                        </tr>
                      );
                    })
                  ) : (
                    <tr>
                      <td colSpan={4} className="py-8 text-center text-xs text-slate-400">
                        No transactions yet. Add your first transaction.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>

      {/* 4. Bottom Charts: Monthly Spending Trend & Category Distribution */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Monthly Inflow vs Outflow Trend (7 cols) */}
        <div className="lg:col-span-7 glass-card p-5 rounded-2xl">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-semibold text-white">Income & Spending Trend</h3>
              <p className="text-xs text-slate-400">Past 6 months comparison</p>
            </div>
            <div className="flex items-center gap-3 text-xs">
              <span className="flex items-center gap-1.5 text-slate-300">
                <span className="w-2.5 h-2.5 rounded bg-fintech-cyan" />
                <span>Inflow</span>
              </span>
              <span className="flex items-center gap-1.5 text-slate-300">
                <span className="w-2.5 h-2.5 rounded bg-fintech-purple" />
                <span>Outflow</span>
              </span>
            </div>
          </div>

          <div className="h-64 w-full">
            {hasMonthlyTrendData ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={monthly_spending_chart} margin={{ top: 10, right: 10, left: -15, bottom: 0 }}>
                  <XAxis dataKey="month" stroke="#64748B" fontSize={11} tickLine={false} axisLine={false} />
                  <YAxis stroke="#64748B" fontSize={11} tickLine={false} axisLine={false} tickFormatter={(val) => `${currencySymbol}${val >= 1000 ? `${(val/1000).toFixed(0)}k` : val}`} />
                  <Tooltip content={<CustomTooltip />} />
                  <Bar dataKey="income" name="Income" fill="#06B6D4" radius={[4, 4, 0, 0]} maxBarSize={28} />
                  <Bar dataKey="expenses" name="Expenses" fill="#8B5CF6" radius={[4, 4, 0, 0]} maxBarSize={28} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex flex-col items-center justify-center text-center border border-dashed border-dark-750 rounded-xl p-6">
                <TrendingUp className="w-8 h-8 text-slate-600 mb-2" />
                <p className="text-xs font-medium text-slate-400">No cash flow data yet</p>
                <p className="text-[11px] text-slate-500 mt-1">Add income or expense transactions to visualize your monthly trend.</p>
              </div>
            )}
          </div>
        </div>

        {/* Right: Category Distribution Donut Chart (5 cols) */}
        <div className="lg:col-span-5 glass-card p-5 rounded-2xl flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm font-semibold text-white">Expense Distribution</h3>
              <span className="text-xs text-slate-400">By category</span>
            </div>

            <div className="h-52 w-full relative">
              {category_expenses.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={category_expenses}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={55}
                      outerRadius={80}
                      paddingAngle={3}
                    >
                      {category_expenses.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} stroke="#131720" strokeWidth={2} />
                      ))}
                    </Pie>
                    <Tooltip content={<CustomTooltip />} />
                  </PieChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-full flex flex-col items-center justify-center text-center border border-dashed border-dark-750 rounded-xl p-6">
                  <CreditCard className="w-8 h-8 text-slate-600 mb-2" />
                  <p className="text-xs font-medium text-slate-400">No expense categories yet</p>
                  <p className="text-[11px] text-slate-500 mt-1">Category breakdown will appear once you record expenses.</p>
                </div>
              )}
            </div>
          </div>

          {/* Top 3 category pills */}
          {category_expenses.length > 0 && (
            <div className="space-y-1.5 pt-2 border-t border-dark-750">
              {category_expenses.slice(0, 3).map((cat) => (
                <div key={cat.name} className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: cat.color }} />
                    <span className="text-slate-300 truncate max-w-[140px]">{cat.name}</span>
                  </div>
                  <div className="flex items-center gap-2 font-medium">
                    <span className="text-slate-400">{cat.percentage}%</span>
                    <span className="text-white font-semibold">{currencySymbol}{cat.value.toFixed(2)}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default DashboardView;
