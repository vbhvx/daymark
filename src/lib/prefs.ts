interface NotificationPrefs {
  weeklyDigest: boolean;
  atRiskAlerts: boolean;
  deadlineReminders: boolean;
}

export interface Prefs {
  name: string;
  timeZone: string;
  notifications: NotificationPrefs;
}

export const DEFAULT_PREFS: Prefs = {
  name: "",
  timeZone: "UTC",
  notifications: { weeklyDigest: true, atRiskAlerts: true, deadlineReminders: false },
};

export const TIME_ZONES = [
  "UTC",
  "Europe/London",
  "Europe/Berlin",
  "Africa/Lagos",
  "Asia/Kolkata",
  "Asia/Singapore",
  "Asia/Tokyo",
  "Australia/Sydney",
  "America/Sao_Paulo",
  "America/New_York",
  "America/Chicago",
  "America/Denver",
  "America/Los_Angeles",
];

function isTimeZone(tz: unknown): tz is string {
  if (typeof tz !== "string" || tz.length > 64) return false;
  try {
    new Intl.DateTimeFormat("en", { timeZone: tz });
    return true;
  } catch {
    return false;
  }
}

const bool = (v: unknown, d: boolean) => (typeof v === "boolean" ? v : d);

/** Reads untrusted stored data (user metadata or a cookie) into a well-formed Prefs. */
export function parsePrefs(raw: unknown): Prefs {
  const r = raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {};
  const n = r.notifications && typeof r.notifications === "object" ? (r.notifications as Record<string, unknown>) : {};
  const d = DEFAULT_PREFS;
  return {
    name: typeof r.name === "string" ? r.name.trim().slice(0, 80) : d.name,
    timeZone: isTimeZone(r.timeZone) ? r.timeZone : d.timeZone,
    notifications: {
      weeklyDigest: bool(n.weeklyDigest, d.notifications.weeklyDigest),
      atRiskAlerts: bool(n.atRiskAlerts, d.notifications.atRiskAlerts),
      deadlineReminders: bool(n.deadlineReminders, d.notifications.deadlineReminders),
    },
  };
}

/** Reads a submitted settings form. Returns an error message when a field is invalid. */
export function prefsFromForm(form: FormData): { prefs: Prefs } | { error: string } {
  const name = String(form.get("name") ?? "").trim();
  if (name.length > 80) return { error: "Name must be 80 characters or fewer." };
  const timeZone = String(form.get("timeZone") ?? "");
  if (!isTimeZone(timeZone)) return { error: "Pick a valid time zone." };
  return {
    prefs: {
      name,
      timeZone,
      notifications: {
        weeklyDigest: form.get("weeklyDigest") === "on",
        atRiskAlerts: form.get("atRiskAlerts") === "on",
        deadlineReminders: form.get("deadlineReminders") === "on",
      },
    },
  };
}
