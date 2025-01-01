// Deterministic demo data. Used when Supabase is not configured, and by
// `npm run seed` to fill a real Supabase project with the same cohorts.

import { addDays, daysBetween, weekdayMon0 } from "./dates";
import type {
  Activity, Assessment, Cohort, CohortSnapshot, ISODate, Module, ModuleProgress, Score, Student,
} from "./types";

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

type Rng = () => number;

function uuid(rng: Rng): string {
  const hex = Array.from({ length: 32 }, () => Math.floor(rng() * 16).toString(16));
  hex[12] = "4";
  hex[16] = ((parseInt(hex[16], 16) & 0x3) | 0x8).toString(16);
  const s = hex.join("");
  return `${s.slice(0, 8)}-${s.slice(8, 12)}-${s.slice(12, 16)}-${s.slice(16, 20)}-${s.slice(20)}`;
}

function clamp(n: number, lo: number, hi: number) {
  return Math.min(hi, Math.max(lo, n));
}

/** Roughly normal, mean 0, sd 1. */
function gauss(rng: Rng) {
  return (rng() + rng() + rng() + rng() + rng() + rng() - 3) / Math.SQRT1_2 / 1.0;
}

const FIRST = [
  "Aarav", "Maya", "Jonah", "Priya", "Leo", "Amara", "Kenji", "Sofia", "Tomás", "Hana",
  "Isaac", "Zara", "Mateo", "Ines", "Oliver", "Noor", "Elias", "Chloe", "Ravi", "Freya",
  "Samuel", "Lucia", "Dev", "Aisha", "Felix", "Mei", "Omar", "Clara", "Arjun", "Nadia",
  "Hugo", "Leila", "Ethan", "Yara", "Kai", "Esme", "Rohan", "Ada", "Luca", "Tara",
];
const LAST = [
  "Mehta", "Okafor", "Lindqvist", "Reyes", "Tanaka", "Haddad", "Novak", "Fischer", "Iyer", "Costa",
  "Bennett", "Kowalski", "Nakamura", "Dubois", "Sharma", "Moreau", "Adeyemi", "Larsen", "Kapoor", "Silva",
];

interface CohortSpec {
  seed: number;
  name: string;
  term: string;
  size: number;
  weeksIn: number;
  modules: string[];
}

const SPECS: CohortSpec[] = [
  {
    seed: 11,
    name: "Data Foundations",
    term: "Autumn 2026",
    size: 38,
    weeksIn: 11,
    modules: [
      "Spreadsheets to SQL", "Joins & keys", "Aggregation", "Cleaning messy data",
      "Python for analysis", "Visualising distributions", "Statistics refresher",
      "A/B testing", "Dashboards", "Capstone project",
    ],
  },
  {
    seed: 29,
    name: "Product Design Studio",
    term: "Autumn 2026",
    size: 24,
    weeksIn: 7,
    modules: [
      "Research interviews", "Synthesis", "Information architecture", "Wireframes",
      "Visual systems", "Prototyping", "Usability testing", "Portfolio case study",
    ],
  },
];

