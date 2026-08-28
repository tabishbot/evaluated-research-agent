'use client';

import { useEffect } from 'react';
import Link from 'next/link';

/**
 * Route-level error boundary.
 *
 * Renders inside the root layout (so it inherits the font + dark theme) when a
 * page or component throws during render or data-fetch. Next.js passes:
 *  - `error`: the thrown error (we log it, but NEVER surface its message/stack
 *    to the user — matches our sanitized-error posture elsewhere)
 *  - `reset`: retries rendering the segment that failed
 */
export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    // Log for debugging (server console / browser console). The user only ever
    // sees the generic message below.
    console.error('[error-boundary]', error);
  }, [error]);

  return (
    <main className="min-h-screen bg-background flex items-center justify-center px-6">
      <div className="max-w-md text-center">
        <p className="text-sm font-mono uppercase tracking-widest text-primary mb-4">
          Something went wrong
        </p>
        <h1 className="text-4xl font-bold text-foreground mb-3">
          An unexpected error occurred
        </h1>
        <p className="text-sm text-muted-foreground leading-relaxed mb-8">
          Sorry about that. The issue has been logged. You can try again, or head
          back home.
        </p>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
          <button
            onClick={reset}
            className="inline-flex items-center justify-center rounded-lg bg-primary px-5 py-2.5 text-sm font-medium text-primary-foreground transition-opacity hover:opacity-90 w-full sm:w-auto"
          >
            Try again
          </button>
          <Link
            href="/"
            className="inline-flex items-center justify-center rounded-lg border border-border px-5 py-2.5 text-sm font-medium text-foreground transition-colors hover:bg-muted w-full sm:w-auto"
          >
            Back to home
          </Link>
        </div>
      </div>
    </main>
  );
}
