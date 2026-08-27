# Phases — Evaluated AI Research Agent

## Phase Overview

| Phase | Goal | Status |
|-------|------|--------|
| 0 | Project setup & infrastructure | COMPLETE |
| 1 | Authentication & database schema | COMPLETE |
| 2 | Basic streaming chat | COMPLETE |
| 3 | Knowledge base + tools | COMPLETE |
| 4 | Memory & context | COMPLETE |
| 5 | Evaluation & observability | NOT STARTED |
| 6 | Admin dashboard | NOT STARTED |
| 7 | Security & polish | NOT STARTED |
| 8 | Deployment & portfolio | NOT STARTED |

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

## Phase 5: Evaluation & Observability

**Goal:** Trace every request. Score agent quality with LLM-as-judge.

**Duration:** 2-3 sessions

**Deliverables:**
- [ ] Trace builder (records steps, timing, tool calls)
- [ ] Trace storage (async, after response)
- [ ] 50-case eval dataset
- [ ] Scoring criteria
- [ ] LLM-as-judge implementation
- [ ] Eval runner (process full dataset)
- [ ] Experiment comparison logic

**Tasks:**
1. Build trace.ts (start trace, add steps, save)
2. Integrate tracing into /api/chat
3. Write 50 eval test cases (dataset.json)
4. Write scoring criteria (criteria.json)
5. Build judge.ts (Gemini scores response against criteria)
6. Build runner.ts (run dataset, store results)
7. Build experiment comparison (two runs, show deltas)
8. Test: send messages, verify traces exist. Run eval, see scores.

**Exit Criteria:** Every request has a trace. Eval dataset produces meaningful scores.

---

## Phase 6: Admin Dashboard

**Goal:** Private dashboard for viewing metrics, traces, and eval results.

**Duration:** 1-2 sessions

**Deliverables:**
- [ ] Admin auth check (ADMIN_USER_ID)
- [ ] Overview page (quality score, request count, latency)
- [ ] Traces page (searchable list with detail view)
- [ ] Evaluations page (run history, per-category scores)
- [ ] Experiments page (comparison view)
- [ ] "Run Evaluation" trigger button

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

**Goal:** Harden security, polish UI, add landing page.

**Duration:** 1-2 sessions

**Deliverables:**
- [ ] Prompt injection defense
- [ ] Input sanitization
- [ ] CORS configuration
- [ ] robots.txt + sitemap.xml
- [ ] Landing page (hero, features, CTA)
- [ ] Mobile responsive chat
- [ ] Loading states, error toasts
- [ ] User feedback (thumbs up/down)
- [ ] Privacy policy + terms pages
- [ ] OG image, meta tags, favicon

**Tasks:**
1. Add prompt injection detection
2. Add input sanitization (strip control chars)
3. Configure CORS in next.config.js
4. Build landing page
5. Polish chat UI (mobile, loading, errors)
6. Add feedback buttons on messages
7. Add privacy/terms pages
8. Add SEO metadata
9. Test: injection attacks fail. UI works on mobile. Feedback stores.

**Exit Criteria:** Security tests pass. UI polished on mobile. Landing page exists.

---

## Phase 8: Deployment & Portfolio

**Goal:** Final production checks. Add to tabishbot.com.

**Duration:** 1 session

**Deliverables:**
- [ ] Production environment verified
- [ ] DNS/domain fully propagated
- [ ] All features working in production
- [ ] tabishbot.com Featured section updated
- [ ] Redirect from tabishbot.com/research-agent
- [ ] Final documentation

**Tasks:**
1. Verify all production features work
2. Run eval dataset in production
3. Update tabishbot.com with new project card
4. Add redirect in tabishbot-space project
5. Final README and docs

**Exit Criteria:** research-agent.tabishbot.com fully functional. Featured on tabishbot.com.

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
