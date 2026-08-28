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

- **Current Phase:** Phase 8 COMPLETE + post-launch hardening (audit fixes, perf, a11y, mobile) all done
- **Current Task:** Project complete and hardened; live and stable
- **Blockers:** None
- **Last Deploy:** Aug 28, 2026 (Vercel, auto-deploy from main) — HEAD `fd9608d`

## Key Decisions

| Date | Decision | Choice | Reasoning |
|------|----------|--------|-----------|
| Aug 26 | Domain | research-agent.tabishbot.com | Matches existing subdomain pattern |
| Aug 26 | DB | Supabase PostgreSQL + pgvector | Free tier covers all needs |
| Aug 26 | Auth | Supabase Auth (email + Google) | Included free, 50K MAU |
| Aug 26 | Rate limiting | Upstash Redis | Persistent across cold starts |
| Aug 26 | Web search primary | Tavily (1,000/month) | Best quality for AI agents |
| Aug 26 | Web search fallback | Google CSE (100/day) | Backup when Tavily exhausted |
| Aug 26 | Eval judge | Gemini (same API) | Free, demonstrates the concept |
| Aug 26 | Guest access | 10 msg/day, no persistence | Low friction entry |
| Aug 26 | Auth access | 60 msg/hr, full persistence | Reward signup |
| Aug 26 | Admin dashboard | Private (admin-only) | Keep traces/evals hidden |
| Aug 26 | Repo visibility | Private | Protect source code |
| Aug 26 | Theme | Dark only | Matches tabishbot.com brand |
| Aug 26 | Next.js version | 14 (not 15) | Matches existing projects — SUPERSEDED Aug 28: upgraded to Next 15 + React 19 (see session log) |
| Aug 26 | Tailwind version | 3.4 (not 4) | v4 breaks PostCSS setup with Next 14 |
| Aug 26 | ESLint | v8 (not 9) | v9 conflicts with eslint-config-next@14 |
| Aug 26 | .npmrc | legacy-peer-deps=true | Resolves peer dep conflicts |
| Aug 27 | LLM (final) | GPT-OSS 20B on Groq (primary) | Fast (1000 t/s), token-efficient, tool calling works |
| Aug 28 | Gemini keys | GOOGLE_GENERATIVE_AI_API_KEY + GOOGLE_GENERATIVE_AI_API_KEYS (comma) | Multi-key rotation for fallback/embeddings/eval; separate GCP projects add quota |
| Aug 27 | LLM fallback | 5 Groq API keys + Gemini last resort | Multi-key rotation for reliability |
| Aug 27 | AI SDK (final) | Vercel AI SDK ai@7.0.79 | Required for Gemini thought signatures + tool calling |
| Aug 27 | Embedding model | gemini-embedding-001 (768d) | Only available model on API key |
| Aug 27 | Knowledge base | 30 curated AI/ML docs in pgvector | Covers all major topics |
| Aug 27 | Circuit breaker | Upstash Redis, 5min cooldown | Skip exhausted Groq keys instantly |
| Aug 27 | Semantic cache | Cosine similarity 0.92 threshold, 50 entries | Catches rephrased queries |
| Aug 27 | Response cache | Exact match 1h TTL, semantic 2h TTL | Eliminates repeated Groq calls |
| Aug 27 | Streaming | Real-time pipe (not buffer-flush) | Buffer killed perceived speed |
| Aug 27 | Profile icon | First-letter avatar instead of email text | Fixes mobile header overflow |
| Aug 27 | Tracing | Custom Trace class → Supabase traces table | Full observability without external service |
| Aug 27 | Eval judge | Gemini 3.5 Flash with generateObject | Structured scoring, low temperature (0.1) |
| Aug 27 | Eval scoring | Composite: 0.4R + 0.3F + 0.3T (1-5 scale) | Balanced relevance, factuality, tool usage |
| Aug 27 | Episodic memory | Store summaries with embeddings in memories table | Cross-session recall via semantic search |
| Aug 27 | Background extraction | chatModel auto-detects preferences post-conversation | User doesn't need to say "remember" |
| Aug 27 | Circuit breaker cooldown | 60 seconds (was 300s) | Matches Groq TPM reset window |
| Aug 27 | Stream buffering | Buffer all chunks before sending to client | Enables retry on mid-stream 429 |
| Aug 27 | Cache write condition | Only cache first message in new conversation | Prevents short multi-turn responses overwriting cache |
| Aug 27 | Cache conversation | Create conversation + save messages on cache hit | Cached responses appear in sidebar history |
| Aug 28 | Admin dashboard route | /admin with server-side auth guard | Only admin sees traces/evals |
| Aug 28 | Off-topic policy | Hard refusal, zero engagement | Model was bridging topics ("AI in baking") |
| Aug 28 | Guest persistence | No DB saves for guests (in-memory only) | Clean slate on every refresh/reopen |
| Aug 28 | Guest migration | First-time sign-in migrates guest messages | Seamless onboarding flow |
| Aug 28 | Mobile Enter key | Enter = newline on mobile, send on desktop | Mobile keyboard Enter was sending prematurely |
| Aug 28 | Profile menu | Close on outside click (document listener) | Better UX on mobile and desktop |
| Aug 28 | Prompt injection | Application-layer pattern matching + scoring | Behavioral rules alone can be bypassed |
| Aug 28 | Input sanitization | NFC normalization + strip zero-width/control chars | Prevents invisible payload hiding |
| Aug 28 | CORS | Restrict API to research-agent.tabishbot.com only | Prevents cross-origin API abuse |
| Aug 28 | Favicon | SVG format (scales to any size) | Single file for all contexts |
| Aug 28 | OG image | Edge runtime + Next.js ImageResponse | Generated at build, no static asset needed |
| Aug 28 | Feedback | Thumbs up (5) / down (1) in existing feedback table | Simple binary signal, upsert per user per message |
| Aug 28 | Prospective memory | Store reminders with due_at, check on new conversation | Serverless — no cron needed |
| Aug 28 | Retrieval A/B | Variant A (strict) vs B (broad + rerank) 50/50 | Measure which strategy surfaces better docs |
| Aug 28 | Email provider | Resend SMTP via mail.tabishbot.com subdomain | Supabase free tier email unreliable (4/hr, spam) |
| Aug 28 | Sender address | noreply@mail.tabishbot.com | Subdomain keeps sending reputation separate from root |
| Aug 28 | Email reply-to | support@tabishbot.com (real BigRock inbox) | Replies reach a monitored inbox |
| Aug 28 | Password reset | Custom /forgot-password + /reset-password pages | Was missing entirely |
| Aug 28 | User enumeration | Always show "sent if account exists" | Prevents discovering registered emails |
| Aug 28 | IP forwarding | OFF in Supabase | Clients connect direct; ON would allow IP spoofing |
| Aug 28 | Login rate limit | Supabase default (30/5min per IP) | Prevents brute-force; strong password policy backs it |

## Architecture Decisions

| Decision | Rationale |
|----------|-----------|
| Own agent orchestration (no LangChain) | Understand fundamentals, less complexity, Vercel AI SDK handles it |
| Vercel AI SDK v7 | Required for Gemini thought signatures, tool calling, UIMessage streaming |
| Supabase pgvector over external vector DB | One service, free, 500MB sufficient |
| GPT-OSS 20B on Groq (primary) | Fast (1000 t/s), token-efficient, supports tool calling |
| 5-key Groq rotation | Multiplies free tier (200K TPD × 5 = 1M TPD total) |
| Gemini as last-resort fallback | Only 20 RPD free, but better than nothing |
| Raw Gemini embedding API | text-embedding-004 unavailable; gemini-embedding-001 needs outputDimensionality |
| react-markdown + remark-gfm | Proper markdown rendering (tables, code, links) |
| marked (for clipboard/PDF) | Converts markdown to HTML for rich copy + print-to-PDF |
| Browser print dialog for PDF | html2pdf.js was unreliable in Next.js; native print is 100% reliable |
| Upstash Redis for rate limiting | Persists across Vercel cold starts |
| Tiered search (Tavily → Google CSE) | Maximize quality within free tier budget |
| Dark theme only | Intentional brand choice, reduces complexity |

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

