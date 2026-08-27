import { createMemory, deleteMemoryByContent } from '@/lib/db/memories';

export type MemoryAction = {
  type: 'remember' | 'forget';
  content: string;
};

/**
 * Detect "remember X" and "forget X" patterns in user messages.
 * Returns extracted memory actions or null if no memory command found.
 *
 * Patterns recognized:
 * - "remember that I prefer Python"
 * - "remember: I'm working on a RAG project"
 * - "please remember my name is Tabish"
 * - "forget that I prefer Python"
 * - "forget my name"
 * - "don't remember X" → treated as forget
 */
export function detectMemoryCommands(message: string): MemoryAction[] {
  const actions: MemoryAction[] = [];
  const lines = message.split('\n');

  for (const line of lines) {
    const trimmed = line.trim();

    // "forget" patterns
    const forgetPatterns = [
      /^(?:please\s+)?forget\s+(?:that\s+)?(.+)/i,
      /^(?:please\s+)?don'?t\s+remember\s+(?:that\s+)?(.+)/i,
      /^(?:please\s+)?remove\s+(?:the\s+)?memory\s+(?:about\s+|that\s+)?(.+)/i,
    ];

    for (const pattern of forgetPatterns) {
      const match = trimmed.match(pattern);
      if (match && match[1]) {
        actions.push({ type: 'forget', content: match[1].trim() });
        break;
      }
    }

    // "remember" patterns (only if no forget was matched for this line)
    if (!actions.some((a) => a.content === trimmed)) {
      const rememberPatterns = [
        /^(?:please\s+)?remember\s+(?:that\s+)?(.+)/i,
        /^(?:please\s+)?remember:\s*(.+)/i,
        /^(?:please\s+)?keep\s+in\s+mind\s+(?:that\s+)?(.+)/i,
        /^(?:please\s+)?note\s+(?:that\s+)?(.+)/i,
      ];

      for (const pattern of rememberPatterns) {
        const match = trimmed.match(pattern);
        if (match && match[1]) {
          const content = match[1].trim();
          // Don't store if it's too short or looks like a question
          if (content.length > 3 && !content.endsWith('?')) {
            actions.push({ type: 'remember', content });
          }
          break;
        }
      }
    }
  }

  return actions;
}

/**
 * Process memory actions: save or delete memories.
 * Returns a summary of what was done (for the AI to acknowledge).
 */
export async function processMemoryActions(params: {
  userId: string;
  actions: MemoryAction[];
  sourceMessageId?: string | null;
}): Promise<string[]> {
  const results: string[] = [];

  for (const action of params.actions) {
    if (action.type === 'remember') {
      const memory = await createMemory({
        userId: params.userId,
        content: action.content,
        sourceMessageId: params.sourceMessageId,
      });
      if (memory) {
        results.push(`Remembered: "${action.content}"`);
      } else {
        results.push(`Failed to save memory: "${action.content}"`);
      }
    } else if (action.type === 'forget') {
      const deleted = await deleteMemoryByContent({
        userId: params.userId,
        contentFragment: action.content,
      });
      if (deleted) {
        results.push(`Forgot: "${action.content}"`);
      } else {
        results.push(`No matching memory found for: "${action.content}"`);
      }
    }
  }

  return results;
}

/**
 * Check if a message is primarily a memory command (vs a normal question).
 * If the entire message is just "remember X", we should still respond naturally
 * but also save the memory.
 */
export function isMemoryOnlyMessage(message: string): boolean {
  const trimmed = message.trim();
  // Single line that's entirely a remember/forget command
  const patterns = [
    /^(?:please\s+)?(?:remember|forget|don'?t\s+remember|remove\s+(?:the\s+)?memory)\s/i,
    /^(?:please\s+)?(?:keep\s+in\s+mind|note\s+that)\s/i,
  ];
  return patterns.some((p) => p.test(trimmed));
}
