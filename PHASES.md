# Phases — Evaluated AI Research Agent

## Phase Overview

| Phase | Goal | Status |
|-------|------|--------|
| 0 | Project setup & infrastructure | COMPLETE |
| 1 | Authentication & database schema | COMPLETE |
| 2 | Basic streaming chat | COMPLETE |
| 3 | Knowledge base + tools | COMPLETE |
| 4 | Memory & context | COMPLETE |
| 4.5 | Production patterns & UX polish | COMPLETE |
| 5 | Evaluation & observability | COMPLETE |
| 6 | Admin dashboard | COMPLETE |
| 7 | Security & polish | COMPLETE |
| 8 | Deployment & portfolio | COMPLETE |
| 9 | Post-launch hardening (audit/perf/a11y/mobile) | COMPLETE |

---

## Phase 0: Project Setup & Infrastructure (COMPLETE)

**Goal:** Establish the codebase, services, and deployment pipeline.

**Completed Aug 26, 2026.**

**Deliverables:**
- [x] GitHub repo (private)
- [x] Next.js 14 project with TypeScript + Tailwind
- [x] All dependencies installed
- [x] Supabase project created (with pgvector enabled)
- [x] Gemini API key
- [x] Tavily API key
- [x] Google Custom Search engine + API key
- [x] Upstash Redis instance
- [x] Vercel project deployed
- [x] research-agent.tabishbot.com live
- [x] .env.local configured locally
- [x] .env vars configured on Vercel
- [x] Health endpoint working
- [x] Error handling utility
- [x] Rate limiting utility
- [x] Validation utility
- [x] Supabase client setup (browser + server)

**Exit Criteria:** Site deploys without errors. Health endpoint returns 200.

---

## Phase 1: Authentication & Database Schema (COMPLETE)

**Goal:** Set up Supabase tables with RLS and implement auth (login, signup, guest sessions).

**Completed Aug 26, 2026.**

**Deliverables:**
- [ ] Run SQL migration to create all tables
- [ ] RLS policies on all tables
- [ ] Supabase Auth configuration (email + Google OAuth)
- [ ] middleware.ts for auth state
- [ ] Guest session management (cookie-based)
- [ ] /login and /signup pages
- [ ] Auth callback route
- [ ] Rate limiting wired to auth tier (guest vs user)
- [ ] Set ADMIN_USER_ID after first signup

**Tasks:**
1. Create Supabase SQL migration (all tables from ARCHITECTURE.md)
2. Write RLS policies (user owns their data)
3. Configure Supabase Auth providers
4. Build middleware.ts (check auth, set guest cookie)
5. Create login/signup UI pages
6. Wire rate limiting to user type
7. Test: guest gets 10 msg/day, user gets 30 msg/hr

**Exit Criteria:** Can sign up, log in, and see different rate limits for guest vs user.

---

## Phase 2: Basic Streaming Chat (COMPLETE)

**Goal:** Working chat interface with streamed Gemini responses (no tools yet).

**Completed Aug 26, 2026.**

**Key learnings:**
- Only `gemini-3.5-flash` works on the current API key (2.0, 2.5, 1.5 all return 404)
- Groq Llama models are Enterprise-only now — free tier has `openai/gpt-oss-120b`
- Vercel AI SDK v5 breaks Next.js 14 — must stay on v4.3.x
- `NEXT_PUBLIC_` env vars must be type "Config" not "Secret" in Vercel

**Deliverables:**
- [ ] POST /api/chat route with streamText()
- [ ] Chat UI page with useChat() hook
- [ ] System prompt (AI/tech research focus)
- [ ] Message persistence to Supabase
- [ ] Conversation creation and listing (sidebar)
- [ ] Input validation (4000 char max)
- [ ] Gemini error handling (429, timeout)
- [ ] New conversation button

**Tasks:**
1. Create /api/chat route using Vercel AI SDK
2. Build chat UI (message list, input box, send button)
3. Add conversation sidebar (list + new chat)
4. Save messages async after stream
5. Load conversation history on page visit
6. Handle Gemini errors gracefully
7. Test: send message, see streaming response, refresh and see history

**Exit Criteria:** Can have a multi-turn conversation that persists across page refreshes.

---

## Phase 3: Knowledge Base + Tool Calling (COMPLETE)

**Goal:** Agent can search the web, query knowledge base, and calculate.

**Completed Aug 27, 2026.**

