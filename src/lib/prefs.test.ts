import { describe, expect, it } from "vitest";
import { DEFAULT_PREFS, parsePrefs, prefsFromForm } from "./prefs";
import { isProtectedPath, safeNext } from "./next-path";

describe("safeNext", () => {
  it("keeps same-site paths", () => {
    expect(safeNext("/cohorts/abc?sort=score")).toBe("/cohorts/abc?sort=score");
    expect(safeNext("/settings")).toBe("/settings");
  });
  it("rejects open redirects and loops", () => {
    for (const bad of ["//evil.com", "https://evil.com", "/\\evil.com", "javascript:alert(1)", "/login", "/auth/callback", "", null, undefined, "/a b"]) {
      expect(safeNext(bad)).toBe("/cohorts");
    }
  });
});

describe("isProtectedPath", () => {
  it("covers the app, not the public pages", () => {
    expect(isProtectedPath("/cohorts")).toBe(true);
    expect(isProtectedPath("/cohorts/1/students/2")).toBe(true);
    expect(isProtectedPath("/settings")).toBe(true);
    expect(isProtectedPath("/help")).toBe(true);
    for (const p of ["/", "/pricing", "/docs", "/login", "/cohortsx"]) expect(isProtectedPath(p)).toBe(false);
  });
});

describe("prefs", () => {
  it("falls back to defaults for junk", () => {
    expect(parsePrefs(null)).toEqual(DEFAULT_PREFS);
    expect(parsePrefs({ timeZone: "Mars/Base", notifications: { weeklyDigest: "yes" } })).toEqual(DEFAULT_PREFS);
  });
  it("round-trips a form", () => {
    const f = new FormData();
    f.set("name", "  Ada Lovelace ");
    f.set("timeZone", "Asia/Kolkata");
    f.set("atRiskAlerts", "on");
    const r = prefsFromForm(f);
    expect("prefs" in r && r.prefs).toEqual({
      name: "Ada Lovelace",
      timeZone: "Asia/Kolkata",
      notifications: { weeklyDigest: false, atRiskAlerts: true, deadlineReminders: false },
    });
  });
  it("rejects a bad time zone or long name", () => {
    const f = new FormData();
    f.set("timeZone", "Nope/Zone");
    expect(prefsFromForm(f)).toHaveProperty("error");
    const g = new FormData();
    g.set("timeZone", "UTC");
    g.set("name", "x".repeat(81));
    expect(prefsFromForm(g)).toHaveProperty("error");
  });
});
