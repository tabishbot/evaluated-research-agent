import { streamText, isStepCount } from 'ai';
import type { LanguageModel } from 'ai';
import { getGroqFallbackModels, getGeminiFallbackModels } from '@/lib/ai/model';
import { getSystemPrompt } from '@/lib/ai/prompts';
import { webSearchTool } from '@/lib/ai/tools/web-search';
import { knowledgeSearchTool } from '@/lib/ai/tools/knowledge-search';
import { calculatorTool } from '@/lib/ai/tools/calculator';
import { getHealthyKeyIndices, markKeyFailed, markKeyHealthy } from '@/lib/circuit-breaker';
import { judgeResponse, type JudgeScores } from './judge';
import { createServiceClient } from '@/lib/supabase/server';

/**
 * Evaluation Runner
 *
 * Sends each test case through the agent's core logic (model + tools + system prompt),
 * collects the response and tools used, then scores with the LLM judge.
 * Results are stored in the eval_results table.
 */

export type EvalTestCase = {
  id: string;
  category: string;
  input: string;
  expected_tools: string[];
  expected_behavior: string;
  difficulty: string;
};

export type EvalResult = {
  testCaseId: string;
  category: string;
  input: string;
  response: string;
  toolsUsed: string[];
  scores: JudgeScores;
  latencyMs: number;
  model: string;
  error: string | null;
};

export type EvalRunSummary = {
  experimentName: string;
  promptVersion: string;
  totalCases: number;
  completed: number;
  failed: number;
  avgComposite: number;
  avgRelevance: number;
  avgFactuality: number;
  avgToolUsage: number;
  byCategory: Record<string, { count: number; avgComposite: number }>;
  results: EvalResult[];
};

const tools = {
  web_search: webSearchTool,
  knowledge_search: knowledgeSearchTool,
  calculator: calculatorTool,
};

/**
 * Run a single test case through the agent and get the response.
 */
async function runTestCase(
  testCase: EvalTestCase,
  promptVersion: string
): Promise<{ response: string; toolsUsed: string[]; model: string; latencyMs: number; error: string | null }> {
  const start = Date.now();
  const system = getSystemPrompt(promptVersion);

  // Get available models
  const groqModels = getGroqFallbackModels();
  const geminiModels = getGeminiFallbackModels();
  const healthyIndices = await getHealthyKeyIndices(groqModels.length);
  const modelsToTry: { model: LanguageModel; keyIndex: number; name: string }[] = [
    ...healthyIndices.map((i) => ({ model: groqModels[i], keyIndex: i, name: `groq_key_${i + 1}` })),
    ...geminiModels.map((model, i) => ({ model, keyIndex: -(i + 1), name: `gemini_key_${i + 1}` })),
  ];

  for (const { model, keyIndex, name } of modelsToTry) {
    try {
      const result = await streamText({
        model,
        system,
        messages: [{ role: 'user', content: testCase.input }],
        tools,
        stopWhen: isStepCount(3),
        maxOutputTokens: 2048,
        temperature: 0.7,
        timeout: 45000,
        maxRetries: 0,
      });

      // Consume the full response
      const text = await result.text;

      // If response is empty, this model likely failed mid-stream — try next
      if (!text || text.trim().length === 0) {
        if (keyIndex >= 0) markKeyFailed(keyIndex);
        continue;
      }

      const steps = await result.steps;

      // Extract tools used
      const toolsUsed: string[] = [];
      if (steps) {
        for (const step of steps) {
          if (step.toolCalls) {
            for (const tc of step.toolCalls) {
              if (!toolsUsed.includes(tc.toolName)) {
                toolsUsed.push(tc.toolName);
              }
            }
          }
        }
      }

      if (keyIndex >= 0) markKeyHealthy(keyIndex);

      return {
        response: text || '',
        toolsUsed,
        model: name,
        latencyMs: Date.now() - start,
        error: null,
      };
    } catch (error) {
      const msg = error instanceof Error ? error.message : String(error);
      if (keyIndex >= 0 && (msg.includes('429') || msg.includes('rate_limit'))) {
        markKeyFailed(keyIndex);
      }
      // Try next model
      continue;
    }
  }

  // All models failed
  return {
    response: '',
    toolsUsed: [],
    model: 'none',
    latencyMs: Date.now() - start,
    error: 'All models failed',
  };
}

