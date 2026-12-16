import React, { useState, useEffect } from 'react';
import { X, ArrowDownRight, ArrowUpRight, DollarSign, Calendar, CreditCard, Tag, FileText } from 'lucide-react';
import { transactionService } from '../services/api';
import { useAuth } from '../context/AuthContext';

const DEFAULT_CATEGORIES = {
  expense: [
    "Food & Dining",
    "Housing & Rent",
    "Shopping",
    "Transportation",
    "Entertainment",
    "Utilities",
    "Healthcare",
    "Education",
    "Travel",
    "Personal Care",
    "Other Expense"
  ],
  income: [
    "Salary",
    "Freelance",
    "Investment",
    "Business",
    "Bonus",
    "Rental Income",
    "Other Income"
  ]
};

const PAYMENT_METHODS = [
  "Credit Card",
  "Debit Card",
  "Cash",
  "Bank Transfer",
  "UPI",
  "Crypto",
  "Other"
];

const TransactionModal = ({ isOpen, onClose, onSuccess, initialData = null, defaultType = 'expense' }) => {
  const { user } = useAuth();
  const [type, setType] = useState(defaultType);
  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('Credit Card');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [description, setDescription] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (initialData) {
      setType(initialData.type || 'expense');
      setTitle(initialData.title || '');
      setAmount(initialData.amount ? String(initialData.amount) : '');
      setCategory(initialData.category || DEFAULT_CATEGORIES[initialData.type || 'expense'][0]);
      setPaymentMethod(initialData.payment_method || 'Credit Card');
      setDate(initialData.date || new Date().toISOString().split('T')[0]);
      setDescription(initialData.description || '');
    } else {
      setType(defaultType);
      setTitle('');
      setAmount('');
      setCategory(DEFAULT_CATEGORIES[defaultType][0]);
      setPaymentMethod('Credit Card');
      setDate(new Date().toISOString().split('T')[0]);
      setDescription('');
    }
    setError('');
  }, [initialData, defaultType, isOpen]);

  // Update default category when type switches
  const handleTypeChange = (newType) => {
    setType(newType);
    setCategory(DEFAULT_CATEGORIES[newType][0]);
  };

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!title.trim()) {
      setError('Title is required');
      return;
    }

    const numAmount = parseFloat(amount);
    if (isNaN(numAmount) || numAmount <= 0) {
      setError('Amount must be a valid positive number');
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        title: title.trim(),
        amount: numAmount,
        type,
        category,
        payment_method: paymentMethod,
        date,
        description: description.trim() || title.trim(),
      };

      if (initialData?.id) {
        await transactionService.updateTransaction(initialData.id, payload);
      } else {
        await transactionService.createTransaction(payload);
      }

      onSuccess();
      onClose();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to save transaction');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-fade-in">
      <div className="relative w-full max-w-lg bg-dark-900 border border-dark-750 rounded-2xl shadow-card overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-dark-750 bg-dark-850">
          <h3 className="text-base font-semibold text-white">
            {initialData ? 'Edit Transaction' : 'Record New Transaction'}
          </h3>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-dark-750 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Type Toggle */}
        <div className="p-6 pb-0">
          <div className="grid grid-cols-2 gap-2 p-1 bg-dark-800 rounded-xl border border-dark-750">
            <button
              type="button"
              onClick={() => handleTypeChange('expense')}
              className={`flex items-center justify-center gap-2 py-2 rounded-lg text-xs font-semibold transition-all ${
                type === 'expense'
                  ? 'bg-fintech-rose/20 text-fintech-rose border border-fintech-rose/30 shadow-sm'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <ArrowDownRight className="w-4 h-4" />
              <span>Expense</span>
            </button>
            <button
              type="button"
              onClick={() => handleTypeChange('income')}
              className={`flex items-center justify-center gap-2 py-2 rounded-lg text-xs font-semibold transition-all ${
                type === 'income'
                  ? 'bg-fintech-emerald/20 text-fintech-emerald border border-fintech-emerald/30 shadow-sm'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <ArrowUpRight className="w-4 h-4" />
              <span>Income</span>
            </button>
          </div>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="p-3 text-xs rounded-xl bg-fintech-rose/10 border border-fintech-rose/20 text-fintech-rose">
              {error}
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-slate-400 mb-1.5">
              Subject / Payee
            </label>
            <div className="relative">
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Whole Foods Market, Client Invoice, Uber"
                className="w-full px-3.5 py-2.5 rounded-xl bg-dark-800 border border-dark-750 text-white text-sm focus:outline-none focus:border-fintech-purple transition-colors"
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1.5">
                Amount ({user?.currency || 'INR'})
              </label>
              <div className="relative">
                <input
                  type="number"
                  step="0.01"
                  min="0.01"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  placeholder="0.00"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-dark-800 border border-dark-750 text-white text-sm focus:outline-none focus:border-fintech-purple transition-colors"
                  required
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1.5">
                Date
              </label>
              <div className="relative">
                <input
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-dark-800 border border-dark-750 text-white text-sm focus:outline-none focus:border-fintech-purple transition-colors"
                  required
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1.5">
                Category
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl bg-dark-800 border border-dark-750 text-white text-sm focus:outline-none focus:border-fintech-purple transition-colors"
              >
                {DEFAULT_CATEGORIES[type].map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1.5">
                Payment Method
              </label>
              <select
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl bg-dark-800 border border-dark-750 text-white text-sm focus:outline-none focus:border-fintech-purple transition-colors"
              >
                {PAYMENT_METHODS.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-400 mb-1.5">
              Description / Notes (Optional)
            </label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Add optional notes, invoice ID, or memo..."
              className="w-full px-3.5 py-2 rounded-xl bg-dark-800 border border-dark-750 text-white text-sm focus:outline-none focus:border-fintech-purple transition-colors resize-none"
            />
          </div>

          {/* Action buttons */}
          <div className="pt-2 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs font-medium text-slate-400 hover:text-white hover:bg-dark-800 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2 rounded-xl text-xs font-semibold bg-gradient-to-r from-fintech-purple to-fintech-cyan hover:opacity-95 text-white shadow-glow-purple transition-all"
            >
              {submitting ? 'Saving...' : initialData ? 'Save Changes' : '+ Record'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default TransactionModal;
