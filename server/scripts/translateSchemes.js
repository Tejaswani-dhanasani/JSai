import dotenv from 'dotenv';
import { GoogleGenAI } from '@google/genai';
import mongoose from 'mongoose';
import { readFile, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import Scheme from '../models/Scheme.js';
import { schemesData } from '../data/schemesData.js';

dotenv.config();

const scriptDirectory = dirname(fileURLToPath(import.meta.url));
const catalogPath = resolve(scriptDirectory, '../../client/src/data/schemes.json');
const mongoUri = process.env.MONGO_URI || 'mongodb://localhost:27017/janaseva';

const requiredTextFields = ['name', 'description', 'benefit', 'deliveredBy'];
const requiredListFields = ['eligibility', 'documents', 'ineligibility', 'steps'];

function getSourceContent(scheme) {
  return {
    name: scheme.name,
    description: scheme.description,
    benefit: scheme.benefit,
    deliveredBy: scheme.deliveredBy,
    eligibility: scheme.eligibility,
    documents: scheme.documents,
    ineligibility: scheme.ineligibility,
    steps: scheme.steps,
  };
}

function validateTranslation(value, language, source) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new Error(`Gemini returned no ${language} translation object.`);
  }
  for (const field of requiredTextFields) {
    if (typeof value[field] !== 'string' || !value[field].trim()) {
      throw new Error(`Gemini returned an empty ${language} ${field}.`);
    }
  }
  for (const field of requiredListFields) {
    if (!Array.isArray(value[field]) || value[field].length !== source[field].length) {
      throw new Error(`Gemini returned an invalid ${language} ${field} list.`);
    }
  }
  for (const row of value.eligibility) {
    if (!row || typeof row.criteria !== 'string' || typeof row.condition !== 'string') {
      throw new Error(`Gemini returned an invalid ${language} eligibility row.`);
    }
  }
  for (const field of ['documents', 'ineligibility', 'steps']) {
    if (value[field].some((item) => typeof item !== 'string' || !item.trim())) {
      throw new Error(`Gemini returned an empty ${language} ${field} item.`);
    }
  }
  return value;
}

function hasCompleteTranslation(value, source) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
  if (
    requiredTextFields.some(
      (field) => typeof value[field] !== 'string' || !value[field].trim()
    )
  ) {
    return false;
  }
  if (
    requiredListFields.some(
      (field) => !Array.isArray(value[field]) || value[field].length !== source[field].length
    )
  ) {
    return false;
  }
  if (
    value.eligibility.some(
      (row) =>
        !row
        || typeof row.criteria !== 'string'
        || !row.criteria.trim()
        || typeof row.condition !== 'string'
        || !row.condition.trim()
    )
  ) {
    return false;
  }
  return ['documents', 'ineligibility', 'steps'].every((field) =>
    value[field].every((item) => typeof item === 'string' && item.trim())
  );
}

function parseResponse(text) {
  if (!text) throw new Error('Gemini returned an empty translation response.');
  const cleaned = text.trim().replace(/^```(?:json)?\s*|\s*```$/g, '');
  try {
    return JSON.parse(cleaned);
  } catch (error) {
    throw new Error(`Gemini returned invalid JSON: ${error.message}`);
  }
}

async function translateScheme(ai, model, scheme) {
  const source = getSourceContent(scheme);
  const response = await ai.models.generateContent({
    model,
    contents: JSON.stringify(source),
    config: {
      responseMimeType: 'application/json',
      systemInstruction: [
        'Translate the supplied public government-scheme text into Telugu (te) and Hindi (hi).',
        'Return only valid JSON with exactly two top-level keys: "te" and "hi".',
        'Each language object must contain name, description, benefit, deliveredBy, eligibility, documents, ineligibility, and steps.',
        'Preserve every array length and object shape. Eligibility must remain an array of { "criteria", "condition" } objects.',
        'Translate every human-readable field, including scheme names. Preserve acronyms, URLs, dates, numeric amounts, and legal meaning; include the official English name in parentheses only when needed to avoid ambiguity.',
        'Do not add, remove, infer, or alter facts. This is an unreviewed machine-translation draft.',
      ].join(' '),
      temperature: 0.1,
    },
  });
  const translated = parseResponse(response.text);
  return {
    te: validateTranslation(translated.te, 'Telugu', source),
    hi: validateTranslation(translated.hi, 'Hindi', source),
  };
}

async function main() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'your_gemini_api_key_here') {
    throw new Error('Set GEMINI_API_KEY in server/.env before generating translation drafts.');
  }

  await mongoose.connect(mongoUri);
  const ai = new GoogleGenAI({ apiKey });
  const model = process.env.GEMINI_MODEL || 'gemini-2.5-flash';
  const curatedNames = schemesData.map((scheme) => scheme.name);
  const catalog = JSON.parse(await readFile(catalogPath, 'utf8'));
  const catalogNames = new Set(catalog.map((scheme) => scheme.name));
  const missingCatalogNames = curatedNames.filter((name) => !catalogNames.has(name));
  if (missingCatalogNames.length > 0) {
    throw new Error(`Offline catalog is missing ${missingCatalogNames.length} curated scheme(s).`);
  }

  const schemes = await Scheme.find({ name: { $in: curatedNames } }).sort({ name: 1 }).lean();
  const foundNames = new Set(schemes.map((scheme) => scheme.name));
  const missingNames = curatedNames.filter((name) => !foundNames.has(name));
  if (missingNames.length > 0) {
    throw new Error(`MongoDB is missing ${missingNames.length} curated scheme(s). Start the server once to seed the catalog.`);
  }

  const completed = [];
  let generated = 0;
  for (const scheme of schemes) {
    if (
      hasCompleteTranslation(scheme.translations?.te, scheme)
      && hasCompleteTranslation(scheme.translations?.hi, scheme)
    ) {
      completed.push(scheme);
      continue;
    }
    const translations = await translateScheme(ai, model, scheme);
    await Scheme.updateOne(
      { _id: scheme._id },
      { $set: { translations, translationStatus: 'draft' } }
    );
    completed.push({ ...scheme, translations, translationStatus: 'draft' });
    generated += 1;
    console.log(`Drafted ${generated}/${schemes.length}: ${scheme.name}`);
  }

  const byName = new Map(catalog.map((scheme) => [scheme.name, scheme]));
  for (const scheme of completed) {
    const existing = byName.get(scheme.name);
    if (!existing) continue;
    const fallbackScheme = {
      ...existing,
      translations: scheme.translations,
      translationStatus: scheme.translationStatus || 'draft',
    };
    byName.set(scheme.name, fallbackScheme);
  }
  await writeFile(catalogPath, `${JSON.stringify([...byName.values()], null, 2)}\n`, 'utf8');

  console.log(`Generated ${generated} translation draft(s). Updated ${catalogPath}.`);
  console.log('Review every translation against its official sources before treating it as verified.');
}

main()
  .catch((error) => {
    console.error('Translation draft generation failed:', error.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    await mongoose.disconnect();
  });
