import type { Metadata, Viewport } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
  userScalable: true,
  viewportFit: 'cover',
  themeColor: '#0a0a0b',
};

const inter = Inter({ subsets: ['latin'] });

export const metadata: Metadata = {
  title: {
    default: 'AI Research Agent — Tech & AI Research Assistant',
    template: '%s | AI Research Agent',
  },
  description:
    'An AI research assistant for AI, machine learning, and tech. Searches the web, queries a curated knowledge base, and gives cited answers.',
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_APP_URL || 'https://research-agent.tabishbot.com'
  ),
  alternates: {
    canonical: '/',
  },
  keywords: [
    'AI research assistant',
    'machine learning',
    'artificial intelligence',
    'tech research',
    'AI agent',
    'knowledge base',
    'RAG',
    'tool calling',
  ],
  authors: [{ name: 'Tabish Ali', url: 'https://tabishbot.com' }],
  creator: 'tabishbot',
  openGraph: {
    type: 'website',
    locale: 'en_US',
    url: 'https://research-agent.tabishbot.com',
    siteName: 'AI Research Agent',
    title: 'AI Research Agent — Tech & AI Research Assistant',
    description:
      'An intelligent AI research assistant with web search, knowledge base, tool calling, and memory. Built by tabishbot.',
    images: [
      {
        url: '/opengraph.jpg',
        width: 1200,
        height: 630,
        type: 'image/jpeg',
        alt: 'AI Research Agent — Tech & AI Research Assistant',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'AI Research Agent — Tech & AI Research Assistant',
    description:
      'An intelligent AI research assistant with web search, knowledge base, tool calling, and memory.',
    creator: '@tabishbot',
    images: ['/opengraph.jpg'],
  },
  icons: {
    icon: '/favicon.ico',
    shortcut: '/favicon.ico',
    apple: '/apple-touch-icon.png',
  },
  // manifest is auto-linked by Next from app/manifest.ts (served at /manifest.webmanifest)
  robots: {
    index: true,
    follow: true,
  },
  verification: {
    other: {
      'msvalidate.01': 'AAF1384F0D9C5FE289A5CD827AB711A7',
    },
  },
};

import CookieNotice from '@/app/chat/components/cookie-notice';

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="dark">
      <body className={`${inter.className} bg-background text-foreground`}>
        <a href="#main-content" className="skip-to-content">
          Skip to content
        </a>
        {children}
        <CookieNotice />
      </body>
    </html>
  );
}
