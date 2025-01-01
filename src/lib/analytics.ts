// Pure functions that turn a CohortSnapshot into the numbers on the dashboard.
// Nothing here touches the network, so it is all unit-tested.

import { addDays, daysBetween, mondayOf, weekdayMon0 } from "./dates";
import type { CohortSnapshot, ISODate, Module, Student } from "./types";

export type RiskLevel = "on_track" | "watch" | "at_risk";

export interface StudentRow {
  student: Student;
  completed: number;
  /** Modules whose due date has passed and the student has not completed. */
  overdue: number;
  /** Mean percentage across graded assessments, or null if nothing graded yet. */
  avgScore: number | null;
  minutesLast14: number;
  lastActive: ISODate | null;
  daysInactive: number | null;
  risk: RiskLevel;
  reasons: string[];
}

export interface ModuleRow {
  module: Module;
  completed: number;
  inProgress: number;
  notStarted: number;
  completionRate: number;
  avgScore: number | null;
  isPastDue: boolean;
}

export interface CohortSummary {
  students: number;
  activeLast7: number;
  completionRate: number;
  /** Change in completed-module count over the last 7 days. */
  completionsLast7: number;
  avgScore: number | null;
  avgScorePrev: number | null;
  minutesPerActiveStudentLast7: number;
  atRisk: number;
  watch: number;
}

export interface HeatCell {
  day: ISODate;
  minutes: number;
  /** 0 to 4, for colouring. */
  level: number;
}

export interface Bucket {
  label: string;
  from: number;
  to: number;
  count: number;
}

const round1 = (n: number) => Math.round(n * 10) / 10;

function mean(xs: number[]): number | null {
  return xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null;
}

/** Index assessments by id with their max score, and scores by student. */
function scoreIndex(snap: CohortSnapshot) {
  const maxById = new Map(snap.assessments.map((a) => [a.id, a.maxScore]));
  const moduleByAssessment = new Map(snap.assessments.map((a) => [a.id, a.moduleId]));
  const pctByStudent = new Map<string, { pct: number; at: string; moduleId: string }[]>();
  for (const s of snap.scores) {
    const max = maxById.get(s.assessmentId);
    if (!max) continue;
    const list = pctByStudent.get(s.studentId) ?? [];
    list.push({ pct: (s.score / max) * 100, at: s.submittedAt, moduleId: moduleByAssessment.get(s.assessmentId)! });
    pctByStudent.set(s.studentId, list);
  }
  return pctByStudent;
}

export function classifyRisk(input: {
  overdue: number;
  avgScore: number | null;
  daysInactive: number | null;
  minutesLast14: number;
}): { risk: RiskLevel; reasons: string[] } {
  const reasons: string[] = [];
  let points = 0;
  if (input.daysInactive === null || input.daysInactive >= 10) {
    points += 2;
    reasons.push(input.daysInactive === null ? "No study activity yet" : `Inactive ${input.daysInactive} days`);
  } else if (input.daysInactive >= 5) {
    points += 1;
    reasons.push(`Inactive ${input.daysInactive} days`);
  }
  if (input.overdue >= 3) {
    points += 2;
    reasons.push(`${input.overdue} modules overdue`);
  } else if (input.overdue >= 1) {
    points += 1;
    reasons.push(input.overdue === 1 ? "1 module overdue" : `${input.overdue} modules overdue`);
  }
  if (input.avgScore !== null && input.avgScore < 55) {
    points += 2;
    reasons.push(`Averaging ${Math.round(input.avgScore)}%`);
  } else if (input.avgScore !== null && input.avgScore < 68) {
    points += 1;
    reasons.push(`Averaging ${Math.round(input.avgScore)}%`);
  }
  if (input.minutesLast14 < 60 && (input.daysInactive ?? 99) < 10) {
    points += 1;
    reasons.push(`${input.minutesLast14} min in 14 days`);
  }
  const risk: RiskLevel = points >= 3 ? "at_risk" : points >= 1 ? "watch" : "on_track";
  return { risk, reasons };
}

