import { google } from '@ai-sdk/google';
import { createGroq } from '@ai-sdk/groq';

/**
 * Model configuration.
 * 
 * Primary: GPT-OSS 120B on Groq — fast, free tier (1K RPM)
 * Fallback: Gemini 3.5 Flash — free but very low quota (20 RPD)
 * 
 * Note: Gemini 3.5 Flash free tier was reduced to 20 requests/day,
 * making it impractical as a primary model. Groq GPT-OSS 120B is used
 * as primary with higher limits.
 */

const groq = process.env.GROQ_API_KEY
  ? createGroq({ apiKey: process.env.GROQ_API_KEY })
  : null;

// Primary model — GPT-OSS 120B on Groq (free tier, fast, 1K RPM)
export const chatModel = groq ? groq('openai/gpt-oss-120b') : google('gemini-3.5-flash');

// Fallback model — Gemini 3.5 Flash (low quota, 20 RPD free)
export const fallbackModel = google('gemini-3.5-flash');

// Evaluation judge model
export const evalModel = google('gemini-3.5-flash');
