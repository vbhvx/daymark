import type { Metadata } from "next";
import { Cta, PageIntro } from "@/components/public";

export const metadata: Metadata = { title: "Docs" };

const SECTIONS: { id: string; t: string; body: React.ReactNode }[] = [
  {
    id: "quick-start",
    t: "Quick start",
    body: (
      <pre className="num overflow-x-auto rounded-xl bg-track p-4 text-xs">{`npm install
npm run dev     # http://localhost:3000, built-in demo cohorts
npm test
npm run typecheck`}</pre>
    ),
  },
  {
    id: "configuration",
    t: "Configuration",
    body: (
      <p>
        Set <code className="num">NEXT_PUBLIC_SUPABASE_URL</code> and <code className="num">NEXT_PUBLIC_SUPABASE_ANON_KEY</code> to read a real project. Leave both blank
        to run on the demo cohorts. <code className="num">SUPABASE_SERVICE_ROLE_KEY</code> is used only by the seed script.
      </p>
    ),
  },
  {
    id: "authentication",
    t: "Authentication",
    body: (
      <p>
        Sign-in is an emailed one-time link through Supabase Auth. Only users who already exist can sign in, and the form answers the same way for every
        address. Add <code className="num">/auth/callback</code> to the project's redirect URLs.
      </p>
    ),
  },
  {
    id: "data",
    t: "Data and access",
    body: (
      <p>
        Cohorts, students, modules, assessments, progress, scores and activity live in Supabase under row-level security. Policies are select-only and scoped
        to the instructor's cohorts through <code className="num">cohort_instructors</code>. There is no public API.
      </p>
    ),
  },
  {
    id: "risk",
    t: "How risk is scored",
    body: (
      <p>
        Points for days since the last session, modules past due, a low average score, and low study time while still logging in. Three or more is At risk,
        one or two is Watch.
      </p>
    ),
  },
  {
    id: "deployment",
    t: "Deployment",
    body: <p>A standard Next.js app. Run <code className="num">npm run build</code> then <code className="num">npm start</code>, or deploy to any Node host with the two public Supabase variables set.</p>,
  },
  {
    id: "testing",
    t: "Testing",
    body: <p><code className="num">npm test</code> runs the unit tests for the analytics, redirect-safety and settings helpers. No database is needed.</p>,
  },
];

export default function Docs() {
  return (
    <>
      <PageIntro eyebrow="Documentation" title="Set it up in an afternoon." />
      <div className="mt-10 grid gap-10 lg:grid-cols-[180px_minmax(0,1fr)]">
        <nav aria-label="On this page" className="flex flex-wrap gap-x-4 gap-y-1 text-[13px] text-muted lg:sticky lg:top-6 lg:flex-col lg:self-start">
          {SECTIONS.map((s) => (
            <a key={s.id} href={`#${s.id}`} className="hover:text-ink">{s.t}</a>
          ))}
        </nav>
        <div className="space-y-10">
          {SECTIONS.map((s) => (
            <section key={s.id} id={s.id} className="scroll-mt-6 text-sm text-muted">
              <h2 className="mb-3 text-lg font-semibold tracking-tight text-ink">{s.t}</h2>
              {s.body}
            </section>
          ))}
        </div>
      </div>
      <Cta />
    </>
  );
}
