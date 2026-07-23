# Chipsen

**Chipsen follows relationships, not records.**

Chipsen is an AI-assisted CRM for real estate agents — it scores and summarizes leads, drafts follow-up emails and WhatsApp messages, tracks a pipeline, and surfaces what deserves an agent's attention today, so an agent always knows who needs them next and why.

Every engineering decision in this codebase can be tested against one question: *does this follow the relationship, or does it only serve the record?*

## Try it now — no setup required

Chipsen boots straight into **Demo Mode** when no backend is configured: a fully populated, fully interactive sample workspace with 38 leads, a live pipeline, calendar, tasks, properties, and AI-generated summaries — no account, no API keys, no database.

```bash
git clone <this-repo>
cd ai-real-estate-mvp
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) — you're in.

## Feature tour

- **Dashboard** — pipeline stats, today's focus, upcoming appointments, recent activity.
- **Leads** — a searchable, filterable table of every lead, each with an AI-generated score, temperature, summary, and next best action.
- **Pipeline** — a drag-and-drop kanban board across New → Contacted → Appointment Booked → Won/Lost, with live pipeline value and conversion stats.
- **Lead detail** — full relationship view: contact history, notes, tasks, appointments, and AI-drafted follow-up messages (email + WhatsApp).
- **Calendar** — appointments by agent, with viewing/call/meeting types.
- **Conversations** — a unified timeline per lead, with an AI-generated relationship briefing and health indicator.
- **Analytics** — funnel, conversion rate, and score distribution charts.
- **Properties** — listings grid with AI-assisted description generation and AI lead-matching.
- **Tasks** — prioritized, lead-linked task list.
- **Team** — roster, roles, permissions, and activity feed.
- **Inbox** — Gmail-connected email client (requires a real Gmail OAuth connection; gracefully prompts to connect rather than crashing when it isn't configured).

## How Demo Mode works

Chipsen detects whether Supabase is configured (`NEXT_PUBLIC_SUPABASE_URL` / `NEXT_PUBLIC_SUPABASE_ANON_KEY`). If either is missing, the app automatically runs entirely on realistic, cross-referenced, in-memory sample data instead of a real database — the same components render either way, so the UI never needs to know which mode it's in.

- `src/lib/demo/config.ts` — the single `isDemoMode()` check, safe to call from Edge middleware, server components, API routes, and the browser.
- `src/lib/demo/fixtures/` — hand-authored sample leads, properties, appointments, tasks, activity timelines, and notifications, all cross-referenced by id so the numbers agree everywhere (pipeline totals match analytics, tasks reference real leads, etc.).
- `src/lib/data/` — a thin per-entity data-access layer (`getLeads()`, `getProperties()`, …) that transparently returns demo fixtures or queries Supabase depending on `isDemoMode()`. Pages call this layer instead of Supabase directly.
- `src/lib/demo/supabaseStub.ts` — a Supabase-shaped object that never throws and never hits the network, used as a safety net anywhere in the app not yet migrated to the typed data layer.
- AI, email, and WhatsApp API routes return pre-written, believable responses in Demo Mode instead of calling OpenAI/Resend/Twilio.
- A small "Demo Mode — sample data" badge is shown so it's clear you're looking at a sample workspace, since interactions don't persist to a real database.

Set `NEXT_PUBLIC_DEMO_MODE=true` to force Demo Mode even with real keys configured (e.g. for a public portfolio deploy), or `=false` to force it off.

## Running with real integrations

Copy `.env.example` to `.env.local` and fill in the services you want to use — you don't need all of them; each one degrades gracefully on its own if left unset:

- **Supabase** — Postgres database + auth. Required to leave Demo Mode. Run the SQL migrations in `supabase/migrations/`.
- **OpenAI** — lead scoring, AI summaries, follow-up drafts.
- **Twilio** — WhatsApp messaging.
- **Resend** — transactional email.
- **Google OAuth** — Gmail inbox sync.

```bash
npm run dev
```

## Tech stack

Next.js 16 (App Router, Turbopack) · React 19 · TypeScript · Tailwind CSS 4 · Supabase (Postgres + Auth) · OpenAI · Twilio · Gmail API · Resend · Recharts · @dnd-kit

## Deploying to Vercel

Deploys with **zero environment variables** — the live site runs fully in Demo Mode out of the box. Add the env vars above later to switch a deployment to real data.

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new)

## Architecture notes

- App Router throughout; dashboard pages are async server components that fetch through `src/lib/data/*` and pass typed props down to client components.
- No ORM/generated types — shared entity shapes live in `src/types/`.
- `middleware.ts` gates every dashboard route behind Supabase auth in real mode, and is bypassed entirely in Demo Mode.