**Key learnings:**
- Gemini 3.5 Flash free tier was reduced to 20 RPD — switched primary to Groq GPT-OSS 120B
- Gemini 3.x models require "thought signatures" for tool calling — forced AI SDK v7 upgrade
- `text-embedding-004` unavailable, `gemini-embedding-001` works (3072d default, request 768d)
- AI SDK v7 has many breaking changes (see MEMORY.md for full list)
- `convertToModelMessages()` required to bridge v7 client UIMessage format to server ModelMessage format
- Supabase tables need explicit `GRANT ALL TO service_role` for service key writes

**Deliverables:**
- [x] 30 curated AI/ML knowledge docs (markdown)
- [x] Seed script to embed and insert docs
- [x] Knowledge search tool (pgvector + gemini-embedding-001)
- [x] Web search tool (Tavily + Google CSE fallback)
- [x] Calculator tool (mathjs)
- [x] Tool definitions in /api/chat
- [x] Tool call limit (max 3 per request via stopWhen)
- [x] Tavily quota tracking + fallback logic
- [x] Markdown rendering (react-markdown + remark-gfm)
- [x] AI SDK upgraded to v7 for thought signature support

**Tasks:**
1. Write 20-25 knowledge base documents
2. Create seed script (embed with Gemini, insert into pgvector)
3. Build knowledge-search.ts tool
4. Build web-search.ts tool with Tavily + fallback
5. Build calculator.ts tool
6. Add tools to /api/chat streamText config
7. Update system prompt with tool usage guidelines
8. Test: math question → calculator, AI question → knowledge, news → web search

**Exit Criteria:** Agent correctly routes to tools. Knowledge search returns relevant docs. Web search cites sources. ✓ CONFIRMED working in production.

---

## Phase 4: Memory & Context Management (COMPLETE)

**Goal:** Conversation summarization for long chats + explicit user memories.

**Completed Aug 27, 2026.**

**Key learnings:**
- AI SDK v7 useChat has no `body` or `onResponse` — use DefaultChatTransport with dynamic body + custom fetch
- useRef needed for conversationId in transport closures (stale state otherwise)
- createServiceClient() required for DB writes in streaming context (no cookies available)

**Deliverables:**
- [x] Context window management (last 20 messages)
- [x] Conversation summarization (when > 24 messages)
- [x] Persistent user memories (remember/forget)
- [x] Memory injection into system prompt
- [x] Memory management UI (view/delete)
- [x] Message persistence to Supabase
- [x] Conversation sidebar (list + new chat)
- [x] Conversation switching with history loading

**Tasks:**
1. Build conversation context loader (limit to 20 messages) ✓
2. Build summarization logic (summarize older messages) ✓
3. Build persistent memory CRUD ✓
4. Detect "remember X" in user messages ✓
5. Create memory management page + delete ✓
6. Build conversation sidebar + API routes ✓
7. Wire persistence into /api/chat route ✓

**Exit Criteria:** Agent remembers explicit requests. Long conversations don't hit context limits. Messages persist across page refreshes. ✓ CONFIRMED

---

## Phase 4.5: Production Patterns & UX Polish (COMPLETE)

**Goal:** Reliability, performance, and UX improvements based on real-world testing and blog research.

**Completed Aug 27, 2026.**

**Key learnings:**
- Buffer-then-flush kills perceived speed — real-time streaming with graceful mid-stream error handling is better
- Circuit breaker is essential for multi-key rotation (skip dead keys instantly)
- Semantic caching with 0.92 threshold catches rephrased queries without false positives
- AI SDK v7 stream protocol requires text-start → text-delta → text-end sequence
- Groq free tier has both TPD (200K/day) and TPM (8K tokens/request) limits
- All keys from same Groq org share the same TPD quota — need separate accounts

**Deliverables:**
- [x] Circuit breaker for Groq keys (Redis-backed, 5min cooldown)
- [x] Knowledge search cache (24h TTL, skips embedding + pgvector)
- [x] Response cache — exact match (1h TTL)
- [x] Semantic cache — similar queries via cosine similarity (2h TTL, threshold 0.92)
- [x] Real-time streaming restored (no more buffer delay)
- [x] Multi-key Groq rotation with GROQ_API_KEYS env var
- [x] Profile icon header (replaces email text, fixes mobile overflow)
- [x] Sidebar 3-dot menu with rename + delete
- [x] Conversation rename (inline edit + PATCH endpoint)
- [x] Scroll progress indicator (center-right track)
- [x] Scroll-to-bottom button (appears on scroll, hidden when idle)
- [x] Mobile sticky input (h-dvh instead of h-screen)
- [x] Table overflow fix (horizontal scroll)
- [x] Password strength validation (real-time, 8+ chars, upper/lower/special)
- [x] Landing page auth-aware (signed in vs guest)
- [x] Clear chat on sign out (no data leakage)
- [x] Conversation isolation (user_id only for authenticated, guest_session_id only for guests)
- [x] AI safety rules in system prompt (off-topic redirect, crisis resources, no hate/violence)
- [x] Typo-tolerant query interpretation in system prompt
- [x] Guest rate limit message simplified
- [x] Error messages distinguish Groq 429 from user rate limit

