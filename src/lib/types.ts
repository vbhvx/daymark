// Row shapes as the app sees them (camelCase); the Supabase loader maps snake_case into these.

export type ISODate = string; // YYYY-MM-DD

export interface Cohort {
  id: string;
  name: string;
  term: string;
  startsOn: ISODate;
  endsOn: ISODate;
}

export interface Student {
  id: string;
  cohortId: string;
  fullName: string;
  email: string;
  joinedOn: ISODate;
}

export interface Module {
  id: string;
  cohortId: string;
  position: number;
  title: string;
  dueOn: ISODate;
}

export interface Assessment {
  id: string;
  moduleId: string;
  title: string;
  maxScore: number;
}

type ProgressStatus = "not_started" | "in_progress" | "completed";

export interface ModuleProgress {
  studentId: string;
  moduleId: string;
  status: ProgressStatus;
  completedAt: string | null;
}

export interface Score {
  studentId: string;
  assessmentId: string;
  score: number;
  submittedAt: string;
}

export interface Activity {
  studentId: string;
  day: ISODate;
  minutes: number;
}

/** Everything the dashboard needs about one cohort, read in one go. */
export interface CohortSnapshot {
  cohort: Cohort;
  students: Student[];
  modules: Module[];
  assessments: Assessment[];
  progress: ModuleProgress[];
  scores: Score[];
  activity: Activity[];
}
