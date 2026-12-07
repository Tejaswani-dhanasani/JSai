import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  FileCheck2,
  LayoutGrid,
  MessageCircleQuestion,
  Search,
  CheckCircle2,
  ArrowRight,
  Shield,
  MessageSquareText,
  MapPin,
  Sparkles,
  ExternalLink,
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { fetchSchemes, fetchStats } from '../utils/api';
import { getCategoryCounts, getCategoryMeta } from '../utils/categoryMeta';
import SchemeCard from '../components/SchemeCard';
import ScrollReveal from '../components/ScrollReveal';
import {
  subscribeToSchemeUpdates,
  subscribeToStatsUpdates,
} from '../utils/liveUpdates';
import fallbackSchemes from '../data/schemes.json';

export default function Home() {
  const { t, translateCategory } = useLanguage();
  const navigate = useNavigate();
  const [homeSearch, setHomeSearch] = useState('');
  const [stats, setStats] = useState({
    totalSchemes: null,
    totalCategories: null,
    centralSchemes: null,
    stateSchemes: null,
    unclassifiedSchemes: null,
    questionsAnswered: null,
  });
  const [categoryCounts, setCategoryCounts] = useState(() =>
    getCategoryCounts(fallbackSchemes)
  );
  const [apiOnline, setApiOnline] = useState(null);
  const [recentSchemes, setRecentSchemes] = useState([]);
  const [recentError, setRecentError] = useState('');

  useEffect(() => {
    let active = true;
    const refreshStats = () => {
      fetchStats()
        .then((data) => {
          if (active && data) {
            setApiOnline(true);
            setStats({
              totalSchemes: data.totalSchemes ?? 0,
              totalCategories: data.totalCategories ?? 0,
              centralSchemes: data.centralSchemes ?? 0,
              stateSchemes: data.stateSchemes ?? 0,
              unclassifiedSchemes: data.unclassifiedSchemes ?? 0,
              questionsAnswered: data.questionsAnswered ?? 0,
            });
            setCategoryCounts(
              Array.isArray(data.categoryCounts)
                ? data.categoryCounts
                : getCategoryCounts(fallbackSchemes)
            );
          }
        })
        .catch(() => {
          if (active) {
            setApiOnline(false);
            setStats({
              totalSchemes: null,
              totalCategories: null,
              centralSchemes: null,
              stateSchemes: null,
              unclassifiedSchemes: null,
              questionsAnswered: null,
            });
            setCategoryCounts(getCategoryCounts(fallbackSchemes));
          }
        });
    };
    refreshStats();
    const interval = setInterval(refreshStats, 30000);
    const unsubscribe = subscribeToSchemeUpdates(refreshStats);
    const unsubscribeStats = subscribeToStatsUpdates(refreshStats);
    const refreshWhenVisible = () => {
      if (document.visibilityState === 'visible') refreshStats();
    };
    window.addEventListener('focus', refreshStats);
    document.addEventListener('visibilitychange', refreshWhenVisible);
    return () => {
      active = false;
      clearInterval(interval);
      unsubscribe();
      unsubscribeStats();
      window.removeEventListener('focus', refreshStats);
      document.removeEventListener('visibilitychange', refreshWhenVisible);
    };
  }, []);

  useEffect(() => {
    let active = true;
    fetchSchemes({ page: 1, limit: 6, sort: 'recent' })
      .then((data) => {
        if (active) {
          setRecentSchemes(Array.isArray(data?.items) ? data.items : []);
          setRecentError('');
        }
      })
      .catch((error) => {
        if (active) {
          setRecentSchemes([]);
          setRecentError(error.message);
        }
      });
    return () => { active = false; };
  }, []);

  const statCards = [
    {
      label: t.statTotalSchemes,
      value: stats.totalSchemes,
      icon: FileCheck2,
      accent: 'text-[#286B60] bg-emerald-50 border-emerald-100',
    },
    {
      label: t.levelCentral,
      value: stats.centralSchemes,
      icon: Shield,
      accent: 'text-[#286B60] bg-emerald-50 border-emerald-100',
    },
    {
      label: t.levelState,
      value: stats.stateSchemes,
      icon: MapPin,
      accent: 'text-[#286B60] bg-emerald-50 border-emerald-100',
    },
    {
      label: t.unclassifiedSchemesLabel,
      value: stats.unclassifiedSchemes,
      icon: LayoutGrid,
      accent: 'text-slate-600 bg-slate-50 border-slate-200',
    },
    {
      label: t.statQuestionsAnswered,
      value: stats.questionsAnswered,
      icon: MessageCircleQuestion,
      accent: 'text-[#286B60] bg-emerald-50 border-emerald-100',
    },
  ];

  function handleSearchSubmit(event) {
    event.preventDefault();
    const query = homeSearch.trim();
    navigate(query ? `/schemes?search=${encodeURIComponent(query)}` : '/schemes');
  }

  const leaders = [
    {
      name: t.leaderModiName,
      role: t.leaderModiRole,
      image: 'images/leader-narendra-modi.jpg',
      source: 'https://commons.wikimedia.org/wiki/File:Narendra_Modi_2021_(cropped).jpg',
    },
    {
      name: t.leaderNaiduName,
      role: t.leaderNaiduRole,
      image: 'images/leader-chandrababu-naidu.jpg',
      source: 'https://commons.wikimedia.org/wiki/File:The_portrait_of_CM_Shri_Nara_Chandrababu_Naidu.jpg',
    },
    {
      name: t.leaderPawanName,
      role: t.leaderPawanRole,
      image: 'images/leader-pawan-kalyan.jpg',
      source: 'https://commons.wikimedia.org/wiki/File:Shri_Konidela_Pawan_Kalyan.jpg',
    },
  ];

  return (
    <div className="page-enter space-y-16 pb-16">
      <section className="relative isolate overflow-hidden border-b border-white/10 bg-[#183D36]">
        <img
          src={`${import.meta.env.BASE_URL}images/home-landscape.jpg`}
          alt=""
          aria-hidden="true"
          fetchPriority="high"
          className="pointer-events-none absolute inset-0 h-full w-full object-cover object-center opacity-35"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#102E28]/95 via-[#183D36]/88 to-[#183D36]/72"
        />
        <img
          src={`${import.meta.env.BASE_URL}images/india-outline.svg`}
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute -right-20 top-4 w-72 opacity-20 sm:w-96 lg:hidden"
        />
        <div className="relative z-10 mx-auto grid max-w-7xl items-center gap-10 px-4 py-14 sm:px-6 sm:py-20 lg:grid-cols-[1.2fr_0.8fr]">
          <div className="max-w-3xl">
            <div className="hero-item mb-5 inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3.5 py-1.5 text-xs font-semibold text-[#D8FFF5] shadow-sm backdrop-blur-md">
              <Shield className="h-4 w-4 text-[#A7DEC9]" />
              <span>{t.brandSub}</span>
            </div>
            <h1 className="hero-item hero-item-delay-1 text-4xl font-extrabold leading-tight tracking-tight text-white sm:text-6xl">
              {t.welcomeHeadline}
            </h1>
            <p className="hero-item hero-item-delay-2 mt-5 max-w-2xl text-base leading-7 text-blue-50/90 sm:text-lg">
              {t.welcomeSub}
            </p>
            <blockquote className="hero-item hero-item-delay-2 mt-4 border-l-2 border-[#A7DEC9] pl-3 text-sm italic leading-6 text-blue-100/80">
              {t.welcomeQuote}
            </blockquote>
            <form onSubmit={handleSearchSubmit} role="search" className="hero-item hero-item-delay-3 mt-7 flex w-full max-w-2xl items-center gap-2 rounded-2xl border border-slate-200 bg-white p-2 shadow-lg shadow-emerald-950/5 focus-within:border-[#286B60]">
              <Search className="ml-2 h-5 w-5 shrink-0 text-[#286B60]" />
              <label htmlFor="home-scheme-search" className="sr-only">Search schemes</label>
              <input
                id="home-scheme-search"
                type="search"
                value={homeSearch}
                onChange={(event) => setHomeSearch(event.target.value)}
                placeholder={t.homeSearchPlaceholder}
                className="min-w-0 flex-1 bg-transparent px-1 py-2 text-sm text-slate-900 placeholder:text-slate-500 focus:outline-none"
              />
              <button type="submit" className="rounded-xl bg-[#286B60] px-4 py-2.5 text-sm font-bold text-white transition-colors hover:bg-[#183D36]">
                {t.searchActionLabel}
              </button>
            </form>
            <div className="hero-item hero-item-delay-4 mt-6 flex flex-wrap gap-3">
              <Link to="/schemes" className="portal-button"><Search className="h-4 w-4" />{t.ctaBrowse}</Link>
              <Link to="/eligibility" className="portal-secondary-button"><CheckCircle2 className="h-4 w-4 text-[#286B60]" />{t.ctaCheckElig}</Link>
              <Link to="/assistant" className="portal-secondary-button"><MessageSquareText className="h-4 w-4 text-[#286B60]" />{t.navAssistant}</Link>
            </div>
          </div>
          <div className="relative hidden min-h-[380px] w-full max-w-[500px] items-center justify-center justify-self-end lg:flex">
            <img
              src={`${import.meta.env.BASE_URL}images/india-outline.svg`}
              alt=""
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 m-auto w-full max-w-[390px] drop-shadow-[0_20px_40px_rgba(0,0,0,0.2)]"
            />
            <div className="absolute left-0 top-12 flex items-center gap-3 rounded-2xl border border-white/25 bg-white/95 p-3.5 shadow-xl shadow-slate-950/20 backdrop-blur">
              <span className="rounded-xl bg-emerald-50 p-2.5 text-[#286B60]"><Shield className="h-5 w-5" /></span>
              <span>
                <span className="block text-xs font-bold text-slate-500">{t.levelCentral}</span>
                <span className="text-xl font-extrabold text-[#183D36]">
                  {stats.centralSchemes === null ? '—' : Number(stats.centralSchemes).toLocaleString()}
                </span>
              </span>
            </div>
            <div className="absolute right-0 top-24 flex items-center gap-3 rounded-2xl border border-white/25 bg-white/95 p-3.5 shadow-xl shadow-slate-950/20 backdrop-blur">
              <span className="rounded-xl bg-emerald-50 p-2.5 text-[#286B60]"><MapPin className="h-5 w-5" /></span>
              <span>
                <span className="block text-xs font-bold text-slate-500">{t.levelState}</span>
                <span className="text-xl font-extrabold text-[#183D36]">
                  {stats.stateSchemes === null ? '—' : Number(stats.stateSchemes).toLocaleString()}
                </span>
              </span>
            </div>
            <Link
              to="/assistant"
              className="absolute bottom-1 left-1/2 flex w-[min(100%,370px)] -translate-x-1/2 items-center gap-3 rounded-2xl border border-white/25 bg-[#183D36]/90 p-4 text-white shadow-2xl shadow-slate-950/25 backdrop-blur transition-transform hover:-translate-y-1"
            >
              <span className="rounded-xl bg-[#23836F] p-2.5 text-white"><Sparkles className="h-5 w-5" /></span>
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-bold">{t.chatTitle}</span>
                <span className="block truncate text-xs text-blue-100">{t.assistantSectionDescription}</span>
              </span>
              <ArrowRight className="h-4 w-4 shrink-0 text-[#A7DEC9]" />
            </Link>
          </div>
        </div>
      </section>

      <ScrollReveal as="section" className="mx-auto grid max-w-7xl gap-4 px-4 sm:px-6 md:grid-cols-2" aria-label="Scheme levels">
        <Link
          to="/schemes?level=Central"
          className="card-hover group rounded-2xl border border-emerald-100 bg-gradient-to-br from-white to-emerald-50/70 p-6 shadow-sm transition-colors hover:border-[#286B60]/50"
        >
          <div className="flex items-start justify-between gap-4">
            <div>
              <span className="mb-3 inline-flex rounded-xl bg-emerald-100 p-2.5 text-[#286B60]"><Shield className="h-5 w-5" /></span>
              <h2 className="text-xl font-extrabold text-[#183D36]">{t.homeCentralSchemesTitle}</h2>
              <p className="mt-2 text-sm leading-6 text-slate-600">{t.homeCentralSchemesDescription}</p>
            </div>
            <ArrowRight aria-hidden="true" className="mt-1 h-5 w-5 shrink-0 text-[#286B60] transition-transform group-hover:translate-x-1" />
          </div>
        </Link>
        <Link
          to="/schemes?level=State"
          className="card-hover group rounded-2xl border border-emerald-100 bg-gradient-to-br from-white to-emerald-50/70 p-6 shadow-sm transition-colors hover:border-[#286B60]/50"
        >
          <div className="flex items-start justify-between gap-4">
            <div>
              <span className="mb-3 inline-flex rounded-xl bg-emerald-100 p-2.5 text-[#286B60]"><MapPin className="h-5 w-5" /></span>
              <h2 className="text-xl font-extrabold text-[#183D36]">{t.homeStateSchemesTitle}</h2>
              <p className="mt-2 text-sm leading-6 text-slate-600">{t.homeStateSchemesDescription}</p>
            </div>
            <ArrowRight aria-hidden="true" className="mt-1 h-5 w-5 shrink-0 text-[#286B60] transition-transform group-hover:translate-x-1" />
          </div>
        </Link>
      </ScrollReveal>

      {/* Live Stats Dashboard */}
      <ScrollReveal as="section" className="max-w-7xl mx-auto px-4 sm:px-6 -mt-6">
        <div className="portal-panel p-5 sm:p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-extrabold text-[#183D36] sm:text-xl">
              {t.dashboardTitle}
            </h2>
            <span
              className={`inline-flex items-center gap-1.5 text-xs font-bold px-2.5 py-1 rounded-full border ${
                apiOnline === false
                  ? 'text-amber-800 bg-amber-50 border-amber-200'
                  : 'text-[#286B60] bg-emerald-50 border-emerald-200'
              }`}
              role="status"
              aria-live="polite"
            >
              <span
                className={`w-2 h-2 rounded-full ${
                  apiOnline === false ? 'bg-amber-500' : 'bg-[#286B60] animate-pulse'
                }`}
              />
              {apiOnline === false
                ? t.offlineReferenceStatus
                : apiOnline
                  ? t.liveStatus
                  : t.connectingStatus}
            </span>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {statCards.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.label}
                  className="flex items-center gap-4 rounded-xl border border-slate-200 bg-slate-50/70 p-4"
                >
                  <div
                    className={`w-14 h-14 rounded-xl border flex items-center justify-center shrink-0 ${item.accent}`}
                  >
                    <Icon className="w-8 h-8" />
                  </div>
                  <div>
                    <div className="text-2xl font-extrabold text-[#183D36] sm:text-3xl">
                      {item.value === null ? '—' : Number(item.value).toLocaleString()}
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
      </ScrollReveal>

      {/* Category Cards Grid */}
      <ScrollReveal as="section" className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="mb-6">
          <h2 className="text-2xl font-extrabold text-[#183D36] sm:text-3xl">
            {t.categoriesTitle}
          </h2>
          <p className="text-sm sm:text-base text-slate-600">{t.categoriesSub}</p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {categoryCounts.map(({ category, count }) => {
            const meta = getCategoryMeta(category);
            const Icon = meta.icon;
            return (
              <Link
                key={category}
                to={`/schemes?category=${encodeURIComponent(category)}`}
                className="card-hover group flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition-all hover:border-[#286B60]/50 hover:shadow-md"
              >
                <div className="flex items-center gap-4">
                  <div
                    className={`w-14 h-14 rounded-2xl border flex items-center justify-center shrink-0 transition-transform group-hover:scale-105 ${meta.bg} ${meta.text} ${meta.border}`}
                  >
                    <Icon className="w-8 h-8" />
                  </div>
                  <h3 className="text-lg font-bold text-slate-900 group-hover:text-[#286B60]">
                    {translateCategory(category)}
                  </h3>
                </div>

                <div className="flex items-center justify-between border-t border-slate-100 pt-3 text-xs font-bold text-[#286B60]">
                  <span>
                    {(count === 1 ? t.categorySchemeCountSingular : t.categorySchemeCount).replace(
                      '{count}',
                      count
                    )}{' '}
                    · {t.viewCategorySchemes}
                  </span>
                  <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
                </div>
              </Link>
            );
          })}
        </div>
      </ScrollReveal>

      {recentError && <p role="status" className="mx-auto max-w-7xl px-4 text-sm text-amber-800 sm:px-6">{t.homeRecentUnavailable} {recentError}</p>}
      {recentSchemes.length > 0 && (
        <ScrollReveal as="section" className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 className="text-2xl font-extrabold text-[#183D36] sm:text-3xl">{t.homeRecentTitle}</h2>
              <p className="mt-1 text-sm text-slate-600">{t.homeRecentSub}</p>
            </div>
            <Link to="/schemes" className="inline-flex items-center gap-2 text-sm font-bold text-[#286B60] hover:underline">
              {t.ctaBrowse}<ArrowRight className="h-4 w-4" />
            </Link>
          </div>
          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {recentSchemes.map((scheme, index) => (
              <ScrollReveal key={scheme._id} as="div" delay={index * 70}>
                <SchemeCard scheme={scheme} />
              </ScrollReveal>
            ))}
          </div>
        </ScrollReveal>
      )}

      <ScrollReveal
        as="section"
        className="mx-auto max-w-7xl px-4 sm:px-6"
        aria-labelledby="home-leadership-heading"
      >
        <div className="mb-5">
          <h2 id="home-leadership-heading" className="text-2xl font-extrabold text-[#183D36] sm:text-3xl">
            {t.homeLeadershipTitle}
          </h2>
          <p className="mt-1 text-sm text-slate-600">{t.homeLeadershipDescription}</p>
          <p className="mt-3 max-w-4xl rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs leading-5 text-amber-900">
            {t.homeLeadershipDisclaimer}
          </p>
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          {leaders.map((leader) => (
            <article
              key={leader.image}
              className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition-shadow hover:shadow-md"
            >
              <div className="aspect-[4/3] overflow-hidden bg-slate-100">
                <img
                  src={`${import.meta.env.BASE_URL}${leader.image}`}
                  alt={`${leader.name} — ${leader.role}`}
                  loading="lazy"
                  className="h-full w-full object-cover object-top"
                />
              </div>
              <div className="p-4">
                <h3 className="font-bold text-[#183D36]">{leader.name}</h3>
                <p className="mt-1 text-sm text-slate-600">{leader.role}</p>
                <a
                  href={leader.source}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-3 inline-flex items-center gap-1 text-xs font-medium text-[#286B60] hover:underline"
                >
                  {t.homeLeaderPhotoCredit}
                  <ExternalLink aria-hidden="true" className="h-3.5 w-3.5" />
                </a>
              </div>
            </article>
          ))}
        </div>
      </ScrollReveal>

    </div>
  );
}
