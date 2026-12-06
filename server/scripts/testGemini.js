/**
 * Member 4 helper: tiny script to verify GEMINI_API_KEY works before wiring /api/chat.
 * Usage: node scripts/testGemini.js
 */
import dotenv from 'dotenv';
import { GoogleGenAI } from '@google/genai';

dotenv.config();

async function main() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'your_gemini_api_key_here') {
    console.error('Missing GEMINI_API_KEY in server/.env');
    process.exit(1);
  }

  const ai = new GoogleGenAI({ apiKey });
  const model = process.env.GEMINI_MODEL || 'gemini-2.5-flash';

  console.log(`Testing Gemini model "${model}"...`);
  const response = await ai.models.generateContent({
    model,
    contents: 'Say "JanaSeva AI Gemini connection verified!" in one short sentence.',
  });

  console.log('Gemini response:', response.text?.trim());
}

main().catch((err) => {
  console.error('Gemini test failed:', err.message);
  process.exit(1);
});
