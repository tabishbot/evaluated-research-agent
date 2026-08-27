import { google } from '@ai-sdk/google';
import { createGroq } from '@ai-sdk/groq';
import type { LanguageModel } from 'ai';

/**
 * Model configuration with multi-key Groq fallback.
 *
 * Env vars:
 *   GROQ_API_KEY — primary key (used first)
 *   GROQ_API_KEYS — comma-separated fallback keys (e.g. "key1,key2,key3")
 *
 * The route tries each key sequentially. On 429 (rate limit), it immediately
 * moves to the next key. Each key from a different Groq account gets its own
 * 200K tokens/day budget.
 */

const GROQ_MODEL = 'openai/gpt-oss-20b';

// Collect all Groq API keys: primary + comma-separated list
const groqKeys: string[] = [];

// Primary key first
if (process.env.GROQ_API_KEY) {
  groqKeys.push(process.env.GROQ_API_KEY.trim());
}

// Comma-separated keys
if (process.env.GROQ_API_KEYS) {
  const extraKeys = process.env.GROQ_API_KEYS
    .split(',')
    .map((k) => k.trim())
    .filter((k) => k.length > 0);
  groqKeys.push(...extraKeys);
}

// Also support the old individual key format (backward compat)
const individualKeys = [
  process.env.GROQ_API_KEY_2,
  process.env.GROQ_API_KEY_3,
  process.env.GROQ_API_KEY_4,
  process.env.GROQ_API_KEY_5,
  process.env.GROQ_API_KEY_6,
  process.env.GROQ_API_KEY_7,
].filter((key): key is string => !!key && !groqKeys.includes(key));

groqKeys.push(...individualKeys);

// Deduplicate
const uniqueKeys = Array.from(new Set(groqKeys));

// Create a Groq model instance for each key
const groqModels: LanguageModel[] = uniqueKeys.map((key) =>
  createGroq({ apiKey: key })(GROQ_MODEL)
);

console.log(`[model] ${groqModels.length} Groq API key(s) configured`);

/**
 * Get the primary chat model (first Groq key).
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
