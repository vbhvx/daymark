import type { Metadata } from "next";
import { Cta, PageIntro } from "@/components/public";

export const metadata: Metadata = { title: "Access" };

const STEPS = [
  { t: "1. Ask", d: "Email us from your school address, or ask whoever runs your programme." },
  { t: "2. Get added", d: "An admin creates your sign-in and lists you as an instructor on your cohorts." },
  { t: "3. Log in", d: "Enter your email on the log-in page. We send a one-time link. No password to set." },
];

export default function Access() {
  return (
    <>
      <PageIntro eyebrow="Access" title="Invite-only, set up by your school.">
        Daymark has no public sign-up and no self-serve plans. Access comes with your cohorts, so there are no prices to compare here.
      </PageIntro>
      <ol className="mt-12 grid gap-3 sm:grid-cols-3">
        {STEPS.map((s) => (
          <li key={s.t} className="rounded-card border border-line bg-card p-5">
            <h2 className="text-[15px] font-semibold tracking-tight">{s.t}</h2>
            <p className="mt-2 text-sm text-muted">{s.d}</p>
          </li>
        ))}
      </ol>
      <Cta title="Need access?" />
    </>
  );
}
