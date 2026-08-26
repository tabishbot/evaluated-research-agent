import { streamText } from 'ai';
import { chatModel } from '@/lib/ai/model';
import { getSystemPrompt } from '@/lib/ai/prompts';
import { getAuthContext } from '@/lib/auth';
import { checkRateLimit } from '@/lib/rate-limit';
import { errorResponse } from '@/lib/errors';

export const maxDuration = 30; // Allow up to 30s for streaming responses

export async function POST(req: Request) {
  try {
    // 1. Get auth context
    const authContext = await getAuthContext();

    // 2. Check rate limit
    const rateLimitResult = await checkRateLimit(authContext);
    if (!rateLimitResult.allowed) {
      return errorResponse('RATE_LIMITED', rateLimitResult.message);
    }

    // 3. Parse and validate request body
    const body = await req.json();
    const { messages } = body;

    if (!messages || !Array.isArray(messages) || messages.length === 0) {
      return errorResponse('VALIDATION_ERROR', 'Messages array is required');
    }

    // Validate last message length
    const lastMessage = messages[messages.length - 1];
    if (lastMessage?.content && lastMessage.content.length > 4000) {
      return errorResponse(
        'VALIDATION_ERROR',
        'Message must be under 4000 characters'
      );
    }

    // Limit context window to last 20 messages
    const contextMessages = messages.slice(-20);

    // 4. Stream response from Gemini
    const result = streamText({
      model: chatModel,
      system: getSystemPrompt(),
      messages: contextMessages,
      maxTokens: 2048,
      temperature: 0.7,
      abortSignal: AbortSignal.timeout(25000), // 25s timeout
      onError: (error) => {
        console.error('[api/chat] Stream error:', JSON.stringify(error, null, 2));
      },
    });

    // 5. Return streaming response
    return result.toDataStreamResponse();
  } catch (error: unknown) {
    console.error('[api/chat] Error:', error);

    // Handle specific Gemini errors
    if (error instanceof Error) {
      if (error.message?.includes('429') || error.message?.includes('RESOURCE_EXHAUSTED')) {
        return errorResponse(
          'RATE_LIMITED',
          'The AI service is temporarily busy. Please try again in a moment.'
        );
      }
      if (error.message?.includes('timeout') || error.name === 'AbortError') {
        return errorResponse(
          'SERVICE_UNAVAILABLE',
          'The request took too long. Please try again.'
        );
      }
    }

    return errorResponse('INTERNAL_ERROR');
  }
}
