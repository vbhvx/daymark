import Link from "next/link";

export default function NotFound() {
  return (
    <main className="grid min-h-dvh place-items-center px-6 text-center">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Not found</h1>
        <p className="mt-2 text-sm text-muted">That cohort or learner does not exist, or you do not teach it.</p>
        <Link href="/cohorts" className="mt-6 inline-block rounded-full bg-ink px-4 py-2 text-sm text-card">
          Back to your cohorts
        </Link>
      </div>
    </main>
  );
}
