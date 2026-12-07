/**
 * Evaluates a citizen's profile ({ income, category, age, occupation })
 * against a list of MongoDB Scheme documents.
 *
 * @param {Array} schemes - Array of Scheme documents
 * @param {Object} profile - User eligibility inputs
 * @returns {Array} Per-scheme evaluation { schemeId, name, category, benefit, officialLink, eligible, reasons }
 */
const beneficiaryLabels = {
  te: {
    All: 'అందరూ', Farmer: 'రైతు', Student: 'విద్యార్థి', Women: 'మహిళలు', SC: 'ఎస్సీ',
    ST: 'ఎస్టీ', BC: 'బీసీ', OC: 'ఓసీ', Minority: 'మైనారిటీ', 'Senior Citizen': 'వృద్ధులు',
    Worker: 'కార్మికుడు', Artisan: 'చేతివృత్తిదారు',
  },
  hi: {
    All: 'सभी', Farmer: 'किसान', Student: 'विद्यार्थी', Women: 'महिलाएँ', SC: 'अनुसूचित जाति',
    ST: 'अनुसूचित जनजाति', BC: 'पिछड़ा वर्ग', OC: 'अन्य वर्ग', Minority: 'अल्पसंख्यक',
    'Senior Citizen': 'वरिष्ठ नागरिक', Worker: 'श्रमिक', Artisan: 'कारीगर',
  },
};

const localizedReasons = {
  te: {
    withinIncome: (income, limit) => `వార్షిక ఆదాయం ₹${income} పరిమితి ₹${limit} లోపు ఉంది.`,
    exceedsIncome: (income, limit) => `వార్షిక ఆదాయం ₹${income}, గరిష్ఠ పరిమితి ₹${limit} కంటే ఎక్కువ.`,
    noIncomeCap: 'ఈ పథకానికి గరిష్ఠ వార్షిక ఆదాయ పరిమితి లేదు.',
    notIndividual: 'ఈ కార్యక్రమం వ్యక్తిగత పౌర దరఖాస్తు కోసం కాదు; వివరాల కోసం అధికారిక మూలాన్ని చూడండి.',
    targetGroups: (groups) => `ఈ పథకానికి అర్హమైన లక్ష్య వర్గాలు: ${groups}.`,
    categoryMatches: (category) => `“${category}” వర్గం ఈ పథకం లక్ష్య లబ్ధిదారులకు సరిపోతుంది.`,
    categoryMismatch: (groups, category) => `ఈ పథకం [${groups}] వర్గాలకు మాత్రమే వర్తిస్తుంది; “${category}” అందులో లేదు.`,
    youthAge: (age) => `దరఖాస్తుదారుడి వయస్సు (${age}) 18–35 సంవత్సరాల యువత శిక్షణ పరిమితికి బయట ఉంది.`,
    minimumAge: (age) => `PM Vishwakarma పథకానికి కనీసం 18 సంవత్సరాల వయస్సు అవసరం (మీ వయస్సు: ${age}).`,
    maternityAge: (age) => `PMMVY పథకానికి కనీసం 19 సంవత్సరాల వయస్సు అవసరం (మీ వయస్సు: ${age}).`,
  },
  hi: {
    withinIncome: (income, limit) => `वार्षिक आय ₹${income}, ₹${limit} की सीमा के भीतर है।`,
    exceedsIncome: (income, limit) => `वार्षिक आय ₹${income}, अधिकतम सीमा ₹${limit} से अधिक है।`,
    noIncomeCap: 'इस योजना में वार्षिक आय की अधिकतम सीमा निर्धारित नहीं है।',
    notIndividual: 'यह कार्यक्रम व्यक्तिगत नागरिक आवेदन के लिए नहीं है; विवरण हेतु आधिकारिक स्रोत देखें।',
    targetGroups: (groups) => `इस योजना के लक्षित पात्र समूह: ${groups}।`,
    categoryMatches: (category) => `“${category}” श्रेणी योजना के लक्षित लाभार्थियों से मेल खाती है।`,
    categoryMismatch: (groups, category) => `यह योजना [${groups}] को लक्षित करती है; “${category}” इसमें शामिल नहीं है।`,
    youthAge: (age) => `आवेदक की आयु (${age}) 18–35 वर्ष की युवा प्रशिक्षण सीमा से बाहर है।`,
    minimumAge: (age) => `PM Vishwakarma के लिए कम से कम 18 वर्ष आयु आवश्यक है (दी गई आयु: ${age})।`,
    maternityAge: (age) => `PMMVY के लिए कम से कम 19 वर्ष आयु आवश्यक है (दी गई आयु: ${age})।`,
  },
};

function localizeBeneficiary(value, lang) {
  return beneficiaryLabels[lang]?.[value] || value;
}

