import dotenv from 'dotenv';
import mongoose from 'mongoose';
import { readFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import Scheme from '../models/Scheme.js';

const scriptDirectory = dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: resolve(scriptDirectory, '../.env') });

const mongoUri = process.env.MONGO_URI || 'mongodb://localhost:27017/janaseva';
const requiredHeaders = [
  'scheme_name',
  'slug',
  'details',
  'benefits',
  'eligibility',
  'application',
  'documents',
  'level',
  'schemeCategory',
  'tags',
];

const categoryMap = new Map([
  ['Agriculture,Rural & Environment', 'Agriculture'],
  ['Education & Learning', 'Education'],
  ['Business & Entrepreneurship', 'Business & Entrepreneurship'],
  ['Women and Child', 'Women & Child'],
  ['Skills & Employment', 'Employment & Skill'],
  ['Banking,Financial Services and Insurance', 'Financial Inclusion'],
  ['Health & Wellness', 'Healthcare'],
  ['Sports & Culture', 'Other'],
  ['Housing & Shelter', 'Housing'],
  ['Science, IT & Communications', 'Other'],
  ['Transport & Infrastructure', 'Other'],
  ['Utility & Sanitation', 'Other'],
  ['Travel & Tourism', 'Other'],
  ['Public Safety,Law & Justice', 'Other'],
  ['Social welfare & Empowerment', 'Welfare & Pensions'],
]);

export function parseCsv(contents) {
  const text = contents.replace(/^\uFEFF/, '');
  const rows = [];
  let row = [];
  let field = '';
  let quoted = false;

  for (let index = 0; index < text.length; index += 1) {
    const character = text[index];

    if (quoted) {
      if (character === '"') {
        if (text[index + 1] === '"') {
          field += '"';
          index += 1;
        } else {
          quoted = false;
        }
      } else {
        field += character;
      }
      continue;
    }

    if (character === '"') {
      if (field.length > 0) {
        throw new Error(`Unexpected quote in CSV field near character ${index + 1}.`);
      }
      quoted = true;
    } else if (character === ',') {
      row.push(field);
      field = '';
    } else if (character === '\r' || character === '\n') {
      row.push(field);
      field = '';
      if (row.some((value) => value !== '')) rows.push(row);
      row = [];
      if (character === '\r' && text[index + 1] === '\n') index += 1;
    } else {
      field += character;
    }
  }

  if (quoted) throw new Error('CSV ended inside a quoted field.');
  if (field.length > 0 || row.length > 0) {
    row.push(field);
    if (row.some((value) => value !== '')) rows.push(row);
  }
  if (rows.length === 0) throw new Error('CSV file is empty.');

  const headers = rows.shift().map((header) => header.trim());
  const missingHeaders = requiredHeaders.filter((header) => !headers.includes(header));
  if (missingHeaders.length > 0) {
    throw new Error(`CSV is missing required columns: ${missingHeaders.join(', ')}.`);
  }
  if (new Set(headers).size !== headers.length) {
    throw new Error('CSV contains duplicate column names.');
  }

  return rows.map((values, index) => {
    if (values.length !== headers.length) {
      throw new Error(`CSV row ${index + 2} has ${values.length} values; expected ${headers.length}.`);
    }
    return Object.fromEntries(headers.map((header, column) => [header, values[column].trim()]));
  });
}

function splitSourceList(value, field, { required = false } = {}) {
  const items = value
    .split(/,\s+/)
    .map((item) => item.trim())
    .filter(Boolean);
  if (required && items.length === 0) {
    throw new Error(`${field} is required.`);
  }
  return [...new Set(items)];
}

function parseSourceCategories(value) {
  const parts = value.split(',').map((part) => part.trim()).filter(Boolean);
  const knownCategories = [...categoryMap.keys()].sort(
    (left, right) => right.split(',').length - left.split(',').length
  );
  const categories = [];
  for (let index = 0; index < parts.length;) {
    const category = knownCategories.find((candidate) => {
      const components = candidate.split(',').map((part) => part.trim());
      return components.every((component, offset) => parts[index + offset] === component);
    });
    if (!category) {
      throw new Error(`Unsupported scheme category near "${parts[index]}".`);
    }
    categories.push(category);
    index += category.split(',').length;
  }
  return [...new Set(categories)];
}

function makeSteps(application) {
  const text = application.trim();
  if (!text) return [];
  if (!/\bStep\s+\d+\s*:/i.test(text)) return [text];
  return text
    .split(/(?=\bStep\s+\d+\s*:)/i)
    .map((step) => step.trim())
    .filter(Boolean);
}

