import { Link } from 'react-router-dom';
import { ShieldCheck, ExternalLink } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';

export default function Footer() {
  const { t } = useLanguage();

  return (
    <footer className="mt-16 border-t-4 border-[#65B69A] bg-[#183D36] text-slate-200">
      <div className="mx-auto grid max-w-7xl grid-cols-1 gap-8 px-4 py-10 sm:px-6 md:grid-cols-3">
        <div>
          <div className="flex items-center gap-2.5 mb-3">
            <ShieldCheck className="h-6 w-6 text-[#8ED3B5]" />
            <span className="text-lg font-bold text-white">{t.brandTitle}</span>
          </div>
          <p className="mb-2 text-sm font-semibold leading-relaxed text-white">{t.footerTagline}</p>
          <p className="text-sm text-slate-300 leading-relaxed">{t.footerDesc}</p>
        </div>

        <div>
          <h3 className="mb-3 text-sm font-bold uppercase tracking-wider text-[#A7DEC9]">
            {t.footerLinksTitle}
          </h3>
          <ul className="space-y-2 text-sm">
            <li>
              <Link to="/" className="hover:text-white transition-colors">
                {t.navHome}
              </Link>
            </li>
            <li>
              <Link to="/schemes" className="hover:text-white transition-colors">
                {t.navSchemes}
              </Link>
            </li>
            <li>
              <Link to="/eligibility" className="hover:text-white transition-colors">
                {t.navEligibility}
              </Link>
            </li>
            <li><Link to="/assistant" className="hover:text-white transition-colors">{t.navAssistant}</Link></li>
            <li><Link to="/about" className="hover:text-white transition-colors">{t.aboutTitle}</Link></li>
            <li><Link to="/contact" className="hover:text-white transition-colors">{t.contactTitle}</Link></li>
            <li><Link to="/dashboard" className="hover:text-white transition-colors">{t.navDashboard}</Link></li>
            <li><Link to="/admin" className="hover:text-white transition-colors">{t.adminDashboardTitle}</Link></li>
          </ul>
        </div>

        <div>
          <h3 className="mb-3 text-sm font-bold uppercase tracking-wider text-[#A7DEC9]">
            {t.footerPortalsTitle}
          </h3>
          <ul className="space-y-2 text-sm">
            <li>
              <a
                href="https://www.ap.gov.in/"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 hover:text-white"
              >
                <span>{t.portalAp}</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </li>
            <li>
              <a
                href="https://gsws-nbm.ap.gov.in/"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 hover:text-white"
              >
                <span>{t.portalGsws}</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </li>
            <li>
              <a
                href="https://www.myscheme.gov.in/"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 hover:text-white"
              >
                <span>{t.portalNational}</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </li>
            <li>
              <a
                href="https://igod.gov.in/sg/AP/SPMA/organizations"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 hover:text-white"
              >
                <span>{t.portalDirectory}</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </li>
          </ul>
        </div>
      </div>

      <div className="bg-[#102E28] px-4 py-4 text-center text-xs text-slate-300">
        <div className="max-w-7xl mx-auto">{t.footerDisclaimer}</div>
      </div>
    </footer>
  );
}
