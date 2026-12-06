import { Link } from 'react-router-dom';
import { ShieldCheck, ExternalLink } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';

export default function Footer() {
  const { t } = useLanguage();

  return (
    <footer className="bg-[#0B2545] text-slate-200 mt-16 border-t-4 border-amber-500">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 grid grid-cols-1 md:grid-cols-3 gap-8">
        <div>
          <div className="flex items-center gap-2.5 mb-3">
            <ShieldCheck className="w-6 h-6 text-amber-400" />
            <span className="text-lg font-bold text-white">{t.brandTitle}</span>
          </div>
          <p className="text-sm text-slate-300 leading-relaxed">{t.footerDesc}</p>
        </div>

        <div>
          <h3 className="text-sm font-bold uppercase tracking-wider text-amber-400 mb-3">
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
          </ul>
        </div>

        <div>
          <h3 className="text-sm font-bold uppercase tracking-wider text-amber-400 mb-3">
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
                <span>AP Government Portal (ap.gov.in)</span>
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
                <span>GSWS Nava Sakam / NBM</span>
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
                <span>National Portal (myScheme)</span>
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
                <span>Integrated Government Online Directory (AP)</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </li>
          </ul>
        </div>
      </div>

      <div className="bg-[#071A33] py-4 px-4 text-center text-xs text-slate-400">
        <div className="max-w-7xl mx-auto">{t.footerDisclaimer}</div>
      </div>
    </footer>
  );
}
