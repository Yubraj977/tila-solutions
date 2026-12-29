import Link from "next/link";
import { CONTACT_EMAIL } from "@/lib/site";

/** Header for public pages (landing, catalog, policies). */
export function SiteHeader() {
  return (
    <header className="wrap flex items-center gap-8 py-6">
      <Link href="/" className="font-display text-3xl text-ink no-underline">
        Tila
      </Link>
      <nav aria-label="Main" className="hidden flex-1 gap-6 text-sm text-ink-2 md:flex">
        <Link href="/#classes" className="link no-underline hover:underline">
          Classes
        </Link>
        <Link href="/courses" className="link no-underline hover:underline">
          Courses
        </Link>
        <Link href="/#online" className="link no-underline hover:underline">
          How it works online
        </Link>
      </nav>
      <div className="ml-auto flex items-center gap-5">
        <Link href="/courses" className="link text-sm md:hidden">
          Courses
        </Link>
        <Link href="/login" className="link text-sm">
          Sign in
        </Link>
        <Link href="/login?next=/student/book" className="btn hidden min-h-11 sm:inline-flex">
          Book a class
        </Link>
      </div>
    </header>
  );
}

export function SiteFooter({ credit }: { credit?: React.ReactNode }) {
  return (
    <footer className="border-t border-rule">
      <div className="wrap py-16">
        <p className="max-w-[24ch] font-display text-[length:var(--text-display-s)] font-light leading-[1.05] text-ink">
          Learn with Tila.
        </p>
        <p className="mt-6 text-ink-2">
          Questions? Email{" "}
          <a href={`mailto:${CONTACT_EMAIL}`} className="link">
            {CONTACT_EMAIL}
          </a>
          . Classes are taught online from Syracuse, New York.
        </p>
        <div className="mt-12 flex flex-wrap items-end justify-between gap-6 text-sm text-muted">
          <nav aria-label="Footer" className="flex flex-wrap gap-x-6 gap-y-2">
            <Link href="/courses" className="link">Courses</Link>
            <Link href="/#classes" className="link">Classes</Link>
            <Link href="/login" className="link">Sign in</Link>
            <Link href="/terms" className="link">Terms</Link>
            <Link href="/privacy" className="link">Privacy</Link>
            <Link href="/refunds" className="link">Refunds</Link>
          </nav>
          {credit}
        </div>
      </div>
    </footer>
  );
}
