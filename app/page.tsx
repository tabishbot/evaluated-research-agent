'use client';

import { useEffect, useState, Suspense } from 'react';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/client';
import { useSearchParams, useRouter } from 'next/navigation';

function HomeContent() {
  const [user, setUser] = useState<{ email?: string } | null | undefined>(undefined);
  const searchParams = useSearchParams();
  const router = useRouter();

  useEffect(() => {
    const supabase = createClient();
    const error = searchParams.get('error');

    supabase.auth.getUser().then(({ data }) => {
      // If the user is actually signed in, ignore any leftover error params
      // (OAuth flows can pass through with harmless params even on success)
      if (data.user) {
        setUser({ email: data.user.email || undefined });
        // Clean the URL of any error params
        if (error) {
          window.history.replaceState({}, '', '/');
        }
        return;
      }

      // Not signed in AND there's a real error param → send to login
      if (error) {
        router.replace('/login?error=session_expired');
        return;
      }

      setUser(null);
    });
  }, [searchParams, router]);

  return (
    <main id="main-content" tabIndex={-1} className="flex min-h-dvh flex-col items-center justify-center p-8 focus:outline-none">
      <div className="max-w-2xl text-center space-y-6">
        <h1 className="text-4xl font-bold tracking-tight">
          <span className="text-primary">AI Research Agent</span>
        </h1>
        <p className="text-lg text-muted-foreground">
          An intelligent research assistant for AI, machine learning, and
          technology topics. Powered by web search, a curated knowledge base,
          and tool-calling capabilities.
        </p>

        {/* Auth-aware actions */}
        <div className="pt-4 space-y-4">
          {user === undefined ? (
            // Loading state
            <div className="h-12" />
          ) : user ? (
            // Logged in — "Start Researching" continues as their account
            <>
              <a
                href="/chat"
                className="inline-flex items-center px-6 py-3 rounded-lg bg-primary text-primary-foreground font-medium hover:opacity-90 transition-opacity"
              >
                Start Researching
              </a>
              <p className="text-sm text-muted-foreground">
                Signed in as {user.email}
              </p>
              <div className="flex items-center justify-center text-sm">
                <a
                  href="/chat"
                  className="text-muted-foreground hover:text-foreground transition-colors"
                >
                  Continue as guest
                </a>
              </div>
            </>
          ) : (
            // Not logged in — "Start Researching" continues as guest
            <>
              <a
                href="/chat"
                className="inline-flex items-center px-6 py-3 rounded-lg bg-primary text-primary-foreground font-medium hover:opacity-90 transition-opacity"
              >
                Start Researching
              </a>
              <div className="flex items-center justify-center gap-4 text-sm">
                <a
                  href="/login"
                  className="text-muted-foreground hover:text-foreground transition-colors"
                >
                  Sign in
                </a>
                <span className="text-border">|</span>
                <a
                  href="/signup"
                  className="text-muted-foreground hover:text-foreground transition-colors"
                >
                  Sign up
                </a>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Footer */}
      <footer className="fixed bottom-4 sm:bottom-6 text-xs text-muted-foreground flex gap-4">
        <Link href="/privacy" className="hover:text-foreground transition-colors">Privacy</Link>
        <Link href="/terms" className="hover:text-foreground transition-colors">Terms</Link>
        <Link href="/accessibility" className="hover:text-foreground transition-colors">Accessibility</Link>
        <span>Built by <a href="https://tabishbot.com" className="text-primary hover:underline">Tabish Ali</a></span>
      </footer>
    </main>
  );
}

export default function Home() {
  return (
    <Suspense fallback={<div className="flex min-h-dvh items-center justify-center"><div className="h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent" /></div>}>
      <HomeContent />
    </Suspense>
  );
}
