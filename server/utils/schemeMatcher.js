const TELUGU_KEYWORD_MAP = {
  'రైతు': ['farmer', 'agriculture', 'kisan', 'annadata', 'crop'],
  'వ్యవసాయం': ['agriculture', 'farmer', 'kisan', 'annadata'],
  'అన్నదాత': ['annadata', 'sukhibhava', 'farmer'],
  'విద్యార్థి': ['student', 'education', 'scholarship', 'jnanabhumi', 'school'],
  'చదువు': ['education', 'student', 'scholarship', 'talliki'],
  'తల్లికి': ['talliki', 'vandanam', 'education', 'school'],
  'విద్య': ['education', 'scholarship', 'jnanabhumi'],
  'ఆరోగ్యం': ['health', 'healthcare', 'vaidya', 'ayushman', 'hospital', 'medical'],
  'వైద్య': ['vaidya', 'seva', 'healthcare', 'hospital'],
  'ఆసుపత్రి': ['hospital', 'healthcare', 'vaidya', 'ayushman'],
  'పెన్షన్': ['pension', 'bharosa', 'senior', 'widow'],
  'పింఛన్': ['pension', 'bharosa', 'senior', 'widow'],
  'వృద్ధాప్య': ['senior', 'pension', 'bharosa'],
  'ఇల్లు': ['housing', 'house', 'pmay', 'pedalandariki'],
  'గృహ': ['housing', 'house', 'pmay'],
  'గ్యాస్': ['lpg', 'cylinder', 'deepam', 'gas'],
  'దీపం': ['deepam', 'lpg', 'cylinder'],
  'సిలిండర్': ['cylinder', 'lpg', 'deepam'],
  'మహిళ': ['women', 'shg', 'dwcra', 'deepam', 'matru'],
  'డ్వాక్రా': ['dwcra', 'shg', 'women', 'loan'],
  'ఉద్యోగం': ['employment', 'skill', 'apssdc', 'training', 'job'],
  'నైపుణ్యం': ['skill', 'apssdc', 'vishwakarma'],
  'రుణం': ['loan', 'mudra', 'credit', 'shg'],
  'ముద్ర': ['mudra', 'loan', 'business'],
  'విశ్వకర్మ': ['vishwakarma', 'artisan', 'craft'],
  'గర్భవతి': ['pregnant', 'matru', 'pmmvy', 'maternity'],
};

const STOP_WORDS = new Set([
  'the', 'is', 'are', 'a', 'an', 'in', 'on', 'for', 'to', 'of', 'and', 'or',
  'what', 'which', 'how', 'can', 'i', 'me', 'my', 'do', 'does', 'get', 'apply',
  'about', 'tell', 'give', 'schemes', 'scheme', 'andhra', 'pradesh', 'ap', 'please',
  'eligibile', 'eligible', 'eligibility', 'documents', 'needed', 'required',
]);

/**
 * Extracts normalized English + mapped Telugu search terms from user text.
 */
export function extractSearchTerms(message) {
  const lower = (message || '').toLowerCase();
  const rawTokens = lower
    .replace(/[^\p{L}\p{N}\s-]/gu, ' ')
    .split(/\s+/)
    .filter((t) => t.length >= 2 && !STOP_WORDS.has(t));

  const expanded = new Set(rawTokens);

  for (const [teWord, enAliases] of Object.entries(TELUGU_KEYWORD_MAP)) {
    if (lower.includes(teWord)) {
      enAliases.forEach((alias) => expanded.add(alias));
    }
  }

  return Array.from(expanded);
}

/**
 * Ranks MongoDB Scheme documents against a user message.
 * Returns up to `limit` best matching schemes with score > 0.
 */
export function findMatchingSchemes(schemes, message, limit = 4, lang = 'en') {
  const terms = extractSearchTerms(message);
  if (terms.length === 0) return [];

  const scored = schemes
    .map((scheme) => {
      let score = 0;
      const localized = lang === 'en' ? null : scheme.translations?.[lang];
      const content = localized || scheme;
      const name = `${scheme.name || ''} ${content.name || ''}`.toLowerCase();
      const category = (scheme.category || '').toLowerCase();
      const cats = (scheme.categories || []).join(' ').toLowerCase();
      const desc = `${scheme.description || ''} ${content.description || ''}`.toLowerCase();
      const benefit = `${scheme.benefit || ''} ${content.benefit || ''}`.toLowerCase();
      const deliveredBy = `${scheme.deliveredBy || ''} ${content.deliveredBy || ''}`.toLowerCase();
      const docs = [...(scheme.documents || []), ...(content.documents || [])].join(' ').toLowerCase();
      const elig = [...(scheme.eligibility || []), ...(content.eligibility || [])]
        .map((e) => `${e.criteria} ${e.condition}`)
        .join(' ')
        .toLowerCase();
      const steps = [...(scheme.steps || []), ...(content.steps || [])].join(' ').toLowerCase();

      for (const term of terms) {
        if (name.includes(term)) score += 6;
        if (category.includes(term)) score += 4;
        if (cats.includes(term)) score += 3;
        if (benefit.includes(term)) score += 3;
        if (desc.includes(term)) score += 2;
        if (elig.includes(term)) score += 2;
        if (steps.includes(term)) score += 1;
        if (docs.includes(term) || deliveredBy.includes(term)) score += 1;
      }

      return { scheme, score };
    })
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score);

  return scored.slice(0, limit).map((item) => item.scheme);
}
