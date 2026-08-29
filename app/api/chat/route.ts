import { streamText, isStepCount, convertToModelMessages, createUIMessageStream, createUIMessageStreamResponse, toUIMessageStream } from 'ai';
import type { LanguageModel } from 'ai';
import { getGroqFallbackModels, getGeminiFallbackModels } from '@/lib/ai/model';
import { getSystemPrompt } from '@/lib/ai/prompts';
import { getAuthContext } from '@/lib/auth';
import { requireCsrf } from '@/lib/csrf';
import { checkRateLimit } from '@/lib/rate-limit';
import { webSearchTool } from '@/lib/ai/tools/web-search';
import { knowledgeSearchTool } from '@/lib/ai/tools/knowledge-search';
import { calculatorTool } from '@/lib/ai/tools/calculator';
import { createConversation, getConversation, updateConversation, generateTitle } from '@/lib/db/conversations';
import { saveMessage, loadRecentMessages } from '@/lib/db/messages';
import { getFormattedMemories } from '@/lib/db/memories';
import { detectMemoryCommands, processMemoryActions } from '@/lib/ai/memory';
import { summarizeIfNeeded, CONTEXT_WINDOW } from '@/lib/ai/summarize';
import { retrieveRelevantEpisodes, storeEpisode, extractImplicitMemories } from '@/lib/ai/episodic-memory';
import { getHealthyKeyIndices, markKeyFailed, markKeyHealthy } from '@/lib/circuit-breaker';
import { getCachedResponse, setCachedResponse, getSemanticCachedResponse, setSemanticCachedResponse } from '@/lib/cache';
import { generateEmbedding } from '@/lib/ai/tools/knowledge-search';
import { Trace } from '@/lib/tracing';
import { processInput } from '@/lib/sanitize';
import { detectReminder, createReminder, formatAndDismissReminders } from '@/lib/ai/prospective-memory';

export const maxDuration = 60;

// Timing budget to avoid Vercel's 60s FUNCTION_INVOCATION_TIMEOUT.
// Each model attempt is capped well under half the function limit so that at
// least one fallback attempt can complete. We also track total elapsed time and
// stop starting new attempts once too little budget remains, returning a clean
// message instead of letting the platform hard-kill the request with a 504.
const PER_ATTEMPT_TIMEOUT_MS = 20_000; // #1: was 45s — now leaves room for a fallback
const OVERALL_BUDGET_MS = 52_000; // #2: bail before the hard 60s ceiling (leaves headroom for cleanup)
const MIN_TIME_FOR_ATTEMPT_MS = 12_000; // don't start a new attempt without at least this much budget left

// Single generic, non-technical message shown to users for any failure. It must
// not reveal provider names, rate limits, timeouts, or any internal detail.
const GENERIC_ERROR_MESSAGE =
  'Sorry, I could not generate a response right now. Please try again in a moment.';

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

/**
 * Harden client-supplied transcripts against transcript/JSON injection.
 *
 * The chat request body carries a `messages` array. For guests (and the rare
 * authenticated fallback) this array is used to build the model context, so it
 * is fully attacker-controllable. A client must NEVER be able to smuggle a fake
 * `system`/`developer`/`tool` turn into the transcript and have the model treat
 * it as a trusted instruction. This keeps only `user` and `assistant` roles —
 * anything else (system, tool, or unknown) is dropped before the array reaches
 * the model. (A forged `assistant` turn only fools the sender's own session, so
 * it's allowed for multi-turn context; a forged `system` turn is not.)
 */
function sanitizeClientMessages<T>(messages: T[]): T[] {
  if (!Array.isArray(messages)) return [];
  return messages.filter((m) => {
    const role = (m as { role?: unknown })?.role;
    return role === 'user' || role === 'assistant';
  });
}

