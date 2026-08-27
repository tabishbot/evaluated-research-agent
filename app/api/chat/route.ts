import { streamText, isStepCount, convertToModelMessages, createUIMessageStream, createUIMessageStreamResponse, toUIMessageStream } from 'ai';
import type { LanguageModel } from 'ai';
import { groqFallbackModels, geminiModel } from '@/lib/ai/model';
import { getSystemPrompt } from '@/lib/ai/prompts';
import { getAuthContext } from '@/lib/auth';
import { checkRateLimit } from '@/lib/rate-limit';
import { webSearchTool } from '@/lib/ai/tools/web-search';
import { knowledgeSearchTool } from '@/lib/ai/tools/knowledge-search';
import { calculatorTool } from '@/lib/ai/tools/calculator';
import { createConversation, getConversation, updateConversation, generateTitle } from '@/lib/db/conversations';
import { saveMessage, loadRecentMessages } from '@/lib/db/messages';
import { getFormattedMemories } from '@/lib/db/memories';
import { detectMemoryCommands, processMemoryActions } from '@/lib/ai/memory';
import { summarizeIfNeeded, CONTEXT_WINDOW } from '@/lib/ai/summarize';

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
    const { messages, conversationId: incomingConversationId } = body;

    if (!messages || !Array.isArray(messages) || messages.length === 0) {
      return streamError('Please enter a message.');
    }

    const lastMessage = messages[messages.length - 1];
    const lastContent = lastMessage?.content ||
      lastMessage?.parts?.find((p: { type: string; text?: string }) => p.type === 'text')?.text || '';
    if (lastContent.length > 4000) {
      return streamError('Message must be under 4000 characters.');
    }

    // 4. Conversation management — get or create
    let conversationId = incomingConversationId || null;

    if (conversationId) {
      // Verify ownership
      const existing = await getConversation({
        id: conversationId,
        userId: authContext.userId,
        guestSessionId: authContext.guestSessionId,
      });
      if (!existing) {
        conversationId = null; // Invalid — will create new
      }
    }

    if (!conversationId) {
      // Create a new conversation
      const conversation = await createConversation({
        userId: authContext.userId,
        guestSessionId: authContext.guestSessionId,
        title: generateTitle(lastContent),
      });
      conversationId = conversation?.id || null;
    }

    // 5. Save user message to DB (async, don't block response)
    let userMessageId: string | null = null;
    if (conversationId) {
      const savedMsg = await saveMessage({
        conversationId,
        role: 'user',
        content: lastContent,
      });
      userMessageId = savedMsg?.id || null;
    }

    // 6. Memory detection (authenticated users only)
    let memoryResults: string[] = [];
    if (authContext.userId && lastContent) {
      const memoryActions = detectMemoryCommands(lastContent);
      if (memoryActions.length > 0) {
        memoryResults = await processMemoryActions({
          userId: authContext.userId,
          actions: memoryActions,
          sourceMessageId: userMessageId,
        });
      }
    }

    // 7. Build context — load stored messages OR use client messages
    let contextMessages;
    if (conversationId) {
      // Load persisted messages for context (last CONTEXT_WINDOW messages)
      const storedMessages = await loadRecentMessages({
        conversationId,
        limit: CONTEXT_WINDOW,
      });

      if (storedMessages.length > 1) {
        // Use stored messages — they're the source of truth
        const formatted = storedMessages.map((m) => ({
          role: m.role as 'user' | 'assistant' | 'system',
          content: m.content,
        }));
        contextMessages = formatted;
      } else {
        // Fallback: use client-provided messages (first message in new conversation)
        const limitedMessages = messages.slice(-CONTEXT_WINDOW);
        contextMessages = await convertToModelMessages(limitedMessages);
      }
    } else {
      // No conversation — just use client messages
      const limitedMessages = messages.slice(-CONTEXT_WINDOW);
      contextMessages = await convertToModelMessages(limitedMessages);
    }

    // 8. Get memory context for prompt injection (authenticated users only)
    let memories = '';
    if (authContext.userId) {
      memories = await getFormattedMemories(authContext.userId);
    }

    // 9. Get conversation summary (if exists)
    let summary = '';
    if (conversationId) {
      const convo = await getConversation({
        id: conversationId,
        userId: authContext.userId,
        guestSessionId: authContext.guestSessionId,
      });
      summary = convo?.summary || '';
    }

    // 10. Build system prompt with memories and summary
    const system = getSystemPrompt('v2', {
      memories: memories || undefined,
      summary: summary || undefined,
    });

    // Add memory action context if any were processed
    let systemWithMemory = system;
    if (memoryResults.length > 0) {
      systemWithMemory += `\n\n## Memory Actions Just Performed\nThe following memory actions were just processed based on the user's last message. Acknowledge them briefly:\n${memoryResults.map((r) => `- ${r}`).join('\n')}`;
    }

    // 11. Build the model list (all Groq keys + Gemini as last resort)
    const allModels: LanguageModel[] = [...groqFallbackModels, geminiModel];

    // 12. Stream response with fallback logic
    const stream = createUIMessageStream({
      execute: async ({ writer }) => {
        let lastError: string = 'Something went wrong. Please try again.';
        let fullResponseText = '';

        for (let i = 0; i < allModels.length; i++) {
          const model = allModels[i];
          try {
            const result = streamText({
              model,
              system: systemWithMemory,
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
              continue;
            }

            // First chunk succeeded — commit to this model
            writer.write(first.value);

            // Collect text for persistence
            if (first.value && typeof first.value === 'string') {
              fullResponseText += first.value;
            }

            // Pipe the rest
            while (true) {
              const { done, value } = await reader.read();
              if (done) break;
              writer.write(value);
              if (value && typeof value === 'string') {
                fullResponseText += value;
              }
            }

            // 13. Post-stream: persist assistant response (fire and forget)
            if (conversationId) {
              persistAssistantMessage(conversationId, result, fullResponseText);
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
            continue;
          }
        }

        // All models failed
        writer.write({ type: 'error', errorText: lastError });
      },
      onError: () => {
        return 'Something went wrong. Please try again.';
      },
    });

    // Return the stream with the conversationId header so the client can track it
    const response = createUIMessageStreamResponse({ stream });
    if (conversationId) {
      response.headers.set('X-Conversation-Id', conversationId);
    }
    return response;
  } catch (error: unknown) {
    console.error('[api/chat] Unhandled error:', error);
    return streamError('Something went wrong. Please try again.');
  }
}

/**
 * Persist assistant response to the database after stream completes.
 * Also triggers summarization if needed. Runs async (fire-and-forget).
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
async function persistAssistantMessage(conversationId: string, result: any, _streamText: string) {
  try {
    // Get the full text from the result
    const text = await result.text;
    const content = text || _streamText;

    if (content && content.trim()) {
      await saveMessage({
        conversationId,
        role: 'assistant',
        content: content.trim(),
      });

      // Update conversation timestamp
      await updateConversation(conversationId, {});

      // Check if summarization is needed (fire and forget)
      summarizeIfNeeded(conversationId).catch((err) => {
        console.error('[api/chat] Summarization error:', err);
      });
    }
  } catch (err) {
    console.error('[api/chat] Failed to persist assistant message:', err);
  }
}
