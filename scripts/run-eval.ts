/**
 * Evaluation Runner CLI
 *
 * Usage:
 *   npx tsx scripts/run-eval.ts [options]
 *
 * Options:
 *   --experiment <name>   Experiment name (default: "baseline_<timestamp>")
 *   --prompt <version>    Prompt version to test (default: "v2")
 *   --category <cat>      Run only a specific category (optional)
 *   --limit <n>           Limit to first N test cases (optional)
 *   --delay <ms>          Delay between cases in ms (default: 3000)
 *   --compare <name>      Compare against a previous experiment
 *
 * Examples:
 *   npx tsx scripts/run-eval.ts
 *   npx tsx scripts/run-eval.ts --experiment "prompt_v3_test" --prompt v3
 *   npx tsx scripts/run-eval.ts --category calculator --limit 5
 *   npx tsx scripts/run-eval.ts --compare "baseline_20260827"
 */

import { config } from 'dotenv';
config({ path: '.env.local' });
import { runEvaluation, compareExperiments, type EvalTestCase } from '../lib/eval/runner';
import dataset from './eval-dataset.json';

// Parse CLI arguments
const args = process.argv.slice(2);
function getArg(name: string): string | undefined {
  const idx = args.indexOf(`--${name}`);
  if (idx === -1 || idx + 1 >= args.length) return undefined;
  return args[idx + 1];
}

async function main() {
  const compareWith = getArg('compare');

  // If --compare is specified, just compare two experiments
  if (compareWith) {
    const experimentA = compareWith;
    const experimentB = getArg('experiment') || 'latest';
    console.log(`\n📊 Comparing experiments: "${experimentA}" vs "${experimentB}"\n`);

    const comparison = await compareExperiments(experimentA, experimentB);

    console.log(`  ${comparison.experimentA.name}:`);
    console.log(`    Composite: ${comparison.experimentA.avgComposite}`);
    console.log(`    Relevance: ${comparison.experimentA.avgRelevance}`);
    console.log(`    Factuality: ${comparison.experimentA.avgFactuality}`);
    console.log(`    Tool Usage: ${comparison.experimentA.avgToolUsage}`);
    console.log();
    console.log(`  ${comparison.experimentB.name}:`);
    console.log(`    Composite: ${comparison.experimentB.avgComposite}`);
    console.log(`    Relevance: ${comparison.experimentB.avgRelevance}`);
    console.log(`    Factuality: ${comparison.experimentB.avgFactuality}`);
    console.log(`    Tool Usage: ${comparison.experimentB.avgToolUsage}`);
    console.log();
    console.log(`  Delta (B - A):`);
    console.log(`    Composite: ${comparison.delta.composite > 0 ? '+' : ''}${comparison.delta.composite}`);
    console.log(`    Relevance: ${comparison.delta.relevance > 0 ? '+' : ''}${comparison.delta.relevance}`);
    console.log(`    Factuality: ${comparison.delta.factuality > 0 ? '+' : ''}${comparison.delta.factuality}`);
    console.log(`    Tool Usage: ${comparison.delta.tool_usage > 0 ? '+' : ''}${comparison.delta.tool_usage}`);
    console.log();
    return;
  }

  // Run evaluation
  const timestamp = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const experimentName = getArg('experiment') || `baseline_${timestamp}`;
  const promptVersion = getArg('prompt') || 'v2';
  const category = getArg('category');
  const limit = getArg('limit') ? parseInt(getArg('limit')!, 10) : undefined;
  const delay = getArg('delay') ? parseInt(getArg('delay')!, 10) : 3000;

  // Filter test cases
  let testCases: EvalTestCase[] = dataset.cases as EvalTestCase[];
  if (category) {
    testCases = testCases.filter((tc) => tc.category === category);
    console.log(`Filtered to category: ${category} (${testCases.length} cases)`);
  }
  if (limit) {
    testCases = testCases.slice(0, limit);
    console.log(`Limited to ${limit} cases`);
  }

  console.log(`\n🧪 Starting evaluation run`);
  console.log(`   Experiment: ${experimentName}`);
  console.log(`   Prompt: ${promptVersion}`);
  console.log(`   Cases: ${testCases.length}`);
  console.log(`   Delay: ${delay}ms between cases`);
  console.log(`   Estimated time: ~${Math.round((testCases.length * (delay + 10000)) / 60000)} minutes\n`);

  const summary = await runEvaluation({
    experimentName,
    promptVersion,
    testCases,
    delayMs: delay,
    onProgress: (completed, total, result) => {
      const status = result.error ? '❌' : result.scores.composite >= 4 ? '✅' : result.scores.composite >= 3 ? '🟡' : '🔴';
      console.log(
        `  ${status} [${completed}/${total}] ${result.testCaseId} | ` +
        `composite=${result.scores.composite} | ` +
        `rel=${result.scores.relevance} fact=${result.scores.factuality} tool=${result.scores.tool_usage} | ` +
        `${result.latencyMs}ms (${result.model})`
      );
    },
  });

  // Print summary
  console.log(`\n${'═'.repeat(60)}`);
  console.log(`📊 EVALUATION SUMMARY: ${summary.experimentName}`);
  console.log(`${'═'.repeat(60)}`);
  console.log(`  Prompt Version: ${summary.promptVersion}`);
  console.log(`  Total Cases: ${summary.totalCases}`);
  console.log(`  Completed: ${summary.completed}`);
  console.log(`  Failed: ${summary.failed}`);
  console.log();
  console.log(`  📈 Scores (average):`);
  console.log(`     Composite:  ${summary.avgComposite}/5.0`);
  console.log(`     Relevance:  ${summary.avgRelevance}/5.0`);
  console.log(`     Factuality: ${summary.avgFactuality}/5.0`);
  console.log(`     Tool Usage: ${summary.avgToolUsage}/5.0`);
  console.log();
  console.log(`  📂 By Category:`);
  for (const [cat, data] of Object.entries(summary.byCategory)) {
    console.log(`     ${cat}: ${data.avgComposite}/5.0 (${data.count} cases)`);
  }
  console.log(`\n${'═'.repeat(60)}\n`);

  // Print failures if any
  const failures = summary.results.filter((r) => r.scores.composite < 3 && !r.error);
  if (failures.length > 0) {
    console.log(`⚠️  Low-scoring cases (composite < 3.0):`);
    for (const f of failures) {
      console.log(`   - ${f.testCaseId} (${f.category}): ${f.scores.composite}`);
      console.log(`     Input: "${f.input.slice(0, 80)}..."`);
      console.log(`     Reasoning: ${f.scores.reasoning.split('\n')[0]}`);
      console.log();
    }
  }
}

main().catch((err) => {
  console.error('Evaluation failed:', err);
  process.exit(1);
});
