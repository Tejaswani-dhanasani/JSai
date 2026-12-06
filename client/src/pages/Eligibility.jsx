import { useState } from 'react';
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
  'All',
];

export default function Eligibility() {
  const { t, translateCategory } = useLanguage();
  const [income, setIncome] = useState('180000');
  const [category, setCategory] = useState('Farmer');
  const [age, setAge] = useState('');
  const [results, setResults] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [filterMode, setFilterMode] = useState('all');

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const payload = {
        income: Number(income),
        category,
      };
      if (age !== '') payload.age = Number(age);

      const data = await checkEligibility(payload);
      setResults(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err.message || 'Unable to verify eligibility right now.');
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
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      {/* Checker Form Card */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-6">
        <div className="flex items-center gap-3 mb-2">
          <div className="w-11 h-11 rounded-xl bg-[#0B3B6E] text-white flex items-center justify-center shrink-0">
            <Calculator className="w-6 h-6 text-amber-300" />
          </div>
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-[#0B3B6E]">
              {t.eligTitle}
            </h1>
          </div>
        </div>
        <p className="text-sm sm:text-base text-slate-600 mb-6">{t.eligSub}</p>

        <form onSubmit={handleSubmit} className="grid grid-cols-1 sm:grid-cols-4 gap-4 items-end">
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
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-slate-50 focus:bg-white focus:outline-none focus:border-[#0B3B6E] text-sm font-medium"
            />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wide text-slate-700 mb-1.5">
              {t.labelCategory}
            </label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-slate-50 focus:bg-white focus:outline-none focus:border-[#0B3B6E] text-sm font-medium cursor-pointer"
            >
              {CITIZEN_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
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
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-slate-50 focus:bg-white focus:outline-none focus:border-[#0B3B6E] text-sm font-medium"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-[#0E7C66] hover:bg-[#0A6250] disabled:opacity-60 text-white font-bold py-2.5 px-5 rounded-xl shadow-xs transition-colors cursor-pointer text-sm sm:text-base"
          >
            {loading ? t.checkingBtn : t.checkBtn}
          </button>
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
            </div>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setFilterMode('all')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold border cursor-pointer ${
                  filterMode === 'all'
                    ? 'bg-[#0B3B6E] text-white border-[#0B3B6E]'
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
                    ? 'bg-[#0E7C66] text-white border-[#0E7C66]'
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
                    <h2 className="text-lg font-extrabold text-[#0B3B6E]">
                      {item.name}
                    </h2>
                    <p className="text-sm font-semibold text-slate-700 mt-1">
                      {item.benefit}
                    </p>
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
                        <span>Not Eligible</span>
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
                      className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0B3B6E] hover:underline"
                    >
                      <span>{t.viewOfficialDetails}</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  )}
                  <a
                    href={item.officialLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0E7C66] hover:underline"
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
