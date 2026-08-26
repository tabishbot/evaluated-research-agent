import { google } from '@ai-sdk/google';
import { createGroq } from '@ai-sdk/groq';

/**
 * Model configuration.
 * 
 * Primary: Gemini 3.5 Flash — confirmed working, 1,500 RPD free
 * Fallback: GPT-OSS 120B on Groq — 500 tok/s, 250K TPM, 1K RPM free
 * 
 * Note: Llama models on Groq are now Enterprise-only.
 * GPT-OSS models are the free-tier options.
 */

const groq = process.env.GROQ_API_KEY
  ? createGroq({ apiKey: process.env.GROQ_API_KEY })
  : null;

// Primary model — Gemini 3.5 Flash (confirmed working)
export const chatModel = google('gemini-3.5-flash');

// Fallback model — GPT-OSS 120B on Groq (free tier, fast)
export const fallbackModel = groq ? groq('openai/gpt-oss-120b') : null;

// Evaluation judge model
export const evalModel = google('gemini-3.5-flash');