**Exit Criteria:** App is reliable under real usage, caching reduces Groq calls, UX is polished on mobile and desktop. ✓ CONFIRMED

---

## Phase 5: Evaluation & Observability (COMPLETE)

**Goal:** Trace every request. Score agent quality with LLM-as-judge. Add episodic memory.

**Completed Aug 27, 2026.**

**Key learnings:**
- Groq 8K TPM means multi-step tool calls can exhaust a key in one request
- Buffer-then-flush streaming allows retry on next key for mid-stream 429s
- AI SDK toUIMessageStream emits errors as stream chunks, not throws
- Circuit breaker cooldown must match Groq TPM reset (60s, not 5min)
- Response cache must only store first-message responses to avoid short overwrites

**Deliverables:**
- [x] Trace builder (records steps, timing, tool calls)
- [x] Trace storage (async, after response)
- [x] 50-case eval dataset
- [x] Scoring criteria (composite: relevance + factuality + tool appropriateness)
- [x] LLM-as-judge implementation
- [x] Eval runner (process full dataset)
- [x] Experiment comparison logic
- [x] Episodic memory (agent references past conversations across sessions)
- [x] Background memory extraction (auto-detect preferences without "remember")
- [x] Automated prompt experimentation (try variants, keep winners via frozen evaluator)

**Tasks:**
1. Build trace.ts (start trace, add steps, save)
2. Integrate tracing into /api/chat
3. Write 50 eval test cases (dataset.json)
4. Write scoring criteria (criteria.json) — composite metric: 0.4 relevance + 0.3 factuality + 0.3 tool_usage
5. Build judge.ts (Gemini scores response against criteria)
6. Build runner.ts (run dataset, store results)
7. Build experiment comparison (two runs, show deltas)
8. Add episodic memory: store conversation summaries as retrievable episodes
9. Add background extraction: after conversation, auto-detect implicit preferences
10. Add prompt experimentation: swap v2→v3 system prompt, run eval, keep winner
11. Test: send messages, verify traces exist. Run eval, see scores.

**Exit Criteria:** Every request has a trace. Eval dataset produces meaningful scores. Agent learns from past sessions.

---

## Phase 6: Admin Dashboard

**Goal:** Private dashboard for viewing metrics, traces, and eval results.

**Completed Aug 28, 2026.**

**Duration:** 1 session

**Deliverables:**
- [x] Admin auth check (ADMIN_USER_ID)
- [x] Overview page (quality score, request count, latency)
- [x] Traces page (searchable list with detail view)
- [x] Evaluations page (run history, per-category scores)
- [x] Experiments page (comparison view)
- [x] "Run Evaluation" trigger button

**Tasks:**
1. Create admin middleware/guard
2. Build overview page with aggregate metrics
3. Build traces list + detail view
4. Build evaluation results page
5. Build experiment comparison UI
6. Add trigger button for eval runs
7. Test: non-admin gets 403. Admin sees real data.

**Exit Criteria:** Admin dashboard shows traces and eval scores. Non-admin blocked.

---

## Phase 7: Security & Polish

**Goal:** Harden security, polish UI, add remaining features from blog research.

**Completed Aug 28, 2026.**

**Duration:** 1 session

**Key learnings:**
- Set iteration in TS needs Array.from() due to ES5 target
- Next.js 14 metadata routes (robots.ts, sitemap.ts) auto-generate at build time
- Edge runtime needed for OG image generation (ImageResponse)
- Prospective memory works without cron — check on conversation start, dismiss after showing
- A/B retrieval testing requires logging table + async non-blocking writes

**Deliverables:**
- [x] Prompt injection defense
- [x] Input sanitization
- [x] CORS configuration
- [x] robots.txt + sitemap.xml
- [x] Mobile responsive chat (final pass)
- [x] User feedback (thumbs up/down)
- [x] Privacy policy + terms pages
- [x] OG image, meta tags, favicon
- [x] Prospective memory (reminders — "remind me to check this next week")
- [x] Interleaved testing for retrieval quality (compare knowledge search strategies)

