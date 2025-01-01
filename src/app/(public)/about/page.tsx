import type { Metadata } from "next";
import { Cta, PageIntro } from "@/components/public";

export const metadata: Metadata = { title: "About" };

const PRINCIPLES = [
  { t: "Say why", d: "Every flag shows the signals behind it. A risk score you cannot explain is not worth acting on." },
  { t: "Never colour alone", d: "Each status has an icon and a label, and the palette is checked for colour-blind readers." },
  { t: "Read-only by design", d: "The browser key cannot write anything. Daymark looks at your data; it does not change it." },
  { t: "Quiet by default", d: "No chart library, no tracking pixels, one page per cohort." },
];

export default function About() {
  return (
    <>
      <PageIntro eyebrow="About" title="A small tool for one question.">
        Which of my learners should I talk to today? Daymark exists to answer that, and to show its working.
      </PageIntro>
      <ul className="mt-12 grid gap-3 sm:grid-cols-2">
        {PRINCIPLES.map((p) => (
          <li key={p.t} className="rounded-card border border-line bg-card p-5">
            <h2 className="text-[15px] font-semibold tracking-tight">{p.t}</h2>
            <p className="mt-2 text-sm text-muted">{p.d}</p>
          </li>
        ))}
      </ul>
      <Cta />
    </>
  );
}
