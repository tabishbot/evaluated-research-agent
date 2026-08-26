import { google } from '@ai-sdk/google';
import { createGroq } from '@ai-sdk/groq';

/**
 * Model configuration.
 * 
 * Primary: Gemini 3.5 Flash (Google) — high quality, 1,500 RPD free
 * Fallback: Llama 3.3 70B on Groq — fast, 30 RPM free, no credit card
 * 
 * Groq free tier: 30 requests/min, 14,400 requests/day, 6,000 tokens/min
 */

const groq = createGroq({
  apiKey: process.env.GROQ_API_KEY,
});

// Primary model — Gemini 3.5 Flash
export const chatModel = google('gemini-3.5-flash');

// Fallback model — Llama on Groq (if Gemini fails or hits limit)
export const fallbackModel = groq('llama-3.3-70b-versatile');

// Evaluation judge model
export const evalModel = google('gemini-3.5-flash');
