// Fills a Supabase project with the demo cohorts and attaches one instructor to them.
//
//   NEXT_PUBLIC_SUPABASE_URL=... SUPABASE_SERVICE_ROLE_KEY=... \
//   SEED_INSTRUCTOR_EMAIL=you@school.edu npm run seed
//
// Safe to re-run: every row is upserted on its natural key, and the demo ids are deterministic.

import { createClient } from "@supabase/supabase-js";
import { todayUTC } from "../src/lib/dates";
import { demoCohorts } from "../src/lib/demo";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
const instructor = process.env.SEED_INSTRUCTOR_EMAIL;
if (!url || !key) {
  console.error("Set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY.");
  process.exit(1);
}

const sb = createClient(url, key, { auth: { persistSession: false } });

async function upsert(table: string, rows: object[], onConflict: string) {
  for (let i = 0; i < rows.length; i += 500) {
    const { error } = await sb.from(table).upsert(rows.slice(i, i + 500), { onConflict });
    if (error) throw new Error(`${table}: ${error.message}`);
  }
  console.log(`  ${table.padEnd(18)} ${rows.length}`);
}

async function instructorId(email: string): Promise<string> {
  for (let page = 1; ; page++) {
    const { data, error } = await sb.auth.admin.listUsers({ page, perPage: 200 });
    if (error) throw error;
    const hit = data.users.find((u) => u.email?.toLowerCase() === email.toLowerCase());
    if (hit) return hit.id;
    if (data.users.length < 200) break;
  }
  const { data, error } = await sb.auth.admin.createUser({ email, email_confirm: true });
  if (error) throw error;
  console.log(`  created instructor ${email}`);
  return data.user.id;
}

async function main() {
  const cohorts = demoCohorts(todayUTC());
  for (const snap of cohorts) {
    console.log(snap.cohort.name);
    const c = snap.cohort;
    await upsert("cohorts", [{ id: c.id, name: c.name, term: c.term, starts_on: c.startsOn, ends_on: c.endsOn }], "id");
    await upsert(
      "students",
      snap.students.map((s) => ({ id: s.id, cohort_id: s.cohortId, full_name: s.fullName, email: s.email, joined_on: s.joinedOn })),
      "id",
    );
    await upsert(
      "modules",
      snap.modules.map((m) => ({ id: m.id, cohort_id: m.cohortId, position: m.position, title: m.title, due_on: m.dueOn })),
      "id",
    );
    await upsert(
      "assessments",
      snap.assessments.map((a) => ({ id: a.id, module_id: a.moduleId, title: a.title, max_score: a.maxScore })),
      "id",
    );
    await upsert(
      "module_progress",
      snap.progress.map((p) => ({ student_id: p.studentId, module_id: p.moduleId, status: p.status, completed_at: p.completedAt })),
      "student_id,module_id",
    );
    await upsert(
      "scores",
      snap.scores.map((s) => ({ student_id: s.studentId, assessment_id: s.assessmentId, score: s.score, submitted_at: s.submittedAt })),
      "student_id,assessment_id",
    );
    await upsert(
      "activity",
      snap.activity.map((a) => ({ student_id: a.studentId, day: a.day, minutes: a.minutes })),
      "student_id,day",
    );
  }

  if (instructor) {
    const userId = await instructorId(instructor);
    await upsert("cohort_instructors", cohorts.map((s) => ({ cohort_id: s.cohort.id, user_id: userId })), "cohort_id,user_id");
  } else {
    console.log("No SEED_INSTRUCTOR_EMAIL set, so nobody can see these cohorts yet.");
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