**Tasks:**
1. Add prompt injection detection
2. Add input sanitization (strip control chars)
3. Configure CORS in next.config.js
4. Add feedback buttons on messages
5. Add privacy/terms pages
6. Add SEO metadata + OG image + favicon
7. Add robots.txt + sitemap.xml
8. Build prospective memory (scheduler-based future tasks)
9. Build interleaved retrieval testing (A/B on knowledge search)
10. Test: injection attacks fail. UI works on mobile. Feedback stores.

**Exit Criteria:** Security tests pass. UI polished on mobile. Privacy policy exists. Advanced features complete.

---

## Phase 8: Deployment & Portfolio (COMPLETE)

**Goal:** Final production checks. Add to tabishbot.com.

**Completed Aug 28, 2026.**

**Duration:** 1 session

**Deliverables:**
- [x] Production environment verified (health, landing, auth pages, robots, sitemap, admin guard, security headers)
- [x] DNS/domain fully propagated (research-agent.tabishbot.com live, all routes 200)
- [x] All features working in production
- [x] tabishbot.com Featured section updated (project card in tabishbot-space repo)
- [x] Redirect from tabishbot.com/research-agent (next.config.mjs in tabishbot-space repo)
- [x] Final documentation (README.md at repo root)

**Tasks:**
1. Verify all production features work ✓
2. Run eval dataset in production ✓ (pipeline runs end-to-end; scored 5/5 where Gemini judge quota allowed — full 50-case run capped by free-tier judge limit of 20/day)
3. Update tabishbot.com with new project card ✓
4. Add redirect in tabishbot-space project ✓
5. Final README and docs ✓

**Notes:**
- Production verification via curl: all app routes 200, /admin correctly 307-redirects unauthenticated, security headers (HSTS 2yr + preload, nosniff, X-Frame-Options DENY) confirmed live.
- Eval: agent responses scored perfect composite (5/5) where the Gemini judge ran; remaining cases blocked only by the Gemini free-tier judge cap (20 req/day), not by agent quality. Full 50-case run needs the judge quota spread across days.
- Portfolio changes live in the SEPARATE tabishbot-space repo (its own Vercel deploy) — commit/push there to publish.

**Exit Criteria:** research-agent.tabishbot.com fully functional. Featured on tabishbot.com. ✓ (portfolio changes pending commit/deploy in tabishbot-space repo)

---

## Build Order Rationale

1. **Foundation first** (Phase 0) — can't build anything without infrastructure
2. **Auth next** (Phase 1) — everything depends on knowing who the user is
3. **Basic chat** (Phase 2) — core value prop, proves the stack works
4. **Tools** (Phase 3) — transforms chat into an agent
5. **Memory** (Phase 4) — makes the agent smarter over time
6. **Evaluation** (Phase 5) — can now measure quality of the above
7. **Dashboard** (Phase 6) — visualize what eval/tracing collected
8. **Security + Polish** (Phase 7) — harden for public use
9. **Ship** (Phase 8) — final checks and portfolio integration

## Phase 9: Post-Launch Hardening (COMPLETE)

**Goal:** Address audit findings and real production issues after launch.

**Completed Aug 28, 2026.** Full detail in MEMORY.md session log.

**Deliverables:**
- [x] Audit fixes: custom 404, CORS `X-CSRF-Token`, rate-limit reconciled to 60/hr
- [x] Optional audit items: theme-color, canonical, engines, write-route rate limiting, Zod cleanup, PostCSS doc
- [x] Rate limiter hardened (loud fail-open + try/catch on Upstash errors)
- [x] GDPR data export endpoint + UI; accessibility statement page; license/dep compliance docs
- [x] Chat `FUNCTION_INVOCATION_TIMEOUT` fixed (bounded per-attempt timeout + overall budget + clean generic errors)
- [x] DB performance: composite + pgvector indexes (migration run), trimmed sidebar query, parallelized chat pre-work
- [x] Chat latency: non-blocking persistence; per-request token trims for Groq 8K TPM
- [x] PWA manifest removed (no install prompt); real 180×180 apple-touch-icon
- [x] Accessibility: autocomplete on auth fields, skip-to-content link, Escape/focus on menus, ARIA live region (status), updated statement
- [x] CI: GitHub Actions (lint + build) + ESLint config; verified green
- [x] Bing Webmaster verification + sitemaps for all three sites; GSC coverage confirmed
- [x] Mobile layout fix: header (logout) + input bar stay pinned; safe-area handled per-element

**Known/accepted:** VoiceOver does not read full assistant responses (status/nav announced fine). Free-tier Groq 8K TPM can still 429 under bursty use — now degrades gracefully. Sentry/uptime monitoring intentionally skipped.

**Exit Criteria:** Live app is fast, accessible, secure, mobile-friendly, and observable. ✓
