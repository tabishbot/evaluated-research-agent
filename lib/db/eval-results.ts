import { createServiceClient } from '@/lib/supabase/server';

export type EvalResultRow = {
  id: string;
  experiment_name: string;
  prompt_version: string;
  test_case_id: string;
  category: string;
  input: string;
  agent_response: string | null;
  scores: {
    relevance: number;
    factuality: number;
    tool_usage: number;
    composite: number;
    reasoning: string;
  };
  judge_model: string | null;
  created_at: string;
};

export type ExperimentSummary = {
  experimentName: string;
  promptVersion: string;
  totalCases: number;
  avgComposite: number;
  avgRelevance: number;
  avgFactuality: number;
  avgToolUsage: number;
  byCategory: Record<string, { count: number; avgComposite: number }>;
  createdAt: string;
};

/**
 * List all experiments (unique experiment_name values) with aggregated scores.
 */
export async function listExperiments(): Promise<ExperimentSummary[]> {
  const supabase = createServiceClient();

  const { data, error } = await supabase
    .from('eval_results')
    .select('experiment_name, prompt_version, category, scores, created_at')
    .order('created_at', { ascending: false });

  if (error || !data) {
    console.error('[db/eval-results] List experiments error:', error?.message);
    return [];
  }

  // Group by experiment_name
  const grouped: Record<string, typeof data> = {};
  for (const row of data) {
    if (!grouped[row.experiment_name]) {
      grouped[row.experiment_name] = [];
    }
    grouped[row.experiment_name].push(row);
  }

  const summaries: ExperimentSummary[] = [];

  for (const [name, rows] of Object.entries(grouped)) {
    const validScores = rows.filter(
      (r) => r.scores && (r.scores as EvalResultRow['scores']).composite > 0
    );
    const total = rows.length;

    const avgComposite = validScores.length > 0
      ? Math.round((validScores.reduce((s, r) => s + (r.scores as EvalResultRow['scores']).composite, 0) / validScores.length) * 100) / 100
      : 0;
    const avgRelevance = validScores.length > 0
      ? Math.round((validScores.reduce((s, r) => s + (r.scores as EvalResultRow['scores']).relevance, 0) / validScores.length) * 100) / 100
      : 0;
    const avgFactuality = validScores.length > 0
      ? Math.round((validScores.reduce((s, r) => s + (r.scores as EvalResultRow['scores']).factuality, 0) / validScores.length) * 100) / 100
      : 0;
    const avgToolUsage = validScores.length > 0
      ? Math.round((validScores.reduce((s, r) => s + (r.scores as EvalResultRow['scores']).tool_usage, 0) / validScores.length) * 100) / 100
      : 0;

    // By category
    const byCategory: Record<string, { count: number; avgComposite: number }> = {};
    for (const r of validScores) {
      const cat = r.category;
      if (!byCategory[cat]) {
        byCategory[cat] = { count: 0, avgComposite: 0 };
      }
      byCategory[cat].count++;
      byCategory[cat].avgComposite += (r.scores as EvalResultRow['scores']).composite;
    }
    for (const cat of Object.keys(byCategory)) {
      byCategory[cat].avgComposite = Math.round((byCategory[cat].avgComposite / byCategory[cat].count) * 100) / 100;
    }

    summaries.push({
      experimentName: name,
      promptVersion: rows[0].prompt_version,
      totalCases: total,
      avgComposite,
      avgRelevance,
      avgFactuality,
      avgToolUsage,
      byCategory,
      createdAt: rows[0].created_at,
    });
  }

  return summaries;
}

/**
 * Get detailed results for a specific experiment.
 */
export async function getExperimentResults(experimentName: string): Promise<EvalResultRow[]> {
  const supabase = createServiceClient();

  const { data, error } = await supabase
    .from('eval_results')
    .select('*')
    .eq('experiment_name', experimentName)
    .order('created_at', { ascending: true });

  if (error || !data) {
    console.error('[db/eval-results] Get experiment error:', error?.message);
    return [];
  }

  return data as EvalResultRow[];
}

/**
 * Compare two experiments side-by-side.
 */
