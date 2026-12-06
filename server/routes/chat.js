import express from 'express';
import { GoogleGenAI } from '@google/genai';
import Scheme from '../models/Scheme.js';
import Stat from '../models/Stat.js';
import { findMatchingSchemes } from '../utils/schemeMatcher.js';

const router = express.Router();

const DEFAULT_FALLBACK_LINK = 'https://www.ap.gov.in/';

function buildSystemPrompt(lang, matchedSchemes) {
  const languageLabel = lang === 'te' ? 'Telugu (తెలుగు)' : 'English';
  const serializedSchemes = matchedSchemes.map((s) => ({
    name: s.name,
    category: s.category,
    description: s.description,
    benefit: s.benefit,
    deliveredBy: s.deliveredBy,
    eligibility: s.eligibility,
    documents: s.documents,
    ineligibility: s.ineligibility,
    steps: s.steps,
    officialLink: s.officialLink,
    maxIncome: s.maxIncome,
    categories: s.categories,
    lastUpdated: s.lastUpdated,
  }));

  return [
    'You are JanaSeva AI, the official citizen welfare assistant for Andhra Pradesh.',
    'STRICT GROUNDING RULE: Answer ONLY using the JSON scheme records provided below from the JanaSeva MongoDB database. Do NOT invent schemes, amounts, dates, or links outside this data.',
    `LANGUAGE RULE: Reply strictly in ${languageLabel}.`,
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
  return "I'm sorry, I could not find a matching scheme in the JanaSeva database for your question. Please check the Schemes page or visit the official Andhra Pradesh portal.";
}

// POST /api/chat -> body { message, lang } -> { answer, officialLink }
router.post('/', async (req, res, next) => {
  try {
    const { message, lang = 'en' } = req.body ?? {};
    const normalizedLang = lang === 'te' ? 'te' : 'en';

    if (!message || typeof message !== 'string' || message.trim().length === 0) {
      return res.status(400).json({ error: 'Message is required.' });
    }

    const allSchemes = await Scheme.find({}).lean();
    const matched = findMatchingSchemes(allSchemes, message.trim(), 4);

    // Track question answered counter in MongoDB
    await Stat.findOneAndUpdate(
      { key: 'global' },
      { $inc: { questionsAnswered: 1 } },
      { upsert: true, new: true }
    );

    if (matched.length === 0) {
      return res.json({
        answer: getNotFoundAnswer(normalizedLang),
        officialLink: DEFAULT_FALLBACK_LINK,
      });
    }

    const primaryOfficialLink = matched[0].officialLink || DEFAULT_FALLBACK_LINK;
    const apiKey = process.env.GEMINI_API_KEY;

    if (!apiKey || apiKey === 'your_gemini_api_key_here') {
      return res.status(503).json({
        error: 'GEMINI_API_KEY is not configured on the server. Add a valid key to server/.env.',
        officialLink: primaryOfficialLink,
      });
    }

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

    const answer =
      response?.text?.trim() || getNotFoundAnswer(normalizedLang);

    res.json({
      answer,
      officialLink: primaryOfficialLink,
    });
  } catch (err) {
    next(err);
  }
});

export default router;
