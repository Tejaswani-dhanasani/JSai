import { Link } from 'react-router-dom';
import { Building2, Calendar } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { getCategoryMeta } from '../utils/categoryMeta';
import { getLocalizedScheme } from '../utils/localizedScheme';

export default function SchemeCard({ scheme }) {
  const { lang, t, translateCategory } = useLanguage();
  const localized = getLocalizedScheme(scheme, lang);
  const meta = getCategoryMeta(scheme.category);
  const Icon = meta.icon;

  const formattedDate = scheme.lastUpdated
    ? new Date(scheme.lastUpdated).toLocaleDateString(
        lang === 'te' ? 'te-IN' : lang === 'hi' ? 'hi-IN' : 'en-IN',
        {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        }
      )
    : '';

  return (
    <article className="card-hover flex h-full flex-col justify-between overflow-hidden rounded-3xl border border-[#E1E9E2] bg-white p-5 shadow-sm transition-all hover:border-[#286B60]/40 hover:shadow-lg sm:p-6">
      <div>
        <div className="flex items-start justify-between gap-3 mb-3">
          <span
            className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold border ${meta.bg} ${meta.text} ${meta.border}`}
          >
            <Icon className="w-3.5 h-3.5" />
            <span>{translateCategory(scheme.category)}</span>
          </span>
          {scheme.level && (
            <span className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-semibold text-slate-600">
              {scheme.level === 'Central' ? t.levelCentral : t.levelState}
            </span>
          )}
          {formattedDate && (
            <span className="inline-flex items-center gap-1 text-xs text-slate-500 shrink-0">
              <Calendar className="w-3.5 h-3.5" />
              <span>{formattedDate}</span>
            </span>
          )}
        </div>

        <h3 className="mb-2 text-lg font-bold leading-snug text-[#183D36]">
          {localized.name}
        </h3>

        <p className="text-sm text-slate-600 line-clamp-3 mb-4 leading-relaxed">
          {localized.description}
        </p>

        <div className="mb-4 rounded-2xl border border-[#D8EBDF] bg-[#F3F8F3] p-4">
          <p className="mb-1 text-xs font-bold uppercase tracking-wide text-[#286B60]">
            {t.secBenefit.replace(/^\d+\.\s*/, '')}
          </p>
          <p className="text-sm font-semibold leading-snug text-[#183D36]">
            {localized.benefit}
          </p>
        </div>
        {localized.translationState === 'missing' && (
          <p className="mb-3 text-xs text-amber-800">{t.missingTranslationNote}</p>
        )}
        {localized.translationState === 'draft' && (
          <p className="mb-3 text-xs text-amber-800">{t.draftTranslationNote}</p>
        )}
      </div>

      <div className="pt-3 border-t border-slate-100 flex flex-col gap-3">
        <div className="flex items-start gap-2 text-xs text-slate-500">
          <Building2 className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
          <span className="line-clamp-1">{localized.deliveredBy}</span>
        </div>

        <Link
          to={`/schemes/${scheme._id}`}
          className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#286B60] px-4 py-3 text-sm font-semibold text-white transition-all hover:bg-[#183D36] hover:shadow-md"
        >
          <span>{t.schemeCardAction}</span>
        </Link>
      </div>
    </article>
  );
}
