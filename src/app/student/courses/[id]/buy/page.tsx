import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import { PaymentForm } from "./form";
import { requireProfile } from "@/lib/auth";
import { payWithCard } from "../../actions";
import { formatPrice, type Course } from "@/lib/courses";
import { stripe } from "@/lib/stripe";
import { createClient } from "@/lib/supabase/server";

export const instant = false;

const ERRORS: Record<string, string> = {
  card: "We couldn’t open the card payment page. Try again, or pay Tila directly below.",
  unpaid: "The card payment didn’t go through, so you haven’t been charged. Try again, or pay Tila directly below.",
};

export default async function BuyCoursePage({ params, searchParams }: PageProps<"/student/courses/[id]/buy">) {
  await connection();
  const profile = await requireProfile("student");
  const { id } = await params;
  const { error } = await searchParams;
  const supabase = await createClient();

  const [{ data: course }, { data: enrolled }, { data: pending }, { data: settings }] = await Promise.all([
    supabase.from("courses").select("*").eq("id", id).maybeSingle<Course>(),
    supabase.from("enrollments").select("course_id").eq("course_id", id).eq("student_id", profile.id).maybeSingle(),
    supabase.from("orders").select("id").eq("course_id", id).eq("status", "pending").maybeSingle(),
    supabase.from("teacher_settings").select("payment_instructions").single<{ payment_instructions: string | null }>(),
  ]);
  if (!course || course.price_cents == null) notFound();
  if (enrolled) redirect(`/student/courses/${id}`);
  if (pending) redirect("/student/payments");

  return (
    <div className="max-w-2xl">
      <Link href="/student/courses" className="link text-sm">
        All courses
      </Link>
      <h1 className="mt-4 font-display text-4xl font-light text-ink">{course.title}</h1>
      <p className="mt-2 font-display text-2xl text-ink-2">{formatPrice(course)}</p>

      {typeof error === "string" && ERRORS[error] && (
        <p role="alert" className="mt-6 text-sm text-danger">
          {ERRORS[error]}
        </p>
      )}

      {stripe && (
        <form action={payWithCard} className="stock mt-10 p-8 sm:p-10">
          <input type="hidden" name="course_id" value={id} />
          <h2 className="font-display text-2xl text-ink">Pay by card</h2>
          <p className="mt-3 text-ink-2">Secure checkout with Stripe. The course opens as soon as the payment goes through.</p>
          <button className="btn mt-6 w-full">Pay {formatPrice(course)}</button>
        </form>
      )}

      <div className="stock mt-10 p-8 sm:p-10">
        {stripe && <p className="mb-6 text-sm text-muted">Or pay Tila directly by bank transfer, eSewa or Khalti:</p>}
        <h2 className="font-display text-2xl text-ink">1. Pay Tila</h2>
        {settings?.payment_instructions ? (
          <p className="mt-3 whitespace-pre-line text-ink-2">{settings.payment_instructions}</p>
        ) : (
          <p className="mt-3 text-ink-2">Tila hasn’t added payment details yet. Message Tila to ask how to pay.</p>
        )}
        <h2 className="mt-10 font-display text-2xl text-ink">2. Tell Tila you’ve paid</h2>
        <p className="mt-3 text-ink-2">
          Paste the transaction ID. As soon as Tila confirms it, the course opens in your account.
        </p>
        <div className="mt-6">
          <PaymentForm courseId={id} />
        </div>
      </div>
    </div>
  );
}
