import type { NextRequest } from "next/server";
import { fulfillCheckout, stripe } from "@/lib/stripe";

// Backup for students who pay but never make it back to /paid (closed tab, lost connection).
export async function POST(request: NextRequest) {
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  const signature = request.headers.get("stripe-signature");
  if (!stripe || !secret || !signature) return new Response("Not configured", { status: 400 });

  let event;
  try {
    event = stripe.webhooks.constructEvent(await request.text(), signature, secret);
  } catch {
    return new Response("Bad signature", { status: 400 });
  }

  if (event.type === "checkout.session.completed" || event.type === "checkout.session.async_payment_succeeded") {
    try {
      await fulfillCheckout(event.data.object.id);
    } catch (e) {
      console.error("[stripe]", e instanceof Error ? e.message : e);
      return new Response("Retry later", { status: 500 });
    }
  }
  return new Response("ok");
}
