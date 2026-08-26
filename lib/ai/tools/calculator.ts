import { tool } from 'ai';
import { z } from 'zod';
import { evaluate } from 'mathjs';

/**
 * Calculator Tool — Safe math evaluation using mathjs.
 *
 * Supports: arithmetic, algebra, statistics, unit conversions,
 * trigonometry, logarithms, and more.
 *
 * Security: mathjs evaluate() with no custom scope prevents
 * arbitrary code execution.
 */

export const calculatorTool = tool({
  description:
    'Perform mathematical calculations. Supports arithmetic, algebra, trigonometry, logarithms, statistics, unit conversions, and more. Use this whenever the user asks you to compute something numerical.',
  inputSchema: z.object({
    expression: z
      .string()
      .min(1)
      .max(500)
      .describe(
        'The mathematical expression to evaluate. Examples: "2^10", "sqrt(144)", "sin(pi/4)", "100 km to miles", "mean(1,2,3,4,5)"'
      ),
  }),
  execute: async ({ expression }) => {
    try {
      // Evaluate with empty scope (no access to external state)
      const result = evaluate(expression);

      // Handle different result types
      let formattedResult: string;
      if (typeof result === 'object' && result !== null) {
        // Matrix, complex number, unit, etc.
        formattedResult = result.toString();
      } else {
        formattedResult = String(result);
      }

      return {
        success: true,
        expression,
        result: formattedResult,
      };
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unknown error';
      return {
        success: false,
        expression,
        result: null,
        error: `Could not evaluate "${expression}": ${message}`,
      };
    }
  },
});
