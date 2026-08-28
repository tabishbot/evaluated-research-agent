import { getTraceById } from '@/lib/db/traces';
import Link from 'next/link';
import { notFound } from 'next/navigation';

export default async function TraceDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const trace = await getTraceById(id);

  if (!trace) {
    notFound();
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Back link */}
      <Link
        href="/admin/traces"
        className="text-sm text-muted-foreground hover:text-foreground transition-colors"
      >
        &larr; Back to Traces
      </Link>

      {/* Header */}
      <div className="space-y-1">
        <h1 className="text-xl font-bold text-foreground font-mono">{trace.request_id}</h1>
        <p className="text-sm text-muted-foreground">
          {new Date(trace.created_at).toLocaleString('en-US', {
            weekday: 'short',
            month: 'short',
            day: 'numeric',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit',
          })}
        </p>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <MiniCard label="Model" value={trace.model || '—'} />
        <MiniCard label="Latency" value={trace.total_latency_ms ? `${trace.total_latency_ms}ms` : '—'} />
        <MiniCard label="Steps" value={String(trace.steps?.length || 0)} />
        <MiniCard
          label="Status"
          value={trace.error ? 'Error' : 'OK'}
          valueClass={trace.error ? 'text-red-400' : 'text-green-400'}
        />
      </div>

      {/* Error */}
      {trace.error && (
        <div className="bg-red-950/30 border border-red-900/50 rounded-lg p-4">
          <p className="text-xs font-medium text-red-400 mb-1">Error</p>
          <p className="text-sm text-red-300 font-mono">{trace.error}</p>
        </div>
      )}

      {/* Tokens */}
      {trace.tokens_used && (
        <div className="bg-card border border-border rounded-lg p-4">
          <p className="text-xs font-medium text-muted-foreground mb-2">Token Usage</p>
          <div className="flex gap-6 text-sm">
            {trace.tokens_used.prompt != null && (
              <span className="text-foreground">
                Prompt: <strong>{trace.tokens_used.prompt}</strong>
              </span>
            )}
            {trace.tokens_used.completion != null && (
              <span className="text-foreground">
                Completion: <strong>{trace.tokens_used.completion}</strong>
              </span>
            )}
            {trace.tokens_used.total != null && (
              <span className="text-foreground">
                Total: <strong>{trace.tokens_used.total}</strong>
              </span>
            )}
          </div>
        </div>
      )}

      {/* Steps timeline */}
      <div className="bg-card border border-border rounded-lg p-5">
        <h2 className="text-sm font-medium text-muted-foreground mb-4">Steps Timeline</h2>
        {trace.steps && trace.steps.length > 0 ? (
          <div className="space-y-3">
            {trace.steps.map((step, idx) => (
              <div key={idx} className="flex items-start gap-3">
                {/* Timeline dot */}
                <div className="flex flex-col items-center mt-1.5">
                  <div className={`w-2.5 h-2.5 rounded-full ${getStepColor(step.type)}`} />
                  {idx < trace.steps.length - 1 && (
                    <div className="w-px h-8 bg-border mt-1" />
                  )}
                </div>

                {/* Step content */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-baseline gap-2">
                    <span className="text-xs font-mono font-medium text-foreground">
                      {step.type}
                    </span>
                    <span className="text-xs text-muted-foreground">{step.name}</span>
                    <span className="text-xs text-muted-foreground ml-auto">
                      {step.duration}ms
                    </span>
                  </div>
                  {step.metadata && Object.keys(step.metadata).length > 0 && (
                    <pre className="mt-1 text-[11px] text-muted-foreground font-mono bg-muted/30 rounded p-2 overflow-x-auto">
                      {JSON.stringify(step.metadata, null, 2)}
                    </pre>
                  )}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-sm text-muted-foreground">No steps recorded.</p>
        )}
      </div>

      {/* Conversation/Message IDs */}
      {(trace.conversation_id || trace.message_id) && (
        <div className="bg-card border border-border rounded-lg p-4">
          <p className="text-xs font-medium text-muted-foreground mb-2">References</p>
          <div className="space-y-1 text-xs font-mono text-foreground">
            {trace.conversation_id && <p>Conversation: {trace.conversation_id}</p>}
            {trace.message_id && <p>Message: {trace.message_id}</p>}
          </div>
        </div>
      )}
    </div>
  );
}

function MiniCard({
  label,
  value,
  valueClass,
}: {
  label: string;
  value: string;
  valueClass?: string;
}) {
  return (
    <div className="bg-card border border-border rounded-lg p-3">
      <p className="text-[10px] text-muted-foreground uppercase tracking-wide">{label}</p>
      <p className={`text-sm font-medium mt-0.5 ${valueClass || 'text-foreground'}`}>{value}</p>
    </div>
  );
}

function getStepColor(type: string): string {
  switch (type) {
    case 'auth':
      return 'bg-blue-400';
    case 'rate_limit':
      return 'bg-yellow-400';
    case 'cache_check':
      return 'bg-cyan-400';
    case 'context_build':
      return 'bg-purple-400';
    case 'model_attempt':
      return 'bg-green-400';
    case 'tool_call':
      return 'bg-orange-400';
    case 'persistence':
      return 'bg-indigo-400';
    case 'memory_detection':
      return 'bg-pink-400';
    case 'error':
      return 'bg-red-400';
    default:
      return 'bg-muted-foreground';
  }
}
