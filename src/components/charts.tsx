// Small, dependency-free charts. Each mark carries a data-tip for hover/focus tooltips,
// and every chart has its numbers available as text nearby or in the student table.

import { fmtLong, fmtShort } from "@/lib/dates";
import type { Bucket, HeatCell, ModuleRow } from "@/lib/analytics";

const DAY_LABELS = ["Mon", "", "Wed", "", "Fri", "", "Sun"];

export function Heatmap({ cols, unit = "min" }: { cols: HeatCell[][]; unit?: string }) {
  const total = cols.flat().reduce((n, c) => n + c.minutes, 0);
  return (
    <figure>
      <div className="flex gap-[3px]">
        <div className="mr-1 grid grid-rows-7 gap-[3px] text-[10px] leading-none text-faint">
          {DAY_LABELS.map((d, i) => (
            <span key={i} className="flex h-full items-center">
              {d}
            </span>
          ))}
        </div>
        {cols.map((col, w) => (
          <div key={w} className="grid flex-1 grid-rows-7 gap-[3px]">
            {col.map((c) => (
              <span
                key={c.day}
                tabIndex={0}
                data-tip={`${fmtShort(c.day)}\n${c.minutes.toLocaleString()} ${unit}`}
                className="aspect-square rounded-[3px] outline-none focus-visible:ring-2 focus-visible:ring-ink"
                style={{ background: `var(--heat-${c.level})` }}
              />
            ))}
          </div>
        ))}
      </div>
      <figcaption className="mt-3 flex items-center justify-between text-xs text-muted">
        <span>
          {fmtShort(cols[0]?.[0]?.day ?? "")} – {fmtShort(cols.at(-1)?.at(-1)?.day ?? "")} ·{" "}
          <span className="num text-ink">{Math.round(total / 60).toLocaleString()}</span> hours
        </span>
        <span className="flex items-center gap-1">
          Less
          {[0, 1, 2, 3, 4].map((l) => (
            <span key={l} className="size-2.5 rounded-[2px]" style={{ background: `var(--heat-${l})` }} />
          ))}
          More
        </span>
      </figcaption>
    </figure>
  );
}

export function ModuleFunnel({ rows, total }: { rows: ModuleRow[]; total: number }) {
  return (
    <figure>
      <div className="mb-3 flex gap-4 text-xs text-muted">
        <Key className="bg-accent" label="Completed" />
        <Key className="bg-accent-soft" label="In progress" />
        <Key className="bg-track" label="Not started" />
      </div>
      <ol className="space-y-2.5">
        {rows.map((r, i) => (
          <li
            key={r.module.id}
            className="grid grid-cols-[1fr_3rem] items-center gap-x-3 gap-y-1 text-[13px] sm:grid-cols-[minmax(0,11rem)_1fr_3rem]"
          >
            <span className="col-span-2 truncate sm:col-span-1" title={r.module.title}>
              <span className="num mr-2 text-faint">{String(r.module.position).padStart(2, "0")}</span>
              {r.module.title}
            </span>
            <span
              tabIndex={0}
              data-tip={`${r.module.title} · due ${fmtLong(r.module.dueOn)}\n${r.completed} completed · ${r.inProgress} in progress · ${r.notStarted} not started${
                r.avgScore !== null ? `\nAverage score ${r.avgScore}%` : ""
              }`}
              className="flex h-3 gap-[2px] rounded-full outline-none focus-visible:ring-2 focus-visible:ring-ink"
            >
              <Seg n={r.completed} total={total} cls="bg-accent" delay={i * 40} />
              <Seg n={r.inProgress} total={total} cls="bg-accent-soft" delay={i * 40} />
              <Seg n={r.notStarted} total={total} cls="bg-track" delay={i * 40} />
            </span>
            <span className="num text-right text-muted">
              {Math.round(r.completionRate * 100)}%
              {!r.isPastDue && <span className="sr-only"> (not yet due)</span>}
            </span>
          </li>
        ))}
      </ol>
    </figure>
  );
}

function Seg({ n, total, cls, delay }: { n: number; total: number; cls: string; delay: number }) {
  if (!n) return null;
  return (
    <span
      className={`grow-x h-full rounded-[4px] first:rounded-l-full last:rounded-r-full ${cls}`}
      style={{ width: `${(n / total) * 100}%`, animationDelay: `${delay}ms` }}
    />
  );
}

function Key({ className, label }: { className: string; label: string }) {
  return (
    <span className="flex items-center gap-1.5">
      <span className={`size-2.5 rounded-full ${className}`} />
      {label}
    </span>
  );
}

/** Vertical bars for one series. Values are shown on hover and the peak is labelled. */
export function Bars({
  data,
  format = (n) => String(n),
  highlight,
}: {
  data: { label: string; value: number; tip?: string }[];
  format?: (n: number) => string;
  highlight?: number;
}) {
  const peak = Math.max(1, ...data.map((d) => d.value));
  const peakIdx = highlight ?? data.findIndex((d) => d.value === peak);
  return (
    <figure className="flex h-full min-h-32 flex-col">
      <div className="flex flex-1 items-end gap-2 border-b border-line pt-5">
        {data.map((d, i) => (
          <div key={d.label} className="flex h-full flex-1 flex-col items-center justify-end">
            <span
              tabIndex={0}
              data-tip={d.tip ?? `${d.label}: ${format(d.value)}`}
              className={`relative w-full max-w-9 rounded-t-[4px] outline-none focus-visible:ring-2 focus-visible:ring-ink ${
                i === peakIdx ? "bg-accent" : "bg-accent-soft"
              }`}
              style={{ height: `${Math.max(2, (d.value / peak) * 100)}%` }}
            >
              {i === peakIdx && (
                <span className="num absolute -top-4 left-1/2 -translate-x-1/2 text-[11px] leading-none text-ink">
                  {format(d.value)}
                </span>
              )}
            </span>
          </div>
        ))}
      </div>
      <div className="mt-1.5 flex gap-2 text-[11px] text-faint">
        {data.map((d) => (
          <span key={d.label} className="flex-1 text-center">
            {d.label}
          </span>
        ))}
      </div>
    </figure>
  );
}

export function scoreBars(buckets: Bucket[]) {
  return buckets.map((b) => ({ label: b.label, value: b.count, tip: `${b.count} learners averaging ${b.label}` }));
}

/** A 2px line with the last point marked; used for weekly study minutes. */
export function Sparkline({ values, labels }: { values: number[]; labels: string[] }) {
  const w = 240;
  const h = 110;
  const peak = Math.max(1, ...values);
  const x = (i: number) => (values.length === 1 ? w / 2 : (i / (values.length - 1)) * (w - 8) + 4);
  const y = (v: number) => h - 6 - (v / peak) * (h - 14);
  const d = values.map((v, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(" ");
  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="h-auto w-full overflow-visible" role="img" aria-label="Weekly study minutes">
      <line x1={0} x2={w} y1={h - 6} y2={h - 6} stroke="rgb(var(--line))" strokeWidth={1} />
      <path d={d} fill="none" stroke="rgb(var(--accent))" strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
      {values.map((v, i) => (
        <g key={i}>
          <title>{`${labels[i]}: ${v} min`}</title>
          <circle cx={x(i)} cy={y(v)} r={10} fill="transparent" />
          {i === values.length - 1 && (
            <circle cx={x(i)} cy={y(v)} r={4} fill="rgb(var(--accent))" stroke="rgb(var(--card))" strokeWidth={2} />
          )}
        </g>
      ))}
    </svg>
  );
}
