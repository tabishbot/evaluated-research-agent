import { google } from '@ai-sdk/google';

/**
 * Primary model for chat responses.
 * Using gemini-2.5-flash (available on free tier).
 * Fallback: gemini-3.5-flash-lite if 2.5 stops working.
 */
export const chatModel = google('gemini-2.5-flash');

/**
 * Model for evaluation/judging (same model, different usage).
 * Used for async scoring — not user-facing.
 */
export const evalModel = google('gemini-2.5-flash');