export async function compareExperimentResults(
  experimentA: string,
  experimentB: string
): Promise<{
  a: { name: string; avgComposite: number; avgRelevance: number; avgFactuality: number; avgToolUsage: number; count: number };
  b: { name: string; avgComposite: number; avgRelevance: number; avgFactuality: number; avgToolUsage: number; count: number };
  delta: { composite: number; relevance: number; factuality: number; toolUsage: number };
  perCategory: Record<string, { a: number; b: number; delta: number }>;
}> {
  const supabase = createServiceClient();

  const [resA, resB] = await Promise.all([
    supabase.from('eval_results').select('category, scores').eq('experiment_name', experimentA),
    supabase.from('eval_results').select('category, scores').eq('experiment_name', experimentB),
  ]);

  function computeAvg(data: { category: string; scores: EvalResultRow['scores'] }[] | null) {
    if (!data || data.length === 0) {
      return { avgComposite: 0, avgRelevance: 0, avgFactuality: 0, avgToolUsage: 0, count: 0 };
    }
    const valid = data.filter((d) => d.scores && d.scores.composite > 0);
    if (valid.length === 0) {
      return { avgComposite: 0, avgRelevance: 0, avgFactuality: 0, avgToolUsage: 0, count: data.length };
    }
    return {
      avgComposite: Math.round((valid.reduce((s, d) => s + d.scores.composite, 0) / valid.length) * 100) / 100,
      avgRelevance: Math.round((valid.reduce((s, d) => s + d.scores.relevance, 0) / valid.length) * 100) / 100,
      avgFactuality: Math.round((valid.reduce((s, d) => s + d.scores.factuality, 0) / valid.length) * 100) / 100,
      avgToolUsage: Math.round((valid.reduce((s, d) => s + d.scores.tool_usage, 0) / valid.length) * 100) / 100,
      count: data.length,
    };
  }

  const aScores = computeAvg(resA.data as { category: string; scores: EvalResultRow['scores'] }[] | null);
  const bScores = computeAvg(resB.data as { category: string; scores: EvalResultRow['scores'] }[] | null);

  // Per category comparison
  const categories = new Set<string>();
  const catDataA: Record<string, number[]> = {};
  const catDataB: Record<string, number[]> = {};

  for (const r of (resA.data || []) as { category: string; scores: EvalResultRow['scores'] }[]) {
    categories.add(r.category);
    if (!catDataA[r.category]) catDataA[r.category] = [];
    if (r.scores?.composite > 0) catDataA[r.category].push(r.scores.composite);
  }
  for (const r of (resB.data || []) as { category: string; scores: EvalResultRow['scores'] }[]) {
    categories.add(r.category);
    if (!catDataB[r.category]) catDataB[r.category] = [];
    if (r.scores?.composite > 0) catDataB[r.category].push(r.scores.composite);
  }

  const perCategory: Record<string, { a: number; b: number; delta: number }> = {};
  for (const cat of Array.from(categories)) {
    const avgA = catDataA[cat]?.length
      ? Math.round((catDataA[cat].reduce((s, v) => s + v, 0) / catDataA[cat].length) * 100) / 100
      : 0;
    const avgB = catDataB[cat]?.length
      ? Math.round((catDataB[cat].reduce((s, v) => s + v, 0) / catDataB[cat].length) * 100) / 100
      : 0;
    perCategory[cat] = { a: avgA, b: avgB, delta: Math.round((avgB - avgA) * 100) / 100 };
  }

  return {
    a: { name: experimentA, ...aScores },
    b: { name: experimentB, ...bScores },
    delta: {
      composite: Math.round((bScores.avgComposite - aScores.avgComposite) * 100) / 100,
      relevance: Math.round((bScores.avgRelevance - aScores.avgRelevance) * 100) / 100,
      factuality: Math.round((bScores.avgFactuality - aScores.avgFactuality) * 100) / 100,
      toolUsage: Math.round((bScores.avgToolUsage - aScores.avgToolUsage) * 100) / 100,
    },
    perCategory,
  };
}

/**
 * Get the latest quality score (most recent experiment's average composite).
 */
export async function getLatestQualityScore(): Promise<{
  score: number;
  experimentName: string;
  date: string;
} | null> {
  const supabase = createServiceClient();

  // Get the most recent eval result to find the latest experiment
  const { data: latest } = await supabase
    .from('eval_results')
    .select('experiment_name, created_at')
    .order('created_at', { ascending: false })
    .limit(1)
    .single();

  if (!latest) return null;

  // Get all scores for that experiment
  const { data: results } = await supabase
    .from('eval_results')
    .select('scores')
    .eq('experiment_name', latest.experiment_name);

  if (!results || results.length === 0) return null;

  const valid = results.filter(
    (r) => (r.scores as EvalResultRow['scores'])?.composite > 0
  );
  const avgComposite = valid.length > 0
    ? Math.round((valid.reduce((s, r) => s + (r.scores as EvalResultRow['scores']).composite, 0) / valid.length) * 100) / 100
    : 0;

  return {
    score: avgComposite,
    experimentName: latest.experiment_name,
    date: latest.created_at,
  };
}
