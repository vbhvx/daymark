export const dynamic = "force-dynamic";

import type { Metadata } from "next";
import { Header } from "@/components/header";
import { Card } from "@/components/ui";
import { getSession, listCohorts } from "@/lib/data";

export const metadata: Metadata = { title: "Help" };

const ARTICLES = [
  {
    q: "Why is a learner marked At risk?",
    a: "Each signal adds points: days since the last study session, modules past due, a low average score, and very little study time. Three or more points is At risk. The reasons shown next to each learner are the exact signals counted.",
  },
  {
    q: "I do not see a cohort I teach.",
    a: "Cohorts appear only if you are listed as an instructor on them. Ask whoever invited you to add you, then reload.",
  },
  {
    q: "My sign-in link says it expired.",
    a: "Links work once and expire after a short while. Open the sign-in page and ask for a new one, and open it in the same browser.",
  },
  {
    q: "Can I share a filtered learner table?",
    a: "Yes. Sort and status filter live in the address bar, so copy the URL. The person you send it to must teach the same cohort.",
  },
  {
    q: "What do the time zone and notification settings do?",
    a: "They are saved on your account in Settings. The time zone sets when digests are meant to arrive; notification choices pick which emails you want.",
  },
  {
    q: "How do I leave Daymark?",
    a: "Use the delete request on the Settings page. Deletion is confirmed by email, not instantly, because the data belongs to your school.",
  },
];

export default async function HelpPage() {
  const session = await getSession();
  const cohorts = await listCohorts();
  return (
    <>
      <Header session={session} cohorts={cohorts} />
      <main className="mx-auto max-w-[1240px] px-5 pb-16 pt-6 sm:px-8">
        <h1 className="text-2xl font-semibold tracking-[-0.03em]">Help</h1>
        <p className="mt-1 text-sm text-muted">Answers to the common questions, and a way to reach us.</p>
        <div className="mt-6 grid gap-4 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
          <Card title="Common questions">
            <div className="divide-y divide-line">
              {ARTICLES.map((a) => (
                <details key={a.q} className="group py-3">
                  <summary className="cursor-pointer list-none text-sm font-medium marker:hidden">{a.q}</summary>
                  <p className="mt-2 text-sm text-muted">{a.a}</p>
                </details>
              ))}
            </div>
          </Card>
          <Card title="Still stuck?">
            <p className="text-sm text-muted">
              Email{" "}
              <a className="text-ink underline underline-offset-4" href={`mailto:support@daymark.example?subject=${encodeURIComponent("Daymark support")}`}>
                support@daymark.example
              </a>{" "}
              with the cohort name and what you expected to see. Nothing is stored in the app; the message goes to your own mail client.
            </p>
          </Card>
        </div>
      </main>
    </>
  );
}
