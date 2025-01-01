import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { DEFAULT_PREFS, parsePrefs, type Prefs } from "./prefs";
import { supabaseEnv, supabaseServer } from "./supabase/server";

export const PREFS_COOKIE = "dm_prefs";

/**
 * Account preferences. Live mode keeps them in the Supabase user's own metadata (no extra table, no service key);
 * demo mode keeps them in a cookie in the browser.
 */
export const getPrefs = cache(async (): Promise<Prefs> => {
  if (!supabaseEnv()) {
    const raw = (await cookies()).get(PREFS_COOKIE)?.value;
    if (!raw) return DEFAULT_PREFS;
    try {
      return parsePrefs(JSON.parse(raw));
    } catch {
      return DEFAULT_PREFS;
    }
  }
  const { data } = await (await supabaseServer()).auth.getUser();
  return parsePrefs(data.user?.user_metadata?.daymark);
});
