import { createServiceClient } from '@/lib/supabase/server';

/**
 * Prospective Memory (Reminders)
 *
 * Detects future-oriented memory requests like:
 * - "remind me to check GPT-5 benchmarks next week"
 * - "remind me about the ICML deadline tomorrow"
 * - "remind me in 3 days to review the paper"
 *
 * Stores them with a due_at timestamp and retrieves them when due.
 * Since this is serverless (no cron), reminders are checked on each
 * conversation start and injected into the system prompt.
 */

export interface Reminder {
  id: string;
  content: string;
  due_at: string;
  created_at: string;
}

// Time expression patterns
const TIME_PATTERNS: { pattern: RegExp; resolve: (match: RegExpMatchArray) => Date | null }[] = [
  // "in X minutes/hours/days/weeks"
  {
    pattern: /in\s+(\d+)\s+(minute|hour|day|week|month)s?/i,
    resolve: (match) => {
      const amount = parseInt(match[1]);
      const unit = match[2].toLowerCase();
      const now = new Date();
      switch (unit) {
        case 'minute': return new Date(now.getTime() + amount * 60 * 1000);
        case 'hour': return new Date(now.getTime() + amount * 3600 * 1000);
        case 'day': return new Date(now.getTime() + amount * 86400 * 1000);
        case 'week': return new Date(now.getTime() + amount * 7 * 86400 * 1000);
        case 'month': return new Date(now.getTime() + amount * 30 * 86400 * 1000);
        default: return null;
      }
    },
  },
  // "tomorrow"
  {
    pattern: /\btomorrow\b/i,
    resolve: () => {
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 1);
      tomorrow.setHours(9, 0, 0, 0);
      return tomorrow;
    },
  },
  // "next week"
  {
    pattern: /\bnext\s+week\b/i,
    resolve: () => {
      const next = new Date();
      next.setDate(next.getDate() + 7);
      next.setHours(9, 0, 0, 0);
      return next;
    },
  },
  // "next month"
  {
    pattern: /\bnext\s+month\b/i,
    resolve: () => {
      const next = new Date();
      next.setMonth(next.getMonth() + 1);
      next.setHours(9, 0, 0, 0);
      return next;
    },
  },
  // "on Monday/Tuesday/etc."
  {
    pattern: /\bon\s+(monday|tuesday|wednesday|thursday|friday|saturday|sunday)\b/i,
    resolve: (match) => {
      const days = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
      const targetDay = days.indexOf(match[1].toLowerCase());
      const now = new Date();
      const currentDay = now.getDay();
      let daysUntil = targetDay - currentDay;
      if (daysUntil <= 0) daysUntil += 7;
      const target = new Date(now.getTime() + daysUntil * 86400 * 1000);
      target.setHours(9, 0, 0, 0);
      return target;
    },
  },
  // "in a few days" / "in a couple days"
  {
    pattern: /in\s+(?:a\s+few|a\s+couple(?:\s+of)?)\s+(day|week)s?/i,
    resolve: (match) => {
      const unit = match[1].toLowerCase();
      const amount = unit === 'day' ? 3 : 2;
      const now = new Date();
      return new Date(now.getTime() + amount * (unit === 'week' ? 7 : 1) * 86400 * 1000);
    },
  },
];

/**
 * Detect if a message contains a reminder request.
 * Returns the reminder content and due date if found.
 */
