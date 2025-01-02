"use server";

import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { safeNext } from "@/lib/next-path";
import { supabaseEnv, supabaseServer } from "@/lib/supabase/server";

export async function sendMagicLink(_prev: { message: string } | null, form: FormData) {
  if (!supabaseEnv()) redirect("/cohorts");
  const email = String(form.get("email") ?? "").trim();
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return { message: "Enter a valid email address." };

  // Remember where the visitor was headed; the callback reads this once the link is opened.
  const next = safeNext(String(form.get("next") ?? ""));
  (await cookies()).set("dm_next", next, { httpOnly: true, sameSite: "lax", maxAge: 60 * 30, path: "/auth" });

  const h = await headers();
  const origin = h.get("origin") ?? `https://${h.get("host")}`;
  const sb = await supabaseServer();
  const { error } = await sb.auth.signInWithOtp({
    email,
    options: { emailRedirectTo: `${origin}/auth/callback`, shouldCreateUser: false },
  });
  // Same answer whether or not the address has an account, so the form does not reveal who is an instructor.
  if (error && error.status !== 422 && error.status !== 400) return { message: "Could not send the link. Try again in a minute." };
  return { message: `If ${email} belongs to an instructor, a sign-in link is on its way.` };
}

export async function signOut() {
  if (supabaseEnv()) {
    const sb = await supabaseServer();
    await sb.auth.signOut();
  }
  redirect("/login");
}
