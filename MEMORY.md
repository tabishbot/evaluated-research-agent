# Memory — Evaluated AI Research Agent

## Project Profile

- **Name:** Evaluated AI Research Agent
- **Repo:** github.com/tabishbot/evaluated-research-agent (private)
- **Live:** https://research-agent.tabishbot.com
- **Branch:** main (production)
- **Builder:** tabishbot (Tabish Ali)
- **AI Assistant:** Kiro
- **Git email:** thetabishbot@gmail.com

## Current Status

- **Current Phase:** Phase 3 (COMPLETE) → Phase 4 next
- **Current Task:** Memory & context management
- **Blockers:** None
- **Last Deploy:** Aug 27, 2026 (Vercel, auto-deploy from main)

## Key Decisions

| Date | Decision | Choice | Reasoning |
|------|----------|--------|-----------|
| Aug 26 | Domain | research-agent.tabishbot.com | Matches existing subdomain pattern |
| Aug 26 | LLM | Gemini 3.5 Flash (primary) | Free, 1500 RPD, confirmed working |
| Aug 26 | LLM fallback | GPT-OSS 120B on Groq | Free tier, 1K RPM, auto-fallback |
| Aug 26 | AI SDK | Vercel AI SDK (ai@4.3.19) | Streaming + tool calling built-in |
| Aug 26 | DB | Supabase PostgreSQL + pgvector | Free tier covers all needs |
| Aug 26 | Auth | Supabase Auth (email + Google) | Included free, 50K MAU |
| Aug 26 | Rate limiting | Upstash Redis | Persistent across cold starts |
| Aug 26 | Web search primary | Tavily (1,000/month) | Best quality for AI agents |
| Aug 26 | Web search fallback | Google CSE (100/day) | Backup when Tavily exhausted |
| Aug 26 | Knowledge base | 20-25 curated docs in pgvector | Quality control + eval-testable |
| Aug 26 | Eval judge | Gemini (same API) | Free, demonstrates the concept |
| Aug 26 | Guest access | 10 msg/day, no persistence | Low friction entry |
| Aug 26 | Auth access | 30 msg/hr, full persistence | Reward signup |
| Aug 26 | Admin dashboard | Private (admin-only) | Keep traces/evals hidden |
| Aug 26 | Repo visibility | Private | Protect source code |
| Aug 26 | Theme | Dark only | Matches tabishbot.com brand |
| Aug 26 | Next.js version | 14 (not 15) | Matches existing projects |
| Aug 26 | Tailwind version | 3.4 (not 4) | v4 breaks PostCSS setup with Next 14 |
| Aug 26 | ESLint | v8 (not 9) | v9 conflicts with eslint-config-next@14 |
| Aug 26 | .npmrc | legacy-peer-deps=true | Resolves peer dep conflicts |
| Aug 27 | LLM (revised) | GPT-OSS 120B on Groq (primary) | Gemini free tier reduced to 20 RPD, unusable as primary |
| Aug 27 | LLM fallback (revised) | Gemini 3.5 Flash (fallback only) | Only 20 RPD free, kept as backup |
| Aug 27 | AI SDK (revised) | Vercel AI SDK ai@7.0.79 | v4 didn't support Gemini thought signatures for tools |
| Aug 27 | Embedding model | gemini-embedding-001 (768d) | text-embedding-004 not available on API key |
| Aug 27 | Knowledge base (revised) | 30 curated docs (exceeded plan) | Covered all major AI/ML topics |

## Architecture Decisions

| Decision | Rationale |
|----------|-----------|
| Own agent orchestration (no LangChain) | Understand fundamentals, less complexity, Vercel AI SDK handles it |
| Vercel AI SDK over raw @google/generative-ai | Streaming protocol, useChat hook, tool calling all handled |
| Supabase pgvector over external vector DB | One service, free, 500MB sufficient |
| Gemini 3.5 Flash over 2.0/2.5/1.5 | Only model that works on the fresh API key (others return 404) |
| Groq GPT-OSS over Llama | Llama models moved to Enterprise-only on Groq (June 2026) |
| Upstash Redis over in-memory rate limiting | Persists across Vercel cold starts (learned from resume tool) |
| Tiered search (Tavily → Google CSE) | Maximize quality within free tier budget |
| Upstash Redis over in-memory rate limiting | Persists across Vercel cold starts (learned from resume tool) |
| Tiered search (Tavily → Google CSE) | Maximize quality within free tier budget |
| LLM-as-judge over manual review | Can't manually check every response at scale |
| Dark theme only | Intentional brand choice, reduces complexity |
| AI SDK v7 upgrade over staying on v4 | Gemini 3.x requires thought signatures; only v7 @ai-sdk/google supports it |
| Groq primary over Gemini primary | Gemini free tier reduced to 20 RPD — completely impractical for production |
| Raw Gemini embedding API over AI SDK embed() | text-embedding-004 unavailable; gemini-embedding-001 needs outputDimensionality param |
| react-markdown over custom renderer | Proper markdown rendering (tables, code, links) with minimal code |

## Services & Credentials

