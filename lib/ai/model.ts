import { google } from '@ai-sdk/google';

/**
 * Primary model for chat responses.
 * Gemini 2.0 Flash: 15 RPM, 1,500 RPD, 1M TPM on free tier.
 */
export const chatModel = google('gemini-2.0-flash');

/**
 * Model for evaluation/judging (same model, different usage).
 * Used for async scoring — not user-facing.
 */
export const evalModel = google('gemini-2.0-flash');
