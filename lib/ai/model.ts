import { google } from '@ai-sdk/google';
import { createGroq } from '@ai-sdk/groq';

/**
 * Model configuration.
 * 
 * Primary: Gemini 3.5 Flash — confirmed working
 * Fallback: Llama on Groq — if Gemini hits rate limit
 */

const groq = process.env.GROQ_API_KEY
  ? createGroq({ apiKey: process.env.GROQ_API_KEY })
  : null;

// Primary model — Gemini 3.5 Flash (confirmed working)
export const chatModel = google('gemini-3.5-flash');

// Fallback model — Llama on Groq
export const fallbackModel = groq ? groq('llama-3.3-70b-versatile') : null;

// Evaluation judge model
export const evalModel = google('gemini-3.5-flash');
