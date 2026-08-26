import { google } from '@ai-sdk/google';

/**
 * Primary model for chat responses.
 * gemini-1.5-flash is stable and available on free tier.
 */
export const chatModel = google('gemini-1.5-flash');

/**
 * Model for evaluation/judging.
 */
export const evalModel = google('gemini-1.5-flash');
