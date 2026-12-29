import { connection } from "next/server";
import { withdrawPayment } from "./actions";
import { EmptyCard } from "@/components/app-shell";
import { ConfirmForm } from "@/components/confirm-form";
import { requireProfile } from "@/lib/auth";
import { formatAmount, formatDate, ORDER_STATUS_LABEL, type Order } from "@/lib/orders";
import { createClient } from "@/lib/supabase/server";

export const instant = false;

export default async function StudentPaymentsPage({ searchParams }: PageProps<"/student/payments">) {
  await connection();
  await requireProfile("student");
  const { submitted } = await searchParams;
  const supabase = await createClient();
  const { data: orders } = await supabase
    .from("orders")
    .select("*, courses(title)")
    .order("created_at", { ascending: false })
    .returns<(Order & { courses: { title: string } | null })[]>();

  return (
    <>
      <h1 className="font-display text-4xl font-light text-ink">Payments</h1>
      {submitted && (
        <p role="status" className="mt-4 text-ink">
          Thanks. Tila will check your payment and open the course for you.
        </p>
      )}
      {orders?.length ? (
        <ul className="ruled mt-10">
          {orders.map((o) => (
            <li key={o.id} className="grid gap-2 py-5 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center">
              <div>
                <p className="font-display text-xl text-ink">{o.courses?.title ?? "Course"}</p>
                <p className="text-sm text-muted">
                  {formatAmount(o.amount_cents, o.currency)}, {formatDate(o.created_at)}, {o.method === "stripe" ? "paid by card" : `reference ${o.reference}`}
                </p>
                {o.admin_note && <p className="mt-1 text-sm text-ink-2">Tila: {o.admin_note}</p>}
              </div>
              <div className="flex items-center gap-5">
                <span className={`text-sm ${o.status === "rejected" ? "text-danger" : "text-ink"}`}>
                  {ORDER_STATUS_LABEL[o.status]}
                </span>
                {o.status === "pending" && (
                  <ConfirmForm action={withdrawPayment} message="Withdraw this payment? Tila will no longer see it, and you can submit a new one.">
                    <input type="hidden" name="id" value={o.id} />
                    <button className="link text-sm" aria-label={`Withdraw payment for ${o.courses?.title ?? "course"}`}>
                      Withdraw
                    </button>
                  </ConfirmForm>
                )}
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <div className="mt-10 max-w-md">
          <EmptyCard title="No payments yet" body="When you buy a course, your payment shows up here." />
        </div>
      )}
    </>
  );
}
