import { useEffect, useState } from 'react';
import { useLocation, useSearchParams } from 'react-router-dom';
import { Search, Filter, AlertCircle, RotateCcw, ChevronLeft, ChevronRight } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { fetchSchemes } from '../utils/api';
import { CATEGORY_LIST, getCategoryMeta } from '../utils/categoryMeta';
import SchemeCard from '../components/SchemeCard';
import ScrollReveal from '../components/ScrollReveal';
import fallbackSchemes from '../data/schemes.json';
import { subscribeToSchemeUpdates } from '../utils/liveUpdates';

export default function Schemes() {
  const { lang, t, translateCategory } = useLanguage();
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();

  const [searchInput, setSearchInput] = useState(searchParams.get('search') || '');
  const [selectedCategory, setSelectedCategory] = useState(
    searchParams.get('category') || 'All'
  );
  const [selectedLevel, setSelectedLevel] = useState(searchParams.get('level') || 'All');
  const [page, setPage] = useState(Math.max(1, Number.parseInt(searchParams.get('page'), 10) || 1));
  const [totalResults, setTotalResults] = useState(0);
  const [pageCount, setPageCount] = useState(1);
  const [schemes, setSchemes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [usingFallback, setUsingFallback] = useState(false);

  // Sync local state if URL query changes externally (e.g. clicking category link)
  useEffect(() => {
    setSearchInput(searchParams.get('search') || '');
    setSelectedCategory(searchParams.get('category') || 'All');
    setSelectedLevel(searchParams.get('level') || 'All');
    setPage(Math.max(1, Number.parseInt(searchParams.get('page'), 10) || 1));
  }, [searchParams]);

  useEffect(() => {
    let active = true;
    let interval;
    const loadSchemes = (initialLoad = false) => {
      if (initialLoad) setLoading(true);
      fetchSchemes({
        search: searchInput,
        category: selectedCategory,
        level: selectedLevel,
        lang,
        page,
        limit: 12,
      })
        .then((data) => {
          if (active) {
            if (Array.isArray(data)) {
              setSchemes(data);
              setTotalResults(data.length);
              setPageCount(1);
            } else {
              setSchemes(data.items || []);
              setTotalResults(data.total || 0);
              setPageCount(Math.max(1, data.pages || 1));
            }
            setUsingFallback(false);
          }
        })
        .catch(() => {
          if (active) {
            // Fallback to local schemes.json reference if API server is down
            const q = searchInput.trim().toLowerCase();
            const filtered = fallbackSchemes.filter((s) => {
              const catOk =
                selectedCategory === 'All' ||
                s.category.toLowerCase() === selectedCategory.toLowerCase();
              const levelOk = selectedLevel === 'All' || s.level === selectedLevel;
              const searchableFields = [
                s.name,
                s.category,
                s.description,
                s.benefit,
                s.deliveredBy,
                s.officialLink,
                ...(s.officialLinks || []).flatMap((link) => [link.label, link.url]),
                ...(s.sources || []).flatMap((source) => [source.label, source.url]),
                ...(s.categories || []),
                ...(s.sourceCategories || []),
                ...(s.tags || []),
                ...(s.documents || []),
                s.level,
                s.applicationText,
                ...(s.eligibility || []).flatMap((item) => [item.criteria, item.condition]),
                ...Object.values(s.translations?.[lang] || {}).flatMap((value) =>
                  Array.isArray(value)
                    ? value.flatMap((item) =>
                        typeof item === 'object' && item !== null
                          ? Object.values(item)
                          : [item]
                      )
                    : typeof value === 'object' && value !== null
                      ? Object.values(value)
                      : [value]
                ),
              ];
              const searchOk =
                !q || searchableFields.some((value) => value?.toLowerCase().includes(q));
              return catOk && levelOk && searchOk;
            });
            setTotalResults(filtered.length);
            setPageCount(Math.max(1, Math.ceil(filtered.length / 12)));
            setSchemes(filtered.slice((page - 1) * 12, page * 12));
            setUsingFallback(true);
          }
        })
        .finally(() => {
          if (active && initialLoad) setLoading(false);
        });
    };
    const timer = setTimeout(() => {
      loadSchemes(true);
      interval = setInterval(() => loadSchemes(), 30000);
    }, 180);
    const unsubscribe = subscribeToSchemeUpdates(() => loadSchemes());

    return () => {
      active = false;
      clearTimeout(timer);
      clearInterval(interval);
      unsubscribe();
    };
  }, [lang, searchInput, selectedCategory, selectedLevel, page]);

  function updateFilters(nextSearch, nextCat, nextLevel, nextPage = 1) {
    const params = {};
    if (nextSearch.trim()) params.search = nextSearch.trim();
    if (nextCat && nextCat !== 'All') params.category = nextCat;
    if (nextLevel && nextLevel !== 'All') params.level = nextLevel;
    if (nextPage > 1) params.page = String(nextPage);
    setSearchParams(params, { replace: true });
  }

  function handleSearchChange(e) {
    const val = e.target.value;
    setSearchInput(val);
    updateFilters(val, selectedCategory, selectedLevel);
  }

  function handleCategoryChange(cat) {
    setSelectedCategory(cat);
    updateFilters(searchInput, cat, selectedLevel);
  }

  function handleLevelChange(level) {
    setSelectedLevel(level);
    updateFilters(searchInput, selectedCategory, level);
  }

  function changePage(nextPage) {
    const safePage = Math.max(1, Math.min(pageCount, nextPage));
    setPage(safePage);
    updateFilters(searchInput, selectedCategory, selectedLevel, safePage);
  }

  function clearAll() {
    setSearchInput('');
    setSelectedCategory('All');
    setSelectedLevel('All');
    setPage(1);
    setSearchParams({}, { replace: true });
  }

  const groupedSchemes = [...schemes.reduce((groups, scheme) => {
    const category = scheme.category || 'Other';
    const group = groups.get(category) || [];
    group.push(scheme);
    groups.set(category, group);
    return groups;
  }, new Map())]
    .map(([category, items]) => ({ category, items }))
    .sort((a, b) => {
      const aIndex = CATEGORY_LIST.indexOf(a.category);
      const bIndex = CATEGORY_LIST.indexOf(b.category);
      if (aIndex === -1 && bIndex === -1) return a.category.localeCompare(b.category);
      if (aIndex === -1) return 1;
      if (bIndex === -1) return -1;
      return aIndex - bIndex;
    });

  return (
    <div className="page-enter mx-auto max-w-7xl space-y-8 px-4 py-8 sm:px-6">
      <nav
        aria-label={t.breadcrumbLabel}
        className="text-xs sm:text-sm font-semibold text-slate-500 flex flex-wrap items-center gap-2"
      >
        <span>{t.breadcrumbHome}</span>
        <span aria-hidden="true">/</span>
        <span>{t.breadcrumbState}</span>
        <span aria-hidden="true">/</span>
        <span>{t.breadcrumbAndhraPradesh}</span>
        <span aria-hidden="true">/</span>
        <span className="text-[#286B60]">{t.breadcrumbSchemes}</span>
      </nav>

      {location.state?.newSchemeName && (
        <div role="status" className="border border-emerald-300 bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-950">
          {t.newSchemeAdded.replace('{name}', location.state.newSchemeName)}
        </div>
      )}

      {/* Header */}
      <div className="portal-panel p-6">
        <div className="flex flex-wrap items-start justify-between gap-3 mb-5">
          <div>
            <h1 className="text-2xl font-extrabold text-[#183D36] sm:text-3xl">
              {t.schemesPageTitle}
            </h1>
            <p className="text-sm sm:text-base text-slate-600">{t.schemesPageSub}</p>
          </div>
          <span className="rounded-full bg-[#EDF4EF] px-3 py-1.5 text-xs font-bold text-[#286B60]">
            {totalResults.toLocaleString()} {t.resultsCount}
          </span>
        </div>

        {/* Search + Category Filter Bar */}
        <div className="grid grid-cols-1 gap-3 md:grid-cols-4">
          <div className="md:col-span-2 relative">
            <Search className="w-5 h-5 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchInput}
              onChange={handleSearchChange}
              placeholder={t.searchPlaceholder}
              className="w-full rounded-xl border border-slate-300 bg-slate-50 py-3 pl-11 pr-4 text-sm focus:border-[#286B60] focus:bg-white focus:outline-none sm:text-base md:col-span-2"
            />
          </div>

          <div className="relative">
            <Filter className="w-5 h-5 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <select
              value={selectedCategory}
              onChange={(e) => handleCategoryChange(e.target.value)}
              className="w-full cursor-pointer rounded-xl border border-slate-300 bg-slate-50 py-3 pl-11 pr-4 text-sm font-medium focus:border-[#286B60] focus:bg-white focus:outline-none sm:text-base"
              aria-label={t.filterByCategory}
            >
              <option value="All">{t.allCategories}</option>
              {CATEGORY_LIST.map((cat) => (
                <option key={cat} value={cat}>
                  {translateCategory(cat)}
                </option>
              ))}
            </select>
          </div>

          <div className="relative">
            <select
              value={selectedLevel}
              onChange={(event) => handleLevelChange(event.target.value)}
              className="w-full cursor-pointer rounded-xl border border-slate-300 bg-slate-50 px-4 py-3 text-sm font-medium focus:border-[#286B60] focus:bg-white focus:outline-none sm:text-base"
              aria-label={t.filterByLevel}
            >
              <option value="All">{t.allLevels}</option>
              <option value="Central">{t.levelCentral}</option>
              <option value="State">{t.levelState}</option>
            </select>
          </div>
        </div>
        <p className="mt-3 text-xs leading-5 text-slate-500">{t.stateFilterDataNote}</p>

        {/* Category Pills */}
        <div className="flex flex-wrap gap-2 mt-4">
          <button
            type="button"
            onClick={() => handleCategoryChange('All')}
            className={`px-3 py-1.5 rounded-full text-xs font-bold border transition-colors cursor-pointer ${
              selectedCategory === 'All'
                ? 'bg-[#286B60] text-white border-[#286B60]'
                : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
            }`}
          >
            {t.allCategories}
          </button>
          {CATEGORY_LIST.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => handleCategoryChange(cat)}
              className={`px-3 py-1.5 rounded-full text-xs font-bold border transition-colors cursor-pointer ${
                selectedCategory === cat
                  ? 'bg-[#286B60] text-white border-[#286B60]'
                  : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
              }`}
            >
              {translateCategory(cat)}
            </button>
          ))}
        </div>
      </div>

      {usingFallback && (
        <div className="flex items-center gap-2 bg-amber-50 border border-amber-200 text-amber-900 rounded-xl px-4 py-3 text-sm">
          <AlertCircle className="w-5 h-5 shrink-0" />
          <span>{t.fallbackNotice}</span>
        </div>
      )}

      {/* Results count */}
      <div className="flex items-center justify-between text-sm text-slate-600 font-semibold">
        <span>{t.showingPageCount.replace('{shown}', schemes.length).replace('{total}', totalResults.toLocaleString())}</span>
        {(searchInput || selectedCategory !== 'All' || selectedLevel !== 'All') && (
          <button
            type="button"
            onClick={clearAll}
            className="inline-flex cursor-pointer items-center gap-1.5 text-[#286B60] hover:underline"
          >
            <RotateCcw className="w-4 h-4" />
            <span>{t.clearFilters}</span>
          </button>
        )}
      </div>

      {/* Grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <div
              key={n}
              className="h-72 bg-white rounded-xl border border-slate-200 animate-pulse p-5"
            />
          ))}
        </div>
      ) : schemes.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center space-y-3">
          <p className="text-slate-600 font-medium">{t.noSchemesFound}</p>
          <button
            type="button"
            onClick={clearAll}
            className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-[#286B60] px-4 py-2 text-sm font-semibold text-white"
          >
            <RotateCcw className="w-4 h-4" />
            <span>{t.clearFilters}</span>
          </button>
        </div>
      ) : (
        <div className="space-y-8">
          {groupedSchemes.map(({ category, items }) => {
            const meta = getCategoryMeta(category);
            const Icon = meta.icon;
            return (
              <ScrollReveal
                as="section"
                key={category}
                aria-label={`${translateCategory(category)}: ${
                  items.length === 1
                    ? t.categorySchemeCountSingular.replace('{count}', items.length)
                    : t.categorySchemeCount.replace('{count}', items.length)
                }`}
              >
                <header className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-3">
                  <div className="flex items-center gap-3">
                    <span
                      className={`inline-flex h-10 w-10 items-center justify-center rounded-xl border ${meta.bg} ${meta.text} ${meta.border}`}
                    >
                      <Icon className="h-5 w-5" />
                    </span>
                    <h2 className="text-xl font-extrabold text-[#183D36]">
                      {translateCategory(category)}
                    </h2>
                  </div>
                  <span className="rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-bold text-slate-600">
                    {(items.length === 1
                      ? t.categorySchemeCountSingular
                      : t.categorySchemeCount
                    ).replace('{count}', items.length)}
                  </span>
                </header>
                <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
                  {items.map((scheme, index) => (
                    <ScrollReveal
                      key={scheme._id || scheme.name}
                      as="div"
                      delay={Math.min(index, 8) * 45}
                    >
                      <SchemeCard scheme={scheme} />
                    </ScrollReveal>
                  ))}
                </div>
              </ScrollReveal>
            );
          })}
        </div>
      )}
      {!loading && pageCount > 1 && (
        <nav className="flex items-center justify-center gap-4 py-2" aria-label={t.paginationLabel}>
          <button
            type="button"
            onClick={() => changePage(page - 1)}
            disabled={page <= 1}
            className="portal-secondary-button disabled:opacity-50"
          >
            <ChevronLeft className="h-4 w-4" /> {t.previousPage}
          </button>
          <span className="text-sm font-semibold text-slate-600">{t.pageOf.replace('{page}', page).replace('{pages}', pageCount)}</span>
          <button
            type="button"
            onClick={() => changePage(page + 1)}
            disabled={page >= pageCount}
            className="portal-secondary-button disabled:opacity-50"
          >
            {t.nextPage} <ChevronRight className="h-4 w-4" />
          </button>
        </nav>
      )}
    </div>
  );
}
