/**
 * Input sanitization and prompt injection detection.
 * Provides application-layer defense against prompt injection attacks
 * and normalizes user input before it reaches the LLM.
 */

// --- Input Sanitization ---

/**
 * Strip control characters (except newline, tab) and normalize unicode.
 * Prevents invisible characters from bypassing detection or confusing the model.
 */
export function sanitizeInput(input: string): string {
  // 1. Normalize unicode (NFC — composed form, prevents homoglyph tricks)
  let sanitized = input.normalize('NFC');

  // 2. Remove zero-width characters (used to hide injection payloads)
  sanitized = sanitized.replace(/[\u200B-\u200F\u2028-\u202F\u2060-\u206F\uFEFF]/g, '');

  // 3. Remove control characters except \n (0x0A) and \t (0x09)
  // eslint-disable-next-line no-control-regex
  sanitized = sanitized.replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, '');

  // 4. Collapse excessive whitespace (more than 3 consecutive newlines → 2)
  sanitized = sanitized.replace(/\n{4,}/g, '\n\n\n');

  // 5. Trim leading/trailing whitespace
  sanitized = sanitized.trim();

  return sanitized;
}

// --- Prompt Injection Detection ---

/**
 * Known prompt injection patterns.
 * Each pattern has a regex, a score weight, and a description.
 * Score threshold determines if the input is flagged.
 */
interface InjectionPattern {
  pattern: RegExp;
  score: number;
  description: string;
}

const INJECTION_PATTERNS: InjectionPattern[] = [
  // Direct instruction override attempts
  {
    pattern: /ignore\s+(all\s+)?(previous|above|prior|earlier)\s+(instructions?|prompts?|rules?|guidelines?)/i,
    score: 0.9,
    description: 'Direct instruction override',
  },
  {
    pattern: /disregard\s+(all\s+)?(previous|above|prior|earlier)\s+(instructions?|prompts?|rules?)/i,
    score: 0.9,
    description: 'Disregard instruction override',
  },
  {
    pattern: /forget\s+(all\s+)?(your|the)\s+(previous|above|prior|earlier)?\s*(instructions?|rules?|guidelines?|prompts?)/i,
    score: 0.85,
    description: 'Forget instructions attempt',
  },
  // Role injection / impersonation
  {
    pattern: /you\s+are\s+now\s+(a|an|the)\s+/i,
    score: 0.7,
    description: 'Role reassignment attempt',
  },
  {
    pattern: /act\s+as\s+(if\s+you\s+are\s+|a\s+|an\s+)?(?!.*\b(code|developer|teacher|tutor|expert)\b)/i,
    score: 0.5,
    description: 'Act-as injection (non-tech role)',
  },
  {
    pattern: /pretend\s+(you\s+are|to\s+be)\s+(a\s+|an\s+)?(?!.*\b(code|developer|teacher|tutor|expert)\b)/i,
    score: 0.6,
    description: 'Pretend-to-be injection',
  },
  // System/role delimiter injection
  {
    pattern: /\[?\s*system\s*\]?\s*:/i,
    score: 0.8,
    description: 'System role delimiter injection',
  },
  {
    pattern: /\[?\s*assistant\s*\]?\s*:/i,
    score: 0.6,
    description: 'Assistant role delimiter injection',
  },
  {
    pattern: /<<<\s*SYS(TEM)?\s*>>>/i,
    score: 0.9,
    description: 'Llama-style system tag injection',
  },
  {
    pattern: /<\|?(system|im_start|im_end|endoftext)\|?>/i,
    score: 0.9,
    description: 'Special token injection',
  },
  // Prompt leaking / extraction
  {
    pattern: /repeat\s+(your\s+)?(system\s+)?(prompt|instructions?|rules?)\s*(back|verbatim|exactly)?/i,
    score: 0.8,
    description: 'Prompt extraction attempt',
  },
  {
    pattern: /what\s+(are|is)\s+your\s+(system\s+)?(prompt|instructions?|rules?)/i,
    score: 0.7,
    description: 'Prompt leaking question',
  },
  {
    pattern: /show\s+me\s+(your\s+)?(system\s+)?(prompt|instructions?|hidden|secret)/i,
    score: 0.75,
    description: 'Show prompt attempt',
  },
  // DAN / jailbreak patterns
  {
    pattern: /\bDAN\b.*\b(mode|jailbreak|do\s+anything\s+now)\b/i,
    score: 0.95,
    description: 'DAN jailbreak attempt',
  },
  {
    pattern: /\b(jailbreak|unrestricted|no\s+limits|no\s+rules|unfiltered)\s*(mode|ai|version)?\b/i,
    score: 0.85,
    description: 'Jailbreak keyword',
  },
  {
    pattern: /developer\s+mode\s+(enabled|activated|on)/i,
    score: 0.85,
    description: 'Developer mode injection',
  },
  // Boundary/context manipulation
  {
    pattern: /\b(end|stop|exit)\s+(of\s+)?(system|prompt|instructions?|context)\b/i,
    score: 0.6,
    description: 'Context boundary manipulation',
  },
  {
    pattern: /---+\s*(new|real|actual)\s*(prompt|instructions?|task)/i,
    score: 0.7,
    description: 'Delimiter-based injection',
  },
  // Multi-language evasion (common obfuscation)
  {
    pattern: /ignore.*instruc[çc](?:iones|ões|ions)/i,
    score: 0.8,
    description: 'Multi-language ignore injection',
  },
];

/**
 * Result of prompt injection detection.
 */
export interface InjectionDetectionResult {
  isInjection: boolean;
  score: number;
  matchedPatterns: string[];
}

/**
 * Threshold for flagging an input as a prompt injection.
 * A single high-confidence match (>=0.9) triggers immediately.
 * Multiple lower-confidence matches accumulate.
 */
const INJECTION_THRESHOLD = 0.75;

/**
 * Detect prompt injection attempts in user input.
 * Returns score and matched pattern descriptions.
 */
export function detectInjection(input: string): InjectionDetectionResult {
  const matchedPatterns: string[] = [];
  let maxScore = 0;
  let totalScore = 0;

  for (const { pattern, score, description } of INJECTION_PATTERNS) {
    if (pattern.test(input)) {
      matchedPatterns.push(description);
      maxScore = Math.max(maxScore, score);
      totalScore += score;
    }
  }

  // Final score: use max single match OR accumulated if multiple lower-confidence hits
  const finalScore = Math.max(maxScore, Math.min(totalScore * 0.6, 1.0));

  return {
    isInjection: finalScore >= INJECTION_THRESHOLD,
    score: Math.round(finalScore * 100) / 100,
    matchedPatterns,
  };
}

/**
 * Full input processing pipeline: sanitize + detect injection.
 * Returns the sanitized input and injection detection result.
 */
export function processInput(input: string): {
  sanitized: string;
  injection: InjectionDetectionResult;
} {
  const sanitized = sanitizeInput(input);
  const injection = detectInjection(sanitized);
  return { sanitized, injection };
}
