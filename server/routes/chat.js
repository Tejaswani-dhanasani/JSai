import express from 'express';
import { GoogleGenAI } from '@google/genai';
import Scheme from '../models/Scheme.js';
import Stat from '../models/Stat.js';
import { findMatchingSchemes } from '../utils/schemeMatcher.js';
import { buildDatabaseAnswer, hasLocalizedScript } from '../utils/chatFallback.js';
import { publishStatsUpdate } from '../utils/liveUpdates.js';

const router = express.Router();

const DEFAULT_FALLBACK_LINK = 'https://www.ap.gov.in/';
const LANGUAGES = {
  en: { label: 'English', script: 'Latin script' },
  te: { label: 'Telugu (తెలుగు)', script: 'Telugu script' },
  hi: { label: 'Hindi (हिन्दी)', script: 'Devanagari script' },
};

function buildSystemPrompt(lang, matchedSchemes) {
  const language = LANGUAGES[lang] || LANGUAGES.en;
  const serializedSchemes = matchedSchemes.map((scheme) => {
    const content = lang === 'en' ? scheme : scheme.translations?.[lang] || scheme;
    return {
      name: content.name,
      category: scheme.category,
      description: content.description,
      benefit: content.benefit,
      deliveredBy: content.deliveredBy,
      eligibility: content.eligibility,
      documents: content.documents,
      ineligibility: content.ineligibility,
      steps: content.steps,
      officialLink: scheme.officialLink,
      maxIncome: scheme.maxIncome,
      categories: scheme.categories,
      lastUpdated: scheme.lastUpdated,
    };
  });

  return [
    'You are JanaSeva AI, the official citizen welfare assistant for Andhra Pradesh.',
    'STRICT GROUNDING RULE: Answer ONLY using the JSON scheme records provided below from the JanaSeva MongoDB database. Do NOT invent schemes, amounts, dates, or links outside this data.',
    `LANGUAGE RULE: Reply strictly in ${language.label}, using ${language.script} for explanatory text. Do not write English sentences in a Telugu or Hindi response. Keep official names, acronyms, numbers, and URLs unchanged only when needed.`,
    'HONESTY RULE: If the provided scheme records do not contain enough information to answer the user’s question, clearly state that you are unsure and do not have that detail in the current scheme records.',
    'STYLE RULE: Keep answers clear, concise, respectful, and structured for citizens (use short bullet points when listing documents or steps). Mention the scheme name and official link.',
    '',
    'VERIFIED_SCHEMES_DATA:',
    JSON.stringify(serializedSchemes, null, 2),
  ].join('\n');
}

function getNotFoundAnswer(lang) {
  if (lang === 'te') {
    return 'క్షమించండి, మీ ప్రశ్నకు సరిపోయే పథక వివరాలు ప్రస్తుత జనసేవ డేటాబేస్‌లో లభించలేదు. దయచేసి పథకాల జాబితా పేజీలో వెతకండి లేదా అధికారిక పోర్టల్‌ను సందర్శించండి.';
  }
  if (lang === 'hi') {
    return 'क्षमा करें, जनसेवा डेटाबेस में आपके प्रश्न से मेल खाती योजना की जानकारी नहीं मिली। कृपया योजनाओं की सूची में खोजें या आधिकारिक पोर्टल देखें।';
  }
  return "I'm sorry, I could not find a matching scheme in the JanaSeva database for your question. Please check the Schemes page or visit the official Andhra Pradesh portal.";
}

// POST /api/chat -> body { message, lang } -> { answer, officialLink }
router.post('/', async (req, res, next) => {
  try {
    const { message, lang = 'en' } = req.body ?? {};
    const normalizedLang = ['te', 'hi'].includes(lang) ? lang : 'en';

    if (!message || typeof message !== 'string' || message.trim().length === 0) {
      return res.status(400).json({ error: 'Message is required.' });
    }

    const allSchemes = await Scheme.find({}).lean();
    const matched = findMatchingSchemes(allSchemes, message.trim(), 4, normalizedLang);

    if (matched.length === 0) {
      await recordQuestion();
      return res.json({
        answer: getNotFoundAnswer(normalizedLang),
        officialLink: DEFAULT_FALLBACK_LINK,
        mode: 'database',
      });
    }

    const primaryOfficialLink = matched[0].officialLink || DEFAULT_FALLBACK_LINK;
    const apiKey = process.env.GEMINI_API_KEY;
    let answer;
    let mode = 'gemini';

    if (!apiKey || apiKey === 'your_gemini_api_key_here') {
      answer = buildDatabaseAnswer(matched[0], normalizedLang);
      mode = 'database';
    } else {
      try {
        const ai = new GoogleGenAI({ apiKey });
        const model = process.env.GEMINI_MODEL || 'gemini-2.5-flash';
        const response = await ai.models.generateContent({
          model,
          contents: message.trim(),
          config: {
            systemInstruction: buildSystemPrompt(normalizedLang, matched),
            temperature: 0.2,
          },
        });
        answer = response?.text?.trim();

        if (normalizedLang !== 'en' && answer && !hasLocalizedScript(answer, normalizedLang)) {
          try {
            const localizedResponse = await ai.models.generateContent({
              model,
              contents: answer,
              config: {
                systemInstruction: [
                  `Translate the answer into ${LANGUAGES[normalizedLang].label} using ${LANGUAGES[normalizedLang].script}.`,
                  'Preserve every claim, amount, date, eligibility condition, scheme name, and official URL. Do not add, remove, infer, or change information.',
                  'Use English only for proper nouns, acronyms, or URLs when no established translation exists.',
                  'Return only the translated answer.',
                ].join(' '),
                temperature: 0.1,
              },
            });
            const localizedAnswer = localizedResponse?.text?.trim();
            if (localizedAnswer && hasLocalizedScript(localizedAnswer, normalizedLang)) {
              answer = localizedAnswer;
            } else {
              console.warn('[Chat] Localized answer did not meet the language check; using database fallback.');
              answer = buildDatabaseAnswer(matched[0], normalizedLang);
              mode = 'database';
            }
          } catch (error) {
            console.warn('[Chat] Unable to localize Gemini answer; using database fallback:', error.message);
            answer = buildDatabaseAnswer(matched[0], normalizedLang);
            mode = 'database';
          }
        }
      } catch (error) {
        console.warn('[Chat] Gemini unavailable; using grounded scheme data:', error.message);
        answer = buildDatabaseAnswer(
          matched[0],
          normalizedLang,
          normalizedLang === 'te'
            ? 'AI సేవ తాత్కాలికంగా అందుబాటులో లేదు.'
            : normalizedLang === 'hi'
              ? 'AI सेवा अस्थायी रूप से उपलब्ध नहीं है।'
              : 'The AI service is temporarily unavailable.'
        );
        mode = 'database';
      }
      if (!answer) {
        answer = buildDatabaseAnswer(matched[0], normalizedLang);
        mode = 'database';
      }
    }

    await recordQuestion();
    res.json({
      answer,
      officialLink: primaryOfficialLink,
      mode,
    });
  } catch (err) {
    next(err);
  }
});

function recordQuestion() {
  return Stat.findOneAndUpdate(
    { key: 'global' },
    { $inc: { questionsAnswered: 1 } },
    { upsert: true, new: true }
  ).then((stat) => {
    publishStatsUpdate();
    return stat;
  });
}

export default router;