export async function POST(req: Request) {
  const trace = new Trace();

  // CSRF validation
  const csrfError = await requireCsrf(req);
  if (csrfError) return streamError('Session expired. Please refresh the page and try again.');

  try {
    // 1. Auth
    const authStep = trace.startStep('auth', 'get_auth_context');
    const authContext = await getAuthContext();
    trace.endStep(authStep, { userId: authContext.userId || 'guest', isAuthenticated: authContext.isAuthenticated });

    // 2. Rate limit
    const rlStep = trace.startStep('rate_limit', 'check');
    const rateLimitResult = await checkRateLimit(authContext);
    trace.endStep(rlStep, { allowed: rateLimitResult.allowed });
    if (!rateLimitResult.allowed) {
      trace.setError('rate_limited');
      trace.save().catch(() => {});
      return streamError(rateLimitResult.message || "You've reached the rate limit. Please wait.");
    }

    // 3. Parse body
    const body = await req.json();
    const { messages, conversationId: incomingConversationId } = body;

    if (!messages || !Array.isArray(messages) || messages.length === 0) {
      return streamError('Please enter a message.');
    }

    const lastMessage = messages[messages.length - 1];
    const rawContent = lastMessage?.content ||
      lastMessage?.parts?.find((p: { type: string; text?: string }) => p.type === 'text')?.text || '';
    if (rawContent.length > 4000) {
      return streamError('Message must be under 4000 characters.');
    }

    // 3.1 Sanitize input and detect prompt injection
    const { sanitized: lastContent, injection } = processInput(rawContent);

    if (injection.isInjection) {
      const injStep = trace.startStep('security', 'injection_detected');
      trace.endStep(injStep, { score: injection.score, patterns: injection.matchedPatterns });
      trace.setError('injection_blocked');
      trace.save().catch(() => {});
      return streamError("I can't process that request. Please rephrase your question about AI or technology.");
    }

    // 3.5 Check response cache — serve instantly for exact repeated queries
    // Only for first message (no existing conversation) to avoid stale multi-turn responses
    // Only for authenticated users (guests don't persist)
    let queryEmbedding: number[] | null = null;
    if (authContext.isAuthenticated && !incomingConversationId && messages.length === 1 && lastContent) {
      const cacheStep = trace.startStep('cache_check', 'response_cache');

      // Try exact match first (cheapest)
      const cachedResponse = await getCachedResponse(lastContent);
      if (cachedResponse) {
        trace.endStep(cacheStep, { hit: true, type: 'exact' });
        trace.setCacheHit(true);

        // Create conversation + save messages so it appears in sidebar
        const conversation = await createConversation({
          userId: authContext.userId,
          guestSessionId: null,
          title: generateTitle(lastContent),
        });
        const cacheConvId = conversation?.id || null;
        if (cacheConvId) {
          await saveMessage({ conversationId: cacheConvId, role: 'user', content: lastContent });
          await saveMessage({ conversationId: cacheConvId, role: 'assistant', content: cachedResponse });
        }

        trace.save().catch(() => {});
        const stream = createUIMessageStream({
          execute: async ({ writer }) => {
            writer.write({ type: 'text-start', id: 'cached-0' });
            writer.write({ type: 'text-delta', delta: cachedResponse, id: 'cached-0' });
            writer.write({ type: 'text-end', id: 'cached-0' });
          },
        });
        const response = createUIMessageStreamResponse({ stream });
        if (cacheConvId) response.headers.set('X-Conversation-Id', cacheConvId);
        return response;
      }

      // Try semantic cache (needs embedding)
      try {
        queryEmbedding = await generateEmbedding(lastContent);
        const semanticHit = await getSemanticCachedResponse(queryEmbedding);
        if (semanticHit) {
          trace.endStep(cacheStep, { hit: true, type: 'semantic', similarity: semanticHit.similarity });
          trace.setCacheHit(true);

          // Create conversation + save messages so it appears in sidebar
          const conversation = await createConversation({
            userId: authContext.userId,
            guestSessionId: null,
            title: generateTitle(lastContent),
          });
          const cacheConvId = conversation?.id || null;
          if (cacheConvId) {
            await saveMessage({ conversationId: cacheConvId, role: 'user', content: lastContent });
            await saveMessage({ conversationId: cacheConvId, role: 'assistant', content: semanticHit.response });
          }

          trace.save().catch(() => {});
          const stream = createUIMessageStream({
            execute: async ({ writer }) => {
              writer.write({ type: 'text-start', id: 'cached-0' });
              writer.write({ type: 'text-delta', delta: semanticHit.response, id: 'cached-0' });
              writer.write({ type: 'text-end', id: 'cached-0' });
            },
          });
          const response = createUIMessageStreamResponse({ stream });
          if (cacheConvId) response.headers.set('X-Conversation-Id', cacheConvId);
          return response;
        }
      } catch {
        // Embedding failed — continue without semantic cache
      }

      trace.endStep(cacheStep, { hit: false });
    }

    // 4. Conversation management — get or create (authenticated users only)
    // Guests don't get persistent conversations — their messages stay in-memory only
    let conversationId: string | null = null;
    // Summary preloaded from the ownership check below, so we don't re-fetch the
    // same conversation again just to read its summary.
    let preloadedSummary: string | null = null;
    let summaryPreloaded = false;

    if (authContext.isAuthenticated) {
      conversationId = incomingConversationId || null;

      if (conversationId) {
        // Verify ownership (also gives us the summary in the same round-trip)
        const existing = await getConversation({
          id: conversationId,
          userId: authContext.userId,
          guestSessionId: null,
        });
        if (!existing) {
          conversationId = null; // Invalid — will create new
        } else {
          preloadedSummary = existing.summary || '';
          summaryPreloaded = true;
        }
      }

      if (!conversationId) {
        // Create a new conversation (authenticated user only)
        const conversation = await createConversation({
          userId: authContext.userId,
          guestSessionId: null,
          title: generateTitle(lastContent),
        });
        conversationId = conversation?.id || null;
      }
    }

    trace.setConversationId(conversationId);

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

    trace.setMessageId(userMessageId);

    // 6. Memory detection (authenticated users only)
    let memoryResults: string[] = [];
    if (authContext.userId && lastContent) {
      const memStep = trace.startStep('memory_detection', 'detect_commands');
      const memoryActions = detectMemoryCommands(lastContent);
      if (memoryActions.length > 0) {
        memoryResults = await processMemoryActions({
          userId: authContext.userId,
          actions: memoryActions,
          sourceMessageId: userMessageId,
        });
      }
      trace.endStep(memStep, { actionsFound: memoryActions.length, results: memoryResults.length });
    }

    // 6.5 Reminder detection (authenticated users only)
    let reminderAck = '';
    if (authContext.userId && lastContent) {
      const reminder = detectReminder(lastContent);
      if (reminder) {
        const saved = await createReminder({
          userId: authContext.userId,
          content: reminder.content,
          dueAt: reminder.dueAt,
          sourceMessageId: userMessageId,
        });
        if (saved) {
          const dueStr = reminder.dueAt.toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' });
          reminderAck = `Reminder set: "${reminder.content}" — due ${dueStr}`;
        }
      }
    }

    // 7. Build context — load stored messages OR use client messages
    const ctxStep = trace.startStep('context_build', 'load_context');
    let contextMessages;
    if (conversationId && authContext.isAuthenticated) {
      // Load persisted messages for context (last CONTEXT_WINDOW messages)
      const storedMessages = await loadRecentMessages({
        conversationId,
        limit: CONTEXT_WINDOW,
      });

      if (storedMessages.length >= 1) {
        // Use stored messages — they're the source of truth
        const formatted = storedMessages.map((m) => ({
          role: m.role as 'user' | 'assistant' | 'system',
          content: m.content,
        }));
        contextMessages = formatted;
      } else {
        // Fallback: use client-provided messages (shouldn't happen normally)
        const limitedMessages = sanitizeClientMessages(messages).slice(-CONTEXT_WINDOW);
        contextMessages = await convertToModelMessages(limitedMessages);
      }
    } else {
      // Guest or no conversation — just use client messages (in-memory only).
      // These are fully client-controlled, so strip any non-user/assistant roles
      // first — a client must never be able to inject a fake `system` (or tool)
      // turn into the transcript. See sanitizeClientMessages.
      const limitedMessages = sanitizeClientMessages(messages).slice(-CONTEXT_WINDOW);
      contextMessages = await convertToModelMessages(limitedMessages);
    }

    // 8-9. Fetch the three independent context reads IN PARALLEL rather than
    // sequentially: user memories, relevant episodic memories, and the
    // conversation summary. Each was previously an awaited round-trip in series;
    // running them together removes that stacked latency before the model call.
    let memories = '';
    let episodes = '';
    let summary = '';

    const [memoriesResult, episodesResult, summaryResult] = await Promise.allSettled([
      // 8. Memory context for prompt injection (authenticated users only)
      authContext.userId
        ? getFormattedMemories(authContext.userId)
        : Promise.resolve(''),
      // 8.5. Relevant episodic memories (past conversation context)
      authContext.userId && lastContent
        ? retrieveRelevantEpisodes({
            userId: authContext.userId,
            query: lastContent,
            limit: 3,
            threshold: 0.7,
          })
        : Promise.resolve(''),
      // 9. Conversation summary — reuse the row already fetched during the
      // ownership check (section 4) instead of a second round-trip. Only fetch
      // here if it wasn't preloaded (shouldn't normally happen).
      summaryPreloaded
        ? Promise.resolve({ summary: preloadedSummary })
        : conversationId && authContext.isAuthenticated
        ? getConversation({
            id: conversationId,
            userId: authContext.userId,
            guestSessionId: null,
          })
        : Promise.resolve(null),
    ]);

    if (memoriesResult.status === 'fulfilled') memories = memoriesResult.value || '';
    if (episodesResult.status === 'fulfilled') episodes = episodesResult.value || '';
    if (summaryResult.status === 'fulfilled' && summaryResult.value) {
      summary = (summaryResult.value as { summary?: string | null }).summary || '';
    }

    trace.endStep(ctxStep, {
      messageCount: Array.isArray(contextMessages) ? contextMessages.length : 0,
      hasMemories: !!memories,
      hasEpisodes: !!episodes,
      hasSummary: !!summary,
    });

    // 10. Build system prompt with memories and summary
    const system = getSystemPrompt('v2', {
      memories: memories || undefined,
      summary: summary || undefined,
      episodes: episodes || undefined,
    });

    // Add memory action context if any were processed
    let systemWithMemory = system;
    if (memoryResults.length > 0) {
      systemWithMemory += `\n\n## Memory Actions Just Performed\nThe following memory actions were just processed based on the user's last message. Acknowledge them briefly:\n${memoryResults.map((r) => `- ${r}`).join('\n')}`;
    }

    // Add reminder acknowledgment if one was just set
    if (reminderAck) {
      systemWithMemory += `\n\n## Reminder Just Set\n${reminderAck}\nAcknowledge the reminder briefly in your response.`;
    }

    // Check for due reminders and inject them (first message in conversation only)
    if (authContext.userId && !incomingConversationId) {
      try {
        const dueReminders = await formatAndDismissReminders(authContext.userId);
        if (dueReminders) {
          systemWithMemory += `\n\n## Due Reminders\nThe following reminders are now due. Notify the user about them at the start of your response:\n${dueReminders}`;
        }
      } catch {
        // Reminder check failed — continue without it
      }
    }

    // 11. Build the model list (all Groq keys + Gemini as last resort)
    const groqModels = getGroqFallbackModels();
    const geminiModels = getGeminiFallbackModels();

    // Get healthy key indices (circuit breaker skips exhausted keys)
    const healthyIndices = await getHealthyKeyIndices(groqModels.length);
    // Build model list: healthy Groq keys first, then every Gemini key as
    // last-resort fallback. Gemini keys use negative keyIndex (-1, -2, ...) so
    // the Groq-only circuit breaker (keyIndex >= 0) skips them.
    const modelsToTry: { model: LanguageModel; keyIndex: number }[] = [
      ...healthyIndices.map((i) => ({ model: groqModels[i], keyIndex: i })),
      ...geminiModels.map((model, i) => ({ model, keyIndex: -(i + 1) })),
    ];

    // 12. Stream response with fallback logic
    // Capture conversationId in a const for use inside execute
    const convId = conversationId;

    const stream = createUIMessageStream({
      execute: async ({ writer }) => {
        // Internal reason for logs/trace only — NEVER sent to the user.
        let lastErrorReason = 'no_attempt_succeeded';
        const attemptsStart = Date.now();

        for (let idx = 0; idx < modelsToTry.length; idx++) {
          // #2: overall time-budget guard. If we don't have enough of the
          // function budget left to safely run another attempt, stop now and
          // return a clean message rather than risking a platform 504.
          const elapsed = Date.now() - attemptsStart;
          if (elapsed > OVERALL_BUDGET_MS || (OVERALL_BUDGET_MS - elapsed) < MIN_TIME_FOR_ATTEMPT_MS) {
            lastErrorReason = `budget_exhausted_after_${elapsed}ms`;
            console.warn(`[api/chat] Stopping attempts — time budget low (elapsed ${elapsed}ms).`);
            break;
          }

          const { model, keyIndex } = modelsToTry[idx];
          const modelName = keyIndex >= 0 ? `groq_key_${keyIndex + 1}` : `gemini_key_${-keyIndex}`;
          const modelStep = trace.startStep('model_attempt', modelName);

          // Cap this attempt to whichever is smaller: the per-attempt timeout or
          // the remaining overall budget.
          const remainingBudget = OVERALL_BUDGET_MS - (Date.now() - attemptsStart);
          const attemptTimeout = Math.max(
            MIN_TIME_FOR_ATTEMPT_MS,
            Math.min(PER_ATTEMPT_TIMEOUT_MS, remainingBudget)
          );

          try {
            const result = streamText({
              model,
              system: systemWithMemory,
              messages: contextMessages,
              tools,
              stopWhen: isStepCount(3),
              // Lowered from 2048: Groq reserves max output tokens against the
              // per-minute TPM cap, so a smaller cap lets more requests fit under
              // the 8K TPM limit. 1024 (~750 words) is ample for this app.
              maxOutputTokens: 1024,
              temperature: 0.7,
              timeout: attemptTimeout, // #1: bounded so a fallback fits in 60s
              maxRetries: 0, // Don't retry same key — our fallback logic handles rotation
            });

            // Buffer all chunks before sending to client.
            // This allows us to retry on the next key if a mid-stream 429 occurs
            // (e.g., when a tool call triggers a second LLM request that exceeds TPM).
            let midStreamError: string | null = null;
            const uiStream = toUIMessageStream({
              stream: result.stream,
              tools,
              onError: (error) => {
                const msg = error instanceof Error ? error.message : String(error);
                midStreamError = msg;
                console.warn(`[api/chat] onError on key ${keyIndex + 1}:`, msg.slice(0, 150));
                // Return a recognizable error message that we can detect in the buffer
                return `__KEY_FAILED__:${msg.slice(0, 100)}`;
              },
            });

            const reader = uiStream.getReader();
            const bufferedChunks: Parameters<typeof writer.write>[0][] = [];
            let streamError: string | null = null;

            try {
              while (true) {
                const { done, value } = await reader.read();
                if (done) break;
                // Check if this chunk is an error event
                if (value && typeof value === 'object' && 'type' in value && value.type === 'error') {
                  const errorText = (value as { errorText?: string }).errorText || '';
                  if (errorText.startsWith('__KEY_FAILED__:') || midStreamError) {
                    streamError = midStreamError || errorText;
                    break;
                  }
                  // Other errors (not from our onError) — still an error
                  streamError = errorText || 'Unknown stream error';
                  break;
                }
                bufferedChunks.push(value);
              }
            } catch (streamErr) {
              const msg = streamErr instanceof Error ? streamErr.message : String(streamErr);
              console.error(`[api/chat] Stream catch on key ${keyIndex + 1}:`, msg.slice(0, 150));
              streamError = msg;
            }

            // Also check if onError was called even if stream completed normally
            if (!streamError && midStreamError) {
              streamError = midStreamError;
            }

            // If stream errored (429 mid-stream), mark key failed and try next
            if (streamError) {
              if (keyIndex >= 0 && (streamError.toLowerCase().includes('429') || streamError.toLowerCase().includes('rate limit'))) {
                markKeyFailed(keyIndex);
              }
              trace.endStep(modelStep, { success: false, reason: streamError.slice(0, 200) });
              // Keep the detailed reason for logs/trace only; the user sees a
              // single generic message regardless of the underlying cause.
              lastErrorReason = streamError.slice(0, 200);
              continue; // Try next key
            }

            // If we got no chunks, try next key
            if (bufferedChunks.length === 0) {
              trace.endStep(modelStep, { success: false, reason: 'empty_stream' });
              lastErrorReason = 'empty_stream';
              continue;
            }

            // Success — flush all buffered chunks to the client
            for (const chunk of bufferedChunks) {
              writer.write(chunk);
            }

            // Mark key as healthy (it worked!)
            if (keyIndex >= 0) markKeyHealthy(keyIndex);

            // Record successful model attempt
            trace.setModel(modelName);
            trace.endStep(modelStep, { success: true });

            // The response is already flushed to the client above. Do all the
            // post-response work (persist assistant message, update conversation,
            // caching, summarization, trace) WITHOUT blocking the stream from
            // closing — a slow DB write (observed up to ~23s) must not hold the
            // request open and eat into the function budget.
            if (convId) {
              const persistStep = trace.startStep('persistence', 'save_response');
              void (async () => {
                try {
                  const content = await result.text;
                  if (content && content.trim()) {
                    await saveMessage({
                      conversationId: convId,
                      role: 'assistant',
                      content: content.trim(),
                    });
                    // Update conversation timestamp so it moves to top of sidebar
                    await updateConversation(convId, {});
                    // Cache response for exact query match — only for first message in conversation
                    // (don't cache multi-turn responses that depend on prior context)
                    if (!incomingConversationId && lastContent && content.trim()) {
                      setCachedResponse(lastContent, content.trim());
                      // Also store in semantic cache if we have the embedding
                      if (queryEmbedding) {
                        setSemanticCachedResponse(lastContent, queryEmbedding, content.trim());
                      }
                    }
                    // Summarize if needed + store episode + extract implicit memories
                    summarizeIfNeeded(convId).then((newSummary) => {
                      if (newSummary && authContext.userId) {
                        storeEpisode({
                          userId: authContext.userId,
                          conversationId: convId,
                          summary: newSummary,
                        }).catch(() => {});
                        extractImplicitMemories({
                          userId: authContext.userId,
                          conversationId: convId,
                        }).catch(() => {});
                      }
                    }).catch((err) => {
                      console.error('[api/chat] Summarization error:', err);
                    });

                    // Record token usage from the result
                    try {
                      const usage = await result.usage;
                      if (usage) {
                        trace.setTokens({
                          prompt: usage.inputTokens,
                          completion: usage.outputTokens,
                          total: usage.totalTokens,
                        });
                      }
                    } catch {
                      // Token usage unavailable — not critical
                    }

                    // Record tool calls from the result
                    try {
                      const steps = await result.steps;
                      if (steps) {
                        for (const step of steps) {
                          if (step.toolCalls && step.toolCalls.length > 0) {
                            for (const tc of step.toolCalls) {
                              trace.addToolUsed(tc.toolName);
                            }
                          }
                        }
                      }
                    } catch {
                      // Steps unavailable — not critical
                    }

                    trace.endStep(persistStep, { saved: true, contentLength: content.trim().length });
                  } else {
                    trace.endStep(persistStep, { saved: false, reason: 'empty_content' });
                  }
                } catch (persistErr) {
                  console.error('[api/chat] Failed to persist:', persistErr);
                  trace.endStep(persistStep, { saved: false, reason: 'error' });
                }

                // Save trace after the background work records its steps.
                console.log(trace.toSummary());
                trace.save().catch(() => {});
              })();
            } else {
              // No conversation to persist (guest) — just save the trace.
              console.log(trace.toSummary());
              trace.save().catch(() => {});
            }

            return; // Success — stream closes now; persistence continues in background
          } catch (error) {
            const msg = error instanceof Error ? error.message : String(error);
            console.warn(`[api/chat] Key ${keyIndex + 1} failed:`, msg.slice(0, 200));

            trace.endStep(modelStep, { success: false, reason: msg.slice(0, 200) });

            // Mark the key failed for rate-limit-type errors so the circuit
            // breaker skips it next time. The user-facing message stays generic.
            if (msg.includes('429') || msg.includes('RESOURCE_EXHAUSTED') || msg.includes('rate_limit') || msg.toLowerCase().includes('rate limit')) {
              if (keyIndex >= 0) markKeyFailed(keyIndex);
            }
            lastErrorReason = msg.slice(0, 200);
            continue;
          }
        }

        // All models failed (or the time budget ran out). Log the detailed
        // reason server-side; show the user only the generic message.
        trace.setError(lastErrorReason);
        console.error(`[api/chat] ALL MODELS FAILED. Tried up to ${modelsToTry.length} models. Reason: ${lastErrorReason}`);
        console.log(trace.toSummary());
        trace.save().catch(() => {});
        writer.write({ type: 'error', errorText: GENERIC_ERROR_MESSAGE });
      },
      onError: () => {
        return GENERIC_ERROR_MESSAGE;
      },
    });

    // Return the stream with the conversationId header so the client can track it
    const response = createUIMessageStreamResponse({ stream });
    if (conversationId) {
      response.headers.set('X-Conversation-Id', conversationId);
    }
    response.headers.set('X-Request-Id', trace.getRequestId());
    return response;
  } catch (error: unknown) {
    console.error('[api/chat] Unhandled error:', error);
    trace.setError(error instanceof Error ? error.message : 'unhandled_error');
    trace.save().catch(() => {});
    return streamError(GENERIC_ERROR_MESSAGE);
  }
}
