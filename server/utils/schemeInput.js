import { isIP } from 'node:net';

export const SCHEME_CATEGORIES = [
  'Agriculture',
  'Education',
  'Healthcare',
  'Women & Child',
  'Welfare & Pensions',
  'Housing',
  'Employment & Skill',
  'Business & Entrepreneurship',
  'Financial Inclusion',
  'Other',
];

export const BENEFICIARY_CATEGORIES = [
  'All',
  'Farmer',
  'Student',
  'Women',
  'SC',
  'ST',
  'BC',
  'OC',
  'Minority',
  'Senior Citizen',
  'Worker',
  'Artisan',
];

const TEXT_LIMITS = {
  name: 140,
  category: 40,
  description: 1200,
  benefit: 1200,
  deliveredBy: 240,
  officialLink: 2048,
};

function cleanText(value, field, maxLength) {
  if (typeof value !== 'string') {
    throw new Error(`${field} is required.`);
  }
  const text = value.trim();
  if (!text || text.length > maxLength) {
    throw new Error(`${field} must be 1-${maxLength} characters.`);
  }
  return text;
}

function cleanStringList(value, field, { required = false, maxItems = 20, maxLength = 300 } = {}) {
  if (!Array.isArray(value)) {
    throw new Error(`${field} must be a list.`);
  }
  const items = value.map((item) => cleanText(item, field, maxLength));
  if (items.length > maxItems || (required && items.length === 0)) {
    throw new Error(`${field} must contain ${required ? '1-' : '0-'}${maxItems} items.`);
  }
  return [...new Set(items)];
}

function cleanEligibility(value) {
  if (!Array.isArray(value) || value.length === 0 || value.length > 20) {
    throw new Error('Eligibility must contain 1-20 criteria.');
  }
  return value.map((item, index) => ({
    criteria: cleanText(item?.criteria, `Eligibility criterion ${index + 1}`, 100),
    condition: cleanText(item?.condition, `Eligibility condition ${index + 1}`, 500),
  }));
}

function cleanLocalizedContent(value, language) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new Error(`${language} translation details are required.`);
  }
  return {
    name: cleanText(value.name, `${language} scheme name`, TEXT_LIMITS.name * 2),
    description: cleanText(value.description, `${language} description`, TEXT_LIMITS.description * 2),
    benefit: cleanText(value.benefit, `${language} benefits`, TEXT_LIMITS.benefit * 2),
    deliveredBy: cleanText(value.deliveredBy, `${language} implementing department`, TEXT_LIMITS.deliveredBy * 2),
    eligibility: cleanEligibility(value.eligibility),
    documents: cleanStringList(value.documents, `${language} required documents`, {
      required: true,
      maxLength: 600,
    }),
    ineligibility: cleanStringList(value.ineligibility, `${language} exclusions`, {
      maxLength: 600,
    }),
    steps: cleanStringList(value.steps, `${language} application steps`, {
      required: true,
      maxLength: 600,
    }),
  };
}

export function validateSchemeTranslations(input) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    throw new Error('Telugu and Hindi translation details are required.');
  }
  return {
    te: cleanLocalizedContent(input.te, 'Telugu'),
    hi: cleanLocalizedContent(input.hi, 'Hindi'),
  };
}

function assertTranslationListLengths(translations, source) {
  for (const language of ['te', 'hi']) {
    for (const field of ['eligibility', 'documents', 'ineligibility', 'steps']) {
      if (translations[language][field].length !== source[field].length) {
        throw new Error(`${language} ${field} must have the same number of entries as the English scheme details.`);
      }
    }
  }
}

