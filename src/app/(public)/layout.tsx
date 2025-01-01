import { PublicFooter, PublicHeader } from "@/components/public";

export default function PublicLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <PublicHeader />
      <main className="mx-auto max-w-[1100px] px-5 sm:px-8">{children}</main>
      <PublicFooter />
    </>
  );
}
