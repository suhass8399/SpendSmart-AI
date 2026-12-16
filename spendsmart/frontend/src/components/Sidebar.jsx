import React from 'react';
import {
  LayoutDashboard,
  Receipt,
  PieChart,
  BarChart3,
  Sparkles,
  Cpu,
  Settings,
  LogOut,
  Database,
  ShieldCheck,
  ChevronRight
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const Sidebar = ({ activeTab, setActiveTab, isMobileOpen, setIsMobileOpen }) => {
  const { user, logout } = useAuth();

  const navItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'transactions', label: 'Transactions', icon: Receipt },
    { id: 'budgets', label: 'Budgets', icon: PieChart },
    { id: 'analytics', label: 'Analytics', icon: BarChart3 },
    { id: 'ai-assistant', label: 'AI Assistant', icon: Sparkles, badge: 'Gemini' },
    { id: 'predictions', label: 'ML Predictions', icon: Cpu, badge: 'Deep ML' },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  return (
    <>
      {/* Mobile Backdrop */}
      {isMobileOpen && (
        <div
          className="fixed inset-0 bg-black/70 backdrop-blur-sm z-40 lg:hidden"
          onClick={() => setIsMobileOpen(false)}
        />
      )}

      <aside
        className={`fixed top-0 bottom-0 left-0 z-50 w-64 bg-dark-900 border-r border-dark-750 flex flex-col transition-transform duration-300 lg:translate-x-0 ${
          isMobileOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* User Profile Header */}
        <div className="p-6 border-b border-dark-750">
          <div className="flex items-center gap-3">
            <div className="relative">
              <div className="w-12 h-12 rounded-full bg-gradient-to-tr from-fintech-purple to-fintech-cyan p-[2px] shadow-glow-purple">
                <div className="w-full h-full rounded-full bg-dark-900 flex items-center justify-center overflow-hidden">
                  <span className="text-lg font-bold text-white uppercase">
                    {user?.full_name?.charAt(0) || user?.username?.charAt(0) || 'S'}
                  </span>
                </div>
              </div>
              <span className="absolute bottom-0 right-0 w-3.5 h-3.5 bg-fintech-emerald border-2 border-dark-900 rounded-full" />
            </div>
            <div className="overflow-hidden">
              <h2 className="text-sm font-semibold text-white truncate">
                {user?.full_name || user?.username || 'Finance Master'}
              </h2>
              <div className="flex items-center gap-1.5 mt-0.5">
                <span className="px-1.5 py-0.5 text-[10px] font-medium tracking-wide uppercase rounded bg-fintech-purple/20 text-fintech-purpleLight border border-fintech-purple/30">
                  Pro Tier
                </span>
                <span className="text-xs text-slate-400 truncate">{user?.currency || 'INR'}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Navigation links */}
        <nav className="flex-1 px-3 py-6 space-y-1.5 overflow-y-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => {
                  setActiveTab(item.id);
                  if (setIsMobileOpen) setIsMobileOpen(false);
                }}
                className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all duration-200 group ${
                  isActive
                    ? 'bg-gradient-to-r from-dark-800 to-dark-750 text-fintech-cyan border border-fintech-cyan/20 shadow-sm'
                    : 'text-slate-400 hover:text-slate-100 hover:bg-dark-800/60'
                }`}
              >
                <div className="flex items-center gap-3">
                  <Icon
                    className={`w-4 h-4 transition-colors ${
                      isActive ? 'text-fintech-cyan' : 'text-slate-400 group-hover:text-slate-200'
                    }`}
                  />
                  <span>{item.label}</span>
                </div>

                {item.badge && (
                  <span
                    className={`text-[10px] px-2 py-0.5 rounded-full font-semibold uppercase tracking-wider ${
                      item.badge === 'Gemini'
                        ? 'bg-fintech-purple/20 text-fintech-purple border border-fintech-purple/30'
                        : 'bg-fintech-cyan/20 text-fintech-cyan border border-fintech-cyan/30'
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Database Status & Footer */}
        <div className="p-4 border-t border-dark-750 bg-dark-950/40 space-y-3">
          <div className="flex items-center justify-between px-2 text-xs text-slate-400">
            <span className="flex items-center gap-1.5">
              <Database className="w-3.5 h-3.5 text-fintech-emerald" />
              <span>MongoDB Atlas</span>
            </span>
            <span className="w-2 h-2 rounded-full bg-fintech-emerald animate-pulse" />
          </div>

          <button
            onClick={logout}
            className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-slate-400 hover:text-fintech-rose hover:bg-fintech-rose/10 border border-transparent hover:border-fintech-rose/20 transition-all"
          >
            <LogOut className="w-4 h-4" />
            <span>Sign Out</span>
          </button>

          {/* Brand mark */}
          <div className="pt-2 flex items-center justify-center gap-2">
            <div className="flex items-center text-xs font-bold tracking-widest text-slate-400 uppercase">
              <span className="text-fintech-cyan">SPEND</span>
              <span className="text-fintech-purpleLight">SMART</span>
              <span className="ml-1 text-[10px] text-fintech-emerald">2.0</span>
            </div>
          </div>
        </div>
      </aside>
    </>
  );
};

export default Sidebar;
