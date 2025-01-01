import type { Metadata } from "next";
import { Cta, PageIntro } from "@/components/public";

export const metadata: Metadata = { title: "Contact" };

export default function Contact() {
  return (
    <>
      <PageIntro eyebrow="Contact" title="Talk to a person.">
        This form opens your own mail client. Nothing you type here is saved by Daymark.
      </PageIntro>
      <form action="mailto:hello@daymark.example" method="post" encType="text/plain" className="mt-10 max-w-lg space-y-3">
        <label className="block text-[13px] text-muted" htmlFor="name">Name</label>
        <input id="name" name="name" autoComplete="name" className="w-full rounded-xl border border-line bg-card px-3.5 py-2.5 text-sm outline-none focus:border-accent focus:ring-2 focus:ring-accent/20" />
        <label className="block text-[13px] text-muted" htmlFor="message">Message</label>
        <textarea id="message" name="message" rows={5} required className="w-full rounded-xl border border-line bg-card px-3.5 py-2.5 text-sm outline-none focus:border-accent focus:ring-2 focus:ring-accent/20" />
        <button className="rounded-xl bg-ink px-4 py-2.5 text-sm font-medium text-card hover:opacity-90">Open in my mail app</button>
      </form>
      <Cta />
    </>
  );
}
