import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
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
  Bookmark,
  ClipboardCheck,
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { useAuth } from '../context/AuthContext';
import { fetchAccountDashboard, fetchSchemeById, saveScheme, updateApplication } from '../utils/api';
import { getCategoryMeta } from '../utils/categoryMeta';
import fallbackSchemes from '../data/schemes.json';
import { getLocalizedScheme } from '../utils/localizedScheme';
import ScrollReveal from '../components/ScrollReveal';

export default function SchemeDetail() {
  const { id } = useParams();
  const { lang, t, translateCategory } = useLanguage();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [scheme, setScheme] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [checkedDocs, setCheckedDocs] = useState({});
  const [accountAction, setAccountAction] = useState('');
  const [accountMessage, setAccountMessage] = useState('');
  const [accountError, setAccountError] = useState('');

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
            setError(`${t.schemeLoadError}${err.status ? ` (${err.status})` : ''}`);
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

  async function handleSaveScheme() {
    setAccountAction('save');
    setAccountError('');
    setAccountMessage('');
    try {
      await saveScheme(scheme._id);
      setAccountMessage(t.schemeSavedMessage);
    } catch (requestError) {
      setAccountError(requestError.message);
    } finally {
      setAccountAction('');
    }
  }

  async function handleTrackApplication() {
    setAccountAction('track');
    setAccountError('');
    setAccountMessage('');
    try {
      const dashboard = await fetchAccountDashboard();
      const existing = dashboard.applications.find((application) => application.scheme._id === scheme._id);
      if (existing) {
        navigate('/dashboard');
        return;
      }
      await updateApplication(scheme._id, { status: 'planning' });
      setAccountMessage(t.applicationTrackingStarted);
    } catch (requestError) {
      setAccountError(requestError.message);
    } finally {
      setAccountAction('');
    }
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
          className="portal-button"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>{t.backToSchemes}</span>
        </Link>
      </div>
    );
  }

  const meta = getCategoryMeta(scheme.category);
  const localized = getLocalizedScheme(scheme, lang);
  const Icon = meta.icon;
  const formattedDate = scheme.lastUpdated
    ? new Date(scheme.lastUpdated).toLocaleDateString(
        lang === 'te' ? 'te-IN' : lang === 'hi' ? 'hi-IN' : 'en-IN',
        {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
        }
      )
    : '';
  const officialLinks =
    scheme.officialLinks?.length > 0
      ? scheme.officialLinks
      : [{ label: t.visitOfficialPortal, url: scheme.officialLink }];

  return (
    <div className="portal-container page-enter max-w-6xl space-y-5 py-8">
      <Link
        to="/schemes"
        className="inline-flex items-center gap-2 text-sm font-bold text-[#286B60] hover:underline"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>{t.backToSchemes}</span>
      </Link>

      <nav
        aria-label={t.schemeDetailContents}
        className="portal-panel sticky top-28 z-20 flex gap-2 overflow-x-auto p-2 shadow-md sm:flex-wrap sm:overflow-visible sm:p-3"
      >
        {[t.secDescription, t.secEligibility, t.secDocuments, t.secSteps].map((label, index) => {
          const target = ['scheme-description', 'scheme-eligibility', 'scheme-documents', 'scheme-steps'][index];
          return (
            <a
              key={target}
              href={`#${target}`}
              className="shrink-0 rounded-xl px-3 py-2 text-xs font-bold text-[#183D36] transition-colors hover:bg-[#EDF4EF] focus-visible:bg-[#EDF4EF] sm:text-sm"
            >
              {label}
            </a>
          );
        })}
      </nav>

      <ScrollReveal as="div" className="portal-panel overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#72B99D] bg-[#183D36] px-6 py-4 text-white">
          <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#A7DEC9]">
            <FileText className="w-4 h-4" />
            <span>{t.officialFormatBadge}</span>
          </div>
          {formattedDate && (
            <div className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-200">
              <Calendar className="w-4 h-4 text-[#A7DEC9]" />
              <span>
                {t.lastUpdatedLabel}: {formattedDate}
              </span>
            </div>
          )}
        </div>

        <div className="space-y-7 p-5 sm:p-8">
          <div className="flex flex-wrap items-center gap-3">
            <span
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold border ${meta.bg} ${meta.text} ${meta.border}`}
            >
              <Icon className="w-4 h-4" />
              <span>{translateCategory(scheme.category)}</span>
            </span>
            {scheme.level && (
              <span className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-semibold text-slate-600">
                {scheme.level === 'Central' ? t.levelCentral : t.levelState}
              </span>
            )}
          </div>

          <h1 className="text-2xl font-extrabold leading-tight text-[#183D36] sm:text-3xl">
            {localized.name}
          </h1>
          {(scheme.sourceCategories?.length > 0 || scheme.tags?.length > 0) && (
            <div className="space-y-2">
              {scheme.sourceCategories?.length > 0 && (
                <p className="text-sm text-slate-500">{scheme.sourceCategories.join(' · ')}</p>
              )}
              {user ? (
                <div className="flex flex-wrap gap-3">
                  <button type="button" onClick={handleSaveScheme} disabled={Boolean(accountAction)} className="portal-secondary-button">
                    <Bookmark className="h-4 w-4" /> {accountAction === 'save' ? t.saving : t.saveSchemeAction}
                  </button>
                  <button type="button" onClick={handleTrackApplication} disabled={Boolean(accountAction)} className="portal-button">
                    <ClipboardCheck className="h-4 w-4" /> {accountAction === 'track' ? t.saving : t.trackApplicationAction}
                  </button>
                </div>
              ) : (
                <Link to="/login" state={{ from: `/schemes/${scheme._id}` }} className="inline-flex text-sm font-bold text-[#286B60] hover:underline">
                  {t.signInToSaveAndTrack}
                </Link>
              )}
              {accountMessage && <p role="status" className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-900">{accountMessage}</p>}
              {accountError && <p role="alert" className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-800">{accountError}</p>}
              {scheme.tags?.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {scheme.tags.map((tag) => (
                    <span
                      key={tag}
                      className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              )}
            </div>
          )}
          {localized.translationState === 'missing' && (
            <p role="status" className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900">
              {t.missingTranslationNote}
            </p>
          )}
          {localized.translationState === 'draft' && (
            <p role="status" className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900">
              {t.draftTranslationNote}
            </p>
          )}

          {/* 1. Description */}
          <ScrollReveal as="section" id="scheme-description" className="scroll-mt-32 space-y-2">
            <h2 className="text-base font-extrabold text-slate-900 uppercase tracking-wide border-b border-slate-200 pb-1.5">
              {t.secDescription}
            </h2>
            <p className="text-slate-700 leading-relaxed">{localized.description}</p>
          </ScrollReveal>

          {/* 2. Benefit */}
          <ScrollReveal as="section" id="scheme-benefit" className="scroll-mt-32 space-y-1.5 rounded-2xl border border-[#D8EBDF] bg-[#F0F7F1] p-4 sm:p-5">
            <div className="flex items-center gap-2 text-sm font-extrabold uppercase tracking-wide text-[#286B60]">
              <BadgeIndianRupee className="w-5 h-5 text-emerald-700" />
              <h2>{t.secBenefit}</h2>
            </div>
            <p className="text-base sm:text-lg font-bold text-emerald-950">
              {localized.benefit}
            </p>
          </ScrollReveal>

          {/* 3. Who Delivers It */}
          <ScrollReveal as="section" id="scheme-delivery" className="scroll-mt-32 space-y-2">
            <h2 className="text-base font-extrabold text-slate-900 uppercase tracking-wide border-b border-slate-200 pb-1.5">
              {t.secDeliveredBy}
            </h2>
            <div className="flex items-start gap-3 bg-slate-50 border border-slate-200 rounded-xl p-4">
              <Building2 className="w-5 h-5 shrink-0 mt-0.5 text-[#286B60]" />
              <span className="font-semibold text-slate-800">{localized.deliveredBy}</span>
            </div>
          </ScrollReveal>

          {/* 4. Eligibility Table */}
          <ScrollReveal as="section" id="scheme-eligibility" className="scroll-mt-32 space-y-3">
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
                  {(localized.eligibility || []).map((row, idx) => (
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
          </ScrollReveal>

          {/* 5. Documents Checklist */}
          <ScrollReveal as="section" id="scheme-documents" className="scroll-mt-32 space-y-2.5">
            <h2 className="text-base font-extrabold text-slate-900 uppercase tracking-wide border-b border-slate-200 pb-1.5">
              {t.secDocuments}
            </h2>
            <p className="text-xs text-slate-500">{t.documentsHint}</p>
            <ul className="space-y-2">
              {(localized.documents || []).map((doc, idx) => {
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
          </ScrollReveal>

          {/* 6. Ineligibility */}
          <ScrollReveal as="section" id="scheme-ineligibility" className="scroll-mt-32 space-y-2.5">
            <h2 className="text-base font-extrabold text-slate-900 uppercase tracking-wide border-b border-slate-200 pb-1.5">
              {t.secIneligibility}
            </h2>
            <ul className="space-y-2 bg-rose-50/70 border border-rose-200 rounded-xl p-4">
              {(localized.ineligibility || []).map((item, idx) => (
                <li key={idx} className="flex items-start gap-2.5 text-sm text-rose-950">
                  <ShieldAlert className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </ScrollReveal>

          {/* 7. Application Steps */}
          <ScrollReveal as="section" id="scheme-steps" className="scroll-mt-32 space-y-2.5">
            <div className="flex items-center gap-2 border-b border-slate-200 pb-1.5">
              <ListChecks className="w-5 h-5 text-[#286B60]" />
              <h2 className="text-base font-extrabold text-slate-900 uppercase tracking-wide">
                {t.secSteps}
              </h2>
            </div>
            <ol className="space-y-2.5">
              {(localized.steps || []).map((step, idx) => (
                <li
                  key={idx}
                  className="flex items-start gap-3 bg-slate-50 border border-slate-200 rounded-xl p-3.5"
                >
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#286B60] text-xs font-extrabold text-white">
                    {idx + 1}
                  </span>
                  <span className="text-sm text-slate-800 pt-1 leading-relaxed">{step}</span>
                </li>
              ))}
            </ol>
          </ScrollReveal>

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
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#286B60] px-6 py-3 text-sm font-bold text-white shadow-sm transition-colors hover:bg-[#183D36] sm:text-base"
                >
                  <span>
                    {t.visitOfficialPortal}: {new URL(link.url).hostname}
                  </span>
                  <ExternalLink className="w-4 h-4" />
                </a>
              ))}
            </div>
          </div>
          {scheme.sources?.length > 0 && (
            <ScrollReveal as="section" className="border-t border-slate-200 pt-4">
              <h2 className="text-sm font-bold text-slate-700 mb-2">{t.officialSources}</h2>
              <ul className="flex flex-wrap gap-3">
                {scheme.sources.map((source) => (
                  <li key={source.url}>
                    <a
                      href={source.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-sm font-semibold text-[#286B60] underline underline-offset-2"
                    >
                      {new URL(source.url).hostname}
                    </a>
                  </li>
                ))}
              </ul>
            </ScrollReveal>
          )}
        </div>
      </ScrollReveal>
    </div>
  );
}