export function evaluateEligibility(schemes, profile) {
  const income = Number(profile.income);
  const category = (profile.category || '').trim();
  const occupation = (profile.occupation || '').trim();
  const lang = ['te', 'hi'].includes(profile.lang) ? profile.lang : 'en';
  const strings = localizedReasons[lang];
  const formatMoney = (value) =>
    value.toLocaleString(lang === 'te' ? 'te-IN' : lang === 'hi' ? 'hi-IN' : 'en-IN');
  const age = profile.age !== undefined && profile.age !== '' && profile.age !== null
    ? Number(profile.age)
    : null;

  return schemes.map((scheme) => {
    const translation = lang === 'en' ? null : scheme.translations?.[lang];
    const completeTranslation = translation
      && ['name', 'description', 'benefit', 'deliveredBy'].every(
        (field) => typeof translation[field] === 'string' && translation[field].trim()
      )
      && ['eligibility', 'documents', 'ineligibility', 'steps'].every(
        (field) => Array.isArray(translation[field])
      );
    const content = completeTranslation ? translation : scheme;
    const reasons = [];
    let eligible = true;

    // 1. Income check
    if (typeof scheme.maxIncome === 'number' && scheme.maxIncome > 0) {
      if (income <= scheme.maxIncome) {
        reasons.push(strings
          ? strings.withinIncome(formatMoney(income), formatMoney(scheme.maxIncome))
          : `Annual income ₹${formatMoney(income)} is within the ₹${formatMoney(scheme.maxIncome)} limit.`);
      } else {
        eligible = false;
        reasons.push(strings
          ? strings.exceedsIncome(formatMoney(income), formatMoney(scheme.maxIncome))
          : `Annual income ₹${formatMoney(income)} exceeds the maximum limit of ₹${formatMoney(scheme.maxIncome)}.`);
      }
    } else {
      reasons.push(strings ? strings.noIncomeCap : 'No upper annual income cap is imposed by this scheme.');
    }

    // 2. Category / Occupation check
    const schemeCats = Array.isArray(scheme.categories) ? scheme.categories : [];
    const normalizedCats = schemeCats.map((c) => c.toLowerCase());

    if (scheme.citizenFacing === false) {
      eligible = false;
      reasons.push(
        strings?.notIndividual
          || 'This program is for public institutions or identified localities, not a direct individual application.'
      );
    } else if (!category || category.toLowerCase() === 'all') {
      const groups = schemeCats.map((item) => localizeBeneficiary(item, lang)).join(', ') || (lang === 'te' ? 'పౌరులందరూ' : lang === 'hi' ? 'सभी नागरिक' : 'All citizens');
      reasons.push(strings ? strings.targetGroups(groups) : `Eligible target groups for this scheme: ${groups}.`);
    } else {
      const catLower = category.toLowerCase();
      const occLower = occupation.toLowerCase();
      const matchesCategory =
        normalizedCats.includes('all') ||
        normalizedCats.includes(catLower) ||
        (occLower && normalizedCats.includes(occLower));

      if (matchesCategory) {
        reasons.push(strings
          ? strings.categoryMatches(localizeBeneficiary(category, lang))
          : `Category "${category}" matches the scheme's target beneficiaries.`);
      } else {
        eligible = false;
        const groups = schemeCats.map((item) => localizeBeneficiary(item, lang)).join(', ');
        reasons.push(strings
          ? strings.categoryMismatch(groups, localizeBeneficiary(category, lang))
          : `Scheme targets [${groups}], which does not include "${category}".`);
      }
    }

    // 3. Optional age sanity check when age is provided
    if (age !== null && !Number.isNaN(age)) {
      if (
        scheme.name.includes('APSSDC') &&
        (age < 18 || age > 35)
      ) {
        eligible = false;
        reasons.push(strings ? strings.youthAge(age) : `Applicant age (${age}) is outside the 18–35 years youth training window.`);
      } else if (
        scheme.name.includes('PM Vishwakarma') &&
        age < 18
      ) {
        eligible = false;
        reasons.push(strings ? strings.minimumAge(age) : `Applicant must be at least 18 years old (provided age: ${age}).`);
      } else if (
        scheme.name.includes('PMMVY') &&
        age < 19
      ) {
        eligible = false;
        reasons.push(strings ? strings.maternityAge(age) : `Applicant must be at least 19 years old for PMMVY (provided age: ${age}).`);
      }
    }

    return {
      schemeId: scheme._id,
      name: content.name,
      category: scheme.category,
      benefit: content.benefit,
      deliveredBy: content.deliveredBy,
      officialLink: scheme.officialLink,
      maxIncome: scheme.maxIncome,
      translationState: lang === 'en' ? 'original' : !completeTranslation ? 'missing' : scheme.translationStatus === 'reviewed' ? 'reviewed' : 'draft',
      eligible,
      reasons,
    };
  });
}
