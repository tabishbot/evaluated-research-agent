import { streamText, isStepCount, convertToModelMessages, createUIMessageStream, createUIMessageStreamResponse, toUIMessageStream } from 'ai';
import type { LanguageModel } from 'ai';
import { groqFallbackModels, geminiModel } from '@/lib/ai/model';
import { getSystemPrompt } from '@/lib/ai/prompts';
import { getAuthContext } from '@/lib/auth';
import { checkRateLimit } from '@/lib/rate-limit';
import { webSearchTool } from '@/lib/ai/tools/web-search';
import { knowledgeSearchTool } from '@/lib/ai/tools/knowledge-search';
import { calculatorTool } from '@/lib/ai/tools/calculator';

export const maxDuration = 60;

const tools = {
  web_search: webSearchTool,
  knowledge_search: knowledgeSearchTool,
  calculator: calculatorTool,
};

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
    // 1. Auth
    const authContext = await getAuthContext();

    // 2. Rate limit
    const rateLimitResult = await checkRateLimit(authContext);
    if (!rateLimitResult.allowed) {
      return streamError(rateLimitResult.message || "You've reached the rate limit. Please wait.");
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

    // 5. Build the model list (all Groq keys + Gemini as last resort)
    const allModels: LanguageModel[] = [...groqFallbackModels, geminiModel];

    // 6. Stream response with fallback logic
    // Strategy: Try each model. Get the UIMessageStream, try to read the first chunk.
    // If the first chunk succeeds, pipe the rest to the client.
    // If it throws before any chunk, try the next model.
    const stream = createUIMessageStream({
      execute: async ({ writer }) => {
        let lastError: string = 'Something went wrong. Please try again.';

        for (let i = 0; i < allModels.length; i++) {
          const model = allModels[i];
          try {
            const result = streamText({
              model,
              system,
              messages: contextMessages,
              tools,
              stopWhen: isStepCount(3),
              maxOutputTokens: 2048,
              temperature: 0.7,
              timeout: 45000,
            });

            // Convert to UI stream
            const uiStream = toUIMessageStream({
              stream: result.stream,
              tools,
              onError: (error) => {
                // This fires if the stream errors mid-way
                const msg = error instanceof Error ? error.message : String(error);
                console.error(`[api/chat] Mid-stream error on model ${i + 1}:`, msg.slice(0, 150));
                if (msg.includes('429') || msg.includes('rate_limit')) {
                  return 'The AI service is temporarily busy. Please try again in a moment.';
                }
                return 'Something went wrong. Please try again.';
              },
            });

            const reader = uiStream.getReader();

            // Try reading the first chunk to verify the model works
            const first = await reader.read();
            if (first.done) {
              // Empty stream — try next
              continue;
            }

            // First chunk succeeded — commit to this model
            writer.write(first.value);

            // Pipe the rest
            while (true) {
              const { done, value } = await reader.read();
              if (done) break;
              writer.write(value);
            }

            return; // Success
          } catch (error) {
            const msg = error instanceof Error ? error.message : String(error);
            console.warn(`[api/chat] Model ${i + 1}/${allModels.length} failed:`, msg.slice(0, 200));

            if (msg.includes('429') || msg.includes('RESOURCE_EXHAUSTED') || msg.includes('rate_limit')) {
              lastError = 'The AI service is temporarily busy. Please try again in a moment.';
            } else if (msg.includes('timeout') || msg.includes('AbortError')) {
              lastError = 'The response took too long. Please try again.';
            } else {
              lastError = 'Something went wrong. Please try again in a few seconds.';
            }
            continue; // Try next model
          }
        }

        // All models failed
        writer.write({ type: 'error', errorText: lastError });
      },
      onError: () => {
        return 'Something went wrong. Please try again.';
      },
    });

    return createUIMessageStreamResponse({ stream });
  } catch (error: unknown) {
    console.error('[api/chat] Unhandled error:', error);
    return streamError('Something went wrong. Please try again.');
  }
}
