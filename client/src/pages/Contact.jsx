import { ExternalLink, ShieldCheck } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';

export default function Contact() {
  const { t } = useLanguage();
  return (
    <div className="portal-container page-enter space-y-7 py-10">
      <header className="portal-panel p-7 sm:p-10">
        <p className="portal-kicker">{t.brandTitle}</p>
        <h1 className="portal-page-title mt-3">{t.contactTitle}</h1>
        <p className="mt-4 max-w-3xl text-base font-semibold leading-7 text-[#1769AA]">{t.contactTagline}</p>
        <p className="mt-2 max-w-3xl text-sm leading-7 text-slate-600">{t.contactDescription}</p>
      </header>
      <div className="grid gap-5 lg:grid-cols-[1fr_1.2fr]">
        <section className="portal-panel p-6 sm:p-8">
          <ShieldCheck className="h-8 w-8 text-[#159B83]" />
          <h2 className="mt-4 text-xl font-bold text-[#12345A]">{t.contactSchemeHelpTitle}</h2>
          <p className="mt-2 text-sm leading-6 text-slate-600">{t.contactSchemeHelpText}</p>
        </section>
        <section className="portal-panel p-6 sm:p-8">
          <h2 className="text-xl font-bold text-[#12345A]">{t.contactOfficialTitle}</h2>
          <p className="mt-2 text-sm leading-6 text-slate-600">{t.contactOfficialText}</p>
          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            <a className="inline-flex items-center justify-between gap-2 rounded-xl border border-slate-200 p-4 text-sm font-semibold text-[#1769AA] hover:bg-blue-50" href="https://www.ap.gov.in/" target="_blank" rel="noopener noreferrer">Andhra Pradesh Government <ExternalLink className="h-4 w-4" /></a>
            <a className="inline-flex items-center justify-between gap-2 rounded-xl border border-slate-200 p-4 text-sm font-semibold text-[#1769AA] hover:bg-blue-50" href="https://www.myscheme.gov.in/" target="_blank" rel="noopener noreferrer">myScheme <ExternalLink className="h-4 w-4" /></a>
          </div>
        </section>
      </div>
    </div>
  );
}
