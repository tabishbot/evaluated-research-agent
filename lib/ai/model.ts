import { google } from '@ai-sdk/google';

/**
 * Primary model for chat responses.
 * Using gemini-2.5-flash (current stable model on free tier).
 */
export const chatModel = google('gemini-2.5-flash-preview-05-20');

/**
 * Model for evaluation/judging (same model, different usage).
 * Used for async scoring — not user-facing.
 */
export const evalModel = google('gemini-2.5-flash-preview-05-20');
