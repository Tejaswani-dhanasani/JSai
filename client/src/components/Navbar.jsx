import { useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { ShieldCheck, Languages, Menu, X, Home, FileText, CheckCircle2, PlusCircle } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';

export default function Navbar() {
  const { t, toggleLanguage } = useLanguage();
  const [menuOpen, setMenuOpen] = useState(false);

  const navItems = [
    { to: '/', label: t.navHome, icon: Home, end: true },
    { to: '/schemes', label: t.navSchemes, icon: FileText },
    { to: '/eligibility', label: t.navEligibility, icon: CheckCircle2 },
    { to: '/admin/schemes', label: 'Add Scheme', icon: PlusCircle },
  ];

  const linkClass = ({ isActive }) =>
    `inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-sm font-semibold transition-colors ${
      isActive
        ? 'bg-[#0B3B6E] text-white shadow-sm'
        : 'text-slate-700 hover:bg-slate-100 hover:text-[#0B3B6E]'
    }`;

  return (
    <header className="sticky top-0 z-40 bg-white border-b border-slate-200 shadow-xs">
      {/* Official Government Top Utility Bar */}
      <div className="bg-[#0B3B6E] text-white text-xs py-1.5 px-4 border-b-2 border-amber-500">
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-2">
          <span className="font-medium tracking-wide truncate">{t.govStrip}</span>
          <button
            type="button"
            onClick={toggleLanguage}
            className="inline-flex items-center gap-1.5 bg-white/15 hover:bg-white/25 text-white px-2.5 py-0.5 rounded font-semibold transition-colors shrink-0 cursor-pointer"
            aria-label="Toggle Telugu or English"
          >
            <Languages className="w-3.5 h-3.5" />
            <span>{t.langToggle}</span>
          </button>
        </div>
      </div>

      {/* Main Navigation */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
        <Link to="/" className="flex items-center gap-3 min-w-0">
          <div className="w-11 h-11 rounded-xl bg-[#0B3B6E] text-white flex items-center justify-center shadow-sm shrink-0">
            <ShieldCheck className="w-7 h-7 text-amber-400" />
          </div>
          <div className="leading-tight truncate">
            <div className="text-lg sm:text-xl font-extrabold text-[#0B3B6E] tracking-tight">
              {t.brandTitle}
            </div>
            <div className="text-xs text-slate-500 font-medium truncate">
              {t.brandSub}
            </div>
          </div>
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden md:flex items-center gap-2">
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

        {/* Mobile Controls */}
        <div className="flex md:hidden items-center gap-2">
          <button
            type="button"
            onClick={toggleLanguage}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs font-bold text-[#0B3B6E] bg-slate-50 cursor-pointer"
          >
            <Languages className="w-4 h-4" />
            <span>{t.langToggle}</span>
          </button>
          <button
            type="button"
            onClick={() => setMenuOpen((prev) => !prev)}
            className="p-2 rounded-lg text-slate-700 hover:bg-slate-100 cursor-pointer"
            aria-label="Toggle Menu"
          >
            {menuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {menuOpen && (
        <nav className="md:hidden border-t border-slate-200 bg-white px-4 py-3 flex flex-col gap-1.5">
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
        </nav>
      )}
    </header>
  );
}
