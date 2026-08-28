'use client';

import { useEffect } from 'react';

/**
 * Global error boundary — the last line of defense.
 *
 * This ONLY renders when the ROOT layout itself throws. Because the root layout
 * has failed, this component must provide its own <html> and <body>, and it
 * cannot rely on the layout's font or on Tailwind utilities being applied. So
 * the dark-themed look is reproduced with inline styles using the same HSL
 * tokens as globals.css, guaranteeing it renders correctly in isolation.
 *
 * As with the route-level boundary, the underlying error is logged but never
 * shown to the user.
 */
export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error('[global-error-boundary]', error);
  }, [error]);

  // Theme tokens mirrored from globals.css (:root) so this renders correctly
  // even though the root layout / stylesheet may not have loaded.
  const bg = 'hsl(240 10% 4%)';
  const fg = 'hsl(0 0% 95%)';
  const primary = 'hsl(185 80% 55%)';
  const primaryFg = 'hsl(240 10% 4%)';
  const muted = 'hsl(240 5% 65%)';
  const border = 'hsl(240 5% 20%)';

  return (
    <html lang="en">
      <body
        style={{
          margin: 0,
          minHeight: '100vh',
          background: bg,
          color: fg,
          fontFamily:
            "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif",
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '24px',
        }}
      >
        <div style={{ maxWidth: '28rem', textAlign: 'center' }}>
          <p
            style={{
              fontSize: '0.875rem',
              textTransform: 'uppercase',
              letterSpacing: '0.15em',
              color: primary,
              margin: '0 0 1rem',
              fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
            }}
          >
            Something went wrong
          </p>
          <h1 style={{ fontSize: '2.25rem', fontWeight: 700, margin: '0 0 0.75rem' }}>
            An unexpected error occurred
          </h1>
          <p
            style={{
              fontSize: '0.875rem',
              lineHeight: 1.6,
              color: muted,
              margin: '0 0 2rem',
            }}
          >
            Sorry about that. The issue has been logged. You can try again, or
            reload the page.
          </p>

          <div
            style={{
              display: 'flex',
              gap: '0.75rem',
              justifyContent: 'center',
              flexWrap: 'wrap',
            }}
          >
            <button
              onClick={reset}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                borderRadius: '0.5rem',
                background: primary,
                color: primaryFg,
                border: 'none',
                padding: '0.625rem 1.25rem',
                fontSize: '0.875rem',
                fontWeight: 500,
                cursor: 'pointer',
              }}
            >
              Try again
            </button>
            {/* Intentional plain anchor: global-error renders its own <html>
                outside the app tree after the root layout crashed, so a hard
                navigation is the correct, robust choice (next/link would rely
                on the very router context that has failed). */}
            {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
            <a
              href="/"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                borderRadius: '0.5rem',
                border: `1px solid ${border}`,
                color: fg,
                padding: '0.625rem 1.25rem',
                fontSize: '0.875rem',
                fontWeight: 500,
                textDecoration: 'none',
              }}
            >
              Back to home
            </a>
          </div>
        </div>
      </body>
    </html>
  );
}