| Service | Status | Dashboard |
|---------|--------|-----------|
| Supabase | Active | supabase.com/dashboard |
| Gemini API | Active | aistudio.google.com |
| Tavily | Active | app.tavily.com |
| Google CSE | Active | programmablesearchengine.google.com |
| Upstash Redis | Active | console.upstash.com |
| Vercel | Deployed | vercel.com |
| GitHub | Connected | github.com/tabishbot/evaluated-research-agent |

## Open Items

- [ ] Create Supabase database schema (Phase 1)
- [ ] Set up RLS policies
- [ ] Build auth flow (login/signup/guest)
- [ ] Set ADMIN_USER_ID after first signup
- [ ] Enable Google OAuth in Supabase
- [ ] Configure BigRock DNS CNAME for subdomain (if not auto-detected)

## Important Context for Future Sessions

1. Git email must be `thetabishbot@gmail.com` for Vercel deploys
2. BigRock DNS can take 4-6 hours to propagate
3. `.npmrc` with `legacy-peer-deps=true` is required for builds
4. Tailwind must stay on v3.4 (v4 breaks PostCSS with Next 14)
5. ESLint must stay on v8 (v9 conflicts with eslint-config-next@14)
6. Documentation .md files should be gitignored (matches existing project pattern)
7. Vercel auto-deploys on push to main
8. Supabase project ref: xwhafsabhdkzswkwhvin (note: wh not wf)
9. Upstash region: Mumbai (ap-south-1)
10. Google CSE cx: 40f0e594525794542
11. "Search the entire web" toggle is deprecated in CSE UI but API searches everything anyway
12. ADMIN_USER_ID is empty until first signup — get from Supabase Auth → Users after signing up
13. Only `gemini-3.5-flash` works on the current API key (others return 404 NotFound)
14. Groq Llama models are Enterprise-only since June 2026 — use `openai/gpt-oss-120b` instead
15. Vercel AI SDK is now on v7.0.79 — `ai/react` moved to `@ai-sdk/react`, `parameters` → `inputSchema`, `maxTokens` → `maxOutputTokens`, `maxSteps` → `stopWhen: isStepCount(n)`
16. `NEXT_PUBLIC_` env vars on Vercel must be type "Config" not "Secret"
17. Google OAuth consent screen shows supabase.co URL — normal for free tier
18. Supabase free tier email rate limit: 3/hour (confirmation emails may be slow)
19. Google Cloud free trial expires Nov 17, 2026 — UPI disabled so no accidental charges
20. Cold starts on Vercel can make first request slow — subsequent requests are fast
21. Gemini 3.5 Flash free tier is only 20 RPD now — completely unusable as primary model
22. Gemini 3.x models require "thought signatures" for tool calling — old SDK versions can't do this
23. `gemini-embedding-001` is the available embedding model (not text-embedding-004), outputs 3072d by default, use `outputDimensionality: 768` to match DB
24. AI SDK v7 useChat sends messages with `parts` format, route must use `convertToModelMessages()` to convert
25. Supabase knowledge_docs table needed explicit `GRANT ALL TO service_role` for seed script to work
26. GPT-OSS 120B on Groq supports tool calling and reasoning — confirmed working with AI SDK v7
27. `@ai-sdk/react` is a separate package in v7 (useChat, useCompletion moved out of `ai/react`)

## Session Log

### Aug 26, 2026 — Initial Setup

- Discussed project scope with user: AI/Tech Research Agent
- Finalized decisions: free tier only, Gemini, Supabase, Tavily, dark theme
- Read existing project reference files (tabishbot.com + ats-resume)
- Created full IMPLEMENTATION-PLAN.md
- Created GitHub repo (private): tabishbot/evaluated-research-agent
- Initialized Next.js 14 project with all dependencies
- Created: health endpoint, error handling, rate limiting, validation, Supabase clients
- Fixed: Tailwind v4 → v3.4 (PostCSS plugin moved in v4)
- Fixed: ESLint v9 → v8 (peer dep conflict with eslint-config-next@14)
- Added .npmrc with legacy-peer-deps=true
- User set up all external services:
  - Supabase project (pgvector enabled, Asia-Pacific region)
  - Gemini API key
  - Tavily API key
  - Google CSE (cx: 40f0e594525794542, API key created)
  - Upstash Redis (Mumbai region)
- Deployed to Vercel successfully
- Domain research-agent.tabishbot.com configured
- Created foundation docs (PRD, ARCHITECTURE, RULES, PHASES, MEMORY)

### Aug 26, 2026 — Phase 1: Auth & Database + Phase 2: Streaming Chat

**Phase 1 completed:**
- Created supabase/schema.sql with all 8 tables, RLS policies, indexes, trigger, vector search function
- User ran schema.sql in Supabase SQL Editor — success
- Built middleware.ts (auth refresh + guest session cookie with uuid)
- Built lib/auth.ts (getAuthContext, requireAuth, requireAdmin helpers)
- Built app/api/auth/callback/route.ts (OAuth code exchange)
- Built login and signup pages (email + Google OAuth)
- Updated rate-limit.ts to accept AuthContext (admin bypasses, user 30/hr, guest 10/day)
- User configured Supabase URL Configuration (site URL + redirect URLs)
- User set up Google OAuth (consent screen + client ID + redirect URI)
- Fixed typo in Supabase project URL: `wfhvin` → `whvin`
- Fixed Vercel env vars: NEXT_PUBLIC_ vars must be type "Config" not "Secret"

