import { streamText, isStepCount, convertToModelMessages } from 'ai';
import type { LanguageModel } from 'ai';
import { groqFallbackModels, geminiModel } from '@/lib/ai/model';
import { getSystemPrompt } from '@/lib/ai/prompts';
import { getAuthContext } from '@/lib/auth';
import { checkRateLimit } from '@/lib/rate-limit';
import { webSearchTool } from '@/lib/ai/tools/web-search';
import { knowledgeSearchTool } from '@/lib/ai/tools/knowledge-search';
import { calculatorTool } from '@/lib/ai/tools/calculator';
import { createUIMessageStream, createUIMessageStreamResponse } from 'ai';

export const maxDuration = 60;

// Tool definitions
const tools = {
  web_search: webSearchTool,
  knowledge_search: knowledgeSearchTool,
  calculator: calculatorTool,
};

/**
 * Return an error as a UIMessage stream.
 */
function streamError(message: string): Response {
  const stream = createUIMessageStream({
    execute: async ({ writer }) => {
      writer.write({ type: 'error', errorText: message });
    },
  });
  return createUIMessageStreamResponse({ stream });
}

/**
 * Try streaming with a model. Returns the response if successful,
 * or throws if the model fails immediately (before streaming starts).
 */
function tryModel(model: LanguageModel, system: string, messages: Awaited<ReturnType<typeof convertToModelMessages>>) {
  return streamText({
    model,
    system,
    messages,
    tools,
    stopWhen: isStepCount(3),
    maxOutputTokens: 4096,
    temperature: 0.7,
    timeout: 45000,
  });
}

export async function POST(req: Request) {
  try {
    // 1. Auth
    const authContext = await getAuthContext();

    // 2. Rate limit
    const rateLimitResult = await checkRateLimit(authContext);
    if (!rateLimitResult.allowed) {
      return streamError(rateLimitResult.message || "You've reached the rate limit. Please wait before trying again.");
    }

    // 3. Parse body
    const body = await req.json();
    const { messages } = body;

    if (!messages || !Array.isArray(messages) || messages.length === 0) {
      return streamError('Please enter a message.');
    }

    const lastMessage = messages[messages.length - 1];
    const lastContent = lastMessage?.content ||
      lastMessage?.parts?.find((p: { type: string; text?: string }) => p.type === 'text')?.text || '';
    if (lastContent.length > 4000) {
      return streamError('Message must be under 4000 characters.');
    }

    // 4. Convert messages
    const limitedMessages = messages.slice(-20);
    const contextMessages = await convertToModelMessages(limitedMessages);
    const system = getSystemPrompt('v2');

    // 5. Try Groq models in fallback order, then Gemini as last resort
    const allModels = [...groqFallbackModels, geminiModel];

    // Try each model — on stream error, fall back to next
    for (let i = 0; i < allModels.length; i++) {
      const model = allModels[i];
      const isLast = i === allModels.length - 1;

      try {
        const result = tryModel(model, system, contextMessages);

        return result.toUIMessageStreamResponse({
          onError: (error) => {
            const msg = error instanceof Error ? error.message : String(error);
            console.error(`[api/chat] Model ${i + 1}/${allModels.length} stream error:`, msg);

            if (msg.includes('429') || msg.includes('RESOURCE_EXHAUSTED') || msg.includes('rate')) {
              return 'The AI service is temporarily busy. Please try again in a moment.';
            }
            if (msg.includes('timeout') || msg.includes('AbortError') || msg.includes('DEADLINE_EXCEEDED')) {
              return 'The response took too long. Please try again.';
            }
            return 'Something went wrong. Please try again in a few seconds.';
          },
        });
      } catch (error) {
        // Model threw before streaming started (e.g., immediate 429)
        const msg = error instanceof Error ? error.message : String(error);
        console.warn(`[api/chat] Model ${i + 1}/${allModels.length} failed immediately:`, msg);

        if (isLast) {
          // All models exhausted
          if (msg.includes('429') || msg.includes('rate')) {
            return streamError('All AI services are temporarily busy. Please wait a minute and try again.');
          }
          return streamError('Something went wrong. Please try again in a few seconds.');
        }
        // Try next model
        continue;
      }
    }

    // Should never reach here, but just in case
    return streamError('Something went wrong. Please try again.');
  } catch (error: unknown) {
    console.error('[api/chat] Unhandled error:', error);
    return streamError('Something went wrong. Please try again.');
  }
}
