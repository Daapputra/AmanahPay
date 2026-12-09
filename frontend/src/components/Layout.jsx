import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  ShieldCheck,
  LayoutDashboard,
  Wallet,
  HandHeart,
  Lock,
  UserCog,
  FileSearch,
  LogOut,
  Menu,
  X,
  Home,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function Layout({ title, subtitle, children }) {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const dashboardPath =
    user?.role === 'admin'
      ? '/admin/dashboard'
      : user?.role === 'muzakki'
      ? '/muzakki/dashboard'
      : '/mustahik/dashboard';

  const navItems = [
    { to: dashboardPath, label: 'Dashboard', icon: LayoutDashboard, roles: ['admin', 'muzakki', 'mustahik'] },
    { to: '/transactions', label: 'Manajemen Transaksi', icon: Wallet, roles: ['admin', 'muzakki'] },
    { to: '/assistance', label: 'Pengajuan Bantuan', icon: HandHeart, roles: ['admin', 'mustahik'] },
    { to: '/privacy', label: 'Privacy Dashboard', icon: Lock, roles: ['admin', 'muzakki', 'mustahik'] },
    { to: '/settings/profile', label: 'Profile Settings', icon: UserCog, roles: ['admin', 'muzakki', 'mustahik'] },
    { to: '/admin/audit-logs', label: 'Audit Log', icon: FileSearch, roles: ['admin'] },
  ].filter((item) => item.roles.includes(user?.role));

  function handleLogout() {
    logout();
    navigate('/login');
  }

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between bg-white border-r border-slate-200 px-4 py-6">
      <div>
        <Link to="/" className="flex items-center gap-2.5 px-2">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#047857] text-white shadow-sm">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <div>
            <span className="block text-base font-extrabold tracking-tight text-slate-900">
              Amanah<span className="text-[#047857]">ZIS</span>
            </span>
            <span className="block text-[11px] font-medium text-[#9B7A14]">Digital Amanah ZISWAF</span>
          </div>
        </Link>

        <div className="mt-6 rounded-xl border border-emerald-100 bg-emerald-50/70 p-3">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#047857]">
              Role: {user?.role}
            </span>
            <span className="rounded-full bg-white px-2 py-0.5 text-[10px] font-semibold text-slate-600 border border-emerald-200">
              {user?.displayAlias}
            </span>
          </div>
          <p className="mt-1 truncate text-sm font-semibold text-slate-900">{user?.fullName}</p>
          {user?.role === 'admin' && (
            <p className="mt-0.5 text-[11px] text-slate-600">
              Akses Sensitif: {user?.canViewSensitive ? 'Diotorisasi' : 'Terbatas (Masked)'}
            </p>
          )}
        </div>

        <nav className="mt-6 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = location.pathname === item.to;
            return (
              <Link
                key={item.to}
                to={item.to}
                onClick={() => setSidebarOpen(false)}
                className={`flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition ${
                  active
                    ? 'bg-[#047857] text-white shadow-sm'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>
      </div>

      <div className="space-y-2 border-t border-slate-100 pt-4">
        <Link
          to="/"
          className="flex items-center gap-3 rounded-xl px-3.5 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100"
        >
          <Home className="h-4 w-4" />
          <span>Halaman Publik</span>
        </Link>
        <button
          type="button"
          onClick={handleLogout}
          className="flex w-full items-center gap-3 rounded-xl px-3.5 py-2 text-sm font-semibold text-rose-600 hover:bg-rose-50"
        >
          <LogOut className="h-4 w-4" />
          <span>Keluar</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F8FAFC] lg:flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block lg:w-72 lg:shrink-0">{sidebarContent}</aside>

      {/* Mobile Drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="fixed inset-0 bg-slate-900/40" onClick={() => setSidebarOpen(false)} />
          <div className="relative z-10 w-72">{sidebarContent}</div>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="relative z-10 m-3 h-10 w-10 rounded-full bg-white p-2 text-slate-700 shadow"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 min-w-0">
        <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/90 backdrop-blur px-4 py-4 sm:px-8">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setSidebarOpen(true)}
                className="rounded-xl border border-slate-200 p-2 text-slate-600 lg:hidden"
              >
                <Menu className="h-5 w-5" />
              </button>
              <div>
                <h1 className="text-lg sm:text-xl font-bold text-slate-900">{title}</h1>
                {subtitle && <p className="text-xs sm:text-sm text-slate-500">{subtitle}</p>}
              </div>
            </div>
            <div className="hidden sm:flex items-center gap-2 rounded-full border border-[#D4AF37]/40 bg-[#D4AF37]/10 px-3 py-1.5 text-xs font-semibold text-[#8A690A]">
              <Lock className="h-3.5 w-3.5" />
              <span>Digital Amanah Active</span>
            </div>
          </div>
        </header>

        <main className="p-4 sm:p-8 max-w-7xl mx-auto">{children}</main>
      </div>
    </div>
  );
}
