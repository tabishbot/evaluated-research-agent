import { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = {
  title: 'Accessibility Statement',
};

export default function AccessibilityPage() {
  return (
    <div className="min-h-screen bg-background">
      <div className="mx-auto max-w-3xl px-6 py-16">
        <h1 className="text-3xl font-bold text-foreground mb-2">Accessibility Statement</h1>
        <p className="text-sm text-muted-foreground mb-8">Last updated: August 28, 2026</p>

        <div className="space-y-8 text-sm text-muted-foreground leading-relaxed">
          <section>
            <h2 className="text-lg font-semibold text-foreground mb-3">1. Our Commitment</h2>
            <p>
              AI Research Agent aims to be usable by as many people as possible, including those who
              rely on assistive technologies. We work toward conformance with the{' '}
              <a
                href="https://www.w3.org/WAI/WCAG21/quickref/"
                target="_blank"
                rel="noopener noreferrer"
                className="text-primary underline"
              >
                Web Content Accessibility Guidelines (WCAG) 2.1
              </a>{' '}
              at the AA level.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-foreground mb-3">2. Conformance Status</h2>
            <p className="mb-2">
              This is a personal portfolio project. We describe its status honestly rather than
              claiming formal certification:
            </p>
            <ul className="list-disc pl-5 space-y-2">
              <li>Automated testing (Lighthouse) reports an accessibility score of 100/100.</li>
              <li>Text and interface color contrast meets or exceeds WCAG AA, and most combinations meet the stricter AAA ratio.</li>
              <li>Interactive controls are keyboard reachable, have visible focus indicators, and icon-only buttons carry accessible labels.</li>
              <li>A &ldquo;skip to content&rdquo; link is provided as the first focusable element on each page.</li>
              <li>Menus and dropdowns can be dismissed with the <code className="text-primary">Escape</code> key, and focus returns to the control that opened them.</li>
              <li>Assistant responses are announced to screen readers via a live region once each reply completes, and the chat status is announced while a reply is in progress.</li>
              <li>Animations respect the <code className="text-primary">prefers-reduced-motion</code> setting.</li>
              <li>
                A partial manual screen-reader pass (VoiceOver) has been performed covering keyboard
                navigation, controls, and response announcements. A full formal audit across all
                assistive technologies has not been completed, so we describe the project as{' '}
                <strong className="text-foreground">substantially conformant</strong> with WCAG 2.1 AA
                rather than formally certified.
              </li>
            </ul>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-foreground mb-3">3. Known Limitations</h2>
            <ul className="list-disc pl-5 space-y-2">
              <li>The interface is dark-theme only; a light theme is not currently offered.</li>
              <li>Testing to date has focused on VoiceOver; other screen readers (NVDA, JAWS) have not been formally verified.</li>
            </ul>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-foreground mb-3">4. Feedback</h2>
            <p>
              If you encounter an accessibility barrier, please let us know so we can address it.
              Contact{' '}
              <a href="mailto:support@tabishbot.com" className="text-primary underline">
                support@tabishbot.com
              </a>{' '}
              with a description of the issue and the page where you found it. We aim to respond
              within a reasonable timeframe.
            </p>
          </section>
        </div>

        <div className="mt-12 pt-6 border-t border-border">
          <Link href="/" className="text-sm text-primary underline">&larr; Back to home</Link>
        </div>
      </div>
    </div>
  );
}
