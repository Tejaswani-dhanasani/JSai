import { Link } from 'react-router-dom';
import { ArrowRight, BookOpenCheck, CircleHelp, ExternalLink, ShieldCheck } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';

export default function About() {
  const { t } = useLanguage();
  return (
    <div className="portal-container page-enter space-y-8 py-10">
      <header className="portal-panel p-7 sm:p-10">
        <p className="portal-kicker">{t.brandTitle}</p>
        <h1 className="portal-page-title mt-3">{t.aboutTitle}</h1>
        <p className="mt-4 max-w-3xl text-base font-semibold leading-7 text-[#1769AA]">{t.aboutTagline}</p>
        <p className="mt-2 max-w-3xl text-sm leading-7 text-slate-600">{t.aboutDescription}</p>
      </header>
      <section className="grid gap-5 md:grid-cols-3">
        <InfoCard icon={BookOpenCheck} title={t.aboutDirectoryTitle} body={t.aboutDirectoryText} />
        <InfoCard icon={ShieldCheck} title={t.aboutAccuracyTitle} body={t.aboutAccuracyText} />
        <InfoCard icon={CircleHelp} title={t.aboutEligibilityTitle} body={t.aboutEligibilityText} />
      </section>
      <section className="portal-panel p-6 sm:p-8">
        <h2 className="text-xl font-bold text-[#12345A]">{t.aboutOfficialSources}</h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <OfficialLink href="https://www.myscheme.gov.in/" label="myScheme — Government of India" />
          <OfficialLink href="https://www.ap.gov.in/" label="Andhra Pradesh Government" />
          <OfficialLink href="https://igod.gov.in/" label="Integrated Government Online Directory" />
        </div>
      </section>
      <Link to="/schemes" className="portal-button">{t.navSchemes}<ArrowRight className="h-4 w-4" /></Link>
    </div>
  );
}

function InfoCard({ icon: Icon, title, body }) {
  return (
    <article className="portal-panel p-6">
      <span className="inline-flex rounded-xl bg-blue-50 p-3 text-[#1769AA]"><Icon className="h-6 w-6" /></span>
      <h2 className="mt-4 text-lg font-bold text-[#12345A]">{title}</h2>
      <p className="mt-2 text-sm leading-6 text-slate-600">{body}</p>
    </article>
  );
}

function OfficialLink({ href, label }) {
  return <a className="inline-flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm font-semibold text-[#1769AA] hover:bg-blue-50" href={href} target="_blank" rel="noopener noreferrer">{label}<ExternalLink className="h-4 w-4 shrink-0" /></a>;
}
