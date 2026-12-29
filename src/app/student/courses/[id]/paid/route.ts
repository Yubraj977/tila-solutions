import type { NextRequest } from "next/server";
import { redirectToPath } from "@/lib/site";
import { fulfillCheckout } from "@/lib/stripe";

// Stripe sends the student here after paying. The webhook does the same work, so whichever arrives first enrolls them.
export async function GET(request: NextRequest, { params }: RouteContext<"/student/courses/[id]/paid">) {
  const { id } = await params;
  const sessionId = request.nextUrl.searchParams.get("session_id");

  let paid = false;
  try {
    paid = sessionId ? await fulfillCheckout(sessionId) : false;
  } catch (e) {
    console.error("[stripe]", e instanceof Error ? e.message : e);
  }
  return redirectToPath(paid ? `/student/courses/${id}` : `/student/courses/${id}/buy?error=unpaid`);
}
