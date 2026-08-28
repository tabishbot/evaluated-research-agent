import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = {
  title: 'Page Not Found',
  robots: { index: false, follow: false },
};

export default function NotFound() {
  return (
    <main className="min-h-screen bg-background flex items-center justify-center px-6">
      <div className="max-w-md text-center">
        <p className="text-sm font-mono uppercase tracking-widest text-primary mb-4">
          Error 404
        </p>
        <h1 className="text-4xl font-bold text-foreground mb-3">
          Page not found
        </h1>
        <p className="text-sm text-muted-foreground leading-relaxed mb-8">
          The page you&rsquo;re looking for doesn&rsquo;t exist or may have moved.
          Let&rsquo;s get you back on track.
        </p>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
          <Link
            href="/"
            className="inline-flex items-center justify-center rounded-lg bg-primary px-5 py-2.5 text-sm font-medium text-primary-foreground transition-opacity hover:opacity-90 w-full sm:w-auto"
          >
            Back to home
          </Link>
          <Link
            href="/chat"
            className="inline-flex items-center justify-center rounded-lg border border-border px-5 py-2.5 text-sm font-medium text-foreground transition-colors hover:bg-muted w-full sm:w-auto"
          >
            Open the research agent
          </Link>
        </div>
      </div>
    </main>
  );
}
