export const dynamic = "force-dynamic";

import { redirect } from "next/navigation";
import { Header } from "@/components/header";
import { getSession, listCohorts } from "@/lib/data";

export default async function Home() {
  const session = await getSession();
  const cohorts = await listCohorts();
  if (cohorts.length) redirect(`/cohorts/${cohorts[0].id}`);

  return (
    <>
      <Header session={session} cohorts={[]} />
      <main className="mx-auto max-w-xl px-8 py-24 text-center">
        <h1 className="text-2xl font-semibold tracking-tight">No cohorts yet</h1>
        <p className="mt-3 text-sm text-muted">
          You are signed in, but no cohort lists you as an instructor. Ask an admin to add you to{" "}
          <code className="num">cohort_instructors</code>, or run <code className="num">npm run seed</code>.
        </p>
      </main>
    </>
  );
}
