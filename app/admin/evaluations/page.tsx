import { listExperiments } from '@/lib/db/eval-results';
import Link from 'next/link';

export default async function EvaluationsPage() {
  const experiments = await listExperiments();

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Evaluations</h1>
          <p className="text-sm text-muted-foreground mt-1">
            {experiments.length} evaluation run{experiments.length !== 1 ? 's' : ''}
          </p>
        </div>
        <RunEvalButton />
      </div>

      {experiments.length === 0 ? (
        <div className="bg-card border border-border rounded-lg p-8 text-center">
          <p className="text-muted-foreground">No evaluations run yet.</p>
          <p className="text-sm text-muted-foreground mt-1">
            Click &quot;Run Evaluation&quot; to start, or use the CLI:{' '}
            <code className="text-primary">npx tsx scripts/run-eval.ts</code>
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {experiments.map((exp) => (
            <div key={exp.experimentName} className="bg-card border border-border rounded-lg p-5">
              <div className="flex items-start justify-between mb-3">
                <div>
                  <h2 className="text-base font-semibold text-foreground">{exp.experimentName}</h2>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    Prompt: {exp.promptVersion} &middot; {exp.totalCases} cases &middot;{' '}
                    {new Date(exp.createdAt).toLocaleDateString('en-US', {
                      month: 'short',
                      day: 'numeric',
                      year: 'numeric',
                    })}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-2xl font-bold text-foreground">
                    {exp.avgComposite.toFixed(2)}
                    <span className="text-sm text-muted-foreground font-normal">/5</span>
                  </p>
                  <p className="text-[10px] text-muted-foreground uppercase">composite</p>
                </div>
              </div>

              {/* Dimension scores */}
              <div className="grid grid-cols-3 gap-3 mb-4">
                <ScorePill label="Relevance" value={exp.avgRelevance} />
                <ScorePill label="Factuality" value={exp.avgFactuality} />
                <ScorePill label="Tool Usage" value={exp.avgToolUsage} />
              </div>

              {/* Category breakdown */}
              {Object.keys(exp.byCategory).length > 0 && (
                <div>
                  <p className="text-xs text-muted-foreground mb-2">By Category</p>
                  <div className="flex flex-wrap gap-2">
                    {Object.entries(exp.byCategory)
                      .sort(([, a], [, b]) => b.avgComposite - a.avgComposite)
                      .map(([cat, data]) => (
                        <span
                          key={cat}
                          className="inline-flex items-center gap-1.5 px-2 py-1 rounded bg-muted text-xs"
                        >
                          <span className="text-muted-foreground">{cat}</span>
                          <span className={`font-medium ${getScoreColor(data.avgComposite)}`}>
                            {data.avgComposite.toFixed(1)}
                          </span>
                          <span className="text-muted-foreground/60">({data.count})</span>
                        </span>
                      ))}
                  </div>
                </div>
              )}

              {/* Link to comparison */}
              <div className="mt-3 pt-3 border-t border-border">
                <Link
                  href={`/admin/experiments?a=${encodeURIComponent(exp.experimentName)}`}
                  className="text-xs text-primary hover:underline"
                >
                  Compare with another experiment &rarr;
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function ScorePill({ label, value }: { label: string; value: number }) {
  return (
    <div className="bg-muted/50 rounded px-3 py-2 text-center">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className={`text-sm font-semibold ${getScoreColor(value)}`}>{value.toFixed(2)}</p>
    </div>
  );
}

function getScoreColor(score: number): string {
  if (score >= 4) return 'text-green-400';
  if (score >= 3) return 'text-yellow-400';
  if (score >= 2) return 'text-orange-400';
  return 'text-red-400';
}

function RunEvalButton() {
  return (
    <form action="/api/admin/eval" method="POST">
      <button
        type="submit"
        className="px-4 py-2 text-sm rounded-md bg-primary text-primary-foreground font-medium hover:opacity-90 transition-opacity"
      >
        Run Evaluation
      </button>
    </form>
  );
}
