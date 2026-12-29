import Link from "next/link";
import { NavLinks } from "./nav-links";
import type { Profile } from "@/lib/auth";

type NavItem = { href: string; label: string };

export function AppShell({
  profile,
  nav,
  children,
}: {
  profile: Profile;
  nav: NavItem[];
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-1 flex-col">
      <header className="border-b border-line bg-surface">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-6 gap-y-1 px-4 py-3">
          <Link href="/" className="mr-auto font-display text-xl md:mr-0">
            Tila
          </Link>
          <NavLinks items={nav} />
          <Link href="/account" className="max-w-32 truncate text-sm text-ink-muted hover:text-ink">
            {profile.full_name ?? "Account"}
          </Link>
          <form action="/auth/signout" method="post">
            <button className="text-sm text-ink-muted hover:text-ink">Sign out</button>
          </form>
        </div>
      </header>
      <main id="main" className="mx-auto w-full max-w-6xl flex-1 px-4 py-10">{children}</main>
    </div>
  );
}

export function EmptyCard({ title, body, action }: { title: string; body: string; action?: { href: string; label: string } }) {
  return (
    <div className="stock p-8">
      <h2 className="font-display text-xl font-normal text-ink">{title}</h2>
      <p className="mt-2 text-sm text-ink-2">{body}</p>
      {action && (
        <Link href={action.href} className="btn btn-solid mt-6 min-h-11">
          {action.label}
        </Link>
      )}
    </div>
  );
}
