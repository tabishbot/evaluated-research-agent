import { streamText, isStepCount, convertToModelMessages } from 'ai';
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

    // Validate last message length (check both content and parts formats)
    const lastMessage = messages[messages.length - 1];
    const lastContent = lastMessage?.content || 
      lastMessage?.parts?.find((p: { type: string; text?: string }) => p.type === 'text')?.text || '';
    if (lastContent.length > 4000) {
      return errorResponse(
        'VALIDATION_ERROR',
        'Message must be under 4000 characters'
      );
    }

    // Limit context window to last 20 messages
    const limitedMessages = messages.slice(-20);
    
    // Convert UIMessages (parts format) to ModelMessages for streamText
    const contextMessages = await convertToModelMessages(limitedMessages);

    // 4. Determine which model to use
    // Try Gemini first, but if no fallback available, just use Gemini directly
    const selectedModel = chatModel;

    const result = streamText({
      model: selectedModel,
      system: getSystemPrompt('v2'),
      messages: contextMessages,
      tools,
      stopWhen: isStepCount(3),
      maxOutputTokens: 4096,
      temperature: 0.7,
      timeout: 55000,
      onError: async ({ error }) => {
        // Log error for debugging
        console.error('[api/chat] Stream error:', error);
      },
    });

    return result.toUIMessageStreamResponse({
      onError: (error) => {
        // Check if it's a rate limit error and we have a fallback
        const errorStr = error instanceof Error ? error.message : String(error);
        if (
          (errorStr.includes('429') || errorStr.includes('RESOURCE_EXHAUSTED')) &&
          fallbackModel
        ) {
          console.log('[api/chat] Gemini rate limited, client should retry');
        }
        // Return a user-friendly error message
        if (errorStr.includes('429') || errorStr.includes('RESOURCE_EXHAUSTED')) {
          return 'The AI service is temporarily busy. Please try again in a moment.';
        }
        if (errorStr.includes('timeout')) {
          return 'The request took too long. Please try again.';
        }
        return 'An error occurred. Please try again.';
      },
    });
  } catch (error: unknown) {
    console.error('[api/chat] Error:', error);
    return errorResponse('INTERNAL_ERROR');
  }
}