**Phase 2 completed:**
- Created lib/ai/model.ts and lib/ai/prompts.ts
- Created POST /api/chat with streamText() + rate limiting + error handling
- Created chat page with useChat() hook, message bubbles, typing indicator
- Debugged model issues:
  - gemini-2.0-flash → 404 (retired)
  - gemini-2.5-flash → 404
  - gemini-1.5-flash → 404
  - gemini-2.5-flash-preview-05-20 → 404
  - **gemini-3.5-flash → WORKS**
- Added @ai-sdk/groq for Llama/Groq fallback
  - llama-3.3-70b-versatile → deprecated (Enterprise-only since June 2026)
  - **openai/gpt-oss-120b → available on free tier**
- Fixed: increased maxTokens from 2048 → 4096 (responses were getting cut off)
- Fixed: added copy button on assistant messages (appears on hover)
- Fixed: header shows user email when signed in + sign-out dropdown
- Fixed: maxDuration increased to 60s for streaming
- Confirmed: Google sign-in works (redirects through Supabase URL — normal for free tier)
- Confirmed: email signup shows "check your email" (Supabase sends confirmation)
- Confirmed: "Invalid login credentials" shown for non-existent accounts (correct security behavior)

**Issues discovered and noted:**
- robots.txt returns 404 (bots crawling, need to add in polish phase)
- favicon.ico returns 404 (need to add)
- Google OAuth consent screen shows supabase.co URL (normal for free tier, would need paid plan for custom domain)
- First request after cold start can be slow (Vercel serverless warmup)

**Current state of the live app (research-agent.tabishbot.com):**
- Landing page ✓
- Chat with Gemini 3.5 Flash streaming ✓
- Google OAuth login ✓
- Email signup (with confirmation email) ✓
- Sign-out dropdown ✓
- Copy button on responses ✓
- Rate limiting (Upstash Redis) ✓
- Guest access (no login required) ✓
- Groq fallback configured (GPT-OSS 120B) ✓

### Aug 27, 2026 — Phase 3: Tool Calling

**Phase 3 completed:**
- Created 3 tool files: web-search.ts, knowledge-search.ts, calculator.ts
- Web search: Tavily API primary, Google CSE fallback, quota tracking in profiles table
- Knowledge search: pgvector semantic search via Supabase RPC, Gemini embedding API
- Calculator: mathjs evaluate() with safe scope
- Created 30 curated AI/ML knowledge base documents in knowledge/ directory
- Created seed script (scripts/seed-knowledge.ts) — embeds + inserts into Supabase
- Ran seed script: all 30 docs embedded with gemini-embedding-001 (768 dimensions)
- Wired tools into /api/chat with stopWhen: isStepCount(3)
- Updated system prompt to v2 with tool usage guidelines and citation format
- Added react-markdown + remark-gfm for proper markdown rendering
- Moved copy button below message (always visible, bottom-left)
- Replaced error toast with inline chat error message

**Critical issues discovered and resolved:**
1. `text-embedding-004` not available on API key → switched to `gemini-embedding-001`
2. `gemini-embedding-001` outputs 3072 dimensions by default → set `outputDimensionality: 768`
3. Supabase `knowledge_docs` table needed `GRANT ALL TO service_role` for write access
4. Gemini 3.5 Flash free tier reduced to 20 RPD → switched primary to Groq GPT-OSS 120B
5. Gemini 3.x requires "thought signatures" for tool calling → old @ai-sdk/google@1.x can't do this
6. Upgraded entire AI SDK stack: ai@4.3→7.0, @ai-sdk/google@1.2→4.0, @ai-sdk/groq@1.2→4.0
7. AI SDK v7 breaking changes: parameters→inputSchema, maxTokens→maxOutputTokens, maxSteps→stopWhen, useChat moved to @ai-sdk/react, messages use `parts` format
8. v7 useChat client sends UIMessage format (parts) but streamText needs ModelMessages → added `convertToModelMessages()`
9. `toDataStreamResponse()` → `toUIMessageStreamResponse()` in v7

**Packages added:**
- react-markdown@9.0.1, remark-gfm@4.0.0 (markdown rendering)
- @ai-sdk/react@4.0.82 (useChat hook, split from ai in v5+)
- dotenv, tsx (dev deps for seed script)

**Current state of the live app:**
- Landing page ✓
- Chat with Groq GPT-OSS 120B streaming ✓
- Tool calling: calculator, knowledge search, web search ✓
- Knowledge base: 30 docs embedded in pgvector ✓
- Markdown rendering (tables, code, headers, links) ✓
- Google OAuth login ✓
- Email signup ✓
- Copy button (below message, always visible) ✓
- Inline error messages (in chat, not toast) ✓
- Rate limiting (Upstash Redis) ✓
- Guest access ✓
- Gemini fallback configured (20 RPD limit) ✓
