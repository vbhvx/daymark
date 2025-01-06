import Link from "next/link";
import { signOut } from "@/app/auth/actions";
import { fmtLong } from "@/lib/dates";
import type { Session } from "@/lib/data";
import type { Cohort } from "@/lib/types";

export function Header({ session, cohorts, current }: { session: Session; cohorts: Cohort[]; current?: Cohort }) {
  return (
    <header className="mx-auto flex max-w-[1240px] flex-wrap items-center justify-between gap-4 px-5 pb-2 pt-6 sm:px-8">
      <div className="flex min-w-0 max-w-full items-center gap-6">
        <Link href="/cohorts" className="flex items-center gap-2 text-[15px] font-semibold tracking-tight">
          <svg viewBox="0 0 20 20" className="size-5" aria-hidden>
            <circle cx="10" cy="10" r="8.5" fill="none" stroke="currentColor" strokeWidth="1.5" />
            <path d="M10 1.5v8.5h8.5" fill="rgb(var(--accent))" stroke="currentColor" strokeWidth="1.5" />
          </svg>
          Daymark
        </Link>
        {cohorts.length > 1 && (
          <nav aria-label="Cohorts" className="flex min-w-0 gap-1 overflow-x-auto text-[13px]">
            {cohorts.map((c) => (
              <Link
                key={c.id}
                href={`/cohorts/${c.id}`}
                aria-current={c.id === current?.id ? "page" : undefined}
                className={`whitespace-nowrap rounded-full px-3 py-1.5 transition-colors ${
                  c.id === current?.id ? "bg-ink text-card" : "text-muted hover:bg-track hover:text-ink"
                }`}
              >
                {c.name}
              </Link>
            ))}
          </nav>
        )}
      </div>
      <div className="flex flex-wrap items-center gap-3 text-xs text-muted">
        <nav aria-label="Account" className="flex gap-3">
          <Link href="/settings" className="hover:text-ink">Settings</Link>
          <Link href="/help" className="hover:text-ink">Help</Link>
        </nav>
        <span>As of {fmtLong(session.asOf)}</span>
        {session.mode === "demo" ? (
          <span
            className="rounded-full border border-line px-2.5 py-1"
            data-tip={"Generated sample cohorts.\nSet the Supabase env vars to read real data."}
          >
            Demo data
          </span>
        ) : (
          <form action={signOut} className="flex items-center gap-2">
            <span className="hidden sm:inline">{session.email}</span>
            <button className="rounded-full border border-line px-2.5 py-1 hover:text-ink">Sign out</button>
          </form>
        )}
      </div>
    </header>
  );
}
