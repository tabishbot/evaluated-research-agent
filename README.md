# Evaluated AI Research Agent

An AI research assistant focused on AI, machine learning, and technology topics. It combines web search, a curated knowledge base, and tool calling behind a streaming chat interface — and every request is traced and evaluated so quality can be measured, not guessed at.

**Live:** [research-agent.tabishbot.com](https://research-agent.tabishbot.com)
**Built by:** [tabishbot](https://tabishbot.com) (Tabish Ali)

The distinguishing feature is the name: the agent is *evaluated*. It ships with request tracing, a 50-case evaluation dataset, an LLM-as-judge scoring pipeline, and an admin dashboard to view quality scores, traces, and A/B experiment comparisons.

---

## Features

- **Streaming chat** — real-time responses via the Vercel AI SDK
- **Tool calling** — web search, curated knowledge base, and a calculator, chosen automatically per query
- **Curated knowledge base** — 30 AI/ML documents embedded in pgvector for semantic retrieval with cited answers
- **Tiered web search** — Tavily primary, Google Custom Search fallback, with quota tracking
- **Memory** — explicit user memories ("remember X"), conversation summarization, episodic recall across sessions, and prospective reminders
- **Auth + guest access** — email and Google OAuth via Supabase; guests get a limited, no-persistence session
- **Rate limiting** — per-user and per-guest tiers backed by Upstash Redis
- **Observability** — every request produces a trace (steps, timing, model, tokens) stored in Supabase
- **Evaluation** — 50-case dataset scored by an LLM judge on a composite of relevance, factuality, and tool usage
- **Admin dashboard** — private views for metrics, traces, evaluation results, and experiment comparisons
- **Security** — prompt-injection defense, input sanitization, CORS lockdown, HSTS and security headers, password reset flow

---

## Tech Stack

| Layer | Choice |
|-------|--------|
| Framework | Next.js 14 (App Router) + TypeScript |
| Styling | Tailwind CSS 3.4 (dark theme) |
| AI SDK | Vercel AI SDK v7 (`ai`, `@ai-sdk/groq`, `@ai-sdk/google`, `@ai-sdk/react`) |
| Primary model | GPT-OSS 20B on Groq (5-key rotation + circuit breaker) |
| Fallback model | Gemini (last resort) |
| Embeddings | `gemini-embedding-001` (768 dimensions) |
| Judge model | Gemini via `generateObject` (structured scoring) |
| Database | Supabase PostgreSQL + pgvector |
| Auth | Supabase Auth (email + Google OAuth) |
| Rate limiting / cache | Upstash Redis |
| Web search | Tavily (primary), Google Custom Search (fallback) |
| Email | Resend SMTP via `mail.tabishbot.com` |
| Hosting | Vercel (auto-deploy from `main`) |

Everything runs on free tiers.

---

## Architecture

```
Browser (useChat) ──HTTPS──> Next.js 14 (App Router)
                                  │
                        middleware.ts (auth + guest session)
                                  │
                             /api/chat
                                  │
                    Agent orchestrator (lib/ai, lib/db)
        ┌────────────┬───────────┼────────────┬───────────────┐
        │            │           │            │               │
   web-search   knowledge-   calculator   sanitize +     tracing +
   (Tavily/CSE) search        (mathjs)    injection      eval logging
                 (pgvector)               defense
        └────────────┴───────────┴────────────┴───────────────┘
                                  │
                     Supabase (Postgres + pgvector + Auth)
                     Upstash Redis (rate limit, cache, circuit breaker)
```

### Chat request flow

1. `middleware.ts` resolves auth (user JWT or guest session cookie)
2. Rate limit check (Upstash) — admin bypasses, user hourly, guest daily
3. Input sanitization + prompt-injection scoring (blocks before any LLM call)
4. Response/semantic cache lookup (Redis)
5. Context build — recent messages, summary, user memories, episodic recall
6. `streamText()` with tool definitions; Groq keys rotate on mid-stream 429s
7. Response streamed to client; messages, trace, and any detected memories persisted async

### Repository layout

```
app/
  api/          chat, feedback, health, auth, conversations, memories, admin
  admin/        overview, traces, evaluations, experiments (admin-only)
  chat/         chat UI + sidebar + memories page
  login, signup, forgot-password, reset-password, privacy, terms
  layout.tsx    root layout + SEO metadata
lib/
  ai/           model, prompts, tools, memory, episodic-memory,
                prospective-memory, summarize, retrieval-testing
  db/           conversations, messages, memories, traces, eval-results, feedback
  eval/         judge (LLM-as-judge), runner (dataset + experiments)
  supabase/     browser + server clients
  tracing.ts    request Trace builder
  cache.ts, circuit-breaker.ts, rate-limit.ts, sanitize.ts,
  csrf.ts, auth.ts, errors.ts, validation.ts
knowledge/      30 curated AI/ML markdown docs
scripts/        seed-knowledge.ts, run-eval.ts, eval-dataset.json, eval-criteria.json
supabase/       schema.sql, migrations, email-templates
middleware.ts   auth refresh + guest session
```

---

## Getting Started

### Prerequisites

- Node.js 20+
- Accounts (all free tier): Supabase, Google AI Studio (Gemini), Groq, Tavily, Google Custom Search, Upstash Redis

### Setup

```bash
# Install (legacy-peer-deps is required — see .npmrc)
npm install

# Configure environment
cp .env.example .env.local
# Fill in the values (see below)

# Apply the database schema in the Supabase SQL Editor:
#   supabase/schema.sql
# then run each migration file in supabase/ (episodic memory, feedback,
# prospective memory, retrieval testing)

# Seed the knowledge base (embeds 30 docs into pgvector)
npx tsx scripts/seed-knowledge.ts

# Run locally
npm run dev
```

### Environment variables

Set these in `.env.local` (and in Vercel for deploys). `NEXT_PUBLIC_` vars must be type **Config**, not Secret, in Vercel.

| Variable | Purpose |
|----------|---------|
| `NEXT_PUBLIC_APP_URL` | App base URL |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase anon key |
| `SUPABASE_SERVICE_ROLE_KEY` | Service role key (server-only writes) |
| `GOOGLE_GENERATIVE_AI_API_KEY` | Gemini (embeddings + judge + fallback) |
| `GROQ_API_KEY`, `GROQ_API_KEYS` | Groq primary key + comma-separated rotation set |
| `TAVILY_API_KEY` | Primary web search |
| `GOOGLE_CSE_API_KEY`, `GOOGLE_CSE_CX` | Fallback web search |
| `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN` | Rate limit / cache / circuit breaker |
| `ADMIN_USER_ID` | User ID granted admin dashboard access |

Email delivery (password reset, confirmations) is configured in the Supabase dashboard via Resend SMTP, not in these env vars.

---

## Evaluation

The eval pipeline runs the dataset through the agent, scores each response with an LLM judge, and stores results in the `eval_results` table (viewable in the admin dashboard).

```bash
# Full run (mind free-tier rate limits — use a delay)
npx tsx scripts/run-eval.ts --delay 30000

# Bounded run
npx tsx scripts/run-eval.ts --experiment "my_run" --prompt v2 --limit 8 --delay 30000

# Single category
npx tsx scripts/run-eval.ts --category calculator

# Compare two experiments
npx tsx scripts/run-eval.ts --compare "baseline_20260827" --experiment "prompt_v3_test"
```

- **Dataset:** 50 cases across factual knowledge, web search, calculator, multi-tool, memory, off-topic, and safety
- **Scoring:** composite = 0.4 × relevance + 0.3 × factuality + 0.3 × tool usage (each 1–5)
- **Judge:** Gemini with a Zod-structured schema at low temperature for consistency

> Free-tier note: Groq enforces an 8K tokens-per-minute limit per key and Gemini's judge has a low daily request cap, so full 50-case runs need pacing. The runner rotates Groq keys automatically on rate-limit errors.

---

## Deployment

Vercel auto-deploys on push to `main`. Local builds:

```bash
npm run build
```

Notes:
- Tailwind must stay on v3.4 (v4 breaks the PostCSS setup with Next 14)
- ESLint must stay on v8 (v9 conflicts with `eslint-config-next@14`)
- `.npmrc` sets `legacy-peer-deps=true` to resolve peer dependency conflicts

---

## Known Security Notes

- **PostCSS transitive advisory (`npm audit`):** `npm audit` reports high-severity PostCSS advisories (arbitrary `.map` file read via attacker-controlled `sourceMappingURL`). These come in transitively through Next 14's build toolchain, are **build-time only**, and are not reachable in the deployed runtime (no untrusted CSS is processed in production). The clean upgrade path is Next 16, which is a breaking change. Decision: treat as a known, low-risk transitive issue and revisit when upgrading Next, rather than force-upgrading now.

## Dependency & License Compliance

Audited with `license-checker` and `depcheck` (Aug 2026):

- **Licenses:** all third-party dependencies use permissive licenses — ~153 MIT, ~13 Apache-2.0, plus a few ISC / BSD-3-Clause / 0BSD / CC-BY-4.0. No copyleft (GPL/AGPL) dependencies. The only `UNLICENSED` entry is this project itself (intentionally private).
- **Unused dependencies:** none in `dependencies`. `depcheck` flags several `devDependencies` (autoprefixer, postcss, eslint, eslint-config-next, tsx, typescript, @types/react-dom) as "unused," but these are false positives — they are used via config files and build/lint tooling that static analysis can't trace.
- **Version pinning:** dependencies use caret (`^`) ranges. This is an intentional choice for a solo project (easy patch/minor updates); `package-lock.json` pins exact resolved versions for reproducible installs. See the note in Deployment below.

## License

Private project. Source code is not licensed for reuse.
