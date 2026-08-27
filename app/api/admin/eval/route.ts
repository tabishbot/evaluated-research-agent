import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/auth';
import { runEvaluation } from '@/lib/eval/runner';
import type { EvalTestCase } from '@/lib/eval/runner';
import { readFileSync } from 'fs';
import { join } from 'path';

export const maxDuration = 300; // 5 min for full eval run

/**
 * POST /api/admin/eval
 * Triggers an evaluation run using the stored test dataset.
 * Admin-only. Returns the summary when complete.
 *
 * Query params:
 *  - limit: number of cases to run (default: all)
 *  - category: filter by category
 *  - experiment: custom experiment name (default: auto-generated)
 *  - prompt: prompt version (default: v2)
 */
export async function POST(request: Request) {
  const adminCheck = await requireAdmin();
  if (!adminCheck.authorized) {
    return NextResponse.json({ error: adminCheck.error }, { status: 403 });
  }

  try {
    const url = new URL(request.url);
    const limitParam = url.searchParams.get('limit');
    const category = url.searchParams.get('category');
    const experimentName = url.searchParams.get('experiment') || `eval_${Date.now()}`;
    const promptVersion = url.searchParams.get('prompt') || 'v2';

    // Load the eval dataset
    let testCases: EvalTestCase[];
    try {
      const datasetPath = join(process.cwd(), 'scripts', 'eval-dataset.json');
      const raw = readFileSync(datasetPath, 'utf-8');
      testCases = JSON.parse(raw);
    } catch {
      return NextResponse.json(
        { error: 'Eval dataset not found at scripts/eval-dataset.json' },
        { status: 500 }
      );
    }

    // Filter by category if specified
    if (category) {
      testCases = testCases.filter((tc) => tc.category === category);
    }

    // Apply limit
    if (limitParam) {
      const limit = parseInt(limitParam, 10);
      if (!isNaN(limit) && limit > 0) {
        testCases = testCases.slice(0, limit);
      }
    }

    if (testCases.length === 0) {
      return NextResponse.json({ error: 'No test cases match the criteria' }, { status: 400 });
    }

    // Run the evaluation
    const summary = await runEvaluation({
      experimentName,
      promptVersion,
      testCases,
      delayMs: 30000, // 30s between cases for Groq TPM
    });

    // Redirect back to evaluations page if it was a form submit
    const accept = request.headers.get('accept') || '';
    if (accept.includes('text/html')) {
      return NextResponse.redirect(new URL('/admin/evaluations', request.url));
    }

    return NextResponse.json({
      success: true,
      summary: {
        experimentName: summary.experimentName,
        promptVersion: summary.promptVersion,
        totalCases: summary.totalCases,
        completed: summary.completed,
        failed: summary.failed,
        avgComposite: summary.avgComposite,
        avgRelevance: summary.avgRelevance,
        avgFactuality: summary.avgFactuality,
        avgToolUsage: summary.avgToolUsage,
        byCategory: summary.byCategory,
      },
    });
  } catch (error) {
    console.error('[api/admin/eval] Error:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Eval run failed' },
      { status: 500 }
    );
  }
}
