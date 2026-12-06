import { Link } from 'react-router-dom';
import { ArrowRight, Building2, Calendar } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { getCategoryMeta } from '../utils/categoryMeta';

export default function SchemeCard({ scheme }) {
  const { t, translateCategory } = useLanguage();
  const meta = getCategoryMeta(scheme.category);
  const Icon = meta.icon;

  const formattedDate = scheme.lastUpdated
    ? new Date(scheme.lastUpdated).toLocaleDateString('en-IN', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
      })
    : '';

  return (
    <article className="bg-white rounded-xl border border-slate-200 shadow-xs hover:shadow-md hover:border-[#0B3B6E]/40 transition-all flex flex-col justify-between p-5">
      <div>
        <div className="flex items-start justify-between gap-3 mb-3">
          <span
            className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold border ${meta.bg} ${meta.text} ${meta.border}`}
          >
            <Icon className="w-3.5 h-3.5" />
            <span>{translateCategory(scheme.category)}</span>
          </span>
          {formattedDate && (
            <span className="inline-flex items-center gap-1 text-xs text-slate-500 shrink-0">
              <Calendar className="w-3.5 h-3.5" />
              <span>{formattedDate}</span>
            </span>
          )}
        </div>

        <h3 className="text-lg font-bold text-[#0B3B6E] leading-snug mb-2">
          {scheme.name}
        </h3>

        <p className="text-sm text-slate-600 line-clamp-3 mb-4 leading-relaxed">
          {scheme.description}
        </p>

        <div className="bg-emerald-50/80 border border-emerald-200 rounded-lg p-3 mb-4">
          <p className="text-xs font-bold uppercase tracking-wide text-emerald-800 mb-0.5">
            {t.secBenefit.replace(/^\d+\.\s*/, '')}
          </p>
          <p className="text-sm font-semibold text-emerald-950 leading-snug">
            {scheme.benefit}
          </p>
        </div>
      </div>

      <div className="pt-3 border-t border-slate-100 flex flex-col gap-3">
        <div className="flex items-start gap-2 text-xs text-slate-500">
          <Building2 className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
          <span className="line-clamp-1">{scheme.deliveredBy}</span>
        </div>

        <Link
          to={`/schemes/${scheme._id}`}
          className="w-full inline-flex items-center justify-center gap-2 bg-[#0B3B6E] hover:bg-[#082B52] text-white font-semibold text-sm py-2.5 px-4 rounded-lg transition-colors"
        >
          <span>{t.viewOfficialDetails}</span>
          <ArrowRight className="w-4 h-4" />
        </Link>
      </div>
    </article>
  );
}