export function studentRows(snap: CohortSnapshot, asOf: ISODate): StudentRow[] {
  const pct = scoreIndex(snap);
  const pastDue = new Set(snap.modules.filter((m) => daysBetween(m.dueOn, asOf) > 0).map((m) => m.id));
  const from14 = addDays(asOf, -13);

  return snap.students.map((student) => {
    const prog = snap.progress.filter((p) => p.studentId === student.id);
    const completed = prog.filter((p) => p.status === "completed").length;
    const doneIds = new Set(prog.filter((p) => p.status === "completed").map((p) => p.moduleId));
    const overdue = [...pastDue].filter((id) => !doneIds.has(id)).length;

    const act = snap.activity.filter((a) => a.studentId === student.id && a.day <= asOf);
    const minutesLast14 = act.filter((a) => a.day >= from14).reduce((n, a) => n + a.minutes, 0);
    const lastActive = act.length ? act.reduce((m, a) => (a.day > m ? a.day : m), act[0].day) : null;
    const daysInactive = lastActive ? daysBetween(lastActive, asOf) : null;

    const avg = mean((pct.get(student.id) ?? []).map((x) => x.pct));
    const avgScore = avg === null ? null : round1(avg);
    const { risk, reasons } = classifyRisk({ overdue, avgScore, daysInactive, minutesLast14 });

    return { student, completed, overdue, avgScore, minutesLast14, lastActive, daysInactive, risk, reasons };
  });
}

export function moduleRows(snap: CohortSnapshot, asOf: ISODate): ModuleRow[] {
  const pct = scoreIndex(snap);
  const allScores = [...pct.values()].flat();
  return [...snap.modules]
    .sort((a, b) => a.position - b.position)
    .map((module) => {
      const prog = snap.progress.filter((p) => p.moduleId === module.id);
      const completed = prog.filter((p) => p.status === "completed").length;
      const inProgress = prog.filter((p) => p.status === "in_progress").length;
      const total = snap.students.length;
      const avg = mean(allScores.filter((s) => s.moduleId === module.id).map((s) => s.pct));
      return {
        module,
        completed,
        inProgress,
        notStarted: total - completed - inProgress,
        completionRate: total ? completed / total : 0,
        avgScore: avg === null ? null : round1(avg),
        isPastDue: daysBetween(module.dueOn, asOf) > 0,
      };
    });
}

export function summarize(snap: CohortSnapshot, asOf: ISODate, rows = studentRows(snap, asOf)): CohortSummary {
  const from7 = addDays(asOf, -6);
  const prevFrom = addDays(asOf, -13);
  const recent = snap.activity.filter((a) => a.day >= from7 && a.day <= asOf);
  const activeIds = new Set(recent.map((a) => a.studentId));
  const minutes = recent.reduce((n, a) => n + a.minutes, 0);

  const slots = snap.students.length * snap.modules.length;
  const done = snap.progress.filter((p) => p.status === "completed");
  const completionsLast7 = done.filter((p) => p.completedAt && p.completedAt.slice(0, 10) >= from7).length;

  const maxById = new Map(snap.assessments.map((a) => [a.id, a.maxScore]));
  const pctOf = (s: { assessmentId: string; score: number }) => (s.score / (maxById.get(s.assessmentId) ?? 1)) * 100;
  const avgAll = mean(snap.scores.map(pctOf));
  const avgPrev = mean(snap.scores.filter((s) => s.submittedAt.slice(0, 10) < prevFrom).map(pctOf));

  return {
    students: snap.students.length,
    activeLast7: activeIds.size,
    completionRate: slots ? done.length / slots : 0,
    completionsLast7,
    avgScore: avgAll === null ? null : round1(avgAll),
    avgScorePrev: avgPrev === null ? null : round1(avgPrev),
    minutesPerActiveStudentLast7: activeIds.size ? Math.round(minutes / activeIds.size) : 0,
    atRisk: rows.filter((r) => r.risk === "at_risk").length,
    watch: rows.filter((r) => r.risk === "watch").length,
  };
}

/**
 * Total study minutes per day for the last `weeks` whole weeks (Monday-first),
 * as columns of 7. Days after asOf are left out of the last column.
 */