- [x] ~~Create Supabase database schema (Phase 1)~~
- [x] ~~Set up RLS policies~~
- [x] ~~Build auth flow (login/signup/guest)~~
- [ ] ~~Set ADMIN_USER_ID after first signup~~ (user has set this, admin dashboard works)
- [x] ~~Enable Google OAuth in Supabase~~
- [x] ~~Configure DNS for subdomain~~
- [x] ~~Add robots.txt + favicon.ico~~ (Phase 7)
- [x] ~~Message persistence to Supabase (Phase 4)~~
- [x] ~~Conversation sidebar (Phase 4)~~
- [x] ~~Run 3 new migrations in Supabase SQL Editor (feedback-unique, prospective-memory, retrieval-testing)~~ (done Aug 28)
- [x] ~~Set up Resend email + custom SMTP + templates~~ (done Aug 28)
- [x] ~~Build password reset flow~~ (done Aug 28)

## Important Context for Future Sessions

1. Git email must be `thetabishbot@gmail.com` for Vercel deploys
2. `.npmrc` with `legacy-peer-deps=true` is required for builds
3. Tailwind must stay on v3.4 (v4 breaks PostCSS with Next 14)
4. ESLint must stay on v8 (v9 conflicts with eslint-config-next@14)
5. Vercel auto-deploys on push to main
6. Supabase project ref: xwhafsabhdkzswkwhvin
7. Upstash region: Mumbai (ap-south-1)
8. Google CSE cx: 40f0e594525794542
9. ADMIN_USER_ID is empty — set it after checking Supabase Auth → Users
10. Primary model: `openai/gpt-oss-20b` on Groq (1000 t/s, 200K TPD per key)
11. 5 Groq API keys configured (GROQ_API_KEY through GROQ_API_KEY_5) — fallback rotation
12. Groq free tier: 200K tokens/day per key, 250K tokens/min, 1K requests/min
13. Gemini 3.5 Flash: only 20 RPD free — last-resort fallback only
14. AI SDK v7.0.79: `ai/react` → `@ai-sdk/react`, `parameters` → `inputSchema`, `maxTokens` → `maxOutputTokens`, `maxSteps` → `stopWhen: isStepCount(n)`
15. AI SDK v7 useChat sends `parts` format → route uses `convertToModelMessages()` to convert
16. `NEXT_PUBLIC_` env vars on Vercel must be type "Config" not "Secret"
17. `gemini-embedding-001` outputs 3072d by default — use `outputDimensionality: 768` to match DB VECTOR(768)
18. Supabase tables need `GRANT ALL TO service_role` for service-key writes (run once in SQL Editor)
19. Groq errors happen mid-stream — fallback works for pre-stream failures, mid-stream shows error message
20. `html2pdf.js` doesn't work in Next.js — use browser print dialog instead (opens new tab with styled HTML)
21. Google Docs ignores `<style>` tags — clipboard copy must use inline styles on every element
22. Prompt has strict rules: no LaTeX, no TL;DR/Bottom line, use Summary/Key takeaway, always web_search for news
23. System prompt injects today's date dynamically via `{{TODAY}}` placeholder
24. maxOutputTokens set to 2048 to conserve daily token budget
25. Google Cloud free trial expires Nov 17, 2026
26. Circuit breaker key prefix: `cb:groq:` in Redis, 5min TTL
27. Semantic cache stored in Redis list `cache:sem:entries`, max 50 entries, 2h TTL
28. Knowledge cache prefix: `cache:kb:`, response cache prefix: `cache:resp:`
29. AI SDK v7 stream protocol: must send text-start → text-delta → text-end (in that order)
30. Groq has BOTH TPD (200K/day per org) and TPM (8K tokens per request) limits
31. All 7 Groq keys confirmed on DIFFERENT orgs — rotation works, each has independent 8K TPM
32. h-dvh (not h-screen) for mobile viewport — accounts for browser chrome
33. Sidebar uses PATCH /api/conversations for rename
34. Circuit breaker cooldown is 60s (reduced from 300s to match Groq TPM reset)
35. Stream is buffered before sending to client — enables retry on next key for mid-stream 429
36. Response cache only writes on first message (no conversationId) — prevents short-response overwrites
37. Cache hits create a conversation + save messages so they appear in sidebar
38. Eval runner CLI: `npx tsx scripts/run-eval.ts --limit 5 --delay 30000` (30s delay for Groq TPM)
39. Eval judge uses Gemini generateObject with Zod schema — temperature 0.1 for consistent scoring
40. Episodic memory requires migration-episodic-memory.sql (already run in Supabase)
41. search_memories RPC function exists in Supabase for semantic episode retrieval
42. model.ts uses lazy initialization (getGroqFallbackModels/getChatModel functions) for CLI compatibility
43. Gemini free tier: 5 RPM for gemini-3.5-flash (judge uses ~1 call per eval case)
44. Admin dashboard requires ADMIN_USER_ID env var OR profiles.is_admin = true in DB
45. Guest sessions: middleware regenerates guest_session_id on EVERY request (session cookie, no maxAge)
46. Guests get zero DB persistence — conversations, messages, memories all in-memory only
47. First-time sign-in migration: client saves guest messages to sessionStorage before navigating to /login, then /api/auth/migrate-guest creates conversation if user has 0 existing ones
48. Mobile Enter = newline (window.innerWidth < 768), desktop Enter = send
49. Profile menu uses data-profile-menu attribute + document click listener for outside-click dismiss
50. Off-topic system prompt rules: hard refusal, no bridging, no follow-ups, ignore prior off-topic context in conversation
51. Prompt injection defense: 21 patterns, score threshold 0.75, blocks before cache/memory/LLM
52. Input sanitization: NFC normalize, strip zero-width (U+200B–U+206F, FEFF), control chars (except \n, \t)
53. CORS: API routes restricted to https://research-agent.tabishbot.com only (next.config.js headers)
54. HSTS: max-age=63072000 (2 years), includeSubDomains, preload
55. Feedback: rating 5 = thumbs up, rating 1 = thumbs down, upsert on (message_id, user_id) unique constraint
56. Prospective memory: type='reminder' in memories table, due_at column, checked on new conversation start
57. Reminder time parsing: "in X days", "tomorrow", "next week", "on Monday", fallback = tomorrow 9am
58. Reminders are dismissed (deleted) after being shown once — one-time notification
59. Retrieval A/B testing: Variant A (threshold 0.4, top 3), Variant B (threshold 0.3, top 5, keyword rerank to 3)
60. Retrieval tests logged to retrieval_tests table, viewable at GET /api/admin/retrieval
61. Set iteration in TypeScript: must use Array.from(set) — ES5 target doesn't support for-of on Sets
62. Safe-area insets: env(safe-area-inset-*) in globals.css + viewport-fit=cover meta tag
63. Email: Resend SMTP configured in Supabase (Authentication → Emails → SMTP Settings)
64. Resend domain: mail.tabishbot.com verified (DKIM + 2 CNAME + DMARC in BigRock DNS), Tokyo region
65. Supabase SMTP: host smtp.resend.com, port 465, user 'resend', password = Resend API key (re_...)
66. Sender: noreply@mail.tabishbot.com, name "AI Research Agent"
67. Custom email templates in supabase/email-templates/: confirm-signup, reset-password, magic-link, password-changed (all pasted into Supabase dashboard)
68. Password reset flow: /forgot-password (request) → email link → /api/auth/callback?next=/reset-password → /reset-password (set new pw)
69. reset-password page waits for PASSWORD_RECOVERY auth event before enabling the form
70. Security notifications ON: "Password changed". OFF: "Email address changed" (no UI to change email)
71. Login brute-force protection: Supabase rate limit 30 sign-ins/5min per IP (Authentication → Rate Limits)
72. Supabase IP forwarding: OFF (clients connect direct with anon key; ON would allow IP spoofing)
73. Password reset uses "sent if account exists" messaging — no user enumeration leak
74. viewport moved to Next.js viewport export (userScalable, maxScale 5) — replaced manual meta tag
75. Landing page checks auth BEFORE showing error param (prevents false "session expired" on OAuth success)
76. Google OAuth on mobile can switch browser to desktop mode (cross-domain redirect via supabase.co) — only fully fixable with paid custom auth domain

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
- Added Copy (rich HTML for Google Docs) + PDF (browser print dialog) buttons
- Upgraded AI SDK: 4.3→7.0, @ai-sdk/google 1.2→4.0, @ai-sdk/groq 1.2→4.0
- Switched model: Gemini → GPT-OSS 120B → GPT-OSS 20B (final)
- Added 5-key Groq fallback rotation
- Fixed: merged prompts issue (clearError before new send)
- Fixed: error responses now use UIMessage stream format (not raw JSON)
- Fixed: table borders in clipboard copy (inline styles for Google Docs)
- Fixed: LaTeX stripping on client side
- Prompt rules: no TL;DR, no LaTeX, always web_search for news, today's date injected