export function detectReminder(message: string): { content: string; dueAt: Date } | null {
  // Must contain "remind me" pattern
  const reminderMatch = message.match(
    /(?:please\s+)?remind\s+me\s+(?:to\s+|about\s+|that\s+)?(.+)/i
  );

  if (!reminderMatch) return null;

  const remainder = reminderMatch[1].trim();

  // Try to extract a time expression
  for (const { pattern, resolve } of TIME_PATTERNS) {
    const timeMatch = remainder.match(pattern);
    if (timeMatch) {
      const dueAt = resolve(timeMatch);
      if (!dueAt) continue;

      // Extract the reminder content (remove the time expression)
      const content = remainder
        .replace(pattern, '')
        .replace(/\s{2,}/g, ' ')
        .trim();

      if (content.length < 3) continue;

      return { content, dueAt };
    }
  }

  // Also check if time expression comes before the content
  // "remind me in 3 days to check the results"
  const preTimeMatch = message.match(
    /(?:please\s+)?remind\s+me\s+(.+?)\s+(?:to\s+|about\s+|that\s+)(.+)/i
  );

  if (preTimeMatch) {
    const timeStr = preTimeMatch[1];
    const content = preTimeMatch[2].trim();

    for (const { pattern, resolve } of TIME_PATTERNS) {
      const timeMatch = timeStr.match(pattern);
      if (timeMatch) {
        const dueAt = resolve(timeMatch);
        if (dueAt && content.length >= 3) {
          return { content, dueAt };
        }
      }
    }
  }

  // No time expression found — default to tomorrow 9am
  if (remainder.length >= 3) {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    tomorrow.setHours(9, 0, 0, 0);
    return { content: remainder, dueAt: tomorrow };
  }

  return null;
}

/**
 * Store a reminder in the memories table with type='reminder' and due_at timestamp.
 */
export async function createReminder(params: {
  userId: string;
  content: string;
  dueAt: Date;
  sourceMessageId?: string | null;
}): Promise<boolean> {
  const supabase = createServiceClient();

  const { error } = await supabase.from('memories').insert({
    user_id: params.userId,
    content: params.content,
    type: 'reminder',
    due_at: params.dueAt.toISOString(),
    source_message_id: params.sourceMessageId || null,
  });

  if (error) {
    console.error('[reminder] Create error:', error.message);
    return false;
  }
  return true;
}

/**
 * Get all due reminders for a user (due_at <= now, not yet dismissed).
 * Called at conversation start to inject into system prompt.
 */
export async function getDueReminders(userId: string): Promise<Reminder[]> {
  const supabase = createServiceClient();

  const { data, error } = await supabase
    .from('memories')
    .select('id, content, due_at, created_at')
    .eq('user_id', userId)
    .eq('type', 'reminder')
    .lte('due_at', new Date().toISOString())
    .order('due_at', { ascending: true });

  if (error) {
    console.error('[reminder] Get due error:', error.message);
    return [];
  }

  return data || [];
}

/**
 * Get upcoming reminders for a user (not yet due).
 */
export async function getUpcomingReminders(userId: string): Promise<Reminder[]> {
  const supabase = createServiceClient();

  const { data, error } = await supabase
    .from('memories')
    .select('id, content, due_at, created_at')
    .eq('user_id', userId)
    .eq('type', 'reminder')
    .gt('due_at', new Date().toISOString())
    .order('due_at', { ascending: true });

  if (error) {
    console.error('[reminder] Get upcoming error:', error.message);
    return [];
  }

  return data || [];
}

/**
 * Dismiss (delete) a reminder after it has been shown to the user.
 */
export async function dismissReminder(params: { id: string; userId: string }): Promise<boolean> {
  const supabase = createServiceClient();

  const { error } = await supabase
    .from('memories')
    .delete()
    .eq('id', params.id)
    .eq('user_id', params.userId)
    .eq('type', 'reminder');

  if (error) {
    console.error('[reminder] Dismiss error:', error.message);
    return false;
  }
  return true;
}

/**
 * Format due reminders for system prompt injection.
 * Also dismisses them after injection (one-time notification).
 */
export async function formatAndDismissReminders(userId: string): Promise<string> {
  const reminders = await getDueReminders(userId);
  if (reminders.length === 0) return '';

  const lines = reminders.map((r) => {
    const setDate = new Date(r.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    return `- [Set ${setDate}] ${r.content}`;
  });

  // Dismiss all shown reminders
  for (const r of reminders) {
    await dismissReminder({ id: r.id, userId });
  }

  return lines.join('\n');
}
