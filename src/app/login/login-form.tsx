"use client";

import { useActionState } from "react";
import { sendMagicLink } from "../auth/actions";

export function LoginForm({ next }: { next: string }) {
  const [state, action, pending] = useActionState(sendMagicLink, null);
  return (
    <form action={action} className="mt-8 space-y-3">
      <input type="hidden" name="next" value={next} />
      <label className="block text-[13px] text-muted" htmlFor="email">
        Work email
      </label>
      <input
        id="email"
        name="email"
        type="email"
        required
        autoComplete="email"
        className="w-full rounded-xl border border-line bg-card px-3.5 py-2.5 text-sm outline-none focus:border-accent focus:ring-2 focus:ring-accent/20"
      />
      <button
        disabled={pending}
        className="w-full rounded-xl bg-ink px-3.5 py-2.5 text-sm font-medium text-card transition-opacity hover:opacity-90 disabled:opacity-50"
      >
        {pending ? "Sending…" : "Email me a link"}
      </button>
      <p aria-live="polite" className="min-h-5 text-sm text-muted">
        {state?.message}
      </p>
    </form>
  );
}