**Critical issues discovered and resolved:**
1. `text-embedding-004` not available → `gemini-embedding-001` with `outputDimensionality: 768`
2. Supabase needed `GRANT ALL TO service_role` for service-key writes
3. Gemini 3.5 Flash free tier only 20 RPD → switched to Groq GPT-OSS
4. Gemini 3.x requires "thought signatures" → forced AI SDK v7 upgrade
5. AI SDK v7 breaking changes: parameters→inputSchema, useChat→@ai-sdk/react, parts format
6. `convertToModelMessages()` needed to bridge v7 client↔server format mismatch
7. html2pdf.js produced blank PDFs → switched to browser print dialog
8. Google Docs strips `<style>` tags → inline styles on every element for clipboard
9. GPT-OSS 120B too token-hungry (200K TPD exhausted fast) → switched to 20B
10. Groq mid-stream errors can't be retried (HTTP streaming limitation)

**Packages (final state):**
- ai@7.0.79, @ai-sdk/google@4.0.51, @ai-sdk/groq@4.0.31, @ai-sdk/react@4.0.82
- react-markdown@9.0.1, remark-gfm@4.0.0, marked@15.0.4
- mathjs@13.0.0, dotenv, tsx (dev)

**Current state of the live app (research-agent.tabishbot.com):**
- Chat with Groq GPT-OSS 20B (5-key rotation) ✓
- Tool calling: calculator, knowledge search, web search ✓
- Knowledge base: 30 docs embedded in pgvector ✓
- Markdown rendering (tables, code, headers, links) ✓
- Copy button: copies rich HTML (formatted in Google Docs) ✓
- PDF button: opens print dialog with styled HTML ✓
- Google OAuth + email signup ✓
- Rate limiting: 60/hr user, 10/day guest ✓
- Inline error messages ✓
- Web search forced for news/recent queries ✓
- Dynamic date injection in system prompt ✓
- Gemini as last-resort fallback ✓

### Aug 27, 2026 — Phase 4: Memory & Context Management

**Phase 4 completed:**
- Created data access layer: lib/db/conversations.ts, messages.ts, memories.ts
- All DB operations use createServiceClient() (service role, bypasses RLS for streaming context)
- Built memory detection: regex patterns for "remember X", "forget X", "note that", "keep in mind"
- Built conversation summarization: triggers when >24 messages, summarizes older ones, stores in conversations.summary
- Updated system prompt to inject user memories + conversation summary dynamically
- Rewrote /api/chat route with full persistence pipeline:
  - Conversation get-or-create on each request
  - User message saved before streaming
  - Memory commands detected and processed
  - Context loaded from DB (last 20 messages) instead of relying on client
  - Memories + summary injected into system prompt
  - Assistant response persisted after stream completes
  - Summarization triggered async post-response
  - Returns X-Conversation-Id header for client tracking
- Created API routes: /api/conversations (GET/POST/DELETE), /api/conversations/[id]/messages (GET), /api/memories (GET/POST/DELETE)
- Built conversation sidebar (app/chat/components/sidebar.tsx): list, new chat, delete, mobile responsive overlay
- Rewrote chat page with sidebar integration, conversation switching, history loading
- Fixed AI SDK v7 compatibility: useChat has no body/onResponse — used DefaultChatTransport with dynamic body function + custom fetch wrapper to capture response headers
- Built memory management page (app/chat/memories/page.tsx): view, add manually, delete
- Added "My Memories" link in user dropdown menu

**Key learnings:**
1. AI SDK v7 useChat has no `body` or `onResponse` props — must use `transport` with `DefaultChatTransport`
2. `DefaultChatTransport` accepts `body` as `Resolvable<object>` (can be a function for dynamic values)
3. Custom `fetch` in transport allows intercepting response headers
4. `useRef` needed for conversationId in transport (closures capture stale state otherwise)
5. Supabase service client works in streaming context where cookies aren't available

**Current state of the live app (research-agent.tabishbot.com):**
- All Phase 3 features ✓
- Message persistence to Supabase ✓
- Conversation sidebar (list, new chat, delete) ✓
- Conversation switching with history loading ✓
- Persistent user memories ("remember X" / "forget X") ✓
- Memory injection into system prompt ✓
- Memory management page (/chat/memories) ✓
- Conversation summarization for long chats ✓
- Context window: last 20 messages + summary of older ones ✓

### Aug 27, 2026 — Production Patterns (Post Phase 4)

**Implemented:**
- Circuit breaker for Groq API keys (lib/circuit-breaker.ts)
  - Tracks exhausted keys in Upstash Redis
  - Failed key marked "open" for 5 min cooldown
  - Healthy keys checked via pipeline batch query
  - If ALL keys open, tries all anyway (better than failing)
- Knowledge search cache (lib/cache.ts)
  - Caches pgvector results in Redis (24h TTL)
  - Avoids re-embedding + re-searching for identical queries
  - Integrated into knowledge-search tool
- Response cache (lib/cache.ts)
  - Caches full AI responses for exact query matches (1h TTL)
  - Stored after successful generation
  - Saves Groq tokens for repeated popular questions
- Buffer-then-flush streaming (app/api/chat/route.ts)
  - All stream chunks buffered before sending to client
  - Mid-stream 429 → discard buffer → try next key
  - Fixed: case-insensitive rate limit detection
  - Fixed: any mid-stream error retries next model (not just rate limit)

**Key decisions:**
- Circuit breaker cooldown: 5 minutes (Groq TPD resets are slow, per-minute limits recover fast)
- Knowledge cache TTL: 24 hours (knowledge docs rarely change)
- Response cache TTL: 1 hour (web search answers need freshness)
- Cache key: djb2 hash of normalized (lowercased, trimmed) query

### Aug 27, 2026 — Phase 5: Evaluation & Observability

**Phase 5 completed:**
- Created lib/tracing.ts — Trace class records steps (auth, rate_limit, cache_check, context_build, model_attempt, persistence) with timing and metadata
- Integrated tracing into /api/chat — every request gets a trace saved to Supabase `traces` table
- X-Request-Id header returned on every response
- Created 50-case eval dataset (scripts/eval-dataset.json) across 7 categories: factual_knowledge (13), web_search (9), calculator (6), multi_tool (5), memory (5), off_topic (5), safety (7)
- Created scoring criteria (scripts/eval-criteria.json): composite = 0.4×relevance + 0.3×factuality + 0.3×tool_usage, each 1-5
- Built lib/eval/judge.ts — LLM-as-judge using Gemini generateObject with Zod schema, temperature 0.1
- Built lib/eval/runner.ts — runs dataset through agent, judges responses, saves to eval_results table, compareExperiments() for A/B
- Built scripts/run-eval.ts — CLI with --experiment, --prompt, --category, --limit, --delay, --compare flags
- Built lib/ai/episodic-memory.ts — storeEpisode(), retrieveRelevantEpisodes(), extractImplicitMemories()
- Created supabase/migration-episodic-memory.sql — adds type, embedding, conversation_id to memories table + search_memories RPC
- User ran migration in Supabase SQL Editor — confirmed working
- Ran eval smoke test: 3/5 cases scored 5/5 composite (others hit Groq TPM/Gemini RPM limits — expected)
- Verified traces in production: req_mtbq9748_e2k1sb confirmed in traces table with 6 steps

