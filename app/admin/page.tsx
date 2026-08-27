import { getTraceMetrics } from '@/lib/db/traces';
import { getLatestQualityScore } from '@/lib/db/eval-results';

export default async function AdminOverviewPage() {
  const [metrics, quality] = await Promise.all([
    getTraceMetrics({ sinceDays: 7 }),
    getLatestQualityScore(),
  ]);

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <h1 className="text-2xl font-bold text-foreground">Overview</h1>
      <p className="text-sm text-muted-foreground">Last 7 days</p>

      {/* Top metric cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricCard
          label="Quality Score"
          value={quality ? `${quality.score}/5` : 'N/A'}
          sub={quality ? `${quality.experimentName}` : 'No evals run'}
        />
        <MetricCard
          label="Total Requests"
          value={metrics.totalRequests.toLocaleString()}
          sub="past 7 days"
        />
        <MetricCard
          label="Avg Latency"
          value={`${metrics.avgLatencyMs}ms`}
          sub={`P95: ${metrics.p95LatencyMs}ms`}
        />
        <MetricCard
          label="Error Rate"
          value={`${metrics.errorRate}%`}
          sub={`${Math.round(metrics.totalRequests * metrics.errorRate / 100)} errors`}
        />
      </div>

      {/* Model Breakdown */}
      <div className="bg-card border border-border rounded-lg p-5">
        <h2 className="text-sm font-medium text-muted-foreground mb-3">Model Usage</h2>
        {Object.keys(metrics.modelBreakdown).length > 0 ? (
          <div className="space-y-2">
            {Object.entries(metrics.modelBreakdown)
              .sort(([, a], [, b]) => b - a)
              .map(([model, count]) => {
                const pct = metrics.totalRequests > 0
                  ? Math.round((count / metrics.totalRequests) * 100)
                  : 0;
                return (
                  <div key={model} className="flex items-center gap-3">
                    <span className="text-sm text-foreground w-40 truncate font-mono">{model}</span>
                    <div className="flex-1 h-2 bg-muted rounded-full overflow-hidden">
                      <div
                        className="h-full bg-primary rounded-full"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <span className="text-xs text-muted-foreground w-16 text-right">
                      {count} ({pct}%)
                    </span>
                  </div>
                );
              })}
          </div>
        ) : (
          <p className="text-sm text-muted-foreground">No requests recorded yet.</p>
        )}
      </div>

      {/* Requests per day */}
      <div className="bg-card border border-border rounded-lg p-5">
        <h2 className="text-sm font-medium text-muted-foreground mb-3">Requests per Day</h2>
        {metrics.requestsPerDay.length > 0 ? (
          <div className="flex items-end gap-1 h-32">
            {metrics.requestsPerDay.map((day) => {
              const maxCount = Math.max(...metrics.requestsPerDay.map((d) => d.count));
              const heightPct = maxCount > 0 ? (day.count / maxCount) * 100 : 0;
              return (
                <div key={day.date} className="flex-1 flex flex-col items-center gap-1">
                  <div className="w-full flex flex-col items-center justify-end h-24">
                    <span className="text-[10px] text-muted-foreground mb-1">{day.count}</span>
                    <div
                      className="w-full max-w-8 bg-primary/70 rounded-sm"
                      style={{ height: `${Math.max(heightPct, 4)}%` }}
                    />
                  </div>
                  <span className="text-[10px] text-muted-foreground">
                    {day.date.slice(5)}
                  </span>
                </div>
              );
            })}
          </div>
        ) : (
          <p className="text-sm text-muted-foreground">No data yet.</p>
        )}
      </div>
    </div>
  );
}

function MetricCard({ label, value, sub }: { label: string; value: string; sub: string }) {
  return (
    <div className="bg-card border border-border rounded-lg p-4">
      <p className="text-xs text-muted-foreground uppercase tracking-wide">{label}</p>
      <p className="text-2xl font-bold text-foreground mt-1">{value}</p>
      <p className="text-xs text-muted-foreground mt-0.5">{sub}</p>
    </div>
  );
}
