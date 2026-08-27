import { google } from '@ai-sdk/google';
import { createGroq } from '@ai-sdk/groq';
import type { LanguageModel } from 'ai';

/**
 * Model configuration with multi-key Groq fallback.
 *
 * Uses lazy initialization so CLI scripts that call dotenv before the first
 * model access get their env vars picked up correctly.
 *
 * In Next.js, env vars are already available at module load time, so the
 * lazy init just runs on the first request.
 */

const GROQ_MODEL = 'openai/gpt-oss-20b';

let _groqModels: LanguageModel[] | null = null;

function buildGroqModels(): LanguageModel[] {
  if (_groqModels !== null) return _groqModels;

  const groqKeys: string[] = [];

  if (process.env.GROQ_API_KEY) {
    groqKeys.push(process.env.GROQ_API_KEY.trim());
  }

  if (process.env.GROQ_API_KEYS) {
    const extraKeys = process.env.GROQ_API_KEYS
      .split(',')
      .map((k) => k.trim())
      .filter((k) => k.length > 0);
    groqKeys.push(...extraKeys);
  }

  const individualKeys = [
    process.env.GROQ_API_KEY_2,
    process.env.GROQ_API_KEY_3,
    process.env.GROQ_API_KEY_4,
    process.env.GROQ_API_KEY_5,
    process.env.GROQ_API_KEY_6,
    process.env.GROQ_API_KEY_7,
  ].filter((key): key is string => !!key && !groqKeys.includes(key));

  groqKeys.push(...individualKeys);

  const uniqueKeys = Array.from(new Set(groqKeys));

  _groqModels = uniqueKeys.map((key) =>
    createGroq({ apiKey: key })(GROQ_MODEL)
  );

  console.log(`[model] ${_groqModels.length} Groq API key(s) configured`);
  return _groqModels;
}

/**
 * Get all Groq models in fallback order (lazy-initialized).
 */
export function getGroqFallbackModels(): LanguageModel[] {
  return buildGroqModels();
}

/**
 * Get the primary chat model (first Groq key, or Gemini if none).
 */
export function getChatModel(): LanguageModel {
  const models = buildGroqModels();
  return models.length > 0 ? models[0] : google('gemini-3.5-flash');
}

// Last-resort fallback — Gemini (only 20 RPD)
export const geminiModel: LanguageModel = google('gemini-3.5-flash');

// Evaluation judge model
export const evalModel = google('gemini-3.5-flash');
