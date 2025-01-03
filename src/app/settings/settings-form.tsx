"use client";

import { useActionState } from "react";
import { TIME_ZONES, type Prefs } from "@/lib/prefs";
import { savePrefs } from "./actions";

const field =
  "w-full rounded-xl border border-line bg-card px-3.5 py-2.5 text-sm outline-none focus:border-accent focus:ring-2 focus:ring-accent/20";

const TOGGLES = [
  { name: "weeklyDigest", label: "Weekly digest", hint: "Monday summary of every cohort you teach." },
  { name: "atRiskAlerts", label: "At-risk alerts", hint: "When a learner moves into At risk." },
  { name: "deadlineReminders", label: "Deadline reminders", hint: "A day before a module closes." },
] as const;

export function SettingsForm({ prefs, email }: { prefs: Prefs; email: string | null }) {
  const [state, action, pending] = useActionState(savePrefs, null);
  const zones = TIME_ZONES.includes(prefs.timeZone) ? TIME_ZONES : [prefs.timeZone, ...TIME_ZONES];
  return (
    <form action={action} className="space-y-6">
      <div className="space-y-3">
        <label className="block text-[13px] text-muted" htmlFor="email">Email</label>
        <input id="email" value={email ?? "Demo mode: no account"} readOnly aria-readonly className={`${field} text-muted`} />
        <label className="block text-[13px] text-muted" htmlFor="name">Display name</label>
        <input id="name" name="name" defaultValue={prefs.name} maxLength={80} autoComplete="name" className={field} />
        <label className="block text-[13px] text-muted" htmlFor="timeZone">Time zone</label>
        <select id="timeZone" name="timeZone" defaultValue={prefs.timeZone} className={field}>
          {zones.map((z) => (
            <option key={z} value={z}>{z.replace(/_/g, " ")}</option>
          ))}
        </select>
      </div>
      <fieldset className="space-y-3">
        <legend className="text-[13px] text-muted">Notifications</legend>
        {TOGGLES.map((t) => (
          <label key={t.name} className="flex items-start gap-3 text-sm">
            <input type="checkbox" name={t.name} defaultChecked={prefs.notifications[t.name]} className="mt-1 size-4 accent-[rgb(var(--accent))]" />
            <span>
              {t.label}
              <span className="block text-xs text-muted">{t.hint}</span>
            </span>
          </label>
        ))}
      </fieldset>
      <div className="flex items-center gap-4">
        <button disabled={pending} className="rounded-xl bg-ink px-4 py-2.5 text-sm font-medium text-card hover:opacity-90 disabled:opacity-50">
          {pending ? "Saving…" : "Save settings"}
        </button>
        <p aria-live="polite" className={`text-sm ${state && !state.ok ? "text-bad" : "text-muted"}`}>{state?.message}</p>
      </div>
    </form>
  );
}
