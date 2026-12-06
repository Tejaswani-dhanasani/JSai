import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  FileCheck2,
  LayoutGrid,
  MessageCircleQuestion,
  Search,
  CheckCircle2,
  ArrowRight,
  Shield,
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { fetchStats } from '../utils/api';
import { CATEGORY_LIST, getCategoryMeta } from '../utils/categoryMeta';
import { subscribeToSchemeUpdates } from '../utils/liveUpdates';

export default function Home() {
  const { t, translateCategory } = useLanguage();
  const [stats, setStats] = useState({
    totalSchemes: 14,
    totalCategories: 8,
    questionsAnswered: 0,
  });
  const [loadingStats, setLoadingStats] = useState(true);

  useEffect(() => {
    let active = true;
    const refreshStats = () => {
      fetchStats()
        .then((data) => {
          if (active && data) {
            setStats({
              totalSchemes: data.totalSchemes ?? 0,
              totalCategories: data.totalCategories ?? 0,
              questionsAnswered: data.questionsAnswered ?? 0,
            });
          }
        })
        .catch(() => {
          // Keep the latest counts if the backend is temporarily offline.
        })
        .finally(() => {
          if (active) setLoadingStats(false);
        });
    };
    refreshStats();
    const interval = setInterval(refreshStats, 30000);
    const unsubscribe = subscribeToSchemeUpdates(refreshStats);
    const refreshWhenVisible = () => {
      if (document.visibilityState === 'visible') refreshStats();
    };
    window.addEventListener('focus', refreshStats);
    document.addEventListener('visibilitychange', refreshWhenVisible);
    return () => {
      active = false;
      clearInterval(interval);
      unsubscribe();
      window.removeEventListener('focus', refreshStats);
      document.removeEventListener('visibilitychange', refreshWhenVisible);
    };
  }, []);

  const statCards = [
    {
      label: t.statTotalSchemes,
      value: stats.totalSchemes,
      icon: FileCheck2,
      accent: 'text-[#0B3B6E] bg-blue-50 border-blue-200',
    },
    {
      label: t.statTotalCategories,
      value: stats.totalCategories,
      icon: LayoutGrid,
      accent: 'text-[#0E7C66] bg-emerald-50 border-emerald-200',
    },
    {
      label: t.statQuestionsAnswered,
      value: stats.questionsAnswered,
      icon: MessageCircleQuestion,
      accent: 'text-amber-700 bg-amber-50 border-amber-200',
    },
  ];

  return (
    <div className="space-y-12 pb-10">
      {/* Official Hero Section */}
      <section className="bg-gradient-to-br from-[#0B3B6E] via-[#0E4A88] to-[#0B2E59] text-white border-b-4 border-amber-500">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 sm:py-16">
          <div className="max-w-3xl">
            <div className="inline-flex items-center gap-2 bg-white/15 border border-white/25 rounded-full px-3.5 py-1 text-xs font-semibold tracking-wide mb-5">
              <Shield className="w-4 h-4 text-amber-300" />
              <span>{t.brandSub}</span>
            </div>

            <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight leading-tight mb-4">
              {t.welcomeHeadline}
            </h1>

            <p className="text-base sm:text-lg text-slate-200 leading-relaxed mb-8">
              {t.welcomeSub}
            </p>

            <Link
              to="/schemes"
              className="mb-6 w-full max-w-xl flex items-center justify-between gap-3 rounded-xl border border-white/30 bg-white px-4 py-3 text-slate-700 shadow-sm hover:border-amber-300 transition-colors"
            >
              <span className="flex items-center gap-2 text-sm font-semibold">
                <Search className="w-5 h-5 text-[#0B3B6E]" />
                Search all schemes and government portals
              </span>
              <span className="hidden sm:inline text-xs font-bold text-[#0B3B6E]">Advanced Search</span>
            </Link>

            <div className="flex flex-col sm:flex-row gap-3.5">
              <Link
                to="/schemes"
                className="inline-flex items-center justify-center gap-2.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold px-6 py-3.5 rounded-xl shadow-md transition-colors text-base"
              >
                <Search className="w-5 h-5" />
                <span>{t.ctaBrowse}</span>
              </Link>
              <Link
                to="/eligibility"
                className="inline-flex items-center justify-center gap-2.5 bg-white hover:bg-slate-100 text-[#0B3B6E] font-bold px-6 py-3.5 rounded-xl shadow-md transition-colors text-base"
              >
                <CheckCircle2 className="w-5 h-5 text-[#0E7C66]" />
                <span>{t.ctaCheckElig}</span>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Live Stats Dashboard */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 -mt-6">
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 sm:p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg sm:text-xl font-extrabold text-[#0B3B6E]">
              {t.dashboardTitle}
            </h2>
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded-full">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              LIVE
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {statCards.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.label}
                  className="flex items-center gap-4 p-4 rounded-xl border border-slate-200 bg-slate-50/70"
                >
                  <div
                    className={`w-14 h-14 rounded-xl border flex items-center justify-center shrink-0 ${item.accent}`}
                  >
                    <Icon className="w-8 h-8" />
                  </div>
                  <div>
                    <div className="text-2xl sm:text-3xl font-extrabold text-slate-900">
                      {loadingStats ? '—' : item.value}
                    </div>
                    <div className="text-sm font-semibold text-slate-600">
                      {item.label}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Category Cards Grid */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="mb-6">
          <h2 className="text-2xl sm:text-3xl font-extrabold text-[#0B3B6E] mb-1">
            {t.categoriesTitle}
          </h2>
          <p className="text-sm sm:text-base text-slate-600">{t.categoriesSub}</p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {CATEGORY_LIST.map((category) => {
            const meta = getCategoryMeta(category);
            const Icon = meta.icon;
            return (
              <Link
                key={category}
                to={`/schemes?category=${encodeURIComponent(category)}`}
                className="group bg-white rounded-xl border border-slate-200 p-5 shadow-2xs hover:shadow-md hover:border-[#0B3B6E]/50 transition-all flex flex-col justify-between gap-4"
              >
                <div className="flex items-center gap-4">
                  <div
                    className={`w-14 h-14 rounded-2xl border flex items-center justify-center shrink-0 transition-transform group-hover:scale-105 ${meta.bg} ${meta.text} ${meta.border}`}
                  >
                    <Icon className="w-8 h-8" />
                  </div>
                  <h3 className="text-lg font-bold text-slate-900 group-hover:text-[#0B3B6E]">
                    {translateCategory(category)}
                  </h3>
                </div>

                <div className="flex items-center justify-between text-xs font-bold text-[#0B3B6E] pt-3 border-t border-slate-100">
                  <span>{t.viewCategorySchemes}</span>
                  <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
                </div>
              </Link>
            );
          })}
        </div>
      </section>
    </div>
  );
}
