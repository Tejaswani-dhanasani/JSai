import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Building2,
  Calendar,
  CheckSquare,
  Square,
  ExternalLink,
  ShieldAlert,
  ListChecks,
  BadgeIndianRupee,
  FileText,
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { fetchSchemeById } from '../utils/api';
import { getCategoryMeta } from '../utils/categoryMeta';
import fallbackSchemes from '../data/schemes.json';

export default function SchemeDetail() {
  const { id } = useParams();
  const { t, translateCategory } = useLanguage();
  const [scheme, setScheme] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [checkedDocs, setCheckedDocs] = useState({});

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    setCheckedDocs({});

    fetchSchemeById(id)
      .then((data) => {
        if (active) setScheme(data);
      })
      .catch((err) => {
        const localMatch = fallbackSchemes.find((s) => s._id === id);
        if (active) {
          if (localMatch) {
            setScheme(localMatch);
          } else {
            setError(err.message || t.schemeNotFound);
          }
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [id, t.schemeNotFound]);

  function toggleDoc(idx) {
    setCheckedDocs((prev) => ({ ...prev, [idx]: !prev[idx] }));
  }

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-10">
        <div className="h-96 bg-white rounded-2xl border border-slate-200 animate-pulse" />
      </div>
    );
  }

  if (error || !scheme) {
    return (
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-12 text-center space-y-4">
        <p className="text-lg font-bold text-slate-800">{error || t.schemeNotFound}</p>
        <Link
          to="/schemes"
          className="inline-flex items-center gap-2 bg-[#0B3B6E] text-white px-5 py-2.5 rounded-xl font-semibold text-sm"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>{t.backToSchemes}</span>
        </Link>
      </div>
    );
  }

  const meta = getCategoryMeta(scheme.category);
  const Icon = meta.icon;
  const formattedDate = scheme.lastUpdated
    ? new Date(scheme.lastUpdated).toLocaleDateString('en-IN', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      })
    : '';
  const officialLinks =
    scheme.officialLinks?.length > 0
      ? scheme.officialLinks
      : [{ label: t.visitOfficialPortal, url: scheme.officialLink }];

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <Link
        to="/schemes"
        className="inline-flex items-center gap-2 text-sm font-bold text-[#0B3B6E] hover:underline"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>{t.backToSchemes}</span>
      </Link>

      {/* Official Header Card */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="bg-[#0B3B6E] text-white px-6 py-4 flex flex-wrap items-center justify-between gap-3 border-b-2 border-amber-500">
          <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-amber-300">
            <FileText className="w-4 h-4" />
            <span>{t.officialFormatBadge}</span>
          </div>
          {formattedDate && (
            <div className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-200">
              <Calendar className="w-4 h-4 text-amber-300" />
              <span>
                {t.lastUpdatedLabel}: {formattedDate}
              </span>
            </div>
          )}
        </div>

        <div className="p-6 space-y-6">
          <div className="flex flex-wrap items-center gap-3">
            <span
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold border ${meta.bg} ${meta.text} ${meta.border}`}
            >
              <Icon className="w-4 h-4" />
              <span>{translateCategory(scheme.category)}</span>
            </span>
          </div>

          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#0B3B6E] leading-tight">
            {scheme.name}
          </h1>

          {/* 1. Description */}
          <section className="space-y-2">
            <h2 className="text-base font-extrabold text-slate-900 uppercase tracking-wide border-b border-slate-200 pb-1.5">
              {t.secDescription}
            </h2>
            <p className="text-slate-700 leading-relaxed">{scheme.description}</p>
          </section>

          {/* 2. Benefit */}
          <section className="bg-emerald-50 border border-emerald-200 rounded-xl p-4 sm:p-5 space-y-1.5">
            <div className="flex items-center gap-2 text-sm font-extrabold text-emerald-900 uppercase tracking-wide">
              <BadgeIndianRupee className="w-5 h-5 text-emerald-700" />
              <h2>{t.secBenefit}</h2>
            </div>
            <p className="text-base sm:text-lg font-bold text-emerald-950">
              {scheme.benefit}
            </p>
          </section>

          {/* 3. Who Delivers It */}
          <section className="space-y-2">
            <h2 className="text-base font-extrabold text-slate-900 uppercase tracking-wide border-b border-slate-200 pb-1.5">
              {t.secDeliveredBy}
            </h2>
            <div className="flex items-start gap-3 bg-slate-50 border border-slate-200 rounded-xl p-4">
              <Building2 className="w-5 h-5 text-[#0B3B6E] shrink-0 mt-0.5" />
              <span className="font-semibold text-slate-800">{scheme.deliveredBy}</span>
            </div>
          </section>

          {/* 4. Eligibility Table */}
          <section className="space-y-3">
            <h2 className="text-base font-extrabold text-slate-900 uppercase tracking-wide border-b border-slate-200 pb-1.5">
              {t.secEligibility}
            </h2>
            <div className="overflow-x-auto rounded-xl border border-slate-200">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="bg-slate-100 text-slate-800">
                    <th className="py-3 px-4 font-bold border-b border-slate-200 w-1/3">
                      {t.colCriteria}
                    </th>
                    <th className="py-3 px-4 font-bold border-b border-slate-200">
                      {t.colCondition}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {(scheme.eligibility || []).map((row, idx) => (
                    <tr key={idx} className="bg-white">
                      <td className="py-3 px-4 font-semibold text-slate-900 align-top">
                        {row.criteria}
                      </td>
                      <td className="py-3 px-4 text-slate-700">{row.condition}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* 5. Documents Checklist */}
          <section className="space-y-2.5">
            <h2 className="text-base font-extrabold text-slate-900 uppercase tracking-wide border-b border-slate-200 pb-1.5">
              {t.secDocuments}
            </h2>
            <p className="text-xs text-slate-500">{t.documentsHint}</p>
            <ul className="space-y-2">
              {(scheme.documents || []).map((doc, idx) => {
                const checked = Boolean(checkedDocs[idx]);
                return (
                  <li key={idx}>
                    <button
                      type="button"
                      onClick={() => toggleDoc(idx)}
                      className={`w-full text-left flex items-center gap-3 p-3 rounded-xl border transition-colors cursor-pointer ${
                        checked
                          ? 'bg-emerald-50 border-emerald-300 text-emerald-950'
                          : 'bg-slate-50 border-slate-200 text-slate-800 hover:bg-slate-100'
                      }`}
                    >
                      {checked ? (
                        <CheckSquare className="w-5 h-5 text-emerald-700 shrink-0" />
                      ) : (
                        <Square className="w-5 h-5 text-slate-400 shrink-0" />
                      )}
                      <span className={`text-sm font-medium ${checked ? 'line-through' : ''}`}>
                        {doc}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>

          {/* 6. Ineligibility */}
          <section className="space-y-2.5">
            <h2 className="text-base font-extrabold text-slate-900 uppercase tracking-wide border-b border-slate-200 pb-1.5">
              {t.secIneligibility}
            </h2>
            <ul className="space-y-2 bg-rose-50/70 border border-rose-200 rounded-xl p-4">
              {(scheme.ineligibility || []).map((item, idx) => (
                <li key={idx} className="flex items-start gap-2.5 text-sm text-rose-950">
                  <ShieldAlert className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </section>

          {/* 7. Application Steps */}
          <section className="space-y-2.5">
            <div className="flex items-center gap-2 border-b border-slate-200 pb-1.5">
              <ListChecks className="w-5 h-5 text-[#0B3B6E]" />
              <h2 className="text-base font-extrabold text-slate-900 uppercase tracking-wide">
                {t.secSteps}
              </h2>
            </div>
            <ol className="space-y-2.5">
              {(scheme.steps || []).map((step, idx) => (
                <li
                  key={idx}
                  className="flex items-start gap-3 bg-slate-50 border border-slate-200 rounded-xl p-3.5"
                >
                  <span className="w-7 h-7 rounded-full bg-[#0B3B6E] text-white text-xs font-extrabold flex items-center justify-center shrink-0">
                    {idx + 1}
                  </span>
                  <span className="text-sm text-slate-800 pt-1 leading-relaxed">{step}</span>
                </li>
              ))}
            </ol>
          </section>

          {/* Official Link + Last Updated */}
          <div className="pt-4 border-t border-slate-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            {formattedDate && (
              <div className="text-xs font-semibold text-slate-500">
                {t.lastUpdatedLabel}: <span className="text-slate-800">{formattedDate}</span>
              </div>
            )}
            <div className="flex flex-wrap gap-3">
              {officialLinks.map((link) => (
                <a
                  key={link.url}
                  href={link.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 bg-[#0E7C66] hover:bg-[#0A6250] text-white font-bold px-6 py-3 rounded-xl shadow-sm transition-colors text-sm sm:text-base"
                >
                  <span>{link.label || t.visitOfficialPortal}</span>
                  <ExternalLink className="w-4 h-4" />
                </a>
              ))}
            </div>
          </div>
          {scheme.sources?.length > 0 && (
            <section className="border-t border-slate-200 pt-4">
              <h2 className="text-sm font-bold text-slate-700 mb-2">Official sources</h2>
              <ul className="flex flex-wrap gap-3">
                {scheme.sources.map((source) => (
                  <li key={source.url}>
                    <a
                      href={source.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-sm font-semibold text-[#0B3B6E] underline underline-offset-2"
                    >
                      {source.label || source.url}
                    </a>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
