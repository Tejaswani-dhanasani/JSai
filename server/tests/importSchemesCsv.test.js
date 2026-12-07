import test from 'node:test';
import assert from 'node:assert/strict';
import { mapSchemeRow, parseCsv } from '../scripts/importSchemesCsv.js';

test('parseCsv handles BOM, escaped quotes, commas, and quoted newlines', () => {
  const rows = parseCsv(
    '\uFEFFscheme_name,slug,details,benefits,eligibility,application,documents,level,schemeCategory,unused,tags\r\n' +
      '"A ""quoted"" scheme",example,"Line one,\r\nline two",Benefit,Eligibility,,,"State",Education & Learning,,\r\n'
  );
  assert.deepEqual(rows, [
    {
      scheme_name: 'A "quoted" scheme',
      slug: 'example',
      details: 'Line one,\r\nline two',
      benefits: 'Benefit',
      eligibility: 'Eligibility',
      application: '',
      documents: '',
      level: 'State',
      schemeCategory: 'Education & Learning',
      unused: '',
      tags: '',
    },
  ]);
});

test('mapSchemeRow preserves source metadata and maps scheme content', () => {
  const scheme = mapSchemeRow({
    scheme_name: 'Example scheme',
    slug: 'example-scheme',
    details: 'Scheme description',
    benefits: 'Financial support',
    eligibility: 'Applicants must be residents.',
    application: 'Step 1: Apply online. Step 2: Submit documents.',
    documents: 'Identity proof; bank details',
    level: 'State',
    schemeCategory: 'Education & Learning, Social welfare & Empowerment',
    tags: 'Students, Financial assistance',
  });

  assert.equal(scheme.category, 'Education');
  assert.equal(scheme.level, 'State');
  assert.deepEqual(scheme.sourceCategories, [
    'Education & Learning',
    'Social welfare & Empowerment',
  ]);
  assert.deepEqual(scheme.tags, ['Students', 'Financial assistance']);
  assert.deepEqual(scheme.steps, ['Step 1: Apply online.', 'Step 2: Submit documents.']);
  assert.equal(scheme.officialLink, 'https://www.myscheme.gov.in/schemes/example-scheme');
  assert.equal(scheme.applicationText, 'Step 1: Apply online. Step 2: Submit documents.');
});

test('mapSchemeRow rejects unknown category values instead of dropping them', () => {
  assert.throws(
    () =>
      mapSchemeRow({
        scheme_name: 'Example scheme',
        slug: 'example-scheme',
        details: 'Scheme description',
        benefits: 'Financial support',
        eligibility: 'Applicants must be residents.',
        application: '',
        documents: '',
        level: 'State',
        schemeCategory: 'An unknown category',
        tags: '',
      }),
    /Unsupported scheme category/
  );
});

test('mapSchemeRow keeps commas that are part of official category names', () => {
  const scheme = mapSchemeRow({
    scheme_name: 'Example science scheme',
    slug: 'example-science',
    details: 'Scheme description',
    benefits: 'Research support',
    eligibility: 'Applicants must be researchers.',
    application: '',
    documents: '',
    level: 'Central',
    schemeCategory: 'Science, IT & Communications, Social welfare & Empowerment',
    tags: '',
  });
  assert.equal(scheme.category, 'Other');
  assert.deepEqual(scheme.sourceCategories, [
    'Science, IT & Communications',
    'Social welfare & Empowerment',
  ]);
});
