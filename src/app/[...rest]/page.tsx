export const dynamic = "force-dynamic";

import { redirect } from "next/navigation";
import { supabaseEnv, supabaseServer } from "@/lib/supabase/server";

/** Unknown addresses: signed in goes to the cohorts, signed out goes to login. Demo mode goes to the landing page. */
export default async function Unknown() {
  if (!supabaseEnv()) redirect("/");
  const { data } = await (await supabaseServer()).auth.getUser();
  redirect(data.user ? "/cohorts" : "/login");
}
