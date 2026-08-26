import { google } from '@ai-sdk/google';
import { createGroq } from '@ai-sdk/groq';

/**
 * Model configuration.
 * 
 * Primary: Llama 3.3 70B on Groq — fast (800+ tok/s), 30 RPM free, no credit card
 * Fallback: Gemini 3.5 Flash (Google) — high quality, 1,500 RPD free
 */

const groq = createGroq({
  apiKey: process.env.GROQ_API_KEY,
});

// Primary model — Llama on Groq (fast, generous free tier)
export const chatModel = groq('llama-3.3-70b-versatile');

// Fallback model — Gemini (if Groq fails or hits limit)
export const fallbackModel = google('gemini-3.5-flash');

// Evaluation judge model
export const evalModel = google('gemini-3.5-flash');
