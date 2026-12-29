import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import { payWithCard } from "../../actions";
import { requireProfile } from "@/lib/auth";
import { formatPrice, type Course } from "@/lib/courses";
import { stripe } from "@/lib/stripe";
import { createClient } from "@/lib/supabase/server";

export const instant = false;
export const metadata: Metadata = { title: "Buy a course" };

const ERRORS: Record<string, string> = {
  card: "We couldn’t open the payment page. Please try again.",
  unpaid: "The payment didn’t go through, so you haven’t been charged. Please try again.",
};

export default async function BuyCoursePage({ params, searchParams }: PageProps<"/student/courses/[id]/buy">) {
  await connection();
  const profile = await requireProfile("student");
  const { id } = await params;
  const { error } = await searchParams;
  const supabase = await createClient();

  const [{ data: course }, { data: enrolled }] = await Promise.all([
    supabase.from("courses").select("*").eq("id", id).maybeSingle<Course>(),
    supabase.from("enrollments").select("course_id").eq("course_id", id).eq("student_id", profile.id).maybeSingle(),
  ]);
  if (!course || course.price_cents == null) notFound();
  if (enrolled) redirect(`/student/courses/${id}`);

  return (
    <div className="max-w-2xl">
      <Link href="/student/courses" className="link text-sm">
        All courses
      </Link>
      <h1 className="mt-4 font-display text-4xl font-light text-ink">{course.title}</h1>
      {course.summary && <p className="mt-2 text-ink-2">{course.summary}</p>}

      <div className="stock mt-10 p-8 sm:p-10">
        <p className="font-display text-3xl text-ink">{formatPrice(course)}</p>
        <p className="mt-3 text-ink-2">
          Pay securely by card with Stripe. The course opens in your account as soon as the payment goes through.
        </p>
        {typeof error === "string" && ERRORS[error] && (
          <p role="alert" className="mt-4 text-sm text-danger">
            {ERRORS[error]}
          </p>
        )}
        {stripe ? (
          <form action={payWithCard} className="mt-6">
            <input type="hidden" name="course_id" value={id} />
            <button className="btn btn-solid w-full">Pay {formatPrice(course)}</button>
          </form>
        ) : (
          <p className="mt-6 text-sm text-muted">Card payments aren’t switched on yet. Please check back soon.</p>
        )}
      </div>
    </div>
  );
}
