import { createContext, useContext, useState } from 'react';
import { labels, categoryTranslations } from '../i18n/labels';

const LanguageContext = createContext(null);

export function LanguageProvider({ children }) {
  const [lang, setLang] = useState(() => {
    const saved = localStorage.getItem('janaseva_lang');
    return saved === 'te' ? 'te' : 'en';
  });

  const toggleLanguage = () => {
    setLang((prev) => {
      const next = prev === 'en' ? 'te' : 'en';
      localStorage.setItem('janaseva_lang', next);
      return next;
    });
  };

  const t = labels[lang];

  const translateCategory = (cat) => {
    return categoryTranslations[cat]?.[lang] || cat;
  };

  return (
    <LanguageContext.Provider value={{ lang, toggleLanguage, t, translateCategory }}>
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
