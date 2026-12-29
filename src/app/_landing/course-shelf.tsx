import Link from "next/link";
import { getCatalog } from "@/lib/catalog";
import { formatPrice } from "@/lib/courses";

/** Up to three published courses on the landing page. Renders nothing until Tila publishes one. */
export async function CourseShelf() {
  const courses = (await getCatalog()).slice(0, 3);
  if (!courses.length) return null;

  return (
    <section aria-labelledby="courses-heading" className="wrap pb-[var(--section-gap)]">
      <div className="flex flex-wrap items-baseline justify-between gap-4">
        <h2 id="courses-heading" className="text-ink">
          Courses
        </h2>
        <Link href="/courses" className="link text-sm">
          See all courses
        </Link>
      </div>
      <ul className="ruled mt-10">
        {courses.map((c) => (
          <li key={c.id}>
            <Link
              href={`/courses/${c.id}`}
              className="group grid gap-2 py-6 no-underline sm:grid-cols-[minmax(0,1fr)_auto] sm:items-baseline sm:gap-8"
            >
              <span>
                <span className="font-display text-2xl text-ink group-hover:underline group-hover:decoration-accent group-hover:underline-offset-4">
                  {c.title}
                </span>
                {c.summary && <span className="mt-1 block max-w-2xl text-ink-2">{c.summary}</span>}
              </span>
              <span className="text-sm text-muted">
                {c.lessons} {c.lessons === 1 ? "lesson" : "lessons"}, {formatPrice(c)}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
