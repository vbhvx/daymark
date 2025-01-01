import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { todayUTC } from "./dates";
import { demoCohorts } from "./demo";
import { supabaseEnv, supabaseServer } from "./supabase/server";
import type { Cohort, CohortSnapshot } from "./types";

type Mode = "demo" | "live";

export interface Session {
  mode: Mode;
  email: string | null;
  asOf: string;
}

/** Who is looking, and whether we read Supabase or the built-in demo cohort. Redirects to /login when live and signed out. */
export const getSession = cache(async (): Promise<Session> => {
  const asOf = todayUTC();
  if (!supabaseEnv()) return { mode: "demo", email: null, asOf };
  const sb = await supabaseServer();
  const { data } = await sb.auth.getUser();
  if (!data.user) redirect("/login");
  return { mode: "live", email: data.user.email ?? null, asOf };
});

const demo = cache((asOf: string) => demoCohorts(asOf));

export const listCohorts = cache(async (): Promise<Cohort[]> => {
  const session = await getSession();
  if (session.mode === "demo") return demo(session.asOf).map((s) => s.cohort);
  const sb = await supabaseServer();
  const { data, error } = await sb
    .from("cohorts")
    .select("id, name, term, starts_on, ends_on")
    .order("starts_on", { ascending: false });
  if (error) throw new Error(`Could not load cohorts: ${error.message}`);
  return data.map((c) => ({ id: c.id, name: c.name, term: c.term, startsOn: c.starts_on, endsOn: c.ends_on }));
});

const PAGE = 1000; // PostgREST's default max-rows

/** Read every row of a query, a page at a time, so large cohorts are not cut off at 1000 rows. */
async function readAll<T>(
  page: (from: number, to: number) => PromiseLike<{ data: T[] | null; error: { message: string } | null }>,
): Promise<T[]> {
  const out: T[] = [];
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await page(from, from + PAGE - 1);
    if (error) throw new Error(error.message);
    out.push(...(data ?? []));
    if (!data || data.length < PAGE) return out;
  }
}

/** Everything about one cohort. Returns null if it does not exist or RLS hides it. */
export const getSnapshot = cache(async (cohortId: string): Promise<CohortSnapshot | null> => {
  const session = await getSession();
  if (session.mode === "demo") return demo(session.asOf).find((s) => s.cohort.id === cohortId) ?? null;

  const cohort = (await listCohorts()).find((c) => c.id === cohortId);
  if (!cohort) return null;
  const sb = await supabaseServer();

  const [students, modules, assessments, progress, scores, activity] = await Promise.all([
    readAll((a, b) =>
      sb.from("students").select("id, cohort_id, full_name, email, joined_on").eq("cohort_id", cohortId).order("id").range(a, b),
    ),
    readAll((a, b) =>
      sb.from("modules").select("id, cohort_id, position, title, due_on").eq("cohort_id", cohortId).order("position").range(a, b),
    ),
    readAll((a, b) =>
      sb
        .from("assessments")
        .select("id, module_id, title, max_score, modules!inner(cohort_id)")
        .eq("modules.cohort_id", cohortId)
        .order("id")
        .range(a, b),
    ),
    readAll((a, b) =>
      sb
        .from("module_progress")
        .select("student_id, module_id, status, completed_at, students!inner(cohort_id)")
        .eq("students.cohort_id", cohortId)
        .order("student_id")
        .order("module_id")
        .range(a, b),
    ),
    readAll((a, b) =>
      sb
        .from("scores")
        .select("student_id, assessment_id, score, submitted_at, students!inner(cohort_id)")
        .eq("students.cohort_id", cohortId)
        .order("student_id")
        .order("assessment_id")
        .range(a, b),
    ),
    readAll((a, b) =>
      sb
        .from("activity")
        .select("student_id, day, minutes, students!inner(cohort_id)")
        .eq("students.cohort_id", cohortId)
        .order("student_id")
        .order("day")
        .range(a, b),
    ),
  ]);

  return {
    cohort,
    students: students.map((s) => ({
      id: s.id, cohortId: s.cohort_id, fullName: s.full_name, email: s.email, joinedOn: s.joined_on,
    })),
    modules: modules.map((m) => ({ id: m.id, cohortId: m.cohort_id, position: m.position, title: m.title, dueOn: m.due_on })),
    // numeric columns arrive as strings from PostgREST
    assessments: assessments.map((a) => ({ id: a.id, moduleId: a.module_id, title: a.title, maxScore: Number(a.max_score) })),
    progress: progress.map((p) => ({
      studentId: p.student_id, moduleId: p.module_id, status: p.status, completedAt: p.completed_at,
    })),
    scores: scores.map((s) => ({
      studentId: s.student_id, assessmentId: s.assessment_id, score: Number(s.score), submittedAt: s.submitted_at,
    })),
    activity: activity.map((x) => ({ studentId: x.student_id, day: x.day, minutes: x.minutes })),
  };
});
