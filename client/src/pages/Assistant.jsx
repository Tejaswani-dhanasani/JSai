import ChatWidget from '../components/ChatWidget';
import { useLanguage } from '../context/LanguageContext';

export default function Assistant() {
  const { t } = useLanguage();
  return (
    <div className="portal-container page-enter py-8 sm:py-10">
      <header className="mb-6">
        <p className="portal-kicker">{t.brandTitle}</p>
        <h1 className="portal-page-title mt-2">{t.navAssistant}</h1>
        <p className="mt-2 text-base leading-7 text-slate-600">{t.assistantSectionDescription}</p>
        <p className="mt-1 text-sm text-slate-500">{t.chatSubtitle}</p>
        <p className="mt-2 text-xs text-slate-500">{t.chatVoicePrivacyNote}</p>
      </header>
      <ChatWidget embedded />
    </div>
  );
}
