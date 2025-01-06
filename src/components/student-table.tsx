import Link from "next/link";
import type { RiskLevel, SortKey, StudentRow } from "@/lib/analytics";
import { fmtShort } from "@/lib/dates";
import { Card, Initials, RiskBadge, Segmented } from "./ui";

const COLS: { key: SortKey; label: string; align?: "right" }[] = [
  { key: "name", label: "Learner" },
  { key: "risk", label: "Status" },
  { key: "completed", label: "Modules", align: "right" },
  { key: "score", label: "Avg score", align: "right" },
  { key: "minutes", label: "Last 14 days", align: "right" },
  { key: "lastActive", label: "Last active", align: "right" },
];

export function StudentTable({
  rows,
  all,
  cohortId,
  sort,
  dir,
  risk,
  moduleCount,
}: {
  rows: StudentRow[];
  all: StudentRow[];
  cohortId: string;
  sort: SortKey;
  dir: "asc" | "desc";
  risk: RiskLevel | null;
  moduleCount: number;
}) {
  const qs = (over: Record<string, string | null>) => {
    const p = new URLSearchParams();
    const merged = { sort, dir, risk, ...over };
    for (const [k, v] of Object.entries(merged)) if (v) p.set(k, v);
    return `?${p.toString()}#learners`;
  };
  const count = (r: RiskLevel) => all.filter((x) => x.risk === r).length;

  return (
    <Card
      title="Learners"
      hint="Select a column to sort"
      delay={360}
      action={
        <Segmented
          items={[
            { href: qs({ risk: null }), label: "All", active: !risk, count: all.length },
            { href: qs({ risk: "at_risk" }), label: "At risk", active: risk === "at_risk", count: count("at_risk") },
            { href: qs({ risk: "watch" }), label: "Watch", active: risk === "watch", count: count("watch") },
            { href: qs({ risk: "on_track" }), label: "On track", active: risk === "on_track", count: count("on_track") },
          ]}
        />
      }
    >
      <div className="-mx-5 overflow-x-auto">
        <table className="w-full min-w-[720px] text-[13px]">
          <thead>
            <tr className="border-b border-line text-left text-xs text-muted">
              {COLS.map((c) => {
                const active = c.key === sort;
                const next = active && dir === "asc" ? "desc" : "asc";
                return (
                  <th
                    key={c.key}
                    scope="col"
                    aria-sort={active ? (dir === "asc" ? "ascending" : "descending") : undefined}
                    className={`px-5 pb-2 font-normal ${c.align === "right" ? "text-right" : ""}`}
                  >
                    <Link href={qs({ sort: c.key, dir: next })} scroll={false} className={active ? "text-ink" : "hover:text-ink"}>
                      {c.label}
                      <span aria-hidden className="ml-1 inline-block w-2">
                        {active ? (dir === "asc" ? "↑" : "↓") : ""}
                      </span>
                    </Link>
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.student.id} className="group border-b border-line/70 last:border-0 hover:bg-track/60">
                <td className="px-5 py-2.5">
                  <Link href={`/cohorts/${cohortId}/students/${r.student.id}`} className="flex items-center gap-3">
                    <Initials name={r.student.fullName} />
                    <span>
                      <span className="block font-medium group-hover:underline">{r.student.fullName}</span>
                      <span className="block text-xs text-muted">{r.student.email}</span>
                    </span>
                  </Link>
                </td>
                <td className="px-5 py-2.5" title={r.reasons.join("\n") || undefined}>
                  <RiskBadge risk={r.risk} />
                </td>
                <td className="num px-5 py-2.5 text-right">
                  {r.completed}
                  <span className="text-faint">/{moduleCount}</span>
                  {r.overdue > 0 && <span className="ml-2 text-xs text-bad">{r.overdue} late</span>}
                </td>
                <td className="num px-5 py-2.5 text-right">{r.avgScore === null ? "–" : `${Math.round(r.avgScore)}%`}</td>
                <td className="num px-5 py-2.5 text-right">{(r.minutesLast14 / 60).toFixed(1)} h</td>
                <td className="num px-5 py-2.5 text-right text-muted">
                  {r.lastActive === null ? "Never" : r.daysInactive === 0 ? "Today" : `${fmtShort(r.lastActive)}`}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {rows.length === 0 && <p className="px-5 py-8 text-center text-sm text-muted">No learners match this filter.</p>}
      </div>
    </Card>
  );
}
