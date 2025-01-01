export const dynamic = "force-dynamic";

import Link from "next/link";
import { redirect } from "next/navigation";
import { ACCESS_MAIL, Cta } from "@/components/public";
import { supabaseEnv, supabaseServer } from "@/lib/supabase/server";

const POINTS = [
  { t: "Who needs a nudge", d: "The five most urgent learners, each with the exact reasons: days quiet, modules late, scores slipping." },
  { t: "Where the cohort stands", d: "Completion per module, the score spread, and a 14-week heatmap of study time." },
  { t: "Your cohorts only", d: "Row-level security means an instructor sees the cohorts they teach and nothing else." },
];

export default async function Landing() {
  const live = supabaseEnv();
  if (live) {
    const { data } = await (await supabaseServer()).auth.getUser();
    if (data.user) redirect("/cohorts");
  }
  return (
    <>
      <section className="rise pt-10 sm:pt-16">
        <h1 className="max-w-3xl text-5xl font-semibold leading-[1.02] tracking-[-0.04em] sm:text-6xl">
          Know which learners need you today.
        </h1>
        <p className="mt-5 max-w-xl text-base text-muted">
          Daymark turns a cohort's activity and scores into one calm page: who is studying, how far through the course
          everyone is, and who has gone quiet.
        </p>
        <div className="mt-8 flex flex-wrap gap-3 text-sm">
          {live ? (
            <>
              <Link href="/login" className="rounded-full bg-ink px-5 py-2.5 font-medium text-card hover:opacity-90">Log in</Link>
              <a href={ACCESS_MAIL} className="rounded-full border border-line px-5 py-2.5 hover:bg-track">Request access</a>
            </>
          ) : (
            <>
              <Link href="/cohorts" className="rounded-full bg-ink px-5 py-2.5 font-medium text-card hover:opacity-90">Open the demo cohorts</Link>
              <a href={ACCESS_MAIL} className="rounded-full border border-line px-5 py-2.5 hover:bg-track">Request access</a>
            </>
          )}
        </div>
      </section>

      <section aria-label="Preview" className="mt-14 grid gap-3 sm:grid-cols-3">
        {[
          ["Active this week", "31", "of 38 learners"],
          ["Module completion", "64%", "across 8 modules"],
          ["Need a nudge", "5", "with reasons"],
        ].map(([l, v, n]) => (
          <div key={l} className="rounded-card border border-line bg-card p-5">
            <p className="text-[13px] text-muted">{l}</p>
            <p className="num mt-6 text-[40px] font-medium leading-none">{v}</p>
            <p className="mt-3 text-xs text-muted">{n}</p>
          </div>
        ))}
      </section>

      <section className="mt-20 grid gap-8 sm:grid-cols-3">
        {POINTS.map((p) => (
          <div key={p.t}>
            <h2 className="text-[15px] font-semibold tracking-tight">{p.t}</h2>
            <p className="mt-2 text-sm text-muted">{p.d}</p>
          </div>
        ))}
      </section>

      <Cta />
    </>
  );
}
