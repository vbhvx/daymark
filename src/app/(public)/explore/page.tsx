import type { Metadata } from "next";
import { Cta, PageIntro } from "@/components/public";

export const metadata: Metadata = { title: "Explore" };

const VIEWS = [
  { t: "Cohort dashboard", d: "Active learners, module completion, average score and the at-risk count, with a 14-week heatmap and weekday rhythm." },
  { t: "Needs a nudge", d: "The five most urgent learners and the reasons they were flagged, in plain words." },
  { t: "Score spread", d: "How scores are distributed, and the next deadline coming up." },
  { t: "Completion funnel", d: "How many learners reached each module, so a stuck module stands out." },
  { t: "Learner table", d: "Sort by any column and filter by status. The view lives in the URL, so you can share it." },
  { t: "Learner page", d: "One learner's heatmap, weekly minutes and every module's status, lateness and scores beside the cohort average." },
];

export default function Explore() {
  return (
    <>
      <PageIntro eyebrow="Explore" title="Everything on one cohort page.">
        Each view reads the same snapshot, so numbers agree wherever you look.
      </PageIntro>
      <ul className="mt-12 grid gap-3 sm:grid-cols-2">
        {VIEWS.map((v) => (
          <li key={v.t} className="rounded-card border border-line bg-card p-5">
            <h2 className="text-[15px] font-semibold tracking-tight">{v.t}</h2>
            <p className="mt-2 text-sm text-muted">{v.d}</p>
          </li>
        ))}
      </ul>
      <Cta />
    </>
  );
}
