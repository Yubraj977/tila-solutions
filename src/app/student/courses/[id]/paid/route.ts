import { NextResponse, type NextRequest } from "next/server";
import { fulfillCheckout } from "@/lib/stripe";

// Stripe sends the student here after paying. The webhook does the same work, so whichever arrives first enrolls them.
export async function GET(request: NextRequest, { params }: RouteContext<"/student/courses/[id]/paid">) {
  const { id } = await params;
  const sessionId = request.nextUrl.searchParams.get("session_id");
  const url = request.nextUrl.clone();
  url.search = "";

  let paid = false;
  try {
    paid = sessionId ? await fulfillCheckout(sessionId) : false;
  } catch (e) {
    console.error("[stripe]", e instanceof Error ? e.message : e);
  }
  url.pathname = paid ? `/student/courses/${id}` : `/student/courses/${id}/buy`;
  if (!paid) url.searchParams.set("error", "unpaid");
  return NextResponse.redirect(url);
}
