"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireProfile } from "@/lib/auth";
import type { Course } from "@/lib/courses";
import { requestBase } from "@/lib/site";
import { stripe } from "@/lib/stripe";
import { createClient } from "@/lib/supabase/server";

export async function enrollFree(formData: FormData) {
  const id = String(formData.get("course_id"));
  const supabase = await createClient();
  const { error } = await supabase.rpc("enroll_free", { p_course_id: id });
  if (error) redirect(`/student/courses?error=${encodeURIComponent(error.message)}`);
  revalidatePath("/student/courses");
  redirect(`/student/courses/${id}`);
}

/** Sends the student to Stripe Checkout; /paid enrolls them when they come back. */
export async function payWithCard(formData: FormData) {
  const id = String(formData.get("course_id"));
  const profile = await requireProfile("student");
  const supabase = await createClient();
  const [{ data: course }, { data: claims }] = await Promise.all([
    supabase.from("courses").select("*").eq("id", id).eq("published", true).maybeSingle<Course>(),
    supabase.auth.getClaims(),
  ]);
  if (!stripe || !course || course.price_cents == null) redirect(`/student/courses/${id}/buy`);

  const base = await requestBase();
  let url: string | null = null;
  try {
    const session = await stripe.checkout.sessions.create({
      mode: "payment",
      customer_email: claims?.claims.email,
      client_reference_id: profile.id,
      metadata: { course_id: course.id, student_id: profile.id },
      line_items: [
        {
          quantity: 1,
          price_data: {
            currency: course.currency.toLowerCase(),
            unit_amount: course.price_cents,
            product_data: { name: course.title },
          },
        },
      ],
      success_url: `${base}/student/courses/${id}/paid?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${base}/student/courses/${id}/buy`,
    });
    url = session.url;
  } catch (e) {
    console.error("[stripe]", e instanceof Error ? e.message : e);
  }
  if (!url) redirect(`/student/courses/${id}/buy?error=card`);
  redirect(url);
}

/** Ticks a lesson off, or un-ticks it. RLS only allows lessons of courses the student is enrolled in. */
export async function toggleLessonDone(formData: FormData) {
  const courseId = String(formData.get("course_id"));
  const lessonId = String(formData.get("lesson_id"));
  const next = formData.get("next_lesson_id");
  const profile = await requireProfile("student");
  const supabase = await createClient();
  if (formData.get("done") === "1") {
    await supabase.from("lesson_progress").delete().eq("student_id", profile.id).eq("lesson_id", lessonId);
    redirect(`/student/courses/${courseId}?lesson=${lessonId}`);
  }
  await supabase
    .from("lesson_progress")
    .upsert({ student_id: profile.id, lesson_id: lessonId, course_id: courseId }, { ignoreDuplicates: true });
  revalidatePath("/student/courses");
  redirect(`/student/courses/${courseId}?lesson=${typeof next === "string" && next ? next : lessonId}`);
}
