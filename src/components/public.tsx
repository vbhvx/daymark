import Link from "next/link";

export const ACCESS_MAIL = "mailto:access@daymark.example?subject=Daymark%20access%20request";

const NAV = [
  { href: "/explore", label: "Explore" },
  { href: "/pricing", label: "Access" },
  { href: "/docs", label: "Docs" },
  { href: "/about", label: "About" },
  { href: "/contact", label: "Contact" },
];

function Mark() {
  return (
    <svg viewBox="0 0 20 20" className="size-5" aria-hidden>
      <circle cx="10" cy="10" r="8.5" fill="none" stroke="currentColor" strokeWidth="1.5" />
      <path d="M10 1.5v8.5h8.5" fill="rgb(var(--accent))" stroke="currentColor" strokeWidth="1.5" />
    </svg>
  );
}

export function PublicHeader() {
  return (
    <header className="mx-auto flex max-w-[1100px] flex-wrap items-center justify-between gap-4 px-5 py-6 sm:px-8">
      <Link href="/" className="flex items-center gap-2 text-[15px] font-semibold tracking-tight">
        <Mark /> Daymark
      </Link>
      <nav aria-label="Main" className="flex flex-wrap items-center gap-1 text-[13px]">
        {NAV.map((n) => (
          <Link key={n.href} href={n.href} className="rounded-full px-3 py-1.5 text-muted transition-colors hover:bg-track hover:text-ink">
            {n.label}
          </Link>
        ))}
        <Link href="/login" className="ml-1 rounded-full bg-ink px-3.5 py-1.5 font-medium text-card hover:opacity-90">
          Log in
        </Link>
      </nav>
    </header>
  );
}

export function Cta({ title = "Ready when your cohort is." }: { title?: string }) {
  return (
    <section className="mt-20 rounded-card border border-line bg-card p-8 sm:p-10">
      <h2 className="text-2xl font-semibold tracking-[-0.03em]">{title}</h2>
      <p className="mt-2 max-w-lg text-sm text-muted">
        Daymark is invite-only. If your school already added you, log in with your email. If not, ask for access.
      </p>
      <div className="mt-6 flex flex-wrap gap-3 text-sm">
        <Link href="/login" className="rounded-full bg-ink px-5 py-2.5 font-medium text-card hover:opacity-90">Log in</Link>
        <a href={ACCESS_MAIL} className="rounded-full border border-line px-5 py-2.5 hover:bg-track">Request access</a>
      </div>
    </section>
  );
}

export function PublicFooter() {
  return (
    <footer className="mx-auto mt-16 flex max-w-[1100px] flex-wrap items-center justify-between gap-3 border-t border-line px-5 py-8 text-xs text-muted sm:px-8">
      <span>Daymark. Learning analytics for instructors.</span>
      <nav aria-label="Footer" className="flex flex-wrap gap-4">
        {NAV.map((n) => (
          <Link key={n.href} href={n.href} className="hover:text-ink">{n.label}</Link>
        ))}
        <Link href="/login" className="hover:text-ink">Log in</Link>
      </nav>
    </footer>
  );
}

export function PageIntro({ eyebrow, title, children }: { eyebrow: string; title: string; children?: React.ReactNode }) {
  return (
    <div className="rise pt-8">
      <p className="num text-xs uppercase tracking-widest text-faint">{eyebrow}</p>
      <h1 className="mt-3 max-w-2xl text-4xl font-semibold leading-[1.05] tracking-[-0.035em] sm:text-5xl">{title}</h1>
      {children && <p className="mt-4 max-w-xl text-[15px] text-muted">{children}</p>}
    </div>
  );
}
