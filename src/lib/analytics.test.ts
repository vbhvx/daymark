import { describe, expect, it } from "vitest";
import {
  activityHeatmap, classifyRisk, moduleRows, scoreDistribution, sortRows, studentRows, summarize, weekdayShare,
} from "./analytics";
import { addDays } from "./dates";
import { demoCohorts } from "./demo";
import type { CohortSnapshot } from "./types";

const AS_OF = "2026-12-09"; // a Wednesday

function tiny(): CohortSnapshot {
  const cohort = { id: "c", name: "T", term: "X", startsOn: "2026-11-01", endsOn: "2027-01-31" };
  const students = [
    { id: "a", cohortId: "c", fullName: "Ada Lovelace", email: "a@x", joinedOn: "2026-11-01" },
    { id: "b", cohortId: "c", fullName: "Bo Diddley", email: "b@x", joinedOn: "2026-11-01" },
  ];
  const modules = [
    { id: "m1", cohortId: "c", position: 1, title: "One", dueOn: "2026-11-15" },
    { id: "m2", cohortId: "c", position: 2, title: "Two", dueOn: "2026-12-01" },
    { id: "m3", cohortId: "c", position: 3, title: "Three", dueOn: "2026-12-20" },
  ];
  const assessments = [
    { id: "q1", moduleId: "m1", title: "Q1", maxScore: 20 },
    { id: "q2", moduleId: "m2", title: "Q2", maxScore: 50 },
  ];
  const progress = [
    { studentId: "a", moduleId: "m1", status: "completed" as const, completedAt: "2026-11-14T10:00:00Z" },
    { studentId: "a", moduleId: "m2", status: "completed" as const, completedAt: "2026-12-05T10:00:00Z" },
    { studentId: "a", moduleId: "m3", status: "in_progress" as const, completedAt: null },
    { studentId: "b", moduleId: "m1", status: "in_progress" as const, completedAt: null },
    { studentId: "b", moduleId: "m2", status: "not_started" as const, completedAt: null },
    { studentId: "b", moduleId: "m3", status: "not_started" as const, completedAt: null },
  ];
  const scores = [
    { studentId: "a", assessmentId: "q1", score: 18, submittedAt: "2026-11-14T10:00:00Z" },
    { studentId: "a", assessmentId: "q2", score: 40, submittedAt: "2026-12-05T10:00:00Z" },
  ];
  const activity = [
    { studentId: "a", day: "2026-12-08", minutes: 60 },
    { studentId: "a", day: "2026-12-07", minutes: 30 },
    { studentId: "b", day: "2026-11-20", minutes: 45 },
  ];
  return { cohort, students, modules, assessments, progress, scores, activity };
}

describe("studentRows", () => {
  it("counts completion, overdue modules, scores and inactivity", () => {
    const [a, b] = studentRows(tiny(), AS_OF);
    expect(a.completed).toBe(2);
    expect(a.overdue).toBe(0);
    expect(a.avgScore).toBe(85); // (90% + 80%) / 2
    expect(a.minutesLast14).toBe(90);
    expect(a.daysInactive).toBe(1);
    expect(a.risk).toBe("on_track");

    expect(b.completed).toBe(0);
    expect(b.overdue).toBe(2);
    expect(b.avgScore).toBeNull();
    expect(b.daysInactive).toBe(19);
    expect(b.risk).toBe("at_risk");
    expect(b.reasons).toContain("Inactive 19 days");
  });

  it("ignores activity logged after the as-of date", () => {
    const snap = tiny();
    snap.activity.push({ studentId: "b", day: addDays(AS_OF, 3), minutes: 500 });
    const b = studentRows(snap, AS_OF)[1];
    expect(b.daysInactive).toBe(19);
  });
});

describe("classifyRisk", () => {
  it("is on track with recent work, nothing overdue and good scores", () => {
    expect(classifyRisk({ overdue: 0, avgScore: 82, daysInactive: 1, minutesLast14: 300 }).risk).toBe("on_track");
  });
  it("watches a single soft signal", () => {
    expect(classifyRisk({ overdue: 1, avgScore: 82, daysInactive: 1, minutesLast14: 300 }).risk).toBe("watch");
  });
  it("flags combined signals as at risk", () => {
    const r = classifyRisk({ overdue: 1, avgScore: 50, daysInactive: 2, minutesLast14: 300 });
    expect(r.risk).toBe("at_risk");
    expect(r.reasons).toEqual(["1 module overdue", "Averaging 50%"]);
  });
  it("treats never-active learners as a strong signal", () => {
    expect(classifyRisk({ overdue: 1, avgScore: null, daysInactive: null, minutesLast14: 0 }).risk).toBe("at_risk");
  });
});

