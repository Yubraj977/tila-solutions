import { SiteFooter, SiteHeader } from "@/components/site-chrome";

/** Shared frame for the terms, privacy and refund pages. */
export function PolicyPage({ title, updated, children }: { title: string; updated: string; children: React.ReactNode }) {
  return (
    <>
      <SiteHeader />
      <main id="main" className="wrap py-[var(--section-gap-s)]">
        <h1 className="text-ink">{title}</h1>
        <p className="mt-4 text-sm text-muted">Last updated {updated}</p>
        <div className="lesson-body mt-12 max-w-[68ch] text-ink-2">{children}</div>
      </main>
      <SiteFooter />
    </>
  );
}