function isApprovedOfficialHost(hostname) {
  const host = hostname.toLowerCase().replace(/\.$/, '');
  if (isIP(host)) return false;
  const configuredHosts = (process.env.ADMIN_OFFICIAL_HOSTS || '')
    .split(',')
    .map((item) => item.trim().toLowerCase().replace(/^\.+|\.+$/g, ''))
    .filter(Boolean);
  return (
    host === 'gov.in' ||
    host.endsWith('.gov.in') ||
    host === 'nic.in' ||
    host.endsWith('.nic.in') ||
    host === 'gov' ||
    host.endsWith('.gov') ||
    configuredHosts.some((approved) => host === approved || host.endsWith(`.${approved}`))
  );
}

function cleanOfficialUrls(value, field, { required = false } = {}) {
  if (!Array.isArray(value) || value.length > 5 || (required && value.length === 0)) {
    throw new Error(`${field} must contain ${required ? '1-' : '0-'}5 URLs.`);
  }

  const urls = value.map((rawUrl) => {
    const urlText = cleanText(rawUrl, field, 2048);
    let url;
    try {
      url = new URL(urlText);
    } catch {
      throw new Error(`${field} must contain valid HTTPS URLs.`);
    }
    if (url.protocol !== 'https:' || url.username || url.password || !isApprovedOfficialHost(url.hostname)) {
      throw new Error(`${field} must use HTTPS and an official government host (.gov.in/.nic.in) or a host explicitly allowed by the administrator.`);
    }
    return url.toString();
  });
  return [...new Set(urls)];
}

export function validateSchemeInput(input) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    throw new Error('Scheme details are required.');
  }

  const name = cleanText(input.name, 'Scheme name', TEXT_LIMITS.name);
  const category = cleanText(input.category, 'Category', TEXT_LIMITS.category);
  if (!SCHEME_CATEGORIES.includes(category)) {
    throw new Error('Choose a category from the provided list.');
  }

  const categories = cleanStringList(input.categories, 'Beneficiary categories', {
    required: true,
    maxItems: BENEFICIARY_CATEGORIES.length,
    maxLength: 40,
  });
  if (categories.some((item) => !BENEFICIARY_CATEGORIES.includes(item))) {
    throw new Error('One or more beneficiary categories are not supported.');
  }

  const officialLinks = cleanOfficialUrls(input.officialLinks, 'Official portal links', {
    required: true,
  });
  const sources = cleanOfficialUrls(input.sources, 'Official source links', {
    required: true,
  });
  if (input.confirmedOfficialSources !== true) {
    throw new Error('Confirm that the listed facts were checked against the official sources.');
  }
  if (input.confirmedTranslations !== true) {
    throw new Error('Confirm that the Telugu and Hindi translations were reviewed.');
  }

  const translations = validateSchemeTranslations(input.translations);
  const sourceLists = {
    eligibility: cleanEligibility(input.eligibility),
    documents: cleanStringList(input.documents, 'Required documents', { required: true }),
    ineligibility: cleanStringList(input.ineligibility, 'Exclusions', { maxItems: 20 }),
    steps: cleanStringList(input.steps, 'Application steps', { required: true }),
  };
  assertTranslationListLengths(translations, sourceLists);

  return {
    name,
    category,
    description: cleanText(input.description, 'Description', TEXT_LIMITS.description),
    benefit: cleanText(input.benefit, 'Benefits', TEXT_LIMITS.benefit),
    deliveredBy: cleanText(input.deliveredBy, 'Implementing department', TEXT_LIMITS.deliveredBy),
    ...sourceLists,
    officialLink: officialLinks[0],
    officialLinks: officialLinks.map((url) => ({
      label: new URL(url).hostname,
      url,
    })),
    sources: sources.map((url) => ({
      label: new URL(url).hostname,
      url,
    })),
    lastUpdated: new Date(),
    maxIncome:
      input.maxIncome === '' || input.maxIncome === null || input.maxIncome === undefined
        ? null
        : Number.isFinite(Number(input.maxIncome)) && Number(input.maxIncome) >= 0
          ? Number(input.maxIncome)
          : (() => {
              throw new Error('Maximum annual income must be a non-negative number.');
            })(),
    categories,
    translations,
    translationStatus: 'reviewed',
  };
}
