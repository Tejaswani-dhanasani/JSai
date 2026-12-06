/**
 * Evaluates a citizen's profile ({ income, category, age, occupation })
 * against a list of MongoDB Scheme documents.
 *
 * @param {Array} schemes - Array of Scheme documents
 * @param {Object} profile - User eligibility inputs
 * @returns {Array} Per-scheme evaluation { schemeId, name, category, benefit, officialLink, eligible, reasons }
 */
export function evaluateEligibility(schemes, profile) {
  const income = Number(profile.income);
  const category = (profile.category || '').trim();
  const occupation = (profile.occupation || '').trim();
  const age = profile.age !== undefined && profile.age !== '' && profile.age !== null
    ? Number(profile.age)
    : null;

  return schemes.map((scheme) => {
    const reasons = [];
    let eligible = true;

    // 1. Income check
    if (typeof scheme.maxIncome === 'number' && scheme.maxIncome > 0) {
      if (income <= scheme.maxIncome) {
        reasons.push(
          `Annual income ₹${income.toLocaleString('en-IN')} is within the ₹${scheme.maxIncome.toLocaleString('en-IN')} limit.`
        );
      } else {
        eligible = false;
        reasons.push(
          `Annual income ₹${income.toLocaleString('en-IN')} exceeds the maximum limit of ₹${scheme.maxIncome.toLocaleString('en-IN')}.`
        );
      }
    } else {
      reasons.push('No upper annual income cap is imposed by this scheme.');
    }

    // 2. Category / Occupation check
    const schemeCats = Array.isArray(scheme.categories) ? scheme.categories : [];
    const normalizedCats = schemeCats.map((c) => c.toLowerCase());

    if (!category || category.toLowerCase() === 'all') {
      reasons.push(
        `Eligible target groups for this scheme: ${schemeCats.join(', ') || 'All citizens'}.`
      );
    } else {
      const catLower = category.toLowerCase();
      const occLower = occupation.toLowerCase();
      const matchesCategory =
        normalizedCats.includes('all') ||
        normalizedCats.includes(catLower) ||
        (occLower && normalizedCats.includes(occLower));

      if (matchesCategory) {
        reasons.push(`Category "${category}" matches the scheme's target beneficiaries.`);
      } else {
        eligible = false;
        reasons.push(
          `Scheme targets [${schemeCats.join(', ')}], which does not include "${category}".`
        );
      }
    }

    // 3. Optional age sanity check when age is provided
    if (age !== null && !Number.isNaN(age)) {
      if (
        scheme.name.includes('APSSDC') &&
        (age < 18 || age > 35)
      ) {
        eligible = false;
        reasons.push(`Applicant age (${age}) is outside the 18–35 years youth training window.`);
      } else if (
        scheme.name.includes('PM Vishwakarma') &&
        age < 18
      ) {
        eligible = false;
        reasons.push(`Applicant must be at least 18 years old (provided age: ${age}).`);
      } else if (
        scheme.name.includes('PMMVY') &&
        age < 19
      ) {
        eligible = false;
        reasons.push(`Applicant must be at least 19 years old for PMMVY (provided age: ${age}).`);
      }
    }

    return {
      schemeId: scheme._id,
      name: scheme.name,
      category: scheme.category,
      benefit: scheme.benefit,
      deliveredBy: scheme.deliveredBy,
      officialLink: scheme.officialLink,
      maxIncome: scheme.maxIncome,
      eligible,
      reasons,
    };
  });
}
