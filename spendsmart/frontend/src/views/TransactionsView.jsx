import React, { useState, useEffect } from 'react';
import {
  Search,
  Filter,
  Plus,
  ArrowUpDown,
  Trash2,
  Edit2,
  Calendar,
  CreditCard,
  Tag,
  ArrowDownRight,
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  RefreshCw,
  Download
} from 'lucide-react';
import { transactionService } from '../services/api';
import { useAuth } from '../context/AuthContext';

const TransactionsView = ({ onOpenTransactionModal, onEditTransaction }) => {
  const { user } = useAuth();
  const [transactions, setTransactions] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 15, total: 0, pages: 1 });
  const [loading, setLoading] = useState(true);

  // Filters
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('all');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [paymentFilter, setPaymentFilter] = useState('all');
  const [sortBy, setSortBy] = useState('date');
  const [sortOrder, setSortOrder] = useState('desc');
  const [categories, setCategories] = useState({ income: [], expense: [] });
  const [paymentMethods, setPaymentMethods] = useState([]);

  const currencySymbol = user?.currency === 'EUR' ? '€' : (user?.currency === 'GBP' ? '£' : (user?.currency === 'USD' ? '$' : '₹'));

  useEffect(() => {
    const fetchCats = async () => {
      try {
        const res = await transactionService.getCategories();
        setCategories(res.categories);
        setPaymentMethods(res.payment_methods);
      } catch (err) {
        console.error('Failed to load categories:', err);
      }
    };
    fetchCats();
  }, []);

  const loadTransactions = async (page = 1) => {
    setLoading(true);
    try {
      const params = {
        page,
        limit: 15,
        search: search.trim() || undefined,
        type: typeFilter !== 'all' ? typeFilter : undefined,
        category: categoryFilter !== 'all' ? categoryFilter : undefined,
        payment_method: paymentFilter !== 'all' ? paymentFilter : undefined,
        sort_by: sortBy,
        sort_order: sortOrder,
      };

      const res = await transactionService.getTransactions(params);
      setTransactions(res.transactions || []);
      setPagination(res.pagination || { page: 1, limit: 15, total: 0, pages: 1 });
    } catch (err) {
      console.error('Failed to load transactions:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadTransactions(1);
  }, [search, typeFilter, categoryFilter, paymentFilter, sortBy, sortOrder]);

  const handleDelete = async (id, title) => {
    if (window.confirm(`Are you sure you want to delete "${title}"?`)) {
      try {
        await transactionService.deleteTransaction(id);
        loadTransactions(pagination.page);
      } catch (err) {
        alert(err.response?.data?.error || 'Failed to delete transaction');
      }
    }
  };

  // Export to CSV
  const exportToCSV = () => {
    if (!transactions.length) return;
    const headers = ["Title", "Type", "Amount", "Category", "Payment Method", "Date", "Description"];
    const rows = transactions.map(t => [
      `"${t.title.replace(/"/g, '""')}"`,
      t.type,
      t.amount,
      `"${t.category}"`,
      `"${t.payment_method}"`,
      t.date,
      `"${(t.description || '').replace(/"/g, '""')}"`
    ]);
    const csvContent = "data:text/csv;charset=utf-8," + [headers.join(","), ...rows.map(e => e.join(","))].join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `SpendSmart_Transactions_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const allAvailableCategories = [...categories.expense, ...categories.income];

  return (
    <div className="space-y-6">
      {/* Top Filter and Action Bar */}
      <div className="glass-card p-5 rounded-2xl space-y-4">
        <div className="flex flex-col md:flex-row items-center justify-between gap-3">
          {/* Search box */}
          <div className="relative w-full md:w-80">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search payees, descriptions..."
              className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-dark-800 border border-dark-750 text-white text-xs placeholder:text-slate-500 focus:outline-none focus:border-fintech-purple transition-colors"
            />
          </div>

          {/* Action buttons */}
          <div className="flex items-center gap-2.5 w-full md:w-auto justify-end">
            <button
              onClick={exportToCSV}
              disabled={!transactions.length}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-dark-800 hover:bg-dark-750 text-slate-300 hover:text-white border border-dark-700 text-xs font-medium transition-all"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export CSV</span>
            </button>

            <button
              onClick={() => onOpenTransactionModal('expense')}
              className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-fintech-purple to-fintech-cyan hover:opacity-95 text-white text-xs font-semibold shadow-glow-purple transition-all"
            >
              <Plus className="w-4 h-4" />
              <span>+ Record Transaction</span>
            </button>
          </div>
        </div>

        {/* Filter Badges & Selects */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-2 border-t border-dark-750 text-xs">
          {/* Type Filter */}
          <div>
            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-dark-800 border border-dark-750 text-slate-200 focus:outline-none focus:border-fintech-purple"
            >
              <option value="all">All Types</option>
              <option value="expense">Expenses Only</option>
              <option value="income">Income Only</option>
            </select>
          </div>

          {/* Category Filter */}
          <div>
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-dark-800 border border-dark-750 text-slate-200 focus:outline-none focus:border-fintech-purple"
            >
              <option value="all">All Categories</option>
              {allAvailableCategories.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          {/* Payment Method */}
          <div>
            <select
              value={paymentFilter}
              onChange={(e) => setPaymentFilter(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-dark-800 border border-dark-750 text-slate-200 focus:outline-none focus:border-fintech-purple"
            >
              <option value="all">All Payment Methods</option>
              {paymentMethods.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
          </div>

          {/* Sort By */}
          <div className="flex gap-1.5">
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="flex-1 px-3 py-2 rounded-xl bg-dark-800 border border-dark-750 text-slate-200 focus:outline-none focus:border-fintech-purple"
            >
              <option value="date">Sort by Date</option>
              <option value="amount">Sort by Amount</option>
              <option value="title">Sort by Title</option>
            </select>
            <button
              onClick={() => setSortOrder(prev => prev === 'desc' ? 'asc' : 'desc')}
              className="px-2.5 py-2 rounded-xl bg-dark-800 border border-dark-750 text-slate-300 hover:text-white"
              title={`Switch to ${sortOrder === 'desc' ? 'Ascending' : 'Descending'}`}
            >
              <ArrowUpDown className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Transaction Table Card */}
      <div className="glass-card p-5 rounded-2xl">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <h3 className="text-sm font-semibold text-white">Records</h3>
            <span className="text-xs text-slate-400">({pagination.total} total transactions)</span>
          </div>

          <button
            onClick={() => loadTransactions(pagination.page)}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-dark-800"
            title="Refresh"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="text-[11px] font-semibold text-slate-400 border-b border-dark-750">
                <th className="pb-3 pl-2">Subject / Payee</th>
                <th className="pb-3">Category</th>
                <th className="pb-3">Payment Method</th>
                <th className="pb-3">Date</th>
                <th className="pb-3 text-right">Amount</th>
                <th className="pb-3 text-center pr-2">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-dark-750/50 text-xs">
              {loading ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-slate-400">
                    <div className="w-6 h-6 border-2 border-fintech-purple border-t-transparent rounded-full animate-spin mx-auto mb-2" />
                    <span>Loading transactions...</span>
                  </td>
                </tr>
              ) : transactions.length > 0 ? (
                transactions.map((t) => {
                  const isIncome = t.type === 'income';
                  return (
                    <tr key={t.id} className="hover:bg-dark-800/40 transition-colors group">
                      <td className="py-3 pl-2 font-medium text-white max-w-[200px] truncate">
                        <div className="flex items-center gap-2.5">
                          <div className={`w-6 h-6 rounded-lg flex items-center justify-center shrink-0 ${isIncome ? 'bg-fintech-emerald/20 text-fintech-emerald' : 'bg-dark-750 text-slate-300'}`}>
                            {isIncome ? <ArrowUpRight className="w-3.5 h-3.5" /> : <ArrowDownRight className="w-3.5 h-3.5" />}
                          </div>
                          <div>
                            <p className="font-semibold text-slate-100 truncate">{t.title}</p>
                            {t.description && t.description !== t.title && (
                              <p className="text-[11px] text-slate-500 truncate max-w-[180px]">{t.description}</p>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="py-3">
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[10px] font-medium ${
                            t.category.includes('Food') || t.category.includes('Dining')
                              ? 'bg-fintech-cyan/20 text-fintech-cyan border border-fintech-cyan/30'
                              : t.category.includes('Housing') || t.category.includes('Rent')
                              ? 'bg-fintech-purple/20 text-fintech-purpleLight border border-fintech-purple/30'
                              : t.category.includes('Salary') || t.category.includes('Freelance')
                              ? 'bg-fintech-emerald/20 text-fintech-emerald border border-fintech-emerald/30'
                              : t.category.includes('Shopping')
                              ? 'bg-pink-500/20 text-pink-400 border border-pink-500/30'
                              : 'bg-dark-750 text-slate-300 border border-dark-700'
                          }`}
                        >
                          {t.category}
                        </span>
                      </td>
                      <td className="py-3 text-slate-400 text-xs">
                        <span className="flex items-center gap-1.5">
                          <CreditCard className="w-3 h-3 text-slate-500" />
                          <span>{t.payment_method}</span>
                        </span>
                      </td>
                      <td className="py-3 text-slate-400 text-xs whitespace-nowrap">
                        {t.date}
                      </td>
                      <td className={`py-3 text-right font-bold whitespace-nowrap ${isIncome ? 'text-fintech-emerald' : 'text-slate-100'}`}>
                        {isIncome ? '+' : '-'}{currencySymbol}{Number(t.amount).toFixed(2)}
                      </td>
                      <td className="py-3 text-center pr-2">
                        <div className="flex items-center justify-center gap-1 opacity-80 group-hover:opacity-100 transition-opacity">
                          <button
                            onClick={() => onEditTransaction(t)}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-fintech-cyan hover:bg-dark-800 transition-colors"
                            title="Edit"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => handleDelete(t.id, t.title)}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-fintech-rose hover:bg-dark-800 transition-colors"
                            title="Delete"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-slate-400 text-xs">
                    <p className="font-medium text-slate-300 mb-1">
                      {search || typeFilter !== 'all' || categoryFilter !== 'all' || paymentFilter !== 'all'
                        ? 'No transactions match your current search criteria.'
                        : 'No transactions yet. Add your first transaction.'}
                    </p>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination controls */}
        {pagination.pages > 1 && (
          <div className="flex items-center justify-between pt-4 mt-4 border-t border-dark-750 text-xs">
            <span className="text-slate-400">
              Showing page {pagination.page} of {pagination.pages}
            </span>
            <div className="flex items-center gap-2">
              <button
                onClick={() => loadTransactions(pagination.page - 1)}
                disabled={pagination.page <= 1}
                className="p-2 rounded-xl bg-dark-800 hover:bg-dark-750 disabled:opacity-40 disabled:cursor-not-allowed text-white border border-dark-700"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
              </button>
              <span className="px-3 py-1 bg-dark-800 rounded-lg text-slate-200 font-semibold border border-dark-700">
                {pagination.page}
              </span>
              <button
                onClick={() => loadTransactions(pagination.page + 1)}
                disabled={pagination.page >= pagination.pages}
                className="p-2 rounded-xl bg-dark-800 hover:bg-dark-750 disabled:opacity-40 disabled:cursor-not-allowed text-white border border-dark-700"
              >
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default TransactionsView;
