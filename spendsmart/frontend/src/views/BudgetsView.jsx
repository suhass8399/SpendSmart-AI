import React, { useState, useEffect } from 'react';
import {
  PieChart as PieIcon,
  Plus,
  AlertTriangle,
  CheckCircle2,
  TrendingUp,
  Calendar,
  Edit2,
  Trash2,
  RefreshCw,
  Clock
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip
} from 'recharts';
import { budgetService, transactionService } from '../services/api';
import { useAuth } from '../context/AuthContext';

const BudgetsView = () => {
  const { user } = useAuth();
  const [month, setMonth] = useState(new Date().toISOString().slice(0, 7)); // "YYYY-MM"
  const [budgetData, setBudgetData] = useState(null);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [categories, setCategories] = useState([]);

  // Form states
  const [selectedCategory, setSelectedCategory] = useState('');
  const [allocatedAmount, setAllocatedAmount] = useState('');
  const [editingId, setEditingId] = useState(null);
  const [formError, setFormError] = useState('');

  const currencySymbol = user?.currency === 'EUR' ? '€' : (user?.currency === 'GBP' ? '£' : (user?.currency === 'USD' ? '$' : '₹'));

  const fetchBudgets = async () => {
    setLoading(true);
    try {
      const [res, histRes, catsRes] = await Promise.all([
        budgetService.getBudgets(month),
        budgetService.getHistory(),
        transactionService.getCategories(),
      ]);
      setBudgetData(res);
      setHistory(histRes.history || []);
      setCategories(catsRes.categories.expense || []);
      if (catsRes.categories.expense.length > 0 && !selectedCategory) {
        setSelectedCategory(catsRes.categories.expense[0]);
      }
    } catch (err) {
      console.error('Failed to load budgets:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBudgets();
  }, [month]);

  const handleOpenModal = (budgetToEdit = null) => {
    if (budgetToEdit) {
      setEditingId(budgetToEdit.id);
      setSelectedCategory(budgetToEdit.category);
      setAllocatedAmount(String(budgetToEdit.allocated_amount));
    } else {
      setEditingId(null);
      setSelectedCategory(categories[0] || 'Food & Dining');
      setAllocatedAmount('');
    }
    setFormError('');
    setModalOpen(true);
  };

  const handleSaveBudget = async (e) => {
    e.preventDefault();
    setFormError('');
    const amt = parseFloat(allocatedAmount);
    if (isNaN(amt) || amt <= 0) {
      setFormError('Amount must be greater than 0');
      return;
    }

    try {
      await budgetService.setBudget({
        category: selectedCategory,
        allocated_amount: amt,
        month,
      });
      setModalOpen(false);
      fetchBudgets();
    } catch (err) {
      setFormError(err.response?.data?.error || 'Failed to save budget');
    }
  };

  const handleDeleteBudget = async (id, cat) => {
    if (window.confirm(`Delete budget limit for "${cat}"?`)) {
      try {
        await budgetService.deleteBudget(id);
        fetchBudgets();
      } catch (err) {
        alert('Failed to delete budget');
      }
    }
  };

  const summary = budgetData?.summary || { total_budget: 0, total_spent: 0, remaining_budget: 0, overall_percentage: 0 };

  return (
    <div className="space-y-6">
      {/* Top Bar: Month Selector & Set Budget Button */}
      <div className="glass-card p-5 rounded-2xl flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-3 w-full sm:w-auto">
          <div className="p-2.5 rounded-xl bg-fintech-purple/20 text-fintech-purpleLight border border-fintech-purple/30">
            <PieIcon className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-white">Monthly Budget Planner</h2>
            <p className="text-xs text-slate-400">Set and enforce spending thresholds by category</p>
          </div>
        </div>

        <div className="flex items-center gap-3 w-full sm:w-auto justify-end">
          <div className="relative">
            <input
              type="month"
              value={month}
              onChange={(e) => setMonth(e.target.value)}
              className="px-3.5 py-2 rounded-xl bg-dark-800 border border-dark-750 text-white text-xs focus:outline-none focus:border-fintech-purple"
            />
          </div>

          <button
            onClick={() => handleOpenModal()}
            className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-fintech-purple to-fintech-cyan hover:opacity-95 text-white text-xs font-semibold shadow-glow-purple transition-all"
          >
            <Plus className="w-4 h-4" />
            <span>+ Set Category Limit</span>
          </button>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="glass-card p-5 rounded-2xl">
          <span className="text-xs text-slate-400 font-medium">Total Allocated Budget</span>
          <div className="text-2xl font-bold text-white mt-1">
            {currencySymbol}{summary.total_budget?.toLocaleString(undefined, { minimumFractionDigits: 2 })}
          </div>
          <span className="text-xs text-slate-500 mt-1 block">Configured for {month}</span>
        </div>

        <div className="glass-card p-5 rounded-2xl">
          <span className="text-xs text-slate-400 font-medium">Actual Monthly Spent</span>
          <div className="text-2xl font-bold text-white mt-1">
            {currencySymbol}{summary.total_spent?.toLocaleString(undefined, { minimumFractionDigits: 2 })}
          </div>
          <div className="flex items-center gap-2 mt-1 text-xs">
            <span className={`font-semibold ${summary.overall_percentage >= 100 ? 'text-fintech-rose' : (summary.overall_percentage >= 80 ? 'text-fintech-amber' : 'text-fintech-emerald')}`}>
              {summary.overall_percentage}% utilized
            </span>
          </div>
        </div>

        <div className="glass-card p-5 rounded-2xl">
          <span className="text-xs text-slate-400 font-medium">Remaining Surplus</span>
          <div className={`text-2xl font-bold mt-1 ${summary.remaining_budget < 0 ? 'text-fintech-rose' : 'text-fintech-emerald'}`}>
            {currencySymbol}{summary.remaining_budget?.toLocaleString(undefined, { minimumFractionDigits: 2 })}
          </div>
          <span className="text-xs text-slate-500 mt-1 block">
            {summary.remaining_budget < 0 ? 'Budget exceeded' : 'Available to spend'}
          </span>
        </div>
      </div>

      {/* Category Budget Cards Grid */}
      <div className="glass-card p-5 rounded-2xl">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-sm font-semibold text-white">Active Category Budgets</h3>
          <span className="text-xs text-slate-400">{budgetData?.budgets?.length || 0} categories tracked</span>
        </div>

        {loading ? (
          <div className="py-12 text-center text-slate-400">
            <div className="w-6 h-6 border-2 border-fintech-purple border-t-transparent rounded-full animate-spin mx-auto mb-2" />
            <span className="text-xs">Calculating budget utilization...</span>
          </div>
        ) : budgetData?.budgets?.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {budgetData.budgets.map((b) => {
              const isExceeded = b.status === 'exceeded';
              const isWarning = b.status === 'warning';

              return (
                <div
                  key={b.id}
                  className={`p-4 rounded-xl bg-dark-800/80 border transition-all ${
                    isExceeded
                      ? 'border-fintech-rose/40 bg-fintech-rose/5'
                      : isWarning
                      ? 'border-fintech-amber/40 bg-fintech-amber/5'
                      : 'border-dark-750 hover:border-dark-700'
                  }`}
                >
                  <div className="flex items-start justify-between mb-2">
                    <div>
                      <h4 className="text-sm font-semibold text-white">{b.category}</h4>
                      <div className="flex items-center gap-1.5 mt-0.5">
                        <span
                          className={`text-[10px] uppercase font-bold px-2 py-0.5 rounded-full ${
                            isExceeded
                              ? 'bg-fintech-rose/20 text-fintech-rose'
                              : isWarning
                              ? 'bg-fintech-amber/20 text-fintech-amber'
                              : 'bg-fintech-emerald/20 text-fintech-emerald'
                          }`}
                        >
                          {isExceeded ? 'Exceeded' : isWarning ? 'Warning 80%+' : 'On Track'}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => handleOpenModal(b)}
                        className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-dark-750 transition-colors"
                        title="Edit Limit"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => handleDeleteBudget(b.id, b.category)}
                        className="p-1.5 text-slate-400 hover:text-fintech-rose rounded-lg hover:bg-dark-750 transition-colors"
                        title="Delete Limit"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Amounts */}
                  <div className="flex items-baseline justify-between text-xs mt-3 mb-1.5">
                    <span className="text-slate-400">
                      Spent: <strong className="text-white">{currencySymbol}{b.spent_amount.toFixed(2)}</strong>
                    </span>
                    <span className="text-slate-400">
                      Cap: <strong className="text-slate-200">{currencySymbol}{b.allocated_amount.toFixed(2)}</strong>
                    </span>
                  </div>

                  {/* Progress Bar */}
                  <div className="w-full h-2 bg-dark-750 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${
                        isExceeded
                          ? 'bg-fintech-rose'
                          : isWarning
                          ? 'bg-fintech-amber'
                          : 'bg-gradient-to-r from-fintech-cyan to-fintech-emerald'
                      }`}
                      style={{ width: `${Math.min(100, b.percentage_used)}%` }}
                    />
                  </div>

                  {/* Remaining footer */}
                  <div className="flex items-center justify-between text-[11px] text-slate-400 mt-2">
                    <span>{b.percentage_used}% used</span>
                    <span className={b.remaining_amount < 0 ? 'text-fintech-rose font-semibold' : 'text-slate-300'}>
                      {b.remaining_amount < 0 ? `Over by ${currencySymbol}${Math.abs(b.remaining_amount).toFixed(2)}` : `${currencySymbol}${b.remaining_amount.toFixed(2)} remaining`}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="py-12 text-center text-xs text-slate-400">
            No budget limits defined for {month}. Click "+ Set Category Limit" to define your targets.
          </div>
        )}
      </div>

      {/* Historical Budget Performance Chart */}
      {history.length > 0 && (
        <div className="glass-card p-5 rounded-2xl">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-semibold text-white">Historical Budget vs Actual Spend</h3>
              <p className="text-xs text-slate-400">Past performance trends</p>
            </div>
          </div>

          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={history} margin={{ top: 10, right: 10, left: -15, bottom: 0 }}>
                <XAxis dataKey="month" stroke="#64748B" fontSize={11} tickLine={false} axisLine={false} />
                <YAxis stroke="#64748B" fontSize={11} tickLine={false} axisLine={false} tickFormatter={(v) => `${currencySymbol}${v}`} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#0B0E14', borderColor: '#1E2536', borderRadius: '12px' }}
                  itemStyle={{ color: '#E2E8F0', fontSize: '12px' }}
                />
                <Bar dataKey="total_budget" name="Budget Limit" fill="#3B82F6" radius={[4, 4, 0, 0]} maxBarSize={30} />
                <Bar dataKey="total_spent" name="Actual Spent" fill="#8B5CF6" radius={[4, 4, 0, 0]} maxBarSize={30} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* Set/Edit Budget Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-fade-in">
          <div className="relative w-full max-w-md bg-dark-900 border border-dark-750 rounded-2xl shadow-card p-6">
            <h3 className="text-base font-semibold text-white mb-4">
              {editingId ? 'Edit Budget Limit' : 'Set Category Budget'}
            </h3>

            {formError && (
              <div className="p-3 mb-4 text-xs rounded-xl bg-fintech-rose/10 border border-fintech-rose/20 text-fintech-rose">
                {formError}
              </div>
            )}

            <form onSubmit={handleSaveBudget} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1.5">
                  Category
                </label>
                <select
                  value={selectedCategory}
                  onChange={(e) => setSelectedCategory(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-dark-800 border border-dark-750 text-white text-sm focus:outline-none focus:border-fintech-purple"
                >
                  {categories.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1.5">
                  Monthly Limit ({currencySymbol})
                </label>
                <input
                  type="number"
                  step="10"
                  min="1"
                  value={allocatedAmount}
                  onChange={(e) => setAllocatedAmount(e.target.value)}
                  placeholder="e.g. 500"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-dark-800 border border-dark-750 text-white text-sm focus:outline-none focus:border-fintech-purple"
                  required
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 rounded-xl text-xs font-medium text-slate-400 hover:text-white"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl text-xs font-semibold bg-gradient-to-r from-fintech-purple to-fintech-cyan text-white shadow-glow-purple"
                >
                  Save Limit
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default BudgetsView;
