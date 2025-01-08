# Daymark

A learning-analytics dashboard for instructors. Open a cohort and see who is studying, how far through the course everyone is, how scores are spread, and which learners need a nudge today, with the reasons spelled out.

It reads from Supabase under row-level security, so an instructor only ever sees the cohorts they teach. With no Supabase keys set, it runs on two generated demo cohorts, so it works straight after `npm install`.

## Run it

```bash
npm install
npm run dev          # http://localhost:3000, demo data
npm test             # analytics unit tests
npm run typecheck
```

## What is on the screen

**Cohort dashboard** (`/cohorts/[id]`), laid out as a bento grid:

- Active learners this week, module completion, average score (with its change over two weeks) and the at-risk count.
- A 14-week heatmap of the cohort's daily study minutes, plus a weekday rhythm chart.
- "Needs a nudge": the five most urgent learners, each with the reasons they were flagged.
- The score spread, the next deadline, and a completion funnel for every module.
- A learner table you can sort by any column and filter by status. Sort and filter live in the URL, so a view can be shared.

**Learner page** (`/cohorts/[id]/students/[id]`): the learner's own heatmap, weekly minutes, and every module's status, lateness, and scores next to the cohort average.

Charts are plain HTML/SVG with no chart library. Every mark shows its value on hover or keyboard focus. Light and dark modes each have their own colour steps from a colour-blind-checked palette, and status never relies on colour alone: each one has an icon and a label.

## How risk is scored

`classifyRisk` in `src/lib/analytics.ts` adds up points:

| Signal | +1 | +2 |
|---|---|---|
| Days since last study session | 5–9 | 10+ or never |
| Modules past due and not completed | 1–2 | 3+ |
| Average score | 55–67% | under 55% |
| Under 60 minutes in 14 days, while still logging in | ✓ | |

3+ points is **At risk**, 1–2 is **Watch**, and 0 is **On track**. The reasons shown in the UI are the same strings the score was built from.

## Architecture

```
src/lib/types.ts        row shapes the app uses (camelCase)
src/lib/analytics.ts    pure functions: summary, risk, funnel, heatmap, sorting (unit-tested)
src/lib/data.ts         server-only loader: Supabase under the user's session, or demo data
src/lib/demo.ts         deterministic, seeded demo cohorts
src/proxy.ts            refreshes the Supabase session cookie (Next 16 proxy)
src/app/...             server components; the only client component is the login form
supabase/migrations     schema + RLS
scripts/seed.ts         loads the demo cohorts into a real project
```

All analytics run on the server from one snapshot per cohort, which `react/cache` dedupes within a request. Supabase reads are paged in 1,000-row blocks, because PostgREST caps responses at 1,000 rows by default and one demo cohort already has about 1,500 activity rows.

## Supabase

1. Create a project and run `supabase/migrations/0001_init.sql` in the SQL editor, or use `supabase db push`.
2. Copy `.env.example` to `.env.local` and fill in the URL and the anon key.
3. Seed it, attaching yourself as the instructor:
   ```bash
   SEED_INSTRUCTOR_EMAIL=you@school.edu npm run seed   # needs SUPABASE_SERVICE_ROLE_KEY too
   ```
4. In Auth → URL configuration, add `http://localhost:3000/auth/callback` (and your deployed origin) as a redirect URL.

Sign-in uses an emailed magic link. `shouldCreateUser` is off, so only users who already exist can sign in. The form gives the same answer for every address, so it does not reveal who is an instructor.

### Row-level security

- `cohort_instructors` links `auth.users` to cohorts. `is_cohort_instructor(cohort)` is a `security definer` function, so policies can call it without recursing through RLS.
- Every table has a select-only policy that is scoped through that function. None of them has an insert, update or delete policy, so the browser key cannot write anything.

I tested this against a local Postgres 16 with stand-ins for Supabase's `auth` schema and roles:

| Check | Result |
|---|---|
| Instructor on cohort A | sees 1 cohort, 38 students, 1,534 activity rows; nothing from cohort B |
| Signed-in user with no cohorts | sees 0 rows in every table |
| `anon` | sees 0 rows |
| `update` / `delete` as an instructor | 0 rows affected |
| `insert` into `activity` or `cohort_instructors` | rejected by RLS |
