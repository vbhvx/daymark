"use server";

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { PREFS_COOKIE } from "@/lib/account";
import { prefsFromForm } from "@/lib/prefs";
import { supabaseEnv, supabaseServer } from "@/lib/supabase/server";

export async function savePrefs(_prev: { ok: boolean; message: string } | null, form: FormData) {
  const parsed = prefsFromForm(form);
  if ("error" in parsed) return { ok: false, message: parsed.error };

  if (!supabaseEnv()) {
    (await cookies()).set(PREFS_COOKIE, JSON.stringify(parsed.prefs), {
      httpOnly: true,
      sameSite: "lax",
      maxAge: 60 * 60 * 24 * 365,
      path: "/",
    });
  } else {
    const sb = await supabaseServer();
    const { data } = await sb.auth.getUser();
    if (!data.user) return { ok: false, message: "Your session has ended. Sign in again." };
    const { error } = await sb.auth.updateUser({ data: { daymark: parsed.prefs } });
    if (error) return { ok: false, message: "Could not save your settings. Try again in a minute." };
  }
  revalidatePath("/settings");
  return { ok: true, message: "Saved." };
}
