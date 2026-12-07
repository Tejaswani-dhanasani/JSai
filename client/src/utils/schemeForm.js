export function splitLines(value) {
  return value
    .split('\n')
    .map((item) => item.trim())
    .filter(Boolean);
}

export function parseEligibility(value, t) {
  return splitLines(value).map((line, index) => {
    const separator = line.indexOf('|');
    if (separator < 1 || separator === line.length - 1) {
      throw new Error(t.adminEligibilityLineError.replace('{line}', index + 1));
    }
    return {
      criteria: line.slice(0, separator).trim(),
      condition: line.slice(separator + 1).trim(),
    };
  });
}

export function formatEligibility(items = []) {
  return items.map(({ criteria, condition }) => `${criteria} | ${condition}`).join('\n');
}
