import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { SiteFooter, SiteHeader } from "@/components/site-chrome";
import { getCatalog, getOutline } from "@/lib/catalog";
import { formatPrice } from "@/lib/courses";

async function findCourse(id: string) {
  return (await getCatalog()).find((c) => c.id === id);
}

export async function generateMetadata({ params }: PageProps<"/courses/[id]">): Promise<Metadata> {
  const course = await findCourse((await params).id);
  return course ? { title: course.title, description: course.summary ?? undefined } : { title: "Course not found" };
}

// The course id is only known per request, so the shell (header, footer) is static and the course streams in.
export default function CoursePage({ params }: PageProps<"/courses/[id]">) {
  return (
    <>
      <SiteHeader />
      <main id="main" className="wrap py-[var(--section-gap-s)]">
        <Link href="/courses" className="link text-sm">
          All courses
        </Link>
        <Suspense
          fallback={
            <div
              role="status"
              aria-label="Loading course"
              className="mt-8 h-64 animate-pulse rounded-sm bg-paper-2 motion-reduce:animate-none"
            />
          }
        >
          {params.then(({ id }) => (
            <CourseDetail id={id} />
          ))}
        </Suspense>
      </main>
      <SiteFooter />
    </>
  );
}

async function CourseDetail({ id }: { id: string }) {
  const course = await findCourse(id);
  if (!course) notFound();
  const outline = await getOutline(id);
  const free = course.price_cents == null;
  // Sign-in sends signed-in visitors straight on; the student pages handle enrolment and payment.
  const next = free ? "/student/courses" : `/student/courses/${id}/buy`;

  return (
    <div className="mt-8 grid gap-12 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:gap-[var(--gap-columns)]">
      <div>
        <h1 className="text-ink">{course.title}</h1>
        {course.summary && <p className="lead mt-6 text-ink-2">{course.summary}</p>}

        <h2 className="mt-16 font-display text-2xl font-normal text-ink">What’s inside</h2>
        {outline.length ? (
          <ol className="ruled mt-6">
            {outline.map((l) => (
              <li key={l.lesson_position} className="flex gap-5 py-4">
                <span className="num w-6 font-display text-muted">{l.lesson_position}</span>
                <span className="text-ink">{l.title}</span>
                {l.has_video && <span className="ml-auto text-sm text-muted">Video</span>}
              </li>
            ))}
          </ol>
        ) : (
          <p className="mt-4 text-ink-2">Tila is still adding the lessons.</p>
        )}
      </div>

      <aside className="lg:pt-4">
        <div className="stock p-8 sm:p-10 lg:sticky lg:top-8">
          <p className="font-display text-4xl text-ink">{formatPrice(course)}</p>
          <p className="mt-3 text-ink-2">
            {outline.length} {outline.length === 1 ? "lesson" : "lessons"}. Yours to keep once you enroll.
          </p>
          <Link href={`/login?next=${encodeURIComponent(next)}`} className="btn btn-solid mt-8 w-full">
            {free ? "Join for free" : `Buy for ${formatPrice(course)}`}
          </Link>
          <p className="mt-4 text-sm text-muted">
            {free ? "Sign in or create an account to start." : "Pay securely by card. The course opens as soon as you’ve paid."}
          </p>
        </div>
      </aside>
    </div>
  );
}
