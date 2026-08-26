import { z } from 'zod';

// Chat message validation
export const chatMessageSchema = z.object({
  message: z
    .string()
    .min(1, 'Message cannot be empty')
    .max(4000, 'Message must be under 4000 characters'),
  conversationId: z.string().uuid().optional(),
});

// Feedback validation
export const feedbackSchema = z.object({
  messageId: z.string().uuid(),
  rating: z.number().int().min(1).max(5),
  comment: z.string().max(1000).optional(),
});

// Generic request validation helper
export function validateRequest<T>(
  schema: z.ZodSchema<T>,
  data: unknown
): { success: true; data: T } | { success: false; error: string } {
  const result = schema.safeParse(data);
  if (!result.success) {
    const firstError = result.error.errors[0];
    return {
      success: false,
      error: firstError?.message || 'Invalid input',
    };
  }
  return { success: true, data: result.data };
}
