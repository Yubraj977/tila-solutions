import Link from "next/link";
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
        <div className="mx-auto flex max-w-6xl items-center gap-6 px-4 py-3">
          <Link href="/" className="font-display text-xl">
            Tila
          </Link>
          <nav className="flex flex-1 gap-4 overflow-x-auto text-sm text-ink-muted">
            {nav.map((item) => (
              <Link key={item.href} href={item.href} className="whitespace-nowrap hover:text-ink">
                {item.label}
              </Link>
            ))}
          </nav>
          <Link href="/account" className="max-w-32 truncate text-sm text-ink-muted hover:text-ink">
            {profile.full_name ?? "Account"}
          </Link>
          <form action="/auth/signout" method="post">
            <button className="text-sm text-ink-muted hover:text-ink">Sign out</button>
          </form>
        </div>
      </header>
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-10">{children}</main>
    </div>
  );
}

export function EmptyCard({ title, body }: { title: string; body: string }) {
  return (
    <div className="stock p-6">
      <h2 className="font-medium">{title}</h2>
      <p className="mt-1 text-sm text-ink-muted">{body}</p>
    </div>
  );
}
