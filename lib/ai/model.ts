import { google } from '@ai-sdk/google';
import { createGroq } from '@ai-sdk/groq';
import type { LanguageModel } from 'ai';

/**
 * Model configuration with multi-key Groq fallback.
 *
 * Uses GPT-OSS 20B (faster, fewer tokens per response than 120B).
 * Up to 5 Groq API keys in fallback order. When one key hits a rate limit
 * or errors, the next key is tried. This effectively multiplies the free tier.
 *
 * GPT-OSS 20B: 1000 t/s, 250K TPM, same 200K TPD per key
 * With 5 keys: ~1M tokens/day total
 *
 * Env vars: GROQ_API_KEY, GROQ_API_KEY_2, GROQ_API_KEY_3, GROQ_API_KEY_4, GROQ_API_KEY_5
 */

const GROQ_MODEL = 'openai/gpt-oss-20b';

// Collect all available Groq API keys
const groqKeys: string[] = [
  process.env.GROQ_API_KEY,
  process.env.GROQ_API_KEY_2,
  process.env.GROQ_API_KEY_3,
  process.env.GROQ_API_KEY_4,
  process.env.GROQ_API_KEY_5,
  process.env.GROQ_API_KEY_6,
  process.env.GROQ_API_KEY_7,
].filter((key): key is string => !!key);

// Create a Groq model instance for each key
const groqModels: LanguageModel[] = groqKeys.map((key) =>
  createGroq({ apiKey: key })(GROQ_MODEL)
);

console.log(`[model] ${groqModels.length} Groq API key(s) configured`);

/**
 * Get the primary chat model (first Groq key).
 * Use getGroqModels() for fallback support in the route.
 */
export const chatModel: LanguageModel = groqModels.length > 0
  ? groqModels[0]
  : google('gemini-3.5-flash');

/**
 * All Groq models in fallback order.
 * The route tries each one sequentially until one succeeds.
 */
export const groqFallbackModels: LanguageModel[] = groqModels;

// Last-resort fallback — Gemini (only 20 RPD)
export const geminiModel: LanguageModel = google('gemini-3.5-flash');

// Evaluation judge model
export const evalModel = google('gemini-3.5-flash');
