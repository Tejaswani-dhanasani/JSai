import { createContext, useContext, useEffect, useState } from 'react';
import { beneficiaryTranslations, categoryTranslations, labels } from '../i18n/labels';

const LanguageContext = createContext(null);
const SUPPORTED_LANGUAGES = ['en', 'te', 'hi'];

export function LanguageProvider({ children }) {
  const [lang, setLang] = useState(() => {
    const saved = localStorage.getItem('janaseva_lang');
    return SUPPORTED_LANGUAGES.includes(saved) ? saved : 'en';
  });

  useEffect(() => {
    document.documentElement.lang = lang;
    document.title = `JanaSeva AI — ${labels[lang].brandSub}`;
    const description = document.querySelector('meta[name="description"]');
    if (description) description.setAttribute('content', labels[lang].siteDescription);
  }, [lang]);

  const setLanguage = (next) => {
    if (!SUPPORTED_LANGUAGES.includes(next)) return;
    localStorage.setItem('janaseva_lang', next);
    setLang(next);
  };

  const t = { ...labels.en, ...labels[lang] };

  const translateCategory = (cat) => {
    return categoryTranslations[cat]?.[lang] || cat;
  };
  const translateBeneficiary = (category) =>
    beneficiaryTranslations[category]?.[lang] || category;

  return (
    <LanguageContext.Provider value={{ lang, setLanguage, t, translateCategory, translateBeneficiary }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const ctx = useContext(LanguageContext);
  if (!ctx) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return ctx;
}