function buildCohort(spec: CohortSpec, asOf: ISODate): CohortSnapshot {
  const rng = mulberry32(spec.seed);
  const startsOn = addDays(asOf, -spec.weeksIn * 7);
  const span = Math.ceil((spec.modules.length * 10 + 7) / 7) * 7;
  const cohort: Cohort = {
    id: uuid(rng),
    name: spec.name,
    term: spec.term,
    startsOn,
    endsOn: addDays(startsOn, span),
  };

  const modules: Module[] = spec.modules.map((title, i) => ({
    id: uuid(rng),
    cohortId: cohort.id,
    position: i + 1,
    title,
    dueOn: addDays(startsOn, (i + 1) * 10),
  }));

  const assessments: Assessment[] = modules.flatMap((m) => {
    const count = m.position % 3 === 0 ? 2 : 1;
    return Array.from({ length: count }, (_, k) => ({
      id: uuid(rng),
      moduleId: m.id,
      title: count === 1 ? `${m.title} check` : k === 0 ? `${m.title} quiz` : `${m.title} lab`,
      maxScore: k === 0 ? 20 : 50,
    }));
  });

  const students: Student[] = [];
  const progress: ModuleProgress[] = [];
  const scores: Score[] = [];
  const activity: Activity[] = [];
  const usedNames = new Set<string>();
  const elapsed = daysBetween(startsOn, asOf);

  for (let s = 0; s < spec.size; s++) {
    let fullName = "";
    do {
      fullName = `${FIRST[Math.floor(rng() * FIRST.length)]} ${LAST[Math.floor(rng() * LAST.length)]}`;
    } while (usedNames.has(fullName));
    usedNames.add(fullName);

    const student: Student = {
      id: uuid(rng),
      cohortId: cohort.id,
      fullName,
      email: `${fullName.toLowerCase().normalize("NFD").replace(/[^\w ]/g, "").replace(" ", ".")}@example.edu`,
      joinedOn: addDays(startsOn, -Math.floor(rng() * 5)),
    };
    students.push(student);

    // Two hidden traits drive everything else, plus a few learners who drift away.
    const engagement = clamp(0.62 + 0.22 * gauss(rng), 0.12, 0.97);
    const skill = clamp(0.79 + 0.09 * gauss(rng), 0.4, 0.99);
    const dropsOutAt = rng() < 0.12 ? Math.floor(elapsed * (0.45 + rng() * 0.45)) : Infinity;

    // Daily study minutes.
    let studied = 0;
    for (let d = 0; d <= elapsed; d++) {
      const day = addDays(startsOn, d);
      const weekend = weekdayMon0(day) >= 5;
      const p = d >= dropsOutAt ? 0.03 : engagement * (weekend ? 0.55 : 0.92);
      if (rng() < p) {
        const minutes = Math.round(clamp(25 + 55 * engagement + 22 * gauss(rng), 8, 180));
        activity.push({ studentId: student.id, day, minutes });
        studied += minutes;
      }
    }

    // Module completion follows the time actually put in.
    const effort = studied / Math.max(1, elapsed * 45);
    for (const m of modules) {
      const dueIn = daysBetween(asOf, m.dueOn);
      const reachable = dueIn <= 0 || dueIn < 10;
      const capacity = clamp(effort * 1.3 + 0.1 * gauss(rng), 0, 1.2);
      const finishedShare = (m.position / modules.length) * (spec.modules.length * 10) / Math.max(elapsed, 1);
      let status: ModuleProgress["status"] = "not_started";
      let completedAt: string | null = null;
      if (reachable && capacity >= Math.min(finishedShare, 1) * 0.92) {
        status = "completed";
        const lag = Math.round(clamp(gauss(rng) * 3 + (1 - engagement) * 6, -6, 14));
        let doneDay = addDays(m.dueOn, lag);
        if (daysBetween(doneDay, asOf) < 0) doneDay = asOf;
        if (dropsOutAt !== Infinity && daysBetween(startsOn, doneDay) > dropsOutAt) {
          status = "in_progress";
        } else {
          completedAt = `${doneDay}T${String(9 + Math.floor(rng() * 12)).padStart(2, "0")}:15:00Z`;
        }
      } else if (reachable && rng() < engagement) {
        status = "in_progress";
      }
      progress.push({ studentId: student.id, moduleId: m.id, status, completedAt });

      if (status === "completed" && completedAt) {
        for (const a of assessments.filter((x) => x.moduleId === m.id)) {
          const pct = clamp(skill + 0.1 * gauss(rng) - (m.position > 6 ? 0.04 : 0), 0.18, 1);
          scores.push({
            studentId: student.id,
            assessmentId: a.id,
            score: Math.round(pct * a.maxScore * 2) / 2,
            submittedAt: completedAt,
          });
        }
      }
    }
  }

  return { cohort, students, modules, assessments, progress, scores, activity };
}

export function demoCohorts(asOf: ISODate): CohortSnapshot[] {
  return SPECS.map((spec) => buildCohort(spec, asOf));
}
