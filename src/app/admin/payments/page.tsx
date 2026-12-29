import type { Metadata } from "next";
import { connection } from "next/server";
import { requireProfile } from "@/lib/auth";
import { formatAmount, formatDate, ORDER_STATUS_LABEL, type Order } from "@/lib/orders";
import { createClient } from "@/lib/supabase/server";

export const instant = false;
export const metadata: Metadata = { title: "Payments" };

type Row = Order & { courses: { title: string } | null; profiles: { full_name: string | null } | null };

export default async function AdminPaymentsPage() {
  await connection();
  await requireProfile("admin");
  const supabase = await createClient();
  const { data: orders } = await supabase
    .from("orders")
    .select("*, courses(title), profiles(full_name)")
    .neq("status", "pending")
    .order("created_at", { ascending: false })
    .limit(200)
    .returns<Row[]>();
  const earned = new Map<string, number>();
  for (const o of orders ?? []) if (o.status === "paid") earned.set(o.currency, (earned.get(o.currency) ?? 0) + o.amount_cents);

  return (
    <div className="space-y-16">
      <header>
        <h1 className="font-display text-4xl font-light text-ink">Payments</h1>
        <p className="mt-2 text-muted">
          {earned.size
            ? `Paid so far: ${[...earned].map(([c, v]) => formatAmount(v, c)).join(" and ")}. Payouts and refunds are in your Stripe dashboard.`
            : "No payments yet. Students pay by card through Stripe, and the course opens for them straight away."}
        </p>
      </header>

      {!!orders?.length && (
        <section>
          <h2 className="font-display text-2xl font-normal text-ink">History</h2>
          <ul className="ruled mt-6">
            {orders.map((o) => (
              <li key={o.id} className="flex flex-wrap justify-between gap-2 py-4">
                <span className="text-ink">
                  {o.profiles?.full_name ?? "Student"}, {o.courses?.title ?? "course"}
                </span>
                <span className="text-sm text-muted">
                  {formatAmount(o.amount_cents, o.currency)}, {o.method === "stripe" ? "card" : "manual"}, {ORDER_STATUS_LABEL[o.status]},{" "}
                  {formatDate(o.created_at)}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
