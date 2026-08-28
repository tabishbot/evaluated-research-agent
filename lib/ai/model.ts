import { google, createGoogleGenerativeAI } from '@ai-sdk/google';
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

const GEMINI_MODEL = 'gemini-3.5-flash';

/**
 * Build the ordered list of Gemini API keys:
 *   GOOGLE_GENERATIVE_AI_API_KEY (primary) + GOOGLE_GENERATIVE_AI_API_KEYS (comma-separated backups).
 * De-duplicated, trimmed. Shared by the chat fallback models and embeddings so
 * rotation is consistent everywhere Gemini is used. Exported for reuse.
 */
export function getGeminiApiKeys(): string[] {
  const keys: string[] = [];
  if (process.env.GOOGLE_GENERATIVE_AI_API_KEY) {
    keys.push(process.env.GOOGLE_GENERATIVE_AI_API_KEY.trim());
  }
  if (process.env.GOOGLE_GENERATIVE_AI_API_KEYS) {
    for (const k of process.env.GOOGLE_GENERATIVE_AI_API_KEYS.split(',')) {
      const t = k.trim();
      if (t) keys.push(t);
    }
  }
  return Array.from(new Set(keys));
}

let _geminiModels: LanguageModel[] | null = null;

function buildGeminiModels(): LanguageModel[] {
  if (_geminiModels !== null) return _geminiModels;

  const keys = getGeminiApiKeys();
  if (keys.length === 0) {
    // Fall back to the SDK default (reads env itself) so behavior is unchanged
    // when no keys are explicitly listed.
    _geminiModels = [google(GEMINI_MODEL)];
  } else {
    _geminiModels = keys.map((key) =>
      createGoogleGenerativeAI({ apiKey: key })(GEMINI_MODEL)
    );
  }

  console.log(`[model] ${_geminiModels.length} Gemini API key(s) configured`);
  return _geminiModels;
}

/**
 * Get all Gemini models in fallback order (lazy-initialized).
 * Used as the last-resort tier after all Groq keys are exhausted.
 */
export function getGeminiFallbackModels(): LanguageModel[] {
  return buildGeminiModels();
}

/**
 * Get the primary chat model (first Groq key, or first Gemini if no Groq).
 */
export function getChatModel(): LanguageModel {
  const models = buildGroqModels();
  return models.length > 0 ? models[0] : buildGeminiModels()[0];
}

/**
 * Last-resort fallback chat model — first Gemini key. Lazy (function form) so
 * CLI scripts that call dotenv before import still pick up the key.
 */
export function getGeminiModel(): LanguageModel {
  return buildGeminiModels()[0];
}

/**
 * Evaluation judge model — first Gemini key. Lazy for the same reason.
 */
export function getEvalModel(): LanguageModel {
  return buildGeminiModels()[0];
}

/**
 * All evaluation judge models in fallback order (one per Gemini key).
 * The judge rotates through these so a single exhausted key (very common on
 * the free tier's 20 req/day cap) doesn't fail the whole scoring run.
 */
export function getEvalModels(): LanguageModel[] {
  return buildGeminiModels();
}