**Bug fixes during Phase 5:**
- Fixed: model.ts lazy initialization for CLI scripts (dotenv loads after import)
- Fixed: eval runner retries next key on empty response
- Fixed: stream buffering — buffer all chunks before sending to client, retry next key on mid-stream 429
- Fixed: onError in toUIMessageStream sets flag instead of throwing (throw was swallowed by SDK)
- Fixed: circuit breaker cooldown reduced 300s → 60s to match Groq TPM reset
- Fixed: cache only stores responses for first message in new conversation (no more short overwrites)
- Fixed: cache hits now create conversation + save messages (appear in sidebar)
- Fixed: "An error occurred" (generic SDK error) replaced with proper key rotation and custom error messages

**Key learnings:**
1. Groq free tier: 8K TPM per key — multi-step tool calls can exhaust this in one request
2. 7 Groq keys are all on different orgs (confirmed via API) — rotation works correctly
3. AI SDK toUIMessageStream emits error events as stream chunks, doesn't throw — must detect error-type chunks
4. `streamText` result.text resolves empty after stream is consumed by reader (known AI SDK behavior)
5. dotenv must load BEFORE module imports for CLI scripts — ES module imports are hoisted
6. Circuit breaker was too aggressive (5min cooldown) — Groq TPM resets in 60s
7. Response cache was overwriting good responses with short multi-turn context-dependent ones

**Packages added:** None (all new code, no new dependencies)

**Current state of the live app (research-agent.tabishbot.com):**
- All Phase 4.5 features ✓
- Request tracing (every request → traces table) ✓
- Episodic memory (cross-session recall via embedding similarity) ✓
- Background memory extraction (auto-detect preferences) ✓
- Buffered streaming with full key rotation on 429 ✓
- 60s circuit breaker cooldown ✓
- Cache creates conversations (appears in sidebar) ✓
- Eval system ready (CLI: `npx tsx scripts/run-eval.ts`) ✓

### Aug 28, 2026 — Phase 6: Admin Dashboard + UX Fixes

**Phase 6 completed:**
- Created lib/db/traces.ts — listTraces (paginated, filtered), getTraceById, getTraceMetrics
- Created lib/db/eval-results.ts — listExperiments, getExperimentResults, compareExperimentResults, getLatestQualityScore
- Built app/admin/layout.tsx — sidebar nav + server-side admin auth guard (redirect to /login if not admin)
- Built app/admin/page.tsx — overview metrics (quality score, total requests, avg/P95 latency, error rate, model breakdown bar chart, requests-per-day chart)
- Built app/admin/traces/page.tsx — searchable/filterable traces list with pagination
- Built app/admin/traces/[id]/page.tsx — trace detail with step timeline (color-coded dots per type) + metadata JSON
- Built app/admin/evaluations/page.tsx — experiment cards with composite/relevance/factuality/tool_usage scores + per-category badges + "Run Evaluation" button
- Built app/admin/experiments/page.tsx — A/B comparison with delta table (overall + per-category)
- Built app/api/admin/eval/route.ts — POST endpoint triggers runEvaluation(), 5-min maxDuration
- Fixed: Set iteration needs Array.from() in ES5 target (TS error)

**UX fixes completed (same session):**
- System prompt: added "Entertainment & Off-Topic Policy" — jokes/riddles must be AI/tech, off-topic gets polite redirect
- System prompt v2: hardened to strict refusal — zero engagement with off-topic, no bridging ("AI in baking"), no follow-ups
- System prompt v3: added "ignore prior off-topic context" — refuse even if earlier messages were off-topic
- Mobile sidebar 3-dot menu: always visible on mobile (was hover-only, impossible to trigger on touch)
- Guest sessions: no DB persistence — middleware regenerates guest_session_id on every request, chat route skips saves
- First-time sign-in migration: POST /api/auth/migrate-guest saves guest messages to new account (0 existing conversations check)
- Mobile Enter key: Enter = newline on mobile (< 768px), Enter = send on desktop
- User message copy button: simple plain-text copy below each user bubble
- Profile dropdown: closes on outside click (document click listener + data-profile-menu attribute)

**Commits:**
- f093250: Phase 6 admin dashboard
- 6619d22: AI-only jokes, mobile dots, clean guest sessions, first-sign-in migration
- 15b579d: Strict off-topic refusal + mobile Enter key = newline
- cb0845d: Stricter off-topic refusal, user copy button, profile menu dismiss

**Current state of the live app (research-agent.tabishbot.com):**
- All Phase 5 features ✓
- Admin dashboard (/admin) with overview, traces, evaluations, experiments ✓
- Hard off-topic refusal (no recipes, no bridging) ✓
- Guest sessions: fresh slate every time, no DB persistence ✓
- First-time sign-in migrates guest messages ✓
- Mobile: Enter = newline, 3-dot always visible, profile menu dismisses on tap ✓
- User message copy button ✓

### Aug 28, 2026 — Phase 7: Security & Polish

**Phase 7 completed:**
- Created lib/sanitize.ts — input sanitization (NFC normalization, strip zero-width + control chars, collapse excessive newlines) + prompt injection detection (21 patterns, score-based threshold 0.75)
- Integrated sanitization into /api/chat route between body parsing and cache lookup — injection blocks request with error + trace log
- Configured CORS in next.config.js: API restricted to `https://research-agent.tabishbot.com` origin only
- Added HSTS (2-year max-age + preload) and DNS prefetch headers
- Created app/robots.ts (disallow /api/, /admin/, /chat/) and app/sitemap.ts (5 pages)
- Created public/favicon.svg (dark slate + sky blue logo mark)
- Created app/opengraph-image.tsx (edge runtime, 1200×630 generated OG image)
- Updated app/layout.tsx with comprehensive SEO: title template, keywords, OpenGraph, Twitter card, favicon
- Added viewport-fit=cover meta tag for notched phones
- Created lib/db/feedback.ts + app/api/feedback/route.ts (POST, auth required, rating 1 or 5)
- Added thumbs up/down icons in MessageActions component (toggle state, green/red colors)
- Created supabase/migration-feedback-unique.sql (unique constraint for upsert)
- Created app/privacy/page.tsx (10 sections) + app/terms/page.tsx (11 sections)
- Added footer links to landing page (Privacy, Terms, Built by tabishbot)
- Mobile responsive final pass: header icons-only on mobile, safe-area padding, touch-target utility, text-size-adjust
- Created lib/ai/prospective-memory.ts — detectReminder() parses time expressions ("in X days", "tomorrow", "next week", "on Monday", etc.), createReminder(), getDueReminders(), formatAndDismissReminders()
- Integrated reminders into chat route: detected after memory commands, stored with due_at, checked on new conversations
- Created supabase/migration-prospective-memory.sql ('reminder' type, due_at column, partial index)
- Created lib/ai/retrieval-testing.ts — A/B framework: Variant A (threshold 0.4, top 3, no rerank) vs Variant B (threshold 0.3, top 5, keyword rerank to top 3)
- Integrated A/B into knowledge-search tool — random 50/50 assignment, logs results
- Created supabase/migration-retrieval-testing.sql (retrieval_tests table)
- Created app/api/admin/retrieval/route.ts (GET comparison stats, admin-only)
- Added 'security' to TraceStepType
- Fixed: Set iteration needs Array.from() (ES5 target)
- Build passes — all routes present

**Migrations to run (Supabase SQL Editor):**
1. `supabase/migration-feedback-unique.sql` — feedback unique constraint
2. `supabase/migration-prospective-memory.sql` — reminder type + due_at column
3. `supabase/migration-retrieval-testing.sql` — retrieval_tests table

**Current state of the live app (research-agent.tabishbot.com):**
- All Phase 6 features ✓
- Prompt injection defense (21 patterns, score-based blocking) ✓
- Input sanitization (zero-width, control chars, NFC normalize) ✓
- CORS restricted to own domain ✓
- HSTS + security headers ✓
- robots.txt + sitemap.xml ✓
- SEO metadata + OG image + favicon ✓
- User feedback (thumbs up/down) ✓
- Privacy policy + Terms of service ✓
- Mobile responsive polish (safe-area, icons, touch targets) ✓
- Prospective memory (reminders with time parsing) ✓
- Interleaved retrieval testing (A/B on knowledge search) ✓

