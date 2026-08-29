# Project Completion — Evaluated AI Research Agent

**Status:** ✅ Complete, live, hardened, and closed
**Live:** https://research-agent.tabishbot.com
**Repo:** github.com/tabishbot/evaluated-research-agent (private)
**Completed:** August 28, 2026 · **Closed:** August 29, 2026
**Final production commit:** `d48f20d`

---

## 1. What it is

An AI research assistant focused on AI, machine learning, and technology topics. It streams
cited answers, calls tools (web search, a curated knowledge base, a calculator), remembers
context across sessions, and ships with a full evaluation + observability layer and a private
admin dashboard. Built entirely on free-tier infrastructure at **$0 operating cost**.

---

## 2. Tech stack (final, current)

| Layer | Choice | Version |
|-------|--------|---------|
| Framework | Next.js (App Router) | 15.5.24 |
| UI | React | 19.0.8 |
| Language | TypeScript | 5.x (target ES2017) |
| Styling | Tailwind CSS | 3.4.x |
| AI SDK | Vercel AI SDK | 7.x |
| Primary LLM | Groq `openai/gpt-oss-20b` (7-key rotation) | — |
| Fallback LLM / embeddings / eval judge | Google Gemini `gemini-3.5-flash` (4-key rotation) | — |
| Auth + DB + vectors | Supabase (Postgres + pgvector + Auth), `@supabase/ssr` | ssr 0.12.5 |
| Web search | Tavily (primary) → Google CSE (fallback) | — |
| Rate limiting + cache | Upstash Redis | — |
| Email | Resend (custom SMTP via mail.tabishbot.com) | — |
| Math | mathjs | 15.2.0 |
| Hosting | Vercel (auto-deploy from `main`) | — |

**Dependency security: `npm audit` reports 0 vulnerabilities.**

---

## 3. Feature summary

**Core chat**
- Real-time streaming responses with markdown rendering (tables, code, links)
- Tool calling (max 3/request): web search, knowledge-base semantic search, calculator
- 30-doc curated AI/ML knowledge base embedded in pgvector
- Copy (rich HTML for Google Docs) and PDF (print dialog) export

**Memory & context**
- Explicit user memories ("remember X" / "forget X")
- Episodic memory (cross-session recall via embedding similarity)
- Background implicit-preference extraction
- Prospective memory (reminders with natural-language time parsing)
- Long-conversation summarization

**Auth & access**
- Email/password + Google OAuth (Supabase Auth)
- Guest access (10 msg/day, no persistence) with first-sign-in migration
- Authenticated users (60 msg/hr, full persistence)
- Custom password-reset flow with branded transactional emails
- Private admin dashboard (overview, traces, evaluations, A/B experiments)

**Reliability**
- Multi-key rotation: 7 Groq keys + circuit breaker, 4 Gemini keys as last resort
- Response cache (exact + semantic), knowledge cache
- Bounded per-attempt + overall time budgets (avoids serverless timeouts)
- Non-blocking persistence

**Evaluation & observability**
- 50-case eval dataset, LLM-as-judge (composite: 0.4 relevance + 0.3 factuality + 0.3 tool usage)
- Full request tracing → `traces` table (every request lifecycle step)
- CLI eval runner + admin-triggered runs + experiment comparison

---

## 4. Security posture

All items below are implemented and verified:

- **Secrets:** server-side only; never committed to git (history scanned clean); `.env*` gitignored
- **Auth/authz:** Supabase Auth, Row Level Security on all tables, per-user ownership checks, admin
  guarded at both the layout (all admin pages) and API (`requireAdmin`/`isAdmin`) layers
- **Injection:** application-layer prompt-injection detection (21 patterns) + input sanitization
  (NFC normalize, strip zero-width/control chars); SQL injection N/A (parameterized Supabase client);
  calculator uses `mathjs.evaluate` with empty scope
- **CSRF:** double-submit token, enforced on chat + all write routes
- **Transport/headers:** HTTPS + HSTS (2yr, preload), CSP, X-Frame-Options DENY, nosniff,
  Referrer-Policy, Permissions-Policy; CORS restricted to own domain
- **Rate limiting:** Upstash Redis (60/hr users, 10/day guests, 120/min write routes); loud fail-open
- **Open redirect:** auth callback sanitizes `next` param
- **XSS:** react-markdown escapes by default; the copy/print HTML paths sanitized with DOMPurify
- **Source maps:** production browser source maps explicitly disabled
- **Supply chain:** CI GitHub Actions pinned to commit SHAs; dependencies permissive-licensed
- **DB least privilege:** `service_role` grants tightened from `ALL` to `SELECT/INSERT/UPDATE/DELETE`
- **Error handling:** sanitized generic user-facing errors (detail in logs only); branded
  `error.tsx` + `global-error.tsx` boundaries + custom 404
