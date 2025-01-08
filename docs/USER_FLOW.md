# Daymark user flow

Daymark follows a reduced version of the "Rivet" flow. Owner decision: it stays an invite-only tool with Supabase
magic-link sign-in. There is no password sign-up and no custom auth, billing, onboarding, 2FA or API keys.

## Implemented
| Flow section | Daymark |
|---|---|
| 1. Landing | `/`: public page with Log in and Request access (demo mode shows "Open the demo cohorts"). Signed-in visitors go to `/cohorts`. |
| 2. Public pages | `/explore` (what the cohort views show), `/pricing` (shown as "Access": how invite-only access works), `/about`, `/contact` (mailto form, nothing saved), `/docs` (quick start, configuration, authentication, data, risk, deployment, testing). Each ends with Log in / Request access. Request access is a mailto link (placeholder `*@daymark.example` addresses: replace before launch). |
| 3.2 Log in | Existing magic link at `/login`. Now returns the user to the page they first asked for (`?next=`, same-site paths only, passed through a short-lived httpOnly cookie because Supabase redirect allow-lists do not reliably match query strings). A signed-in visitor on `/login` is sent on. |
| 8. Account settings | `/settings`: display name, time zone, notification preferences (weekly digest, at-risk alerts, deadline reminders). Stored in the Supabase user's own metadata (`user_metadata.daymark`), so there is no migration and no service key. In demo mode they are stored in a cookie. Preferences are saved only; no email sender exists yet, so nothing is delivered. |
| 8. Help and support | `/help`: common questions plus a mailto support link. |
| 9. Logout | Sign out on `/settings` and in the header. |
| 9. Deletion | Request-only: `/settings` explains it and opens a mailto to `privacy@daymark.example`. Real deletion needs the service-role key and the school's agreement. |
| Rules | Signed-out visitor on `/cohorts`, `/settings`, `/help` goes to `/login?next=...` (`src/proxy.ts`, backstopped by `getSession`). Logged-in user on `/login` goes on (login page). Unknown addresses go to `/cohorts` (in) or `/login` (out), or `/` in demo mode (`src/app/[...rest]/page.tsx`). A missing cohort or learner still shows the existing 404 page. |

## Intentionally not applicable
- 3.1 Sign up, 3.3 email verification, password recovery, change password, OAuth: Daymark is invite-only and passwordless. `shouldCreateUser` stays false; the emailed link proves the address.
- 3.4 Two-factor and recovery codes: no password to step up from; Supabase MFA is left for a later decision.
- 4 Onboarding (4 steps) and its gate rule: there is nothing to configure per user. Cohorts and instructors are assigned by the school.
- 5-6 Dashboard quick actions, plan usage, Explore catalog, products/add-ons, files, messages: no plans or catalog. The cohort dashboard is the dashboard.
- 8 Billing, subscription, invoices; pricing tiers: no billing. `/pricing` explains access instead of showing plans.
- 8 Sessions list and revoke, API keys: Supabase manages sessions; there is no public API.
- 9 Deactivation and password-confirmed destructive actions: no passwords. Deletion is a confirmed-by-email request.
- "Verified email for keys/codes": no keys or codes exist.

## Running the tests
`npm test` (unit tests: analytics, redirect safety and protected paths, settings parsing; no database). `npm run typecheck`, `npm run build`.
Nothing here calls a real Supabase project. Live-mode redirects were checked locally by building with a dummy unreachable Supabase URL.

## Limitations
- Settings persistence in live mode and the magic-link callback `next` handling are not exercised against a real Supabase project.
- No e2e/browser tests (the repo had none).
