import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Heatmap, Sparkline } from "@/components/charts";
import { Header } from "@/components/header";
import { Card, Initials, RiskBadge, Stat } from "@/components/ui";
import { activityHeatmap, moduleRows, studentRows, weeklyMinutes } from "@/lib/analytics";
import { addDays, daysBetween, fmtLong, fmtShort } from "@/lib/dates";
import { getSession, getSnapshot, listCohorts } from "@/lib/data";

type Props = { params: Promise<{ cohortId: string; studentId: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { cohortId, studentId } = await params;
  const snap = await getSnapshot(cohortId);
  return { title: snap?.students.find((s) => s.id === studentId)?.fullName ?? "Learner" };
}

const STATUS = {
  completed: { label: "Completed", cls: "bg-accent text-white" },
  in_progress: { label: "In progress", cls: "bg-accent-soft/40 text-ink" },
  not_started: { label: "Not started", cls: "bg-track text-muted" },
} as const;

export default async function StudentPage({ params }: Props) {
  const [{ cohortId, studentId }, session] = await Promise.all([params, getSession()]);
  const [cohorts, snap] = await Promise.all([listCohorts(), getSnapshot(cohortId)]);
  const row = snap && studentRows(snap, session.asOf).find((r) => r.student.id === studentId);
  if (!snap || !row) notFound();

  const { asOf } = session;
  const { student } = row;
  const cohortModules = moduleRows(snap, asOf);
  const weeks = weeklyMinutes(snap, asOf, 10, studentId);
  const from14 = addDays(asOf, -13);
  const cohortAvgMinutes = snap.students.length
    ? Math.round(
        snap.activity.filter((a) => a.day >= from14 && a.day <= asOf).reduce((n, a) => n + a.minutes, 0) / snap.students.length,
      )
    : 0;

  const maxById = new Map(snap.assessments.map((a) => [a.id, a]));
  const myScores = snap.scores.filter((s) => s.studentId === studentId);
  const modules = [...snap.modules]
    .sort((a, b) => a.position - b.position)
    .map((m) => {
      const p = snap.progress.find((x) => x.studentId === studentId && x.moduleId === m.id);
      const status = p?.status ?? "not_started";
      const graded = myScores
        .filter((s) => maxById.get(s.assessmentId)?.moduleId === m.id)
        .map((s) => {
          const a = maxById.get(s.assessmentId)!;
          return { title: a.title, score: s.score, max: a.maxScore };
        });
      const cohortAvg = cohortModules.find((c) => c.module.id === m.id)?.avgScore ?? null;
      const late = status !== "completed" && daysBetween(m.dueOn, asOf) > 0;
      const lateBy = p?.completedAt ? daysBetween(m.dueOn, p.completedAt.slice(0, 10)) : null;
      return { m, status, completedAt: p?.completedAt ?? null, graded, cohortAvg, late, lateBy };
    });

  return (
    <>
      <Header session={session} cohorts={cohorts} current={snap.cohort} />
      <main className="mx-auto max-w-[1240px] px-5 pb-20 sm:px-8">
        <Link href={`/cohorts/${cohortId}#learners`} className="mt-8 inline-block text-[13px] text-muted hover:text-ink">
          ← {snap.cohort.name}
        </Link>

        <div className="rise mb-8 mt-4 flex flex-wrap items-center gap-4">
          <Initials name={student.fullName} />
          <div className="min-w-0 flex-1">
            <h1 className="text-[clamp(26px,3.5vw,38px)] font-semibold leading-tight tracking-[-0.03em]">{student.fullName}</h1>
            <p className="text-[13px] text-muted">
              {student.email} · joined {fmtLong(student.joinedOn)}
            </p>
          </div>
          <div className="text-right">
            <RiskBadge risk={row.risk} />
            {row.reasons.length > 0 && <p className="mt-1.5 text-xs text-muted">{row.reasons.join(" · ")}</p>}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <Stat
            label="Modules completed"
            value={String(row.completed)}
            unit={`/ ${snap.modules.length}`}
            note={row.overdue ? `${row.overdue} overdue` : "Nothing overdue"}
            tone={row.overdue ? "bad" : "good"}
          />
          <Stat
            label="Average score"
            value={row.avgScore === null ? "–" : String(Math.round(row.avgScore))}
            unit={row.avgScore === null ? undefined : "%"}
            note={`${myScores.length} graded ${myScores.length === 1 ? "piece" : "pieces"} of work`}
            delay={40}
          />
          <Stat
            label="Study time, last 14 days"
            value={(row.minutesLast14 / 60).toFixed(1)}
            unit="h"
            note={`Cohort average ${(cohortAvgMinutes / 60).toFixed(1)} h`}
            tone={row.minutesLast14 >= cohortAvgMinutes ? "good" : "neutral"}
            delay={80}
          />
          <Stat
            label="Last active"
            value={row.daysInactive === null ? "Never" : row.daysInactive === 0 ? "Today" : String(row.daysInactive)}
            unit={row.daysInactive ? (row.daysInactive === 1 ? "day ago" : "days ago") : undefined}
            note={row.lastActive ? fmtLong(row.lastActive) : "No study logged yet"}
            tone={row.daysInactive !== null && row.daysInactive >= 5 ? "bad" : "neutral"}
            delay={120}
          />

          <Card title="Study days" hint="Minutes per day, last 14 weeks" className="col-span-2" delay={160}>
            <Heatmap cols={activityHeatmap(snap, asOf, 14, studentId)} />
          </Card>

          <Card title="Weekly minutes" hint="Last 10 weeks" className="col-span-2" delay={200}>
            <div className="flex flex-1 items-center">
              <Sparkline values={weeks.map((w) => w.minutes)} labels={weeks.map((w) => `Week of ${fmtShort(w.weekOf)}`)} />
            </div>
            <div className="mt-4 flex justify-between text-xs text-muted">
              <span>{fmtShort(weeks[0].weekOf)}</span>
              <span>
                This week <span className="num text-ink">{weeks.at(-1)!.minutes} min</span>
              </span>
            </div>
          </Card>

          <Card title="Modules" hint="Status, scores and how they compare with the cohort" className="col-span-2 lg:col-span-4" delay={240}>
            <ol className="divide-y divide-line">
              {modules.map(({ m, status, completedAt, graded, cohortAvg, late, lateBy }) => (
                <li key={m.id} className="grid grid-cols-1 gap-2 py-3 text-[13px] sm:grid-cols-[2.5rem_1fr_8rem_1fr] sm:items-center">
                  <span className="num text-faint">{String(m.position).padStart(2, "0")}</span>
                  <span>
                    <span className="font-medium">{m.title}</span>
                    <span className="block text-xs text-muted">
                      Due {fmtLong(m.dueOn)}
                      {completedAt && ` · finished ${fmtShort(completedAt.slice(0, 10))}`}
                      {lateBy !== null && lateBy > 0 && <span className="text-bad"> · {lateBy} days late</span>}
                      {late && <span className="text-bad"> · overdue</span>}
                    </span>
                  </span>
                  <span>
                    <span className={`inline-block rounded-full px-2 py-0.5 text-xs ${STATUS[status].cls}`}>
                      {STATUS[status].label}
                    </span>
                  </span>
                  <span className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted sm:justify-end">
                    {graded.map((g) => (
                      <span key={g.title}>
                        {g.title.replace(m.title, "").trim() || "Score"}{" "}
                        <span className="num text-ink">
                          {g.score}/{g.max}
                        </span>
                      </span>
                    ))}
                    {graded.length > 0 && cohortAvg !== null && (
                      <span>
                        cohort <span className="num">{Math.round(cohortAvg)}%</span>
                      </span>
                    )}
                  </span>
                </li>
              ))}
            </ol>
          </Card>
        </div>
      </main>
    </>
  );
}