- **Privacy/legal:** Privacy Policy (with cookie table + GDPR basis), Terms (with AI disclaimer),
  Accessibility statement (honest WCAG 2.1 AA "substantially conformant"), GDPR data-export endpoint

---

## 5. Final hardening & modernization pass (Aug 28–29, 2026)

The closing work sessions took the launched app to a fully modernized, zero-vulnerability state:

1. **Verified Gemini multi-key rotation** in production; **fixed the eval judge** to rotate across
   all Gemini keys (previously died on the primary key's daily quota).
2. **Security audit** against a ~70-item checklist — the vast majority already covered; verified
   secrets/SSRF/browser-storage clean.
3. **Hardening:** disabled prod source maps, added DOMPurify to the copy/print paths, tightened DB
   grants to least-privilege, pinned CI actions to SHAs.
4. **Next.js 14 → 15 + React 19** — handled the async request-API breaking change (cookies/headers/
   params now async) across the auth, CSRF, and Supabase layers; cleared the framework advisories.
5. **mathjs 13 → 15** — cleared the calculator runtime advisory.
6. **postcss override** — forced Next's bundled postcss to the patched 8.5.26, bringing `npm audit`
   to **0 vulnerabilities** without a Next 16 upgrade.
7. **Branded error boundaries** — `error.tsx` + `global-error.tsx`.
8. **`@supabase/ssr` 0.5 → 0.12** — auth-layer currency; **verified end-to-end on production**
   (sign-in, session persistence, Google OAuth, authed writes, sign-out, incognito).
9. **Prompt-scoping fix** — closed an off-topic leak where a pasted non-tech URL (e.g. a shopping
   product page) was web-searched and answered; added a topic gate that runs before any tool call
   and an explicit "cannot open/fetch/visit URLs" rule. Confirmed live in a real user data export.
10. **HackTricks AI-prompts review + transcript-injection guard** — reviewed the app against the
    full prompt-attack catalog; the entire high-severity portion (RCE, code injection, indirect
    web-content injection, LLMjacking, IDE-agent persistence) structurally does not apply (non-agentic
    app, read-only tools, sandboxed calculator, no secrets in model context). Closed the one real gap:
    guest client-supplied `messages[]` are now stripped to `user`/`assistant` roles so a fake
    `system`/`tool` turn cannot be injected into the transcript. Runtime-verified.
11. **GDPR export audit** — verified the data-export output contains no secrets/auth data and is
    correctly scoped to the requesting user only (no cross-tenant leak).

**Final security posture:** `npm audit` = 0 vulnerabilities; non-agentic design with no code/shell/
file/URL-fetch capability and no secrets in model context; all runtime + build-time advisories cleared;
prompt-injection defenses (input sanitization, strict topic scoping, transcript-role stripping) plus
CSRF, RLS, per-user ownership checks, rate limiting, CSP, and sanitized error handling all in place and
verified. A user cannot corrupt, crash, or breach the server, database, or other users via the chat box
or browser dev tools — sensitive operations are all enforced server-side.

---

## 6. Known limitations & accepted trade-offs

- **Free-tier LLM limits:** Groq's 8K tokens/min can 429 under bursty load — degrades gracefully
  via key rotation + Gemini fallback.
- **Screen readers:** VoiceOver doesn't reliably read full long assistant responses aloud (status,
  navigation, and controls are announced correctly). Documented in the accessibility statement.
- **Monitoring:** external error/uptime monitoring (e.g. Sentry) intentionally skipped for a demo;
  `/api/health` exists as a hook.
- **Backups:** Supabase free-tier backups only; data is regenerable.
- **postcss advisory:** the underlying build-time postcss issue is worked around via a dependency
  override; it fully resolves whenever `next` bumps its bundled postcss or on a future Next 16 move.

---

## 7. Operational notes

- **Deploy:** push to `main` → Vercel auto-deploys. CI (GitHub Actions) runs lint + build on every push.
- **Migrations:** SQL files in `supabase/` are run manually in the Supabase SQL Editor.
- **Env:** see `.env.example`. `NEXT_PUBLIC_*` vars must be type "Config" (not "Secret") on Vercel.
- **Build constraints:** `.npmrc` with `legacy-peer-deps=true` is required.
- **Eval:** `npx tsx scripts/run-eval.ts --limit N --delay 30000`.
- **Social preview:** OG image at `public/og-image.jpg` (1200×630); `og:image` + `twitter:image` in
  `app/layout.tsx`. Social platforms cache OG images by URL — changing the filename forces a
  re-fetch; use LinkedIn Post Inspector / Facebook Sharing Debugger to refresh a cached preview.

---

---

**Project formally closed on August 29, 2026.** Live, stable, zero known vulnerabilities, CI green,
and verified in production. No outstanding work.

*This project is a personal portfolio / demonstration build by Tabish Ali (tabishbot).
Source is private; all dependencies are permissively licensed.*
