import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CheckCircle2,
  XCircle,
  Calculator,
  ExternalLink,
  ArrowRight,
  AlertCircle,
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { checkEligibility } from '../utils/api';
import { fetchIndianStates } from '../utils/locations';

const CITIZEN_CATEGORIES = [
  'Farmer',
  'Student',
  'Women',
  'SC',
  'ST',
  'BC',
  'OC',
  'Minority',
  'Senior Citizen',
  'Worker',
  'Artisan',
];

export default function Eligibility() {
  const { lang, t, translateCategory, translateBeneficiary } = useLanguage();
  const [income, setIncome] = useState('180000');
  const [category, setCategory] = useState('Farmer');
  const [age, setAge] = useState('');
  const [stateName, setStateName] = useState('');
  const [resultState, setResultState] = useState('');
  const [states, setStates] = useState([]);
  const [statesLoading, setStatesLoading] = useState(true);
  const [statesLoadFailed, setStatesLoadFailed] = useState(false);
  const [statesRetryKey, setStatesRetryKey] = useState(0);
  const [results, setResults] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [filterMode, setFilterMode] = useState('all');

  useEffect(() => {
    let active = true;
    setStatesLoading(true);
    setStatesLoadFailed(false);
    fetchIndianStates()
      .then((items) => {
        if (active) setStates(items);
      })
      .catch((loadError) => {
        console.error('Unable to load eligibility state options.', loadError);
        if (active) setStatesLoadFailed(true);
      })
      .finally(() => {
        if (active) setStatesLoading(false);
      });

    return () => {
      active = false;
    };
  }, [statesRetryKey]);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setLoading(true);
    const selectedState = stateName;
    try {
      const payload = {
        income: Number(income),
        category,
        lang,
      };
      if (age !== '') payload.age = Number(age);

      const data = await checkEligibility(payload);
      setResults(Array.isArray(data) ? data : []);
      setResultState(selectedState);
    } catch (err) {
      setError(err.message || t.eligibilityServiceError);
    } finally {
      setLoading(false);
    }
  }

  const eligibleCount = results ? results.filter((r) => r.eligible).length : 0;
  const ineligibleCount = results ? results.length - eligibleCount : 0;

  const displayedResults = results
    ? [...results]
        .filter((r) => (filterMode === 'eligible' ? r.eligible : true))
        .sort((a, b) => Number(b.eligible) - Number(a.eligible))
    : [];

  return (
    <div className="portal-container page-enter space-y-6 py-8">
      {/* Checker Form Card */}
      <div className="portal-panel p-6">
        <div className="flex items-center gap-3 mb-2">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#12345A] text-white">
            <Calculator className="h-6 w-6 text-[#7CDAC5]" />
          </div>
          <div>
            <h1 className="text-2xl font-extrabold text-[#12345A] sm:text-3xl">
              {t.eligTitle}
            </h1>
          </div>
        </div>
        <p className="text-sm sm:text-base text-slate-600 mb-6">{t.eligSub}</p>
        <p className="mb-5 rounded-xl border border-blue-100 bg-blue-50 px-4 py-3 text-sm text-[#12345A]">
          {t.preliminaryEligibilityNote}
        </p>

        <form onSubmit={handleSubmit} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 items-end">
          <div>
            <label className="block text-xs font-bold uppercase tracking-wide text-slate-700 mb-1.5">
              {t.labelIncome}
            </label>
            <input
              type="number"
              min="0"
              required
              value={income}
              onChange={(e) => setIncome(e.target.value)}
              placeholder={t.incomePlaceholder}
              className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm font-medium focus:border-[#1769AA] focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wide text-slate-700 mb-1.5">
              {t.labelCategory}
            </label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full cursor-pointer rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm font-medium focus:border-[#1769AA] focus:bg-white focus:outline-none"
            >
              {CITIZEN_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {translateBeneficiary(cat)}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="eligibility-state" className="block text-xs font-bold uppercase tracking-wide text-slate-700 mb-1.5">
              {t.eligibilityStateLabel}
            </label>
            <select
              id="eligibility-state"
              value={stateName}
              onChange={(e) => setStateName(e.target.value)}
              className="w-full cursor-pointer rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm font-medium focus:border-[#1769AA] focus:bg-white focus:outline-none"
            >
              <option value="">
                {statesLoading ? t.authLocationLoadingStates : t.authLocationSelectState}
              </option>
              {states.map((item) => (
                <option key={item.code} value={item.name}>
                  {item.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wide text-slate-700 mb-1.5">
              {t.labelAge}
            </label>
            <input
              type="number"
              min="0"
              max="120"
              value={age}
              onChange={(e) => setAge(e.target.value)}
              placeholder={t.agePlaceholder}
              className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm font-medium focus:border-[#1769AA] focus:bg-white focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-xl bg-[#159B83] px-5 py-2.5 text-sm font-bold text-white shadow-xs transition-colors hover:bg-[#117A69] disabled:opacity-60 sm:text-base"
          >
            {loading ? t.checkingBtn : t.checkBtn}
          </button>
          <p className="text-xs leading-relaxed text-slate-600 sm:col-span-2 lg:col-span-5">
            {t.eligibilityStateNote}
          </p>
          {statesLoadFailed && (
            <div role="alert" className="flex flex-wrap items-center gap-2 text-sm text-rose-800 sm:col-span-2 lg:col-span-5">
              <span>{t.authLocationLoadError}</span>
              <button
                type="button"
                onClick={() => setStatesRetryKey((current) => current + 1)}
                className="font-bold underline"
              >
                {t.authLocationRetry}
              </button>
            </div>
          )}
        </form>

        {error && (
          <div className="mt-4 flex items-center gap-2 bg-rose-50 border border-rose-200 text-rose-800 rounded-xl px-4 py-3 text-sm">
            <AlertCircle className="w-5 h-5 shrink-0" />
            <span>{error}</span>
          </div>
        )}
      </div>

      {/* Results */}
      {results && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-2">
              <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold">
                <CheckCircle2 className="w-4 h-4" />
                <span>{t.summaryEligible.replace('{count}', eligibleCount)}</span>
              </span>
              <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-rose-50 border border-rose-200 text-rose-800 text-xs font-bold">
                <XCircle className="w-4 h-4" />
                <span>{t.summaryIneligible.replace('{count}', ineligibleCount)}</span>
              </span>
              {resultState && (
                <p className="basis-full text-xs leading-relaxed text-slate-600">
                  {t.eligibilityResultsStateNote.replace('{state}', resultState)}
                </p>
              )}
            </div>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setFilterMode('all')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold border cursor-pointer ${
                  filterMode === 'all'
                    ? 'bg-[#1769AA] text-white border-[#1769AA]'
                    : 'bg-white text-slate-700 border-slate-300'
                }`}
              >
                {t.filterAll}
              </button>
              <button
                type="button"
                onClick={() => setFilterMode('eligible')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold border cursor-pointer ${
                  filterMode === 'eligible'
                    ? 'bg-[#159B83] text-white border-[#159B83]'
                    : 'bg-white text-slate-700 border-slate-300'
                }`}
              >
                {t.filterEligible}
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4">
            {displayedResults.map((item) => (
              <div
                key={item.schemeId || item.name}
                className={`bg-white rounded-xl border p-5 shadow-2xs ${
                  item.eligible ? 'border-emerald-300' : 'border-slate-200'
                }`}
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 mb-3">
                  <div>
                    <span className="text-xs font-bold uppercase tracking-wide text-slate-500">
                      {translateCategory(item.category)}
                    </span>
                    <h2 className="text-lg font-extrabold text-[#12345A]">
                      {item.name}
                    </h2>
                    <p className="text-sm font-semibold text-slate-700 mt-1">
                      {item.benefit}
                    </p>
                    {item.translationState === 'missing' && (
                      <p className="mt-1 text-xs text-amber-800">{t.missingTranslationNote}</p>
                    )}
                    {item.translationState === 'draft' && (
                      <p className="mt-1 text-xs text-amber-800">{t.draftTranslationNote}</p>
                    )}
                  </div>

                  <span
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-extrabold shrink-0 ${
                      item.eligible
                        ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                        : 'bg-rose-100 text-rose-800 border border-rose-300'
                    }`}
                  >
                    {item.eligible ? (
                      <>
                        <CheckCircle2 className="w-4 h-4" />
                        <span>{t.eligibleBadge}</span>
                      </>
                    ) : (
                      <>
                        <XCircle className="w-4 h-4" />
                        <span>{t.notEligibleBadge}</span>
                      </>
                    )}
                  </span>
                </div>

                <div
                  className={`rounded-lg p-3.5 text-sm space-y-1 ${
                    item.eligible
                      ? 'bg-emerald-50/70 text-emerald-950'
                      : 'bg-rose-50/70 text-rose-950'
                  }`}
                >
                  <div className="font-bold text-xs uppercase tracking-wide">
                    {item.eligible ? t.eligibleReasonsPrefix : t.notEligiblePrefix}
                  </div>
                  <ul className="list-disc pl-5 space-y-0.5">
                    {(item.reasons || []).map((reason, idx) => (
                      <li key={idx}>{reason}</li>
                    ))}
                  </ul>
                </div>

                <div className="mt-4 flex flex-wrap items-center gap-3">
                  {item.schemeId && (
                    <Link
                      to={`/schemes/${item.schemeId}`}
                      className="inline-flex items-center gap-1.5 text-xs font-bold text-[#1769AA] hover:underline"
                    >
                      <span>{t.viewOfficialDetails}</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  )}
                  <a
                    href={item.officialLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-[#159B83] hover:underline"
                  >
                    <span>{t.visitOfficialPortal}</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
