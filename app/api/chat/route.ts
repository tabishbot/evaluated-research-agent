import { streamText } from 'ai';
import { chatModel, fallbackModel } from '@/lib/ai/model';
import { getSystemPrompt } from '@/lib/ai/prompts';
import { getAuthContext } from '@/lib/auth';
import { checkRateLimit } from '@/lib/rate-limit';
import { errorResponse } from '@/lib/errors';
import { webSearchTool } from '@/lib/ai/tools/web-search';
import { knowledgeSearchTool } from '@/lib/ai/tools/knowledge-search';
import { calculatorTool } from '@/lib/ai/tools/calculator';

export const maxDuration = 60; // Allow up to 60s for streaming responses

// Tool definitions for streamText
const tools = {
  web_search: webSearchTool,
  knowledge_search: knowledgeSearchTool,
  calculator: calculatorTool,
};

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

    // 4. Try primary model (Gemini), fall back to Groq if it fails
    try {
      const result = streamText({
        model: chatModel,
        system: getSystemPrompt('v2'),
        messages: contextMessages,
        tools,
        maxSteps: 3, // Allow up to 3 tool calls per request
        maxTokens: 4096,
        temperature: 0.7,
        abortSignal: AbortSignal.timeout(55000),
      });

      return result.toDataStreamResponse();
    } catch (primaryError: unknown) {
      console.error('[api/chat] Primary model (Gemini) failed:', primaryError);

      // Try Groq fallback if available (without tools — Groq may not support all)
      if (fallbackModel) {
        console.log('[api/chat] Trying fallback model (Groq)...');
        try {
          const result = streamText({
            model: fallbackModel,
            system: getSystemPrompt('v2'),
            messages: contextMessages,
            tools,
            maxSteps: 3,
            maxTokens: 4096,
            temperature: 0.7,
            abortSignal: AbortSignal.timeout(55000),
          });

          return result.toDataStreamResponse();
        } catch (fallbackError: unknown) {
          console.error('[api/chat] Fallback also failed:', fallbackError);
          throw fallbackError;
        }
      }

      throw primaryError;
    }
  } catch (error: unknown) {
    console.error('[api/chat] Error:', error);

    // Handle specific errors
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
