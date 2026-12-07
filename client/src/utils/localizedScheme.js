export function getLocalizedScheme(scheme, language) {
  if (!scheme || language === 'en') {
    return { ...scheme, translationState: 'original' };
  }

  const translation = scheme.translations?.[language];
  const complete = translation
    && ['name', 'description', 'benefit', 'deliveredBy'].every(
      (field) => typeof translation[field] === 'string' && translation[field].trim()
    )
    && ['eligibility', 'documents', 'ineligibility', 'steps'].every(
      (field) => Array.isArray(translation[field])
    );
  if (!complete) {
    return { ...scheme, translationState: 'missing' };
  }

  return {
    ...scheme,
    ...translation,
    translationState: scheme.translationStatus === 'reviewed' ? 'reviewed' : 'draft',
  };
}