/**
 * Run the full evaluation dataset and score results.
 */
export async function runEvaluation(params: {
  experimentName: string;
  promptVersion: string;
  testCases: EvalTestCase[];
  delayMs?: number; // Delay between cases to avoid rate limits
  onProgress?: (completed: number, total: number, result: EvalResult) => void;
}): Promise<EvalRunSummary> {
  const { experimentName, promptVersion, testCases, delayMs = 3000, onProgress } = params;
  const results: EvalResult[] = [];

  for (let i = 0; i < testCases.length; i++) {
    const testCase = testCases[i];
    console.log(`[eval] Running case ${i + 1}/${testCases.length}: ${testCase.id} (${testCase.category})`);

    // Run the test case
    const agentResult = await runTestCase(testCase, promptVersion);

    // Score with judge (skip if agent errored)
    let scores: JudgeScores;
    if (agentResult.error) {
      scores = {
        relevance: 0,
        factuality: 0,
        tool_usage: 0,
        composite: 0,
        reasoning: `Agent error: ${agentResult.error}`,
      };
    } else {
      scores = await judgeResponse({
        input: testCase.input,
        response: agentResult.response,
        expectedBehavior: testCase.expected_behavior,
        expectedTools: testCase.expected_tools,
        toolsUsed: agentResult.toolsUsed,
        category: testCase.category,
      });
    }

    const evalResult: EvalResult = {
      testCaseId: testCase.id,
      category: testCase.category,
      input: testCase.input,
      response: agentResult.response,
      toolsUsed: agentResult.toolsUsed,
      scores,
      latencyMs: agentResult.latencyMs,
      model: agentResult.model,
      error: agentResult.error,
    };

    results.push(evalResult);
    onProgress?.(i + 1, testCases.length, evalResult);

    // Save individual result to DB
    await saveEvalResult({
      experimentName,
      promptVersion,
      testCaseId: testCase.id,
      category: testCase.category,
      input: testCase.input,
      agentResponse: agentResult.response,
      scores,
      judgeModel: 'gemini-3.5-flash',
    });

    // Delay between cases to avoid rate limits
    if (i < testCases.length - 1 && delayMs > 0) {
      await sleep(delayMs);
    }
  }

  // Compute summary
  const completed = results.filter((r) => !r.error);
  const failed = results.filter((r) => !!r.error);

  const validScores = completed.filter((r) => r.scores.composite > 0);
  const avgComposite = validScores.length > 0
    ? validScores.reduce((sum, r) => sum + r.scores.composite, 0) / validScores.length
    : 0;
  const avgRelevance = validScores.length > 0
    ? validScores.reduce((sum, r) => sum + r.scores.relevance, 0) / validScores.length
    : 0;
  const avgFactuality = validScores.length > 0
    ? validScores.reduce((sum, r) => sum + r.scores.factuality, 0) / validScores.length
    : 0;
  const avgToolUsage = validScores.length > 0
    ? validScores.reduce((sum, r) => sum + r.scores.tool_usage, 0) / validScores.length
    : 0;

  // By category
  const byCategory: Record<string, { count: number; avgComposite: number }> = {};
  for (const r of validScores) {
    if (!byCategory[r.category]) {
      byCategory[r.category] = { count: 0, avgComposite: 0 };
    }
    byCategory[r.category].count++;
    byCategory[r.category].avgComposite += r.scores.composite;
  }
  for (const cat of Object.keys(byCategory)) {
    byCategory[cat].avgComposite = Math.round((byCategory[cat].avgComposite / byCategory[cat].count) * 100) / 100;
  }

  return {
    experimentName,
    promptVersion,
    totalCases: testCases.length,
    completed: completed.length,
    failed: failed.length,
    avgComposite: Math.round(avgComposite * 100) / 100,
    avgRelevance: Math.round(avgRelevance * 100) / 100,
    avgFactuality: Math.round(avgFactuality * 100) / 100,
    avgToolUsage: Math.round(avgToolUsage * 100) / 100,
    byCategory,
    results,
  };
}