describe("moduleRows", () => {
  it("builds a completion funnel in position order", () => {
    const rows = moduleRows(tiny(), AS_OF);
    expect(rows.map((r) => r.module.id)).toEqual(["m1", "m2", "m3"]);
    expect(rows[0]).toMatchObject({ completed: 1, inProgress: 1, notStarted: 0, completionRate: 0.5, avgScore: 90, isPastDue: true });
    expect(rows[2]).toMatchObject({ completed: 0, inProgress: 1, notStarted: 1, isPastDue: false, avgScore: null });
  });
});

describe("summarize", () => {
  it("rolls the cohort up into headline numbers", () => {
    const s = summarize(tiny(), AS_OF);
    expect(s.students).toBe(2);
    expect(s.activeLast7).toBe(1);
    expect(s.completionRate).toBeCloseTo(2 / 6);
    expect(s.completionsLast7).toBe(1);
    expect(s.avgScore).toBe(85);
    expect(s.avgScorePrev).toBe(90);
    expect(s.minutesPerActiveStudentLast7).toBe(90);
    expect(s.atRisk).toBe(1);
  });
});

describe("activityHeatmap", () => {
  it("returns Monday-first weeks that stop at the as-of date", () => {
    const cols = activityHeatmap(tiny(), AS_OF, 4);
    expect(cols).toHaveLength(4);
    expect(cols[0][0].day).toBe("2026-11-16"); // a Monday
    expect(cols[3].map((c) => c.day)).toEqual(["2026-12-07", "2026-12-08", "2026-12-09"]);
    const peak = cols.flat().find((c) => c.day === "2026-12-08")!;
    expect(peak).toMatchObject({ minutes: 60, level: 4 });
    expect(cols.flat().find((c) => c.day === "2026-12-07")!.level).toBe(2);
  });
  it("can be filtered to one student", () => {
    const cells = activityHeatmap(tiny(), AS_OF, 4, "b").flat();
    expect(cells.reduce((n, c) => n + c.minutes, 0)).toBe(45);
  });
});

describe("helpers", () => {
  it("buckets average scores", () => {
    const buckets = scoreDistribution(studentRows(tiny(), AS_OF));
    expect(buckets.find((b) => b.label === "80s")!.count).toBe(1);
    expect(buckets.reduce((n, b) => n + b.count, 0)).toBe(1);
  });
  it("weekday shares sum to one", () => {
    const share = weekdayShare(tiny());
    expect(share.reduce((a, b) => a + b, 0)).toBeCloseTo(1);
  });
  it("sorts by risk with the most overdue first", () => {
    const sorted = sortRows(studentRows(tiny(), AS_OF), "risk", "asc");
    expect(sorted[0].student.id).toBe("b");
  });
  it("puts students without scores last whichever way you sort", () => {
    const rows = studentRows(tiny(), AS_OF);
    expect(sortRows(rows, "score", "asc").at(-1)!.student.id).toBe("b");
    expect(sortRows(rows, "score", "desc").at(-1)!.student.id).toBe("b");
  });
});

describe("demo data", () => {
  it("is deterministic and internally consistent", () => {
    const [x] = demoCohorts(AS_OF);
    const [y] = demoCohorts(AS_OF);
    expect(x).toEqual(y);
    const studentIds = new Set(x.students.map((s) => s.id));
    expect(x.progress.every((p) => studentIds.has(p.studentId))).toBe(true);
    expect(x.progress.every((p) => (p.status === "completed") === (p.completedAt !== null))).toBe(true);
    expect(x.activity.every((a) => a.minutes >= 0 && a.minutes <= 1440 && a.day <= AS_OF)).toBe(true);
  });
  it("produces a realistic spread of learners", () => {
    for (const snap of demoCohorts(AS_OF)) {
      const rows = studentRows(snap, AS_OF);
      const s = summarize(snap, AS_OF, rows);
      expect(s.atRisk).toBeGreaterThan(0);
      expect(s.atRisk).toBeLessThan(snap.students.length / 2);
      expect(s.completionRate).toBeGreaterThan(0.2);
      expect(s.avgScore).toBeGreaterThan(55);
    }
  });
});
