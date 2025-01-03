export const dynamic = "force-dynamic";

import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { safeNext } from "@/lib/next-path";
import { supabaseEnv, supabaseServer } from "@/lib/supabase/server";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Sign in" };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ error?: string; next?: string }> }) {
  if (!supabaseEnv()) redirect("/cohorts");
  const { error, next } = await searchParams;
  const dest = safeNext(next);
  // Already signed in: skip the form.
  const { data } = await (await supabaseServer()).auth.getUser();
  if (data.user) redirect(dest);
  return (
    <main className="grid min-h-dvh place-items-center px-6">
      <div className="rise w-full max-w-sm">
        <Link href="/" className="text-[15px] font-semibold tracking-tight">Daymark</Link>
        <h1 className="mt-8 text-3xl font-semibold tracking-[-0.03em]">Sign in to your cohorts</h1>
        <p className="mt-2 text-sm text-muted">We will email you a one-time link. Only instructors added to a cohort can sign in.</p>
        {error === "link" && (
          <p className="mt-4 rounded-xl bg-bad/10 px-3 py-2 text-sm text-bad">That link has expired or was already used. Ask for a new one.</p>
        )}
        <LoginForm next={dest} />
        <p className="mt-8 text-sm text-muted">
          No account? Daymark is invite-only.{" "}
          <Link href="/contact" className="text-ink underline underline-offset-4">Request access</Link>
        </p>
      </div>
    </main>
  );
}