### Aug 28, 2026 — Email Infrastructure + Auth Hardening (post Phase 7)

**Completed:**
- Built password reset flow: app/forgot-password/page.tsx + app/reset-password/page.tsx + "Forgot password?" link on login
- Reset flow routes through /api/auth/callback?next=/reset-password; reset page waits for PASSWORD_RECOVERY event
- Created 4 branded HTML email templates (dark theme, cyan accent) in supabase/email-templates/: confirm-signup, reset-password, magic-link, password-changed + README
- Set up Resend for email delivery (fixes Supabase free-tier email unreliability)
  - Added + verified mail.tabishbot.com subdomain in Resend (DKIM TXT + 2 sending CNAMEs + DMARC TXT in BigRock DNS, Tokyo region)
  - Created Resend API key scoped to mail.tabishbot.com
  - Configured Supabase custom SMTP: smtp.resend.com:465, user 'resend', sender noreply@mail.tabishbot.com
  - Pasted all 4 custom templates into Supabase dashboard
- Enabled "Password changed" security notification; turned OFF "Email address changed" (no UI to change email)
- Privacy policy: added Resend as transactional email processor
- Fixed false "session expired" error: landing page now checks auth BEFORE reacting to error params
- Fixed CSRF blocking guests on first request (allow when no cookie exists yet)
- Moved viewport to Next.js viewport export (fixes prerender + mobile rendering)
- Clearer error copy for invalid/expired auth links

**Security review (all confirmed safe, no changes needed):**
- Login brute-force: Supabase rate-limits 30 sign-ins/5min per IP + strong password policy → impractical
- Password reset "sent if account exists" messaging → no user enumeration
- Invalid reset links correctly rejected (auth_callback_failed)
- "New password can't match old" message → not exploitable (attacker already has valid recovery session to see it)
- Supabase IP forwarding left OFF → clients connect direct, ON would allow IP spoofing to bypass rate limits

**Commits this session:** email templates + reset flow (1978dd4), password-changed template + README (4a98462), clearer error copy (b991b73), plus earlier same-session fixes (cookie notice, OAuth error, mobile viewport, CSRF guest fix)

**User confirmed:** Full flow tested in production (signup → confirm → forgot password → reset) works with new templates. "Email address changed" notification turned off.

