import { streamText, isStepCount, convertToModelMessages, createUIMessageStream, createUIMessageStreamResponse } from 'ai';
import { chatModel } from '@/lib/ai/model';
import { getSystemPrompt } from '@/lib/ai/prompts';
import { getAuthContext } from '@/lib/auth';
import { checkRateLimit } from '@/lib/rate-limit';
import { webSearchTool } from '@/lib/ai/tools/web-search';
import { knowledgeSearchTool } from '@/lib/ai/tools/knowledge-search';
import { calculatorTool } from '@/lib/ai/tools/calculator';

export const maxDuration = 60;

// Tool definitions
const tools = {
  web_search: webSearchTool,
  knowledge_search: knowledgeSearchTool,
  calculator: calculatorTool,
};

/**
 * Return an error as a UIMessage stream so the client displays it correctly.
 */
function streamError(message: string): Response {
  const stream = createUIMessageStream({
    execute: async ({ writer }) => {
      writer.write({ type: 'error', errorText: message });
    },
  });
  return createUIMessageStreamResponse({ stream });
}

export async function POST(req: Request) {
  try {
    // 1. Auth context
    const authContext = await getAuthContext();

    // 2. Rate limit
    const rateLimitResult = await checkRateLimit(authContext);
    if (!rateLimitResult.allowed) {
      const msg = rateLimitResult.message || "You've reached the rate limit. Please wait before sending another message.";
      return streamError(msg);
    }

    // 3. Parse body
    const body = await req.json();
    const { messages } = body;

    if (!messages || !Array.isArray(messages) || messages.length === 0) {
      return streamError('Please enter a message.');
    }

    // Validate length
    const lastMessage = messages[messages.length - 1];
    const lastContent = lastMessage?.content ||
      lastMessage?.parts?.find((p: { type: string; text?: string }) => p.type === 'text')?.text || '';
    if (lastContent.length > 4000) {
      return streamError('Message must be under 4000 characters.');
    }

    // 4. Convert messages and call model
    const limitedMessages = messages.slice(-20);
    const contextMessages = await convertToModelMessages(limitedMessages);

    const result = streamText({
      model: chatModel,
      system: getSystemPrompt('v2'),
      messages: contextMessages,
      tools,
      stopWhen: isStepCount(3),
      maxOutputTokens: 4096,
      temperature: 0.7,
      timeout: 55000,
      onError: async ({ error }) => {
        console.error('[api/chat] Stream error:', error);
      },
    });

    return result.toUIMessageStreamResponse({
      onError: (error) => {
        const msg = error instanceof Error ? error.message : String(error);
        console.error('[api/chat] Response stream error:', msg);
        if (msg.includes('429') || msg.includes('RESOURCE_EXHAUSTED') || msg.includes('rate')) {
          return 'The AI service is temporarily busy due to high demand. Please wait 30 seconds and try again.';
        }
        if (msg.includes('timeout') || msg.includes('AbortError') || msg.includes('DEADLINE_EXCEEDED')) {
          return 'The response took too long. This can happen with complex questions. Please try again.';
        }
        if (msg.includes('503') || msg.includes('unavailable')) {
          return 'The AI service is temporarily unavailable. Please try again in a moment.';
        }
        return 'Something went wrong. Please try again in a few seconds.';
      },
    });
  } catch (error: unknown) {
    console.error('[api/chat] Unhandled error:', error);
    return streamError('Something went wrong. Please try again.');
  }
}
