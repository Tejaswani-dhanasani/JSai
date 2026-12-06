import { useEffect, useState } from 'react';
import { useLocation, useSearchParams } from 'react-router-dom';
import { Search, Filter, AlertCircle, RotateCcw } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { fetchSchemes } from '../utils/api';
import { CATEGORY_LIST } from '../utils/categoryMeta';
import SchemeCard from '../components/SchemeCard';
import fallbackSchemes from '../data/schemes.json';
import { subscribeToSchemeUpdates } from '../utils/liveUpdates';

export default function Schemes() {
  const { t, translateCategory } = useLanguage();
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();

  const [searchInput, setSearchInput] = useState(searchParams.get('search') || '');
  const [selectedCategory, setSelectedCategory] = useState(
    searchParams.get('category') || 'All'
  );
  const [schemes, setSchemes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [usingFallback, setUsingFallback] = useState(false);

  // Sync local state if URL query changes externally (e.g. clicking category link)
  useEffect(() => {
    setSearchInput(searchParams.get('search') || '');
    setSelectedCategory(searchParams.get('category') || 'All');
  }, [searchParams]);

  useEffect(() => {
    let active = true;
    let interval;
    const loadSchemes = (initialLoad = false) => {
      if (initialLoad) setLoading(true);
      fetchSchemes({ search: searchInput, category: selectedCategory })
        .then((data) => {
          if (active) {
            setSchemes(Array.isArray(data) ? data : []);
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
              const searchOk =
                !q ||
                s.name.toLowerCase().includes(q) ||
                s.description.toLowerCase().includes(q) ||
                s.benefit.toLowerCase().includes(q);
              return catOk && searchOk;
            });
            setSchemes(filtered);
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
  }, [searchInput, selectedCategory]);

  function updateFilters(nextSearch, nextCat) {
    const params = {};
    if (nextSearch.trim()) params.search = nextSearch.trim();
    if (nextCat && nextCat !== 'All') params.category = nextCat;
    setSearchParams(params, { replace: true });
  }

  function handleSearchChange(e) {
    const val = e.target.value;
    setSearchInput(val);
    updateFilters(val, selectedCategory);
  }

  function handleCategoryChange(cat) {
    setSelectedCategory(cat);
    updateFilters(searchInput, cat);
  }

  function clearAll() {
    setSearchInput('');
    setSelectedCategory('All');
    setSearchParams({}, { replace: true });
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <nav
        aria-label="Breadcrumb"
        className="text-xs sm:text-sm font-semibold text-slate-500 flex flex-wrap items-center gap-2"
      >
        <span>Home</span>
        <span aria-hidden="true">/</span>
        <span>State / UT Government</span>
        <span aria-hidden="true">/</span>
        <span>Andhra Pradesh</span>
        <span aria-hidden="true">/</span>
        <span className="text-[#0B3B6E]">Schemes / Programmes / Missions / Applications</span>
      </nav>

      {location.state?.newSchemeName && (
        <div role="status" className="border border-emerald-300 bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-950">
          “{location.state.newSchemeName}” has been added and is now available in the portal.
        </div>
      )}

      {/* Header */}
      <div className="bg-white rounded-none border-t-4 border-[#0B3B6E] border-x border-b border-slate-200 p-6 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-3 mb-5">
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-[#0B3B6E] mb-1">
              Schemes / Programmes / Missions / Applications - Andhra Pradesh
            </h1>
            <p className="text-sm sm:text-base text-slate-600">{t.schemesPageSub}</p>
          </div>
          <span className="bg-[#0B3B6E] text-white px-3 py-1.5 text-xs font-bold rounded">
            {schemes.length} Results
          </span>
        </div>

        {/* Search + Category Filter Bar */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div className="md:col-span-2 relative">
            <Search className="w-5 h-5 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchInput}
              onChange={handleSearchChange}
              placeholder={t.searchPlaceholder}
              className="w-full pl-11 pr-4 py-3 rounded-xl border border-slate-300 bg-slate-50 focus:bg-white focus:outline-none focus:border-[#0B3B6E] text-sm sm:text-base"
            />
          </div>

          <div className="relative">
            <Filter className="w-5 h-5 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <select
              value={selectedCategory}
              onChange={(e) => handleCategoryChange(e.target.value)}
              className="w-full pl-11 pr-4 py-3 rounded-xl border border-slate-300 bg-slate-50 focus:bg-white focus:outline-none focus:border-[#0B3B6E] text-sm sm:text-base font-medium cursor-pointer"
              aria-label="Filter by category"
            >
              <option value="All">{t.allCategories}</option>
              {CATEGORY_LIST.map((cat) => (
                <option key={cat} value={cat}>
                  {translateCategory(cat)}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Category Pills */}
        <div className="flex flex-wrap gap-2 mt-4">
          <button
            type="button"
            onClick={() => handleCategoryChange('All')}
            className={`px-3 py-1.5 rounded-full text-xs font-bold border transition-colors cursor-pointer ${
              selectedCategory === 'All'
                ? 'bg-[#0B3B6E] text-white border-[#0B3B6E]'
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
                  ? 'bg-[#0B3B6E] text-white border-[#0B3B6E]'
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
        <span>{t.showingCount.replace('{count}', schemes.length)}</span>
        {(searchInput || selectedCategory !== 'All') && (
          <button
            type="button"
            onClick={clearAll}
            className="inline-flex items-center gap-1.5 text-[#0B3B6E] hover:underline cursor-pointer"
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
            className="inline-flex items-center gap-2 bg-[#0B3B6E] text-white text-sm font-semibold px-4 py-2 rounded-lg cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            <span>{t.clearFilters}</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {schemes.map((scheme) => (
            <SchemeCard key={scheme._id || scheme.name} scheme={scheme} />
          ))}
        </div>
      )}
    </div>
  );
}