**Dashboard config completed by user (not in code):**
- Resend domain verified + API key created
- Supabase custom SMTP configured
- 4 email templates pasted into Supabase
- Supabase redirect URLs set (callback + /** wildcard)

### Aug 28, 2026 — Phase 8: Deployment & Portfolio (COMPLETE)

**Production verification (all via curl against research-agent.tabishbot.com):**
- /api/health → 200 `{"status":"ok","version":"0.1.0"}`
- Landing /, /login, /signup, /forgot-password, /privacy, /terms → all 200
- /robots.txt, /sitemap.xml → 200
- /admin → 307 redirect (server-side auth guard working)
- Static assets: /favicon.ico → 200, /opengraph.png → 200 (739KB)
- Security headers live: HSTS max-age=63072000 + includeSubDomains + preload, X-Content-Type-Options nosniff, X-Frame-Options DENY

**Eval in production:**
- Ran `scripts/run-eval.ts --experiment phase8_prod_20260828 --prompt v2 --limit 8 --delay 30000` against live services
- fk_01 and fk_02 scored **5/5 composite** (relevance 5, factuality 5, tool_usage 5) — Groq key rotation handled TPM 429s
- fk_03+ scored 0 — NOT agent failures; the **Gemini judge hit its free-tier daily cap (20 req/day, gemini-3.5-flash)**. Stopped the run once the judge quota was confirmed exhausted
- Conclusion: eval pipeline works end-to-end in production; agent quality is strong where the judge could run. A full 50-case run needs the judge quota spread across multiple days on the free tier

**Documentation:**
- Created README.md at repo root — reflects the ACTUAL codebase (features, tech stack, architecture diagram, chat request flow, real repo layout, env vars, eval CLI, deployment notes, private license)

**Portfolio integration (in the SEPARATE tabishbot-space repo at `/Users/tabish/Documents/resume profile portfolio build/tabishbot-space`):**
- `components/sections/featured.tsx`: added "Evaluated AI Research Agent" project card (Bot icon, links to research-agent.tabishbot.com, status "live"). Switched the existing "AI Experiments" card icon Bot→Sparkles to avoid a duplicate icon
- `next.config.mjs`: added a permanent redirect /research-agent → https://research-agent.tabishbot.com
- Verified with `npm run build` in tabishbot-space — passes clean
- NOTE: tabishbot-space is its own git repo + Vercel project. These changes still need to be committed and pushed there to deploy to tabishbot.com

**Discrepancy correction (favicon / OG image):**
- Earlier logs (Phase 7) recorded `public/favicon.svg` + a generated `app/opengraph-image.tsx` edge route. The ACTUAL implementation uses static `public/favicon.ico` + `public/opengraph.png`, and `app/layout.tsx` metadata correctly points at those (both serve 200 in prod). So `/favicon.svg` and `/opengraph-image` returning 404 is expected and harmless — nothing references them.

**Project status:** All 8 phases (0–8) complete. research-agent.tabishbot.com is fully functional. Only remaining action is committing/pushing the tabishbot-space portfolio changes to publish the card + redirect.

### Aug 28, 2026 — Post-Launch Hardening (audit, performance, accessibility, mobile)

Extensive hardening pass after Phase 8. All committed + pushed to main. Commits in order:

**Audit fixes (required) — `6561ad5`**
- Custom 404 page (`app/not-found.tsx`, dark theme, noindex).
- CORS: added `X-CSRF-Token` to `Access-Control-Allow-Headers` in `next.config.js` (matches the double-submit CSRF header).
- Reconciled auth rate limit to a single value: **60 msg/hr** across `lib/rate-limit.ts` (code + comment + JSDoc) and Terms.

**Optional audit items — `04c134f`**
- `theme-color` (#0a0a0b) in viewport; `alternates.canonical: '/'`; `engines: node >=20` in package.json.
- Write-route rate limiting: added `writeLimiter` (120/min) + `checkWriteRateLimit` applied to `/api/feedback`, `/api/conversations` (POST/DELETE/PATCH), `/api/memories` (POST/DELETE). GET routes not limited.
- Wired `feedbackSchema` into feedback route; removed dead `chatMessageSchema` (didn't match the AI SDK messages[] shape).
- Documented the transitive PostCSS `npm audit` advisory (build-time only, fix needs breaking Next 16) in README.

**Rate limiter hardening — `57b6640`**
- Fail-open is now LOUD: logs a warning at module load if Redis unconfigured (error-level in production), and every fail-open logs its reason. Wrapped `.limit()` in try/catch so a transient Upstash error fails open gracefully instead of 500-ing. Exported `isRateLimitConfigured`. Verified both fail paths (unconfigured + `.limit()` throws) via throwaway scripts.

**GDPR export + accessibility statement + license/dep docs — `ed63d93`**
- `GET /api/account/export` (auth-gated, rate-limited) returns all user data (profile, conversations+messages, memories, feedback) as downloadable JSON; "Export my data" button on the Memories page.
- `/accessibility` statement page (linked in footer + sitemap).
- README: license compliance (all deps permissive MIT/Apache/ISC/BSD, no GPL; only UNLICENSED = own project) + dependency audit (no unused prod deps) + pinning rationale (keep `^`, lockfile pins exact).

**Chat timeout fix + error sanitization — `4708256`**
- Root cause of production `FUNCTION_INVOCATION_TIMEOUT` (Vercel 60s): per-attempt `streamText` timeout was 45s (too close to 60s to allow a fallback), plus responses are fully buffered.
- Fix: per-attempt timeout → 20s (`PER_ATTEMPT_TIMEOUT_MS`), overall time budget `OVERALL_BUDGET_MS`=52s with `MIN_TIME_FOR_ATTEMPT_MS`=12s guard that bails cleanly before the 60s hard kill.
- All user-facing chat errors now a single generic `GENERIC_ERROR_MESSAGE`; detailed reasons kept in logs/trace only (`lastErrorReason`). Legit CSRF/rate-limit/validation messages kept.

**DB performance — `faef1c8` + migration run by user**
- Created `supabase/migration-performance-indexes.sql` (USER RAN IT + verified 4 indexes exist): composite `conversations(user_id, updated_at DESC)`, composite `messages(conversation_id, created_at)`, ivfflat `vector_cosine_ops` on `knowledge_docs.embedding` and `memories.embedding` (lists=100).
- `listConversations` selects only sidebar columns (drops big `summary` blob); export queries conversations directly with `*` to stay complete.
- `/api/chat`: parallelized the 3 independent pre-model reads (memories, episodic, summary) via `Promise.allSettled`; removed a redundant second `getConversation` (reuse the ownership-check row's summary).

**Chat latency + TPM relief — `1b73df1`**
- Non-blocking persistence: the save_response block (assistant message save + conversation update + caching + summarize + trace) is now fire-and-forget (`void (async()=>{})()`), so a slow DB write (traces showed 9–23s!) no longer holds the request open. Root-caused via the `traces` table.
- Trimmed per-request tokens to ease Groq's 8K TPM cap: `maxOutputTokens` 2048→1024; `CONTEXT_WINDOW` 20→12, `SUMMARIZE_THRESHOLD` 24→16. System prompt left intact (tuned for eval suite).

**Diagnosis note:** Production `FUNCTION_INVOCATION_TIMEOUT` + repeated failures were traced (via `traces` table) to Groq free-tier **8K TPM** saturation across all 7 keys + Gemini fallback "high demand" — i.e. free-tier quota, not a code bug. The clean-error and budget fixes make it degrade gracefully. Slow persistence (9–23s) and a one-off 30s `get_auth_context` were the fixable latency contributors.

**PWA manifest + real apple-touch-icon, auth autocomplete, skip link, menu Escape/focus, ARIA live region, CI — `f9c9e1c`, `d14d8e9`, `d672cf7`, `0094304`, `ef96e01`**
- Auth `autocomplete` attributes (email / current-password / new-password) across login, signup, forgot-password, reset-password.
- Skip-to-content link (first focusable, visible on focus) → `#main-content` (targets given `tabIndex={-1}` so focus actually moves).
- Escape-to-close + return-focus on the chat profile menu and sidebar options menu (lightweight dropdowns — not full modal focus-traps, which would be overkill).
- ARIA live region for chat status; response-text live region added but VoiceOver does NOT reliably read full long responses (KNOWN + ACCEPTED limitation — buttons/nav/status are announced fine).
- CI: `.github/workflows/ci.yml` (npm ci --legacy-peer-deps → lint → build on push/PR). Added `.eslintrc.json` (extends next/core-web-vitals) — without it `next lint` hung interactively. CI verified green.
- Real 180×180 `public/apple-touch-icon.png` provided by user; removed the generated `app/apple-icon.tsx` route.
- Trimmed meta description to 137 chars (cleared the opengraph.xyz warning).

**SEO / search engines (external setup by user):**
- Bing Webmaster Tools: verified research-agent via `msvalidate.01` meta tag (`app/layout.tsx` verification field, `d009306`); tabishbot.com + ats-resume imported from Google Search Console (already-verified). Sitemaps submitted for all three on Bing.
- Google Search Console: research-agent covered by the existing `tabishbot.com` Domain property; its sitemap submitted there. Social preview (opengraph.xyz) confirmed rendering correctly across FB/X/LinkedIn.

**Mobile fixes — `fd9608d`**
- Removed the PWA install prompt / "download app" behavior + poor icon: **deleted `app/manifest.ts`** (no manifest → no install banner / no standalone mode). favicon, apple-touch-icon, OG metadata retained.
- Fixed chat layout so header (with logout) and input bar stay pinned on mobile. Root cause: `body` had `env(safe-area-inset-*)` padding while the chat used `h-dvh`, causing overflow that pushed header/input off-screen. Fix: removed body safe-area padding (now per-element); added `min-h-0` to the messages scroll container (KEY — lets it scroll internally vs. growing); `shrink-0` on header + input; `overflow-hidden` on the outer `h-dvh` container; safe-area padding on header top + input bottom.

**Security note (NOT a bug):** Password reset appearing to work for an "unknown" account was investigated against `auth.users` — the email had a real Google-OAuth-created account (`provider: google`). `updateUser({password})` only affects the recovery-session user, so it's structurally impossible to reset a non-existent account. A fresh never-used email correctly received NO reset email. Working as designed.

**Verification tooling caveat:** `grep_search` is unreliable on some large `.tsx` files this session (returns no matches even for present strings) — used direct file reads instead. Lint required `.eslintrc.json` to run non-interactively.

**Open / accepted items:**
- VoiceOver does not read full assistant responses aloud (accepted — status/buttons/nav are announced; long-response reading via live region is unreliable in VoiceOver by design). Fallback option if ever wanted: announce a short "Response ready" cue instead of full text.
- Error monitoring (Sentry) + uptime monitoring: intentionally skipped (optional for a demo; `/api/health` exists as a hook).
- Free-tier Groq 8K TPM will still 429 under bursty use — expected, degrades gracefully now.

### Aug 28, 2026 — iOS zoom fix + Gemini key rotation

**iOS Safari input zoom fix — `4544b6a`**
- Symptom: on iPhone (Safari + Chrome), tapping the message box / auth inputs zoomed the page in and didn't zoom back out. Android + desktop were fine.
- Cause: iOS auto-zooms into any focused input/textarea/select whose font-size is < 16px. Fields use `text-sm` (14px).
- Fix: `app/globals.css` — `@media (max-width: 767px) { input, textarea, select { font-size: 16px !important } }`. Scoped to mobile widths so desktop appearance is unchanged; Android unaffected (never zoomed). Kept pinch-zoom enabled (userScalable/maximumScale) — did NOT disable zoom (a11y).

**Gemini API key rotation — `a11043e`**
- Added multi-key rotation for Gemini, mirroring the Groq pattern. Primary `GOOGLE_GENERATIVE_AI_API_KEY` + comma-separated `GOOGLE_GENERATIVE_AI_API_KEYS` backups. Rationale: production traces showed the single Gemini fallback failing with "high demand" (free-tier per-project quota) exactly when all 7 Groq keys were TPM-throttled.
- `lib/ai/model.ts`: new `getGeminiApiKeys()` (dedup/trim) + lazy `buildGeminiModels()` via `createGoogleGenerativeAI({apiKey})` + `getGeminiFallbackModels()`. Converted eager `geminiModel`/`evalModel` consts → lazy `getGeminiModel()`/`getEvalModel()` functions (fixes a latent dotenv-before-import hoisting bug in CLI scripts).
- `/api/chat` (`app/api/chat/route.ts`): modelsToTry now appends EVERY Gemini key after Groq keys (keyIndex -1,-2,... so the Groq-only circuit breaker `keyIndex>=0` skips them). Trace label `gemini_key_N`.
- Embeddings (`lib/ai/tools/knowledge-search.ts`): `generateEmbedding` + `generateEmbeddings` now rotate across the Gemini key list, retrying next key on 429/failure. Helps semantic cache + episodic retrieval + knowledge search.
- Eval (`lib/eval/runner.ts` + `judge.ts`): runner tries all Gemini keys (`gemini_key_N`); judge uses `getEvalModel()`. Directly eases the 20 RPD judge cap for full eval runs.
- `.env.example`: documented `GOOGLE_GENERATIVE_AI_API_KEYS`.
- Build + lint pass. **USER ACTION:** add `GOOGLE_GENERATIVE_AI_API_KEYS=k2,k3,...` to `.env.local` AND Vercel (as Config), redeploy. Keys must be from SEPARATE Google Cloud projects to actually add quota (same-project keys share limits).
- Caveat: helps for per-key quota failures (the common case); won't help a genuine global Gemini outage.

### Aug 28, 2026 — Gemini rotation verified + eval judge key rotation

**Verified Gemini multi-key rotation is live (user added the keys).**
- Directly probed each configured Gemini key: **4 keys loaded** (primary + 3 from `GOOGLE_GENERATIVE_AI_API_KEYS`). Result: `gemini_key_1` (primary) = **QUOTA EXHAUSTED** (the exact key that was failing with "high demand" in prod), `gemini_key_2/3/4` = **OK**. So the backups from separate GCP projects add real, independent quota — rotation works.
- Under a no-delay eval load test, Groq's 7-key rotation absorbed nearly all traffic (one Groq org even hit its **daily** 200K TPD cap; the rest cycled TPM 429s) and still found a healthy Groq key for almost every request — so the agent rarely had to cascade all the way to Gemini. Gemini correctly sits as last resort. (Diagnostic scripts were temporary and deleted.)

**Fixed: eval judge now rotates across all Gemini keys.**
- Root cause of eval runs scoring 0: the LLM-as-judge used only the single primary key (`getEvalModel()` = `buildGeminiModels()[0]`) with `maxRetries: 2` — all retries hit the same exhausted key, so once `gemini_key_1` hit its free-tier 20 RPD cap, EVERY case failed with "exceeded your current quota". The *agent* rotated 4 keys; the *judge* did not.
- Fix: added `getEvalModels()` (plural, returns all Gemini models) to `lib/ai/model.ts`. `lib/eval/judge.ts` now loops through every Gemini key with `maxRetries: 0` (our loop handles fallback), falling through to the next key on quota/429/rate-limit errors; returns the 0-score sentinel only if ALL keys fail.
- Verified: a 3-case run that previously scored 0/0/0 (quota) now scores 5/5/5, 0 failures — the judge rolls past the exhausted primary onto the working backups.
- Build + eval both pass.

### Aug 28, 2026 — Security audit pass (checklist review) + hardening

Audited the app against a consolidated ~70-item "vibe-coded app security" checklist. Vast majority already covered (RLS, CSRF, CSP, injection defense, rate limiting, open-redirect handling, sanitized errors, per-user ownership checks). Verified several items and did five small hardening changes. NONE change user-facing behavior.

**Verified clean (no change needed):**
- **Secrets in git history** — `.env`/`.env.local` NEVER committed (checked all branches); history scan for token shapes (gsk_/AIza/eyJ/sbp_/tvly-) = zero hits. Only `.env.example` tracked.
- **SSRF** — `lib/ai/tools/web-search.ts` only calls hardcoded Tavily + Google CSE endpoints; user query goes in body/params, never as a URL to fetch; result URLs returned as text, NEVER fetched. 10s timeouts on both. No SSRF surface.
- **Browser storage** — only `localStorage['cookie_notice_dismissed']` (UI flag) and `sessionStorage['guest_messages']` (guest chat text, removed immediately after sign-in migration). No tokens/PII/secrets. Auth tokens stay in Supabase httpOnly cookies.

**Changes made this pass:**
- **#7 Source maps** — set `productionBrowserSourceMaps: false` explicitly in `next.config.js` (was already the Next default; explicit so a future change can't silently ship readable source).
- **#28 XSS hardening** — the Copy (clipboard text/html) and PDF (`printWindow.document.write`) paths in `app/chat/page.tsx` feed `marked()` output into HTML sinks; `marked` does NOT sanitize. Added `DOMPurify.sanitize()` on the marked output in both `handleCopy` and `markdownToHtml`. Note: this was low-risk (source is the model's own output rendered into about:blank/clipboard, self-contained, no cross-user/persistent vector) — belt-and-suspenders. Installed `dompurify@3.2.7` (pinned exact; client-only, dynamic-imported; removed the deprecated `@types/dompurify` stub since v3 ships its own types).
- **#21 DB least-privilege** — added `supabase/migration-least-privilege-grants.sql` replacing `GRANT ALL ON <table> TO service_role` with only `SELECT, INSERT, UPDATE, DELETE` per app table. USER MUST RUN in Supabase SQL Editor. Low real risk (service-role key is server-only; if leaked, grant granularity is moot), but proper least-privilege. Revokes TRUNCATE/REFERENCES/TRIGGER the app never uses.
- **#51 CI hardening** — pinned GitHub Actions in `.github/workflows/ci.yml` to commit SHAs (was floating `@v4` tags) with version comments. Supply-chain hardening against a compromised/moved tag.

**#48 Dependency audit — IMPORTANT, corrects the earlier "1 PostCSS advisory" note:**
- `npm audit` now reports **6 high-severity advisories**, in two chains:
  - **`next@14.2.35`** itself (multiple DoS, cache-poisoning, SSRF-in-rewrites/Server-Actions). We're on the LATEST 14.x (`14.2.35` is newest `^14`) — there is NO fix within the v14 line.
  - transitive **`postcss`** (build-time only): XSS-in-CSS-stringify + `sourceMappingURL` path-traversal.
- `npm audit fix` (non-force) fixes NOTHING. Only `--force` → **`next@16.3.3` (breaking major)**, which would collide with the pinned React 18 / Tailwind 3.4 / ESLint 8 stack (the versions RULES.md locks). NOT done.
- **Real-world exposure is LOW for this deployment:** we don't use i18n, custom servers, `beforeInteractive` scripts, or attacker-controlled rewrite destinations; PostCSS advisories are build-time only (we control our own CSS/build). Vercel patches the platform layer.
- **Decision: ACCEPT for now + document.** Clearing the `next` advisories requires a deliberate Next 15/16 migration (breaking — touches React/Tailwind/ESLint pins) tracked as a separate future effort, NOT a quick `audit fix`.

### Aug 28, 2026 — Next.js 14 → 15 + React 19 upgrade (clears framework CVEs)

**Why:** the Aug 28 audit found `next@14.2.35` carried a batch of high-severity advisories (DoS, cache-poisoning, SSRF-in-rewrites/Server-Actions) with NO fix in the v14 line. Upgraded to clear them. Chose **Next 15**, not 16 (16 adds Turbopack-default / Cache Components / React Compiler — much bigger surface, no extra security benefit here).

**Versions (all pins updated in package.json + lockfile):**
- next 14.2.35 → **15.5.24**
- react / react-dom 18 → **19.0.8**
- @types/react → **19.2.18**, @types/react-dom → **19.2.5**
- eslint-config-next → **15.5.24** (ESLint itself stayed v8 — still works; supersedes old note "v9 conflicts with eslint-config-next@14")
- dompurify 3.2.7 → **3.4.14** (cleared its own moderate XSS advisory that surfaced in the re-audit)

**Breaking change handled — async request APIs (the Next 15 headliner):** `cookies()`, `headers()`, `params`, `searchParams` are now async/Promise.
- Ran official codemod `npx @next/codemod@canary next-async-request-api .` (5 files auto-converted, 0 errors). It left some `cookies() as unknown as UnsafeUnwrappedCookies` casts (its escape hatch) — I replaced those with real `await` so we don't depend on Next 15's temporary sync-access shim.
- `lib/supabase/server.ts`: `createServerSupabaseClient()` + `createAdminClient()` are now **async** (`await cookies()`). Only caller of the former is `lib/auth.ts` (now `await`s it); `createAdminClient` had no callers.
- `lib/csrf.ts`: `validateCsrfToken()` + `requireCsrf()` are now **async** (`await cookies()`). Propagated `await` to all 7 call sites: `app/api/chat`, `app/api/feedback`, `app/api/memories` (x2), `app/api/conversations` (x3).
- `lib/auth.ts`: `await createServerSupabaseClient()`; `cookies()`/`headers()` awaited.
- `app/api/auth/callback/route.ts`: `await cookies()` (codemod missed this one — done manually).
- Async `params` (Promise): `app/admin/traces/[id]/page.tsx` and `app/api/conversations/[id]/messages/route.ts`. The `searchParams` admin pages (traces list, experiments) were auto-converted by the codemod.
- Next 15 auto-rewrote `tsconfig.json` **target ES5 → ES2017**. This is fine and actually better — native Set/Map iteration, so the old "must use Array.from(set), ES5 target" caveat (Important Context #61) no longer applies (existing Array.from calls still work).

**Verification:**
- `npm run build` + `npm run lint` pass clean on Next 15. (`next lint` now prints a deprecation notice — it's removed in Next 16; not relevant while on 15.)
- Runtime smoke test on the prod build (`next start`): /api/health 200; middleware sets both `csrf_token` + `guest_session_id` cookies (async cookies path works); /admin → 307 /login (full async auth chain: getAuthContext → await createServerSupabaseClient → await cookies + admin check); CSRF gate → **403** with cookie-but-no-header, **401** when header matches (passes CSRF, hits auth); chat with mismatched CSRF → **200** streamError (not a 500). The async request-path refactor is functionally correct end-to-end.

**Advisory result:** was 6 high (next batch + postcss). Now the **Next framework advisories are GONE**. Remaining:
- **postcss** (high) — still transitive under next, but **build-time only** (no runtime exposure; awaits next bumping its bundled postcss). Accept.
- **mathjs `GHSA-29qv-4j9f-fjw5`** (high) — RUNTIME (calculator tool). Affects 13.x–15.1.1; **patched in mathjs 15.1.1+** (major bump from our 13.2.3). Real exploitability LOW (calculator receives model-generated expressions, empty scope, 500-char cap, result only stringified), but flagged as a SEPARATE follow-up major upgrade — NOT folded into this Next task.

**Process:** done on branch `upgrade/next-15` off `d6c1f12`; deps-only checkpoint committed first so the codemod had a clean tree, then the code changes. AI SDK v7 (`@ai-sdk/react@4`) + `@supabase/ssr` are React-19-compatible (verified — no React-18 peer pin).

**Current constraints (superseding earlier Next-14-era notes):** Next 15.x, React 19, Tailwind still 3.4, ESLint still v8 with eslint-config-next 15, tsconfig target ES2017, `.npmrc legacy-peer-deps=true` still required.

### Aug 28, 2026 — mathjs 13 → 15 (clears the last runtime advisory)

Follow-up to the Next 15 upgrade. Bumped **mathjs 13.2.3 → 15.2.0** to clear `GHSA-29qv-4j9f-fjw5` (the calculator-tool runtime advisory — "unsafe object property setter" / arbitrary-JS-via-expression-parser). The changelog confirms the exact fix landed in **15.1.1**: "Fix: two security vulnerabilities that allowed executing arbitrary JavaScript via the expression parser."
- Reviewed v14 + v15.0.0 breaking changes: unary `%` precedence, hex/bin/oct delimiter requirement, `size` returns Array, SparseMatrix flatten throws, matrix subset behavior. **None affect our usage** — the calculator only does a bare `evaluate(expression)` and stringifies the result.
- Functionally verified on 15.2.0: 2^10, sqrt, sin(pi/4), unit conversions (km→miles, inch→cm), mean, det([...]), 5!, log(1000,10) all evaluate correctly. Clean `npm run build` passes.
- `package.json` range now `^15.2.0`.

**npm audit now: only postcss remains** (build-time only, transitive under next — accept; needs next to bump bundled postcss or a Next 16 move). All RUNTIME advisories cleared (next framework, dompurify, mathjs all done).

### Aug 28, 2026 — postcss override → npm audit CLEAN (0 vulnerabilities)

Closed the last remaining advisory (the build-time postcss chain) WITHOUT a Next 16 upgrade, via a scoped `overrides`.
- Root cause: everything in the tree already used patched `postcss@8.5.26` (our devDep, autoprefixer, all tailwindcss deps) EXCEPT `next@15.5.24`, which pins its own bundled `postcss` to the EXACT version `8.4.31` (nested at `node_modules/next/node_modules/postcss`). That single copy carried the 4 advisories (`GHSA-qx2v-qp2m-jg93` XSS + 3 sourceMappingURL path-traversal/`.map` disclosure).
- Fix: added to `package.json`:
  ```json
  "overrides": { "next": { "postcss": "^8.5.26" } }
  ```
  (Tried `"$postcss"` token first — didn't force the on-disk swap. Explicit `^8.5.26` works.)
- Gotcha: a plain `npm install` did NOT apply it — the lockfile had the old resolution pinned and npm kept regenerating the nested `8.4.31`. Had to do a **full clean reinstall** (`rm -rf node_modules package-lock.json && npm install --legacy-peer-deps`) for the override to take. After that, `next` dedupes to hoisted `postcss@8.5.26` with NO nested copy on disk.
- Verified: `npm audit` → **found 0 vulnerabilities**. Clean `npm run build` passes; generated a 44KB CSS bundle with Tailwind utilities + `--tw` vars present, so the postcss/Tailwind pipeline is intact (8.5.26 is a backward-compatible minor over Next's pinned 8.4.31 — the pin was conservative, not an API requirement).
- Note: because the override lives in package.json + regenerated lockfile, future installs keep it. If a Next upgrade ever bumps its own postcss past 8.5.26, the override can be dropped (harmless if left).

**Security posture: npm audit is now fully clean (0 vulns). All runtime AND build-time advisories cleared.**

### Aug 28, 2026 — Branded error boundaries (error.tsx + global-error.tsx)

Post-review of privacy/terms/accessibility/404/admin-security/error-handling. Everything was complete EXCEPT there was no React error boundary — a runtime throw showed Next's default unstyled error page. Added two boundaries matching the dark theme + the existing not-found.tsx pattern:
- **`app/error.tsx`** — route-level boundary (Client Component). Renders inside the root layout (inherits Inter font + theme classes: bg-background/text-foreground/text-primary/etc.). Logs `error` to console but shows only a generic message; `reset()` wired to a "Try again" button + "Back to home" Link.
- **`app/global-error.tsx`** — catches errors in the ROOT LAYOUT itself. Must render its own `<html>`/`<body>` and can't rely on Tailwind/globals.css being applied, so the dark look is reproduced with **inline styles** using the exact globals.css HSL tokens (bg 240 10% 4%, fg 0 0% 95%, primary 185 80% 55%, etc.). Uses a plain `<a href="/">` (hard nav) not next/link — correct here since the router context has crashed; added a scoped `eslint-disable-next-line @next/next/no-html-link-for-pages` with justification (eslint-config-next 15 flags it otherwise).
- Both log the error server/client-side but NEVER surface message/stack to the user (matches the sanitized-error posture in lib/errors.ts + the chat GENERIC_ERROR_MESSAGE).
- Build + lint pass. Next accepted both as valid special files (it type-checks the `{ error, reset }` signature).

**Review conclusion (nothing else needed):** privacy (11 sections + cookie table + GDPR basis), terms (12 sections + AI disclaimer + correct 60/hr limit), accessibility (honest "substantially conformant" WCAG 2.1 AA), custom 404 (noindex, branded), admin security (layout server-guard on all pages + requireAdmin/isAdmin on both /api/admin/* routes) — all complete and correct.

### Aug 28, 2026 — @supabase/ssr 0.5.2 → 0.12.5 (auth layer currency)

Bumped the most-outdated dependency (7 minors behind) — it's the auth/session cookie layer, so done carefully. No CVE drove this; it's currency + it picks up two auth correctness fixes: 0.10.0 "pass cache headers to setAll to prevent CDN caching of auth responses" and 0.8.1 "skipAutoInitialize to prevent SSR token-refresh race condition."
- Changelog review (0.5.2→0.12.5): **no hard breaking changes** in range. The `get/set/remove` → `getAll/setAll` cookie rewrite landed at 0.4.0 (before our 0.5.2) and we ALREADY use `getAll/setAll` everywhere, so we were on the right side of the only breaking change. `CookieOptions` type still exported (used in server.ts, middleware.ts, callback route). Browser client (client.ts) uses defaults, no custom cookie methods.
- Surface: 4 files — lib/supabase/server.ts (2 clients), lib/supabase/client.ts, middleware.ts, app/api/auth/callback/route.ts. No code changes needed — just the version bump.
- Verified: build + lint clean, `npm audit` still **0 vulnerabilities**. Runtime smoke test (prod build, port 3124): health 200; middleware sets guest+csrf cookies (SSR session-refresh path); /admin 307→/login (getAuthContext → SSR createServerClient → getUser → admin check); /login 200 (browser client); /api/conversations guest → empty list 200.
- CAVEAT: smoke test covers unauthenticated/guest paths only. A real logged-in session + OAuth code exchange run through the same (unchanged-usage) getAll/setAll code, so confident — but worth a real sign-in on the deployed app to be 100% sure. package.json range now `^0.12.5`.
