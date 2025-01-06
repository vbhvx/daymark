import Link from "next/link";
import type { RiskLevel } from "@/lib/analytics";

export function Card({
  title,
  hint,
  action,
  className = "",
  delay = 0,
  children,
}: {
  title?: string;
  hint?: string;
  action?: React.ReactNode;
  className?: string;
  delay?: number;
  children: React.ReactNode;
}) {
  return (
    <section
      className={`rise flex flex-col rounded-card border border-line bg-card p-5 ${className}`}
      style={{ animationDelay: `${delay}ms` }}
    >
      {(title || action) && (
        <header className="mb-4 flex flex-wrap items-baseline justify-between gap-3">
          <div>
            {title && <h2 className="text-[13px] font-medium text-ink">{title}</h2>}
            {hint && <p className="mt-0.5 text-xs text-muted">{hint}</p>}
          </div>
          {action}
        </header>
      )}
      {children}
    </section>
  );
}

export function Stat({
  label,
  value,
  unit,
  note,
  tone = "neutral",
  delay,
}: {
  label: string;
  value: string;
  unit?: string;
  note?: React.ReactNode;
  tone?: "neutral" | "good" | "bad";
  delay?: number;
}) {
  return (
    <Card delay={delay} className="justify-between">
      <p className="text-[13px] text-muted">{label}</p>
      <p className="num mt-6 text-[32px] font-medium leading-none text-ink sm:text-[40px]">
        {value}
        {unit && <span className="ml-1 text-lg text-muted">{unit}</span>}
      </p>
      {note && (
        <p className={`mt-3 text-xs ${tone === "good" ? "text-good" : tone === "bad" ? "text-bad" : "text-muted"}`}>
          {note}
        </p>
      )}
    </Card>
  );
}

const RISK: Record<RiskLevel, { label: string; icon: string; cls: string }> = {
  at_risk: { label: "At risk", icon: "▲", cls: "text-bad bg-bad/10" },
  watch: { label: "Watch", icon: "●", cls: "text-warn bg-warn/10" },
  on_track: { label: "On track", icon: "✓", cls: "text-good bg-good/10" },
};

export function RiskBadge({ risk }: { risk: RiskLevel }) {
  const r = RISK[risk];
  return (
    <span className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-medium ${r.cls}`}>
      <span aria-hidden className="text-[9px]">{r.icon}</span>
      {r.label}
    </span>
  );
}

export function Initials({ name }: { name: string }) {
  const parts = name.split(" ");
  return (
    <span
      aria-hidden
      className="grid size-8 shrink-0 place-items-center rounded-full bg-track text-[11px] font-medium text-muted"
    >
      {parts[0][0]}
      {parts.at(-1)![0]}
    </span>
  );
}

export function Segmented({
  items,
}: {
  items: { href: string; label: string; active: boolean; count?: number }[];
}) {
  return (
    <nav className="flex max-w-full gap-1 overflow-x-auto rounded-full bg-track p-1 text-xs">
      {items.map((i) => (
        <Link
          key={i.href}
          href={i.href}
          scroll={false}
          aria-current={i.active ? "page" : undefined}
          className={`whitespace-nowrap rounded-full px-3 py-1 transition-colors ${
            i.active ? "bg-card text-ink shadow-sm" : "text-muted hover:text-ink"
          }`}
        >
          {i.label}
          {i.count !== undefined && <span className="num ml-1.5 text-faint">{i.count}</span>}
        </Link>
      ))}
    </nav>
  );
}

export const pct = (x: number) => `${Math.round(x * 100)}`;

export function plural(n: number, one: string, many = `${one}s`) {
  return `${n} ${n === 1 ? one : many}`;
}
