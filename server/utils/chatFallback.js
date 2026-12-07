const LANGUAGE_SCRIPT_PATTERNS = {
  te: /\p{Script=Telugu}/u,
  hi: /\p{Script=Devanagari}/u,
};

export function hasLocalizedScript(text, lang) {
  if (lang === 'en') return true;
  const scriptPattern = LANGUAGE_SCRIPT_PATTERNS[lang];
  if (!scriptPattern || typeof text !== 'string') return false;

  const letters = Array.from(text).filter((character) => /\p{L}/u.test(character));
  if (letters.length === 0) return false;

  const localizedLetters = letters.filter((character) => scriptPattern.test(character)).length;
  return localizedLetters / letters.length >= 0.4;
}

export function buildDatabaseAnswer(scheme, lang, notice = '') {
  const translation = lang === 'en' ? null : scheme.translations?.[lang];
  const completeTranslation = translation
    && ['name', 'description', 'benefit', 'deliveredBy'].every(
      (field) => typeof translation[field] === 'string' && translation[field].trim()
    )
    && ['eligibility', 'documents', 'ineligibility', 'steps'].every(
      (field) => Array.isArray(translation[field])
    );
  if (lang !== 'en' && !completeTranslation) {
    const unavailable = lang === 'te'
      ? 'ఈ పథకానికి తెలుగు అనువాదం ఇంకా అందుబాటులో లేదు. దయచేసి అధికారిక పోర్టల్‌లో వివరాలను తనిఖీ చేయండి.'
      : 'इस योजना का हिंदी अनुवाद अभी उपलब्ध नहीं है। कृपया आधिकारिक पोर्टल पर विवरण जाँचें।';
    return [notice, unavailable].filter(Boolean).join('\n\n');
  }
  const content = completeTranslation ? translation : scheme;
  const sections = [];
  const sectionLabels = {
    en: { benefit: 'Benefit', eligibility: 'Eligibility', documents: 'Documents', application: 'Application' },
    te: { benefit: 'ప్రయోజనం', eligibility: 'అర్హత', documents: 'పత్రాలు', application: 'దరఖాస్తు విధానం' },
    hi: { benefit: 'लाभ', eligibility: 'पात्रता', documents: 'दस्तावेज़', application: 'आवेदन प्रक्रिया' },
  };
  const labels = sectionLabels[lang] || sectionLabels.en;
  if (content.benefit) sections.push(`${labels.benefit}: ${content.benefit}`);

  const eligibility = (content.eligibility || [])
    .slice(0, 4)
    .map(({ criteria, condition }) => `${criteria}: ${condition}`);
  if (eligibility.length) sections.push(`${labels.eligibility}: ${eligibility.join('; ')}`);
  if (content.documents?.length) {
    sections.push(`${labels.documents}: ${content.documents.slice(0, 5).join(', ')}`);
  }
  if (content.steps?.length) {
    sections.push(`${labels.application}: ${content.steps.slice(0, 3).join(' ')}`);
  }

  const leads = {
    en: 'Here are the matching scheme details from the portal database:',
    te: 'మీ ప్రశ్నకు సరిపడే పథకం వివరాలు (డేటాబేస్‌లోని సమాచారం):',
    hi: 'पोर्टल डेटाबेस में उपलब्ध आपकी खोज से मेल खाती योजना की जानकारी:',
  };
  return [notice, `${leads[lang] || leads.en}\n${content.name}`, ...sections].filter(Boolean).join('\n\n');
}