export function activityHeatmap(
  snap: CohortSnapshot,
  asOf: ISODate,
  weeks = 12,
  studentId?: string,
): HeatCell[][] {
  const perDay = new Map<ISODate, number>();
  for (const a of snap.activity) {
    if (studentId && a.studentId !== studentId) continue;
    perDay.set(a.day, (perDay.get(a.day) ?? 0) + a.minutes);
  }
  const start = addDays(mondayOf(asOf), -(weeks - 1) * 7);
  const cols: HeatCell[][] = [];
  const values: number[] = [];
  for (let w = 0; w < weeks; w++) {
    const col: HeatCell[] = [];
    for (let d = 0; d < 7; d++) {
      const day = addDays(start, w * 7 + d);
      if (day > asOf) break;
      const minutes = perDay.get(day) ?? 0;
      values.push(minutes);
      col.push({ day, minutes, level: 0 });
    }
    cols.push(col);
  }
  const peak = Math.max(0, ...values);
  for (const col of cols) {
    for (const c of col) {
      c.level = c.minutes === 0 || peak === 0 ? 0 : Math.min(4, Math.ceil((c.minutes / peak) * 4));
    }
  }
  return cols;
}

/** Weekly totals, oldest first, for a sparkline. */
export function weeklyMinutes(snap: CohortSnapshot, asOf: ISODate, weeks = 8, studentId?: string) {
  return activityHeatmap(snap, asOf, weeks, studentId).map((col) => ({
    weekOf: col[0]?.day ?? asOf,
    minutes: col.reduce((n, c) => n + c.minutes, 0),
  }));
}

export function scoreDistribution(rows: StudentRow[]): Bucket[] {
  const edges = [0, 50, 60, 70, 80, 90, 101];
  const labels = ["<50", "50s", "60s", "70s", "80s", "90+"];
  return labels.map((label, i) => ({
    label,
    from: edges[i],
    to: edges[i + 1],
    count: rows.filter((r) => r.avgScore !== null && r.avgScore >= edges[i] && r.avgScore < edges[i + 1]).length,
  }));
}

/** Share of activity minutes that fall on each weekday, Monday first. */
export function weekdayShare(snap: CohortSnapshot): number[] {
  const totals = [0, 0, 0, 0, 0, 0, 0];
  for (const a of snap.activity) totals[weekdayMon0(a.day)] += a.minutes;
  const sum = totals.reduce((a, b) => a + b, 0);
  return totals.map((t) => (sum ? t / sum : 0));
}

export function nextDeadline(snap: CohortSnapshot, asOf: ISODate): Module | null {
  return [...snap.modules].filter((m) => m.dueOn >= asOf).sort((a, b) => (a.dueOn < b.dueOn ? -1 : 1))[0] ?? null;
}

const RISK_ORDER: Record<RiskLevel, number> = { at_risk: 0, watch: 1, on_track: 2 };

export type SortKey = "name" | "risk" | "completed" | "score" | "minutes" | "lastActive";

export function sortRows(rows: StudentRow[], key: SortKey, dir: "asc" | "desc"): StudentRow[] {
  const sign = dir === "asc" ? 1 : -1;
  const nullLast = (a: number | null, b: number | null) =>
    a === null && b === null ? 0 : a === null ? 1 : b === null ? -1 : sign * (a - b);
  const cmp: Record<SortKey, (a: StudentRow, b: StudentRow) => number> = {
    name: (a, b) => sign * a.student.fullName.localeCompare(b.student.fullName),
    risk: (a, b) => sign * (RISK_ORDER[a.risk] - RISK_ORDER[b.risk]) || b.overdue - a.overdue,
    completed: (a, b) => sign * (a.completed - b.completed),
    score: (a, b) => nullLast(a.avgScore, b.avgScore),
    minutes: (a, b) => sign * (a.minutesLast14 - b.minutesLast14),
    lastActive: (a, b) => nullLast(a.daysInactive === null ? null : -a.daysInactive, b.daysInactive === null ? null : -b.daysInactive),
  };
  return [...rows].sort((a, b) => cmp[key](a, b) || a.student.fullName.localeCompare(b.student.fullName));
}
