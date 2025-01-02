import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Bars, Heatmap, ModuleFunnel, scoreBars } from "@/components/charts";
import { Header } from "@/components/header";
import { StudentTable } from "@/components/student-table";
import { Card, Initials, Stat, pct, plural } from "@/components/ui";
import {
  activityHeatmap, moduleRows, nextDeadline, scoreDistribution, sortRows, studentRows, summarize, weekdayShare,
  type RiskLevel, type SortKey,
} from "@/lib/analytics";
import { daysBetween, fmtLong } from "@/lib/dates";
import { getSession, getSnapshot, listCohorts } from "@/lib/data";

type Props = {
  params: Promise<{ cohortId: string }>;
  searchParams: Promise<{ sort?: string; dir?: string; risk?: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { cohortId } = await params;
  const snap = await getSnapshot(cohortId);
  return { title: snap?.cohort.name ?? "Cohort" };
}

const SORTS: SortKey[] = ["name", "risk", "completed", "score", "minutes", "lastActive"];
const RISKS: RiskLevel[] = ["at_risk", "watch", "on_track"];

export default async function CohortPage({ params, searchParams }: Props) {
  const [{ cohortId }, sp, session] = await Promise.all([params, searchParams, getSession()]);
  const [cohorts, snap] = await Promise.all([listCohorts(), getSnapshot(cohortId)]);
  if (!snap) notFound();

  const { asOf } = session;
  const rows = studentRows(snap, asOf);
  const summary = summarize(snap, asOf, rows);
  const modules = moduleRows(snap, asOf);
  const deadline = nextDeadline(snap, asOf);
  const deadlineRow = deadline && modules.find((m) => m.module.id === deadline.id);
  const weekday = weekdayShare(snap);

  const sort = SORTS.includes(sp.sort as SortKey) ? (sp.sort as SortKey) : "risk";
  const dir = sp.dir === "desc" ? "desc" : "asc";
  const riskFilter = RISKS.includes(sp.risk as RiskLevel) ? (sp.risk as RiskLevel) : null;
  const tableRows = sortRows(riskFilter ? rows.filter((r) => r.risk === riskFilter) : rows, sort, dir);
  const flagged = sortRows(rows.filter((r) => r.risk === "at_risk"), "risk", "asc").slice(0, 5);

  const scoreDelta = summary.avgScore !== null && summary.avgScorePrev !== null ? summary.avgScore - summary.avgScorePrev : null;
  const week = Math.min(
    Math.ceil((daysBetween(snap.cohort.startsOn, asOf) + 1) / 7),
    Math.ceil(daysBetween(snap.cohort.startsOn, snap.cohort.endsOn) / 7),
  );
  const totalWeeks = Math.ceil(daysBetween(snap.cohort.startsOn, snap.cohort.endsOn) / 7);

  return (
    <>
      <Header session={session} cohorts={cohorts} current={snap.cohort} />
      <main className="mx-auto max-w-[1240px] px-5 pb-20 sm:px-8">
        <div className="rise mb-8 mt-10 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-[13px] text-muted">
              {snap.cohort.term} · week {week} of {totalWeeks}
            </p>
            <h1 className="mt-1 text-[clamp(28px,4vw,44px)] font-semibold leading-[1.05] tracking-[-0.03em]">
              {snap.cohort.name}
            </h1>
          </div>
          <p className="max-w-sm text-sm text-muted">
            {summary.atRisk === 0
              ? "Nobody is at risk right now."
              : `${plural(summary.atRisk, "learner")} need${summary.atRisk === 1 ? "s" : ""} a nudge today, and ${summary.watch} more are worth watching.`}
          </p>
        </div>

        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <Stat
            label="Active this week"
            value={String(summary.activeLast7)}
            unit={`/ ${summary.students}`}
            note={`${summary.minutesPerActiveStudentLast7} min each on average`}
            delay={0}
          />
          <Stat
            label="Modules completed"
            value={pct(summary.completionRate)}
            unit="%"
            note={`+${summary.completionsLast7} completions in the last 7 days`}
            tone={summary.completionsLast7 > 0 ? "good" : "neutral"}
            delay={40}
          />
          <Stat
            label="Average score"
            value={summary.avgScore === null ? "–" : String(Math.round(summary.avgScore))}
            unit={summary.avgScore === null ? undefined : "%"}
            note={
              scoreDelta === null
                ? "No graded work yet"
                : `${scoreDelta >= 0 ? "▲" : "▼"} ${Math.abs(scoreDelta).toFixed(1)} pts vs two weeks ago`
            }
            tone={scoreDelta === null ? "neutral" : scoreDelta >= 0 ? "good" : "bad"}
            delay={80}
          />
          <Stat
            label="At risk"
            value={String(summary.atRisk)}
            unit={`/ ${summary.students}`}
            note={
              <Link href="?risk=at_risk#learners" scroll={false} className="underline-offset-2 hover:underline">
                See who →
              </Link>
            }
            tone={summary.atRisk ? "bad" : "good"}
            delay={120}
          />

          <Card
            title="Study time"
            hint="Minutes logged by the whole cohort each day"
            className="col-span-2 lg:row-span-2"
            delay={160}
          >
            <Heatmap cols={activityHeatmap(snap, asOf, 14)} />
            <div className="mt-6 border-t border-line pt-5">
              <h3 className="mb-3 text-xs text-muted">When people study</h3>
              <div className="h-28">
                <Bars
                  data={["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((label, i) => ({
                    label,
                    value: Math.round(weekday[i] * 100),
                    tip: `${label}: ${Math.round(weekday[i] * 100)}% of all minutes`,
                  }))}
                  format={(n) => `${n}%`}
                />
              </div>
            </div>
          </Card>

          <Card title="Needs a nudge" hint="Most urgent first" className="col-span-2" delay={200}>
            {flagged.length === 0 ? (
              <p className="text-sm text-muted">Everyone is on track or only worth watching.</p>
            ) : (
              <ul className="-mx-2">
                {flagged.map((r) => (
                  <li key={r.student.id}>
                    <Link
                      href={`/cohorts/${cohortId}/students/${r.student.id}`}
                      className="flex items-center gap-3 rounded-xl px-2 py-2 transition-colors hover:bg-track"
                    >
                      <Initials name={r.student.fullName} />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[13px] font-medium">{r.student.fullName}</span>
                        <span className="block truncate text-xs text-muted">{r.reasons.join(" · ")}</span>
                      </span>
                      <span className="text-faint" aria-hidden>
                        →
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Card>

          <Card title="Score spread" hint="Learners by average score" className="col-span-2 sm:col-span-1" delay={240}>
            <div className="h-36">
              <Bars data={scoreBars(scoreDistribution(rows))} />
            </div>
          </Card>

          <Card title="Next deadline" delay={280} className="col-span-2 justify-between sm:col-span-1">
            {deadline && deadlineRow ? (
              <>
                <div>
                  <p className="text-[15px] font-medium leading-snug">{deadline.title}</p>
                  <p className="mt-1 text-xs text-muted">Due {fmtLong(deadline.dueOn)}</p>
                </div>
                <div>
                  <p className="num mt-6 text-[40px] font-medium leading-none">
                    {daysBetween(asOf, deadline.dueOn)}
                    <span className="ml-1 text-lg text-muted">days</span>
                  </p>
                  <p className="mt-3 text-xs text-muted">
                    {deadlineRow.completed} done · {deadlineRow.inProgress} started · {deadlineRow.notStarted} not started
                  </p>
                </div>
              </>
            ) : (
              <p className="text-sm text-muted">No deadlines left this term.</p>
            )}
          </Card>

          <Card
            title="Module progress"
            hint="Where each learner is in the course"
            className="col-span-2 lg:col-span-4"
            delay={320}
          >
            <ModuleFunnel rows={modules} total={summary.students} />
          </Card>
        </div>

        <section id="learners" className="mt-3 scroll-mt-6">
          <StudentTable
            rows={tableRows}
            all={rows}
            cohortId={cohortId}
            sort={sort}
            dir={dir}
            risk={riskFilter}
            moduleCount={snap.modules.length}
          />
        </section>

        <footer className="mt-10 flex flex-col gap-2 text-xs text-faint sm:flex-row sm:justify-between">
          <span>
            {fmtLong(snap.cohort.startsOn)} – {fmtLong(snap.cohort.endsOn)}
          </span>
          <span>Risk combines inactivity, overdue modules, low scores and low study time.</span>
        </footer>
      </main>
    </>
  );
}
