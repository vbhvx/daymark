export const dynamic = "force-dynamic";

import type { Metadata } from "next";
import { signOut } from "@/app/auth/actions";
import { Header } from "@/components/header";
import { Card } from "@/components/ui";
import { getPrefs } from "@/lib/account";
import { getSession, listCohorts } from "@/lib/data";
import { SettingsForm } from "./settings-form";

export const metadata: Metadata = { title: "Settings" };

export default async function SettingsPage() {
  const session = await getSession();
  const [cohorts, prefs] = await Promise.all([listCohorts(), getPrefs()]);
  return (
    <>
      <Header session={session} cohorts={cohorts} />
      <main className="mx-auto max-w-[1240px] px-5 pb-16 pt-6 sm:px-8">
        <h1 className="text-2xl font-semibold tracking-[-0.03em]">Settings</h1>
        <p className="mt-1 text-sm text-muted">Your profile and how Daymark contacts you.</p>
        <div className="mt-6 grid gap-4 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
          <Card title="Profile and notifications" hint={session.mode === "demo" ? "Demo mode: saved in this browser only." : undefined}>
            <SettingsForm prefs={prefs} email={session.email} />
          </Card>
          <div className="space-y-4">
            <Card title="Sign in">
              <p className="text-sm text-muted">
                Daymark signs you in with an emailed link, so there is no password to change and no other device list to manage.
              </p>
              {session.mode === "live" ? (
                <form action={signOut} className="mt-4">
                  <button className="rounded-xl border border-line px-4 py-2 text-sm hover:bg-track">Sign out</button>
                </form>
              ) : (
                <p className="mt-4 text-xs text-muted">Sign-out appears here once Supabase is configured.</p>
              )}
            </Card>
            <Card title="Delete your account">
              <p className="text-sm text-muted">
                Accounts are created and removed by whoever invited you, because your cohorts belong to your school.
                To close yours, email{" "}
                <a className="text-ink underline underline-offset-4" href={`mailto:privacy@daymark.example?subject=${encodeURIComponent("Delete my Daymark account")}&body=${encodeURIComponent(`Please delete the Daymark account for ${session.email ?? "my address"}.`)}`}>
                  privacy@daymark.example
                </a>{" "}
                from the address on this account. We confirm by replying to that address, then remove your sign-in and
                preferences. Learner records stay with the cohort.
              </p>
            </Card>
          </div>
        </div>
      </main>
    </>
  );
}
