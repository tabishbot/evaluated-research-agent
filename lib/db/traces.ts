import { createServiceClient } from '@/lib/supabase/server';

export type TraceRow = {
  id: string;
  conversation_id: string | null;
  message_id: string | null;
  request_id: string;
  steps: TraceStepRow[];
  total_latency_ms: number | null;
  model: string | null;
  tokens_used: { prompt?: number; completion?: number; total?: number } | null;
  error: string | null;
  created_at: string;
};

export type TraceStepRow = {
  type: string;
  name: string;
  startedAt: number;
  duration: number;
  metadata?: Record<string, unknown>;
};

/**
 * List traces with pagination, ordered by most recent first.
 * Optionally filter by model, error status, or search by request_id.
 */
export async function listTraces(params: {
  limit?: number;
  offset?: number;
  search?: string;
  model?: string;
  hasError?: boolean;
}): Promise<{ traces: TraceRow[]; total: number }> {
  const supabase = createServiceClient();
  const limit = params.limit || 50;
  const offset = params.offset || 0;

  let query = supabase
    .from('traces')
    .select('*', { count: 'exact' })
    .order('created_at', { ascending: false })
    .range(offset, offset + limit - 1);

  if (params.search) {
    query = query.ilike('request_id', `%${params.search}%`);
  }
  if (params.model) {
    query = query.eq('model', params.model);
  }
  if (params.hasError === true) {
    query = query.not('error', 'is', null);
  } else if (params.hasError === false) {
    query = query.is('error', null);
  }

  const { data, error, count } = await query;

  if (error) {
    console.error('[db/traces] List error:', error.message);
    return { traces: [], total: 0 };
  }

  return { traces: (data || []) as TraceRow[], total: count || 0 };
}

/**
 * Get a single trace by ID.
 */
export async function getTraceById(id: string): Promise<TraceRow | null> {
  const supabase = createServiceClient();

  const { data, error } = await supabase
    .from('traces')
    .select('*')
    .eq('id', id)
    .single();

  if (error) {
    console.error('[db/traces] Get error:', error.message);
    return null;
  }

  return data as TraceRow;
}

/**
 * Get aggregate metrics for the overview dashboard.
 */
export async function getTraceMetrics(params?: {
  sinceDays?: number;
}): Promise<{
  totalRequests: number;
  avgLatencyMs: number;
  p95LatencyMs: number;
  errorRate: number;
  modelBreakdown: Record<string, number>;
  requestsPerDay: { date: string; count: number }[];
}> {
  const supabase = createServiceClient();
  const since = new Date();
  since.setDate(since.getDate() - (params?.sinceDays || 7));

  const { data, error } = await supabase
    .from('traces')
    .select('total_latency_ms, model, error, created_at')
    .gte('created_at', since.toISOString())
    .order('created_at', { ascending: true });

  if (error || !data) {
    console.error('[db/traces] Metrics error:', error?.message);
    return {
      totalRequests: 0,
      avgLatencyMs: 0,
      p95LatencyMs: 0,
      errorRate: 0,
      modelBreakdown: {},
      requestsPerDay: [],
    };
  }

  const totalRequests = data.length;
  const errors = data.filter((t) => t.error !== null).length;
  const errorRate = totalRequests > 0 ? Math.round((errors / totalRequests) * 1000) / 10 : 0;

  // Latency stats
  const latencies = data
    .map((t) => t.total_latency_ms)
    .filter((l): l is number => l !== null)
    .sort((a, b) => a - b);

  const avgLatencyMs = latencies.length > 0
    ? Math.round(latencies.reduce((s, l) => s + l, 0) / latencies.length)
    : 0;

  const p95LatencyMs = latencies.length > 0
    ? latencies[Math.floor(latencies.length * 0.95)] || latencies[latencies.length - 1]
    : 0;

  // Model breakdown
  const modelBreakdown: Record<string, number> = {};
  for (const t of data) {
    const model = t.model || 'unknown';
    modelBreakdown[model] = (modelBreakdown[model] || 0) + 1;
  }

  // Requests per day
  const perDay: Record<string, number> = {};
  for (const t of data) {
    const day = t.created_at.split('T')[0];
    perDay[day] = (perDay[day] || 0) + 1;
  }
  const requestsPerDay = Object.entries(perDay).map(([date, count]) => ({ date, count }));

  return {
    totalRequests,
    avgLatencyMs,
    p95LatencyMs,
    errorRate,
    modelBreakdown,
    requestsPerDay,
  };
}
