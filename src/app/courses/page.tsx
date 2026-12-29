import type { Metadata } from "next";
import Link from "next/link";
import { SiteFooter, SiteHeader } from "@/components/site-chrome";
import { getCatalog } from "@/lib/catalog";
import { formatPrice } from "@/lib/courses";

export const metadata: Metadata = {
  title: "Courses",
  description: "Recorded courses from Tila: lessons, notes and worksheets you can work through at your own pace.",
};

export default async function CoursesPage() {
  const courses = await getCatalog();

  return (
    <>
      <SiteHeader />
      <main id="main" className="wrap py-[var(--section-gap-s)]">
        <h1 className="text-ink">Courses</h1>
        <p className="lead mt-6 text-ink-2">
          Recorded lessons with notes and worksheets, in the order Tila teaches them. Work through them at your own pace and come back to
          anything.
        </p>

        {courses.length ? (
          <ul className="ruled mt-16">
            {courses.map((c) => (
              <li key={c.id} className="grid gap-4 py-8 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center sm:gap-10">
                <div>
                  <h2 className="font-display text-3xl font-normal text-ink">
                    <Link href={`/courses/${c.id}`} className="no-underline hover:underline hover:decoration-accent hover:underline-offset-4">
                      {c.title}
                    </Link>
                  </h2>
                  {c.summary && <p className="mt-2 max-w-2xl text-ink-2">{c.summary}</p>}
                  <p className="mt-3 text-sm text-muted">
                    {c.lessons} {c.lessons === 1 ? "lesson" : "lessons"}, {formatPrice(c)}
                  </p>
                </div>
                <Link href={`/courses/${c.id}`} className="btn min-h-11" aria-label={`See ${c.title}`}>
                  See course
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-16 text-ink-2">
            Tila’s first course is on its way. In the meantime,{" "}
            <Link href="/login?next=/student/book" className="link">
              book a live class
            </Link>
            .
          </p>
        )}
      </main>
      <SiteFooter />
    </>
  );
}
