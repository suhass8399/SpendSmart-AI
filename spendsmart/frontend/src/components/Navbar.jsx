import React from 'react';
import { Menu, Plus, Calendar } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const Navbar = ({ activeTab, onOpenTransactionModal, setIsMobileOpen }) => {
  const { user } = useAuth();

  const getTitle = () => {
    switch (activeTab) {
      case 'dashboard': return 'Financial Overview';
      case 'transactions': return 'Transaction Ledger';
      case 'budgets': return 'Budget Allocation & Tracking';
      case 'analytics': return 'Deep Analytics & Trends';
      case 'ai-assistant': return 'Gemini AI Financial Copilot';
      case 'predictions': return 'Machine Learning & Expense Forecast';
      case 'settings': return 'Platform Settings';
      default: return 'Dashboard';
    }
  };

  const formattedDate = new Date().toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric'
  });

  return (
    <header className="sticky top-0 z-30 bg-dark-900/80 backdrop-blur-md border-b border-dark-750 px-4 lg:px-8 py-4">
      <div className="flex items-center justify-between gap-4">
        {/* Left: Mobile hamburger + Screen title */}
        <div className="flex items-center gap-3">
          <button
            onClick={() => setIsMobileOpen(true)}
            className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-dark-800 lg:hidden"
          >
            <Menu className="w-5 h-5" />
          </button>
          <div>
            <h1 className="text-lg lg:text-xl font-bold text-white tracking-tight">
              {getTitle()}
            </h1>
            <p className="text-xs text-slate-400 hidden sm:block">
              SpendSmart 2.0 • AI-Driven Personal Wealth Engine
            </p>
          </div>
        </div>

        {/* Right: Quick actions */}
        <div className="flex items-center gap-2.5">
          {/* Date pill */}
          <div className="hidden md:flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-dark-800/80 border border-dark-700 text-xs text-slate-300">
            <Calendar className="w-3.5 h-3.5 text-fintech-cyan" />
            <span>{formattedDate}</span>
          </div>

          {/* New Transaction Button */}
          <button
            onClick={() => onOpenTransactionModal('expense')}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-gradient-to-r from-fintech-purple to-fintech-cyan hover:opacity-95 text-white text-xs font-semibold shadow-glow-purple transition-all"
          >
            <Plus className="w-4 h-4" />
            <span>+ Add Transaction</span>
          </button>
        </div>
      </div>
    </header>
  );
};

export default Navbar;
