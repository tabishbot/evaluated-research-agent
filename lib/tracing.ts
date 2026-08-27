import { createServiceClient } from '@/lib/supabase/server';

/**
 * Request Tracing
 *
 * Records the full lifecycle of an /api/chat request:
 * - Cache checks (hit/miss)
 * - Model attempts (which key, success/failure, latency)
 * - Tool calls (which tool, input, output, latency)
 * - Final result (model used, tokens, total latency, errors)
 *
 * Stored in the `traces` table as a JSONB steps array.
 */

export type TraceStepType =
  | 'auth'
  | 'rate_limit'
  | 'cache_check'
  | 'context_build'
  | 'model_attempt'
  | 'tool_call'
  | 'persistence'
  | 'memory_detection'
  | 'security'
  | 'error';

export type TraceStep = {
  type: TraceStepType;
  name: string;
  startedAt: number; // epoch ms
  duration: number; // ms
  metadata?: Record<string, unknown>;
};

export type TraceData = {
  requestId: string;
  conversationId: string | null;
  messageId: string | null;
  steps: TraceStep[];
  totalLatencyMs: number;
  model: string | null;
  tokensUsed: { prompt?: number; completion?: number; total?: number } | null;
  error: string | null;
  cacheHit: boolean;
  toolsUsed: string[];
};

/**
 * Trace builder — accumulates steps during a request and saves to DB at the end.
 */
export class Trace {
  private requestId: string;
  private startTime: number;
  private steps: TraceStep[] = [];
  private conversationId: string | null = null;
  private messageId: string | null = null;
  private model: string | null = null;
  private tokensUsed: TraceData['tokensUsed'] = null;
  private error: string | null = null;
  private cacheHit = false;
  private toolsUsed: string[] = [];
  private activeSteps: Map<string, number> = new Map();

  constructor() {
    this.requestId = generateRequestId();
    this.startTime = Date.now();
  }

  /**
   * Set the conversation ID (available after conversation get-or-create).
   */
  setConversationId(id: string | null): void {
    this.conversationId = id;
  }

  /**
   * Set the user message ID (available after saving user message).
   */
  setMessageId(id: string | null): void {
    this.messageId = id;
  }

  /**
   * Set the model that ultimately served the response.
   */
  setModel(model: string): void {
    this.model = model;
  }

  /**
   * Set token usage info.
   */
  setTokens(tokens: TraceData['tokensUsed']): void {
    this.tokensUsed = tokens;
  }

  /**
   * Mark this request as a cache hit.
   */
  setCacheHit(hit: boolean): void {
    this.cacheHit = hit;
  }

  /**
   * Record that a tool was used.
   */
  addToolUsed(toolName: string): void {
    if (!this.toolsUsed.includes(toolName)) {
      this.toolsUsed.push(toolName);
    }
  }

  /**
   * Set an error that occurred during the request.
   */
  setError(error: string): void {
    this.error = error;
  }

  /**
   * Start timing a step. Returns a step ID to pass to endStep().
   */
  startStep(type: TraceStepType, name: string): string {
    const stepId = `${type}:${name}:${Date.now()}`;
    this.activeSteps.set(stepId, Date.now());
    return stepId;
  }

  /**
   * End a step and record it with optional metadata.
   */
  endStep(stepId: string, metadata?: Record<string, unknown>): void {
    const startedAt = this.activeSteps.get(stepId);
    if (!startedAt) return;

    this.activeSteps.delete(stepId);

    const [type, name] = stepId.split(':') as [TraceStepType, string];
    const duration = Date.now() - startedAt;

    this.steps.push({
      type,
      name,
      startedAt,
      duration,
      metadata,
    });
  }

  /**
   * Add a complete step (when you already know the duration).
   */
  addStep(params: {
    type: TraceStepType;
    name: string;
    duration: number;
    metadata?: Record<string, unknown>;
  }): void {
    this.steps.push({
      type: params.type,
      name: params.name,
      startedAt: Date.now() - params.duration,
      duration: params.duration,
      metadata: params.metadata,
    });
  }

  /**
   * Get the request ID (for attaching to response headers).
   */
  getRequestId(): string {
    return this.requestId;
  }

  /**
   * Finalize and save the trace to Supabase.
   * Call this after the response stream completes (fire-and-forget is fine).
   */
  async save(): Promise<void> {
    const totalLatencyMs = Date.now() - this.startTime;

    try {
      const supabase = createServiceClient();

      const { error } = await supabase.from('traces').insert({
        request_id: this.requestId,
        conversation_id: this.conversationId,
        message_id: this.messageId,
        steps: this.steps,
        total_latency_ms: totalLatencyMs,
        model: this.model,
        tokens_used: this.tokensUsed,
        error: this.error,
      });

      if (error) {
        console.error('[tracing] Save error:', error.message);
      }
    } catch (err) {
      console.error('[tracing] Save exception:', err);
    }
  }

  /**
   * Get a summary for logging purposes.
   */
  toSummary(): string {
    const totalMs = Date.now() - this.startTime;
    const stepCount = this.steps.length;
    const tools = this.toolsUsed.length > 0 ? this.toolsUsed.join(', ') : 'none';
    return `[trace:${this.requestId}] ${totalMs}ms, ${stepCount} steps, model=${this.model || 'none'}, tools=[${tools}], cache=${this.cacheHit}`;
  }
}

/**
 * Generate a short unique request ID.
 * Format: "req_" + base36 timestamp + random suffix
 */
function generateRequestId(): string {
  const ts = Date.now().toString(36);
  const rand = Math.random().toString(36).slice(2, 8);
  return `req_${ts}_${rand}`;
}
