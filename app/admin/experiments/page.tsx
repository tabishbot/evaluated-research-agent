import { listExperiments, compareExperimentResults } from '@/lib/db/eval-results';

export default async function ExperimentsPage(
  props: {
    searchParams: Promise<{ a?: string; b?: string }>;
  }
) {
  const searchParams = await props.searchParams;
  const experiments = await listExperiments();
  const experimentNames = experiments.map((e) => e.experimentName);

  const expA = searchParams.a || experimentNames[1] || '';
  const expB = searchParams.b || experimentNames[0] || '';

  const hasComparison = expA && expB && expA !== expB;
  const comparison = hasComparison ? await compareExperimentResults(expA, expB) : null;

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <h1 className="text-2xl font-bold text-foreground">Experiments</h1>
      <p className="text-sm text-muted-foreground">A/B comparison between evaluation runs</p>

      {/* Selector form */}
      <form className="flex flex-wrap items-end gap-3" method="GET">
        <div>
          <label className="block text-xs text-muted-foreground mb-1">Experiment A (baseline)</label>
          <select
            name="a"
            defaultValue={expA}
            className="px-3 py-1.5 text-sm rounded-md bg-muted border border-border text-foreground focus:outline-none focus:ring-1 focus:ring-primary min-w-[200px]"
          >
            <option value="">Select...</option>
            {experimentNames.map((name) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-xs text-muted-foreground mb-1">Experiment B (candidate)</label>
          <select
            name="b"
            defaultValue={expB}
            className="px-3 py-1.5 text-sm rounded-md bg-muted border border-border text-foreground focus:outline-none focus:ring-1 focus:ring-primary min-w-[200px]"
          >
            <option value="">Select...</option>
            {experimentNames.map((name) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
          </select>
        </div>
        <button
          type="submit"
          className="px-4 py-1.5 text-sm rounded-md bg-primary text-primary-foreground font-medium hover:opacity-90 transition-opacity"
        >
          Compare
        </button>
      </form>

      {/* Results */}
      {!comparison && experimentNames.length < 2 && (
        <div className="bg-card border border-border rounded-lg p-8 text-center">
          <p className="text-muted-foreground">
            Need at least 2 experiments to compare. Run evaluations first.
          </p>
        </div>
      )}

      {!comparison && experimentNames.length >= 2 && !hasComparison && (
        <div className="bg-card border border-border rounded-lg p-8 text-center">
          <p className="text-muted-foreground">Select two different experiments and click Compare.</p>
        </div>
      )}

      {comparison && (
        <div className="space-y-5">
          {/* Overall comparison */}
          <div className="bg-card border border-border rounded-lg p-5">
            <h2 className="text-sm font-medium text-muted-foreground mb-4">Overall Scores</h2>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-muted-foreground text-left">
                    <th className="px-3 py-2 font-medium">Metric</th>
                    <th className="px-3 py-2 font-medium">A: {comparison.a.name}</th>
                    <th className="px-3 py-2 font-medium">B: {comparison.b.name}</th>
                    <th className="px-3 py-2 font-medium">Delta</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  <ComparisonRow
                    metric="Composite"
                    a={comparison.a.avgComposite}
                    b={comparison.b.avgComposite}
                    delta={comparison.delta.composite}
                  />
                  <ComparisonRow
                    metric="Relevance"
                    a={comparison.a.avgRelevance}
                    b={comparison.b.avgRelevance}
                    delta={comparison.delta.relevance}
                  />
                  <ComparisonRow
                    metric="Factuality"
                    a={comparison.a.avgFactuality}
                    b={comparison.b.avgFactuality}
                    delta={comparison.delta.factuality}
                  />
                  <ComparisonRow
                    metric="Tool Usage"
                    a={comparison.a.avgToolUsage}
                    b={comparison.b.avgToolUsage}
                    delta={comparison.delta.toolUsage}
                  />
                </tbody>
              </table>
            </div>
            <p className="text-xs text-muted-foreground mt-3">
              A: {comparison.a.count} cases &middot; B: {comparison.b.count} cases
            </p>
          </div>

          {/* Per-category breakdown */}
          {Object.keys(comparison.perCategory).length > 0 && (
            <div className="bg-card border border-border rounded-lg p-5">
              <h2 className="text-sm font-medium text-muted-foreground mb-4">Per Category</h2>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="text-muted-foreground text-left">
                      <th className="px-3 py-2 font-medium">Category</th>
                      <th className="px-3 py-2 font-medium">A</th>
                      <th className="px-3 py-2 font-medium">B</th>
                      <th className="px-3 py-2 font-medium">Delta</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {Object.entries(comparison.perCategory)
                      .sort(([, a], [, b]) => b.delta - a.delta)
                      .map(([cat, data]) => (
                        <ComparisonRow
                          key={cat}
                          metric={cat}
                          a={data.a}
                          b={data.b}
                          delta={data.delta}
                        />
                      ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Winner summary */}
          <div className="bg-card border border-border rounded-lg p-4">
            <p className="text-sm text-foreground">
              {comparison.delta.composite > 0 ? (
                <>
                  <span className="text-green-400 font-medium">B wins</span> by{' '}
                  {comparison.delta.composite.toFixed(2)} composite points.
                </>
              ) : comparison.delta.composite < 0 ? (
                <>
                  <span className="text-red-400 font-medium">A wins</span> by{' '}
                  {Math.abs(comparison.delta.composite).toFixed(2)} composite points.
                </>
              ) : (
                <span className="text-yellow-400 font-medium">Tie</span>
              )}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}

function ComparisonRow({
  metric,
  a,
  b,
  delta,
}: {
  metric: string;
  a: number;
  b: number;
  delta: number;
}) {
  return (
    <tr className="text-foreground">
      <td className="px-3 py-2 font-medium">{metric}</td>
      <td className="px-3 py-2">{a.toFixed(2)}</td>
      <td className="px-3 py-2">{b.toFixed(2)}</td>
      <td className="px-3 py-2">
        <span className={delta > 0 ? 'text-green-400' : delta < 0 ? 'text-red-400' : 'text-muted-foreground'}>
          {delta > 0 ? '+' : ''}
          {delta.toFixed(2)}
        </span>
      </td>
    </tr>
  );
}