export function mapSchemeRow(row) {
  const name = row.scheme_name?.trim();
  const slug = row.slug?.trim().toLowerCase();
  const description = row.details?.trim();
  const benefit = row.benefits?.trim();
  const eligibilityText = row.eligibility?.trim();
  const level = row.level?.trim();

  if (!name || !description || !benefit || !eligibilityText) {
    throw new Error('Scheme name, details, benefits, and eligibility must not be empty.');
  }
  if (!/^[a-z0-9-]+$/.test(slug || '')) {
    throw new Error(`Scheme "${name}" has an invalid source slug.`);
  }
  if (!['Central', 'State'].includes(level)) {
    throw new Error(`Scheme "${name}" has an unsupported level "${level}".`);
  }

  const sourceCategories = parseSourceCategories(row.schemeCategory || '');
  if (sourceCategories.length === 0) throw new Error('Scheme category is required.');
  const category = categoryMap.get(sourceCategories[0]);
  if (!category) {
    throw new Error(`Scheme "${name}" has an unsupported category "${sourceCategories[0]}".`);
  }

  const officialLink = `https://www.myscheme.gov.in/schemes/${slug}`;
  const applicationText = row.application?.trim() || '';
  const documentsText = row.documents?.trim() || '';

  return {
    name,
    category,
    description,
    benefit,
    deliveredBy: 'Refer to the official scheme page for the implementing authority.',
    eligibility: [{ criteria: 'Eligibility', condition: eligibilityText }],
    documents: documentsText ? [documentsText] : [],
    ineligibility: [],
    steps: makeSteps(applicationText),
    officialLink,
    officialLinks: [{ label: 'myScheme', url: officialLink }],
    sources: [{ label: 'myScheme', url: officialLink }],
    categories: ['All'],
    source: 'myScheme CSV import',
    sourceSlug: slug,
    level,
    sourceCategories,
    tags: splitSourceList(row.tags || '', 'Tags'),
    applicationText,
  };
}

function deduplicateSchemes(rows) {
  const schemesBySlug = new Map();
  for (const [index, row] of rows.entries()) {
    let scheme;
    try {
      scheme = mapSchemeRow(row);
    } catch (error) {
      throw new Error(`CSV row ${index + 2}: ${error.message}`);
    }
    const existing = schemesBySlug.get(scheme.sourceSlug);
    if (existing && JSON.stringify(existing) !== JSON.stringify(scheme)) {
      throw new Error(`CSV contains conflicting records for source slug "${scheme.sourceSlug}".`);
    }
    schemesBySlug.set(scheme.sourceSlug, scheme);
  }
  return [...schemesBySlug.values()];
}

function mergeLinks(existingLinks = [], importedLinks = []) {
  const linksByUrl = new Map();
  for (const link of [...existingLinks, ...importedLinks]) {
    if (link?.url) linksByUrl.set(link.url, { label: link.label, url: link.url });
  }
  return [...linksByUrl.values()];
}

async function preserveExistingDetails(schemes) {
  const existingRecords = await Scheme.find({
    sourceSlug: { $in: schemes.map((scheme) => scheme.sourceSlug) },
  })
    .select('sourceSlug officialLink officialLinks sources deliveredBy categories ineligibility')
    .lean();
  const existingBySlug = new Map(existingRecords.map((record) => [record.sourceSlug, record]));

  return schemes.map((scheme) => {
    const existing = existingBySlug.get(scheme.sourceSlug);
    if (!existing) return scheme;

    const departmentLinks = existing.officialLink
      ? [{ label: new URL(existing.officialLink).hostname, url: existing.officialLink }]
      : [];
    return {
      ...scheme,
      deliveredBy: existing.deliveredBy || scheme.deliveredBy,
      officialLink: existing.officialLink || scheme.officialLink,
      officialLinks: mergeLinks(
        [...(existing.officialLinks || []), ...departmentLinks],
        scheme.officialLinks
      ),
      sources: mergeLinks(existing.sources, scheme.sources),
      categories: existing.categories?.length ? existing.categories : scheme.categories,
      ineligibility: existing.ineligibility?.length
        ? existing.ineligibility
        : scheme.ineligibility,
    };
  });
}

async function main() {
  const inputPath = process.argv[2];
  const dryRun = process.argv.includes('--dry-run');
  if (!inputPath) {
    throw new Error('Usage: npm run import:schemes -- <path-to-csv> [--dry-run]');
  }

  const rows = parseCsv(await readFile(resolve(inputPath), 'utf8'));
  const schemes = deduplicateSchemes(rows);
  console.log(`Validated ${rows.length} CSV rows as ${schemes.length} unique schemes.`);
  if (dryRun) {
    console.log('Dry run complete; MongoDB was not modified.');
    return;
  }

  await mongoose.connect(mongoUri);
  const schemesWithExistingDetails = await preserveExistingDetails(schemes);
  const batchSize = 250;
  let upserted = 0;
  let modified = 0;
  for (let offset = 0; offset < schemes.length; offset += batchSize) {
    const batch = schemesWithExistingDetails.slice(offset, offset + batchSize);
    const result = await Scheme.bulkWrite(
      batch.map((scheme) => ({
        updateOne: {
          filter: { sourceSlug: scheme.sourceSlug },
          update: {
            $set: scheme,
            $setOnInsert: { translationStatus: 'draft' },
          },
          upsert: true,
        },
      })),
      { ordered: true }
    );
    upserted += result.upsertedCount;
    modified += result.modifiedCount;
    console.log(`Imported ${Math.min(offset + batch.length, schemes.length)}/${schemes.length}.`);
  }

  console.log(`Import complete: ${upserted} inserted, ${modified} updated.`);
}

const isDirectRun =
  process.argv[1] &&
  import.meta.url.endsWith(process.argv[1].replace(/\\/g, '/').split('/').pop());

if (isDirectRun) {
  main()
    .catch((error) => {
      console.error(`Scheme CSV import failed: ${error.message}`);
      process.exitCode = 1;
    })
    .finally(async () => {
      await mongoose.disconnect();
    });
}
