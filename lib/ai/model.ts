import { google } from '@ai-sdk/google';

/**
 * Primary model for chat responses.
 * gemini-3.5-flash is the latest available model.
 */
export const chatModel = google('gemini-3.5-flash');

/**
 * Model for evaluation/judging.
 */
export const evalModel = google('gemini-3.5-flash');
