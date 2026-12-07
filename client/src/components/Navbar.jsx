import { useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { ShieldCheck, Languages, Menu, X, Home, FileText, CheckCircle2, MessageSquareText, CircleUserRound } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { useAuth } from '../context/AuthContext';

export default function Navbar() {
  const { lang, setLanguage, t } = useLanguage();
  const { user } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);

  const navItems = [
    { to: '/', label: t.navHome, icon: Home, end: true },
    { to: '/schemes', label: t.navSchemes, icon: FileText },
    { to: '/eligibility', label: t.navEligibility, icon: CheckCircle2 },
    { to: '/assistant', label: t.navAssistant, icon: MessageSquareText },
  ];

  const linkClass = ({ isActive }) =>
    `inline-flex items-center gap-2 px-3 py-2 rounded-xl text-sm font-semibold transition-colors ${
      isActive
        ? 'bg-[#EAF4EE] text-[#286B60]'
        : 'text-slate-600 hover:bg-[#F3F7F3] hover:text-[#183D36]'
    }`;

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/95 shadow-sm backdrop-blur">
      <div className="border-b border-[#E2EBE4] bg-[#F0F5EF] px-4 py-1.5 text-xs text-[#183D36]">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-2">
          <span className="truncate font-medium tracking-wide">{t.govStrip}</span>
          <label className="inline-flex shrink-0 items-center gap-1.5 rounded-lg px-2 py-0.5 font-semibold transition-colors hover:bg-white">
            <Languages className="w-3.5 h-3.5" aria-hidden="true" />
            <span className="sr-only">{t.languageLabel}</span>
            <select
              value={lang}
              onChange={(event) => setLanguage(event.target.value)}
              className="max-w-24 cursor-pointer bg-transparent text-[#183D36] outline-none"
              aria-label={t.languageLabel}
            >
              <option className="text-slate-900" value="en">English</option>
              <option className="text-slate-900" value="te">తెలుగు</option>
              <option className="text-slate-900" value="hi">हिन्दी</option>
            </select>
          </label>
        </div>
      </div>

      {/* Main Navigation */}
      <div className="mx-auto flex h-[4.5rem] max-w-7xl items-center justify-between gap-3 px-4 sm:px-6">
        <Link to="/" className="flex items-center gap-3 min-w-0">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#183D36] text-white shadow-sm">
            <ShieldCheck className="h-6 w-6 text-[#8ED3B5]" />
          </div>
          <div className="leading-tight truncate">
            <div className="text-lg font-extrabold tracking-tight text-[#183D36] sm:text-xl">
              {t.brandTitle}
            </div>
            <div className="text-xs text-slate-500 font-medium truncate">
              {t.brandSub}
            </div>
          </div>
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden items-center gap-1 lg:flex">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink key={item.to} to={item.to} end={item.end} className={linkClass}>
                <Icon className="w-4 h-4" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        <div className="flex items-center gap-2">
          <Link
            to={user ? '/dashboard' : '/login'}
            className="hidden items-center gap-2 rounded-xl border border-slate-200 px-3 py-2 text-sm font-bold text-[#183D36] transition-colors hover:border-emerald-200 hover:bg-emerald-50 sm:inline-flex"
          >
            <CircleUserRound className="h-4 w-4 text-[#286B60]" />
            <span>{user ? t.navDashboard : t.navSignIn}</span>
          </Link>
          <button
            type="button"
            onClick={() => setMenuOpen((prev) => !prev)}
            className="rounded-lg p-2 text-slate-700 hover:bg-slate-100 lg:hidden"
            aria-label={t.menuToggle}
          >
            {menuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {menuOpen && (
        <nav className="border-t border-slate-200 bg-white px-4 py-3 lg:hidden">
          <div className="mx-auto flex max-w-7xl flex-col gap-1.5">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                onClick={() => setMenuOpen(false)}
                className={linkClass}
              >
                <Icon className="w-5 h-5" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
          <Link
            to={user ? '/dashboard' : '/login'}
            onClick={() => setMenuOpen(false)}
            className="inline-flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            <CircleUserRound className="h-5 w-5" />
            <span>{user ? t.navDashboard : t.navSignIn}</span>
          </Link>
          </div>
        </nav>
      )}
    </header>
  );
}