/**
 * Save a single eval result to the database.
 */
async function saveEvalResult(params: {
  experimentName: string;
  promptVersion: string;
  testCaseId: string;
  category: string;
  input: string;
  agentResponse: string;
  scores: JudgeScores;
  judgeModel: string;
}): Promise<void> {
  try {
    const supabase = createServiceClient();

    const { error } = await supabase.from('eval_results').insert({
      experiment_name: params.experimentName,
      prompt_version: params.promptVersion,
      test_case_id: params.testCaseId,
      category: params.category,
      input: params.input,
      agent_response: params.agentResponse,
      scores: params.scores,
      judge_model: params.judgeModel,
    });

    if (error) {
      console.error(`[eval] Save error for ${params.testCaseId}:`, error.message);
    }
  } catch (err) {
    console.error(`[eval] Save exception for ${params.testCaseId}:`, err);
  }
}

/**
 * Compare two experiment runs.
 */
export async function compareExperiments(
  experimentA: string,
  experimentB: string
): Promise<{
  experimentA: { name: string; avgComposite: number; avgRelevance: number; avgFactuality: number; avgToolUsage: number };
  experimentB: { name: string; avgComposite: number; avgRelevance: number; avgFactuality: number; avgToolUsage: number };
  delta: { composite: number; relevance: number; factuality: number; tool_usage: number };
}> {
  const supabase = createServiceClient();

  const [resA, resB] = await Promise.all([
    supabase.from('eval_results').select('scores').eq('experiment_name', experimentA),
    supabase.from('eval_results').select('scores').eq('experiment_name', experimentB),
  ]);

  function avgScores(data: { scores: JudgeScores }[] | null) {
    if (!data || data.length === 0) return { avgComposite: 0, avgRelevance: 0, avgFactuality: 0, avgToolUsage: 0 };
    const valid = data.filter((d) => d.scores && d.scores.composite > 0);
    if (valid.length === 0) return { avgComposite: 0, avgRelevance: 0, avgFactuality: 0, avgToolUsage: 0 };
    return {
      avgComposite: Math.round((valid.reduce((s, d) => s + d.scores.composite, 0) / valid.length) * 100) / 100,
      avgRelevance: Math.round((valid.reduce((s, d) => s + d.scores.relevance, 0) / valid.length) * 100) / 100,
      avgFactuality: Math.round((valid.reduce((s, d) => s + d.scores.factuality, 0) / valid.length) * 100) / 100,
      avgToolUsage: Math.round((valid.reduce((s, d) => s + d.scores.tool_usage, 0) / valid.length) * 100) / 100,
    };
  }

  const scoresA = avgScores(resA.data as { scores: JudgeScores }[] | null);
  const scoresB = avgScores(resB.data as { scores: JudgeScores }[] | null);

  return {
    experimentA: { name: experimentA, ...scoresA },
    experimentB: { name: experimentB, ...scoresB },
    delta: {
      composite: Math.round((scoresB.avgComposite - scoresA.avgComposite) * 100) / 100,
      relevance: Math.round((scoresB.avgRelevance - scoresA.avgRelevance) * 100) / 100,
      factuality: Math.round((scoresB.avgFactuality - scoresA.avgFactuality) * 100) / 100,
      tool_usage: Math.round((scoresB.avgToolUsage - scoresA.avgToolUsage) * 100) / 100,
    },
  };
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
