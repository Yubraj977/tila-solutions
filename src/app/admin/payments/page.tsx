import { connection } from "next/server";
import { reviewOrder } from "./actions";
import { InstructionsForm } from "./instructions-form";
import { ConfirmForm } from "@/components/confirm-form";
import { requireProfile } from "@/lib/auth";
import { formatAmount, formatDate, ORDER_STATUS_LABEL, type Order } from "@/lib/orders";
import { createClient } from "@/lib/supabase/server";

export const instant = false;

type Row = Order & { courses: { title: string } | null; profiles: { full_name: string | null } | null };

export default async function AdminPaymentsPage() {
  await connection();
  await requireProfile("admin");
  const supabase = await createClient();
  const [{ data: orders }, { data: settings }] = await Promise.all([
    supabase
      .from("orders")
      .select("*, courses(title), profiles(full_name)")
      .order("created_at", { ascending: false })
      .limit(200)
      .returns<Row[]>(),
    supabase.from("teacher_settings").select("payment_instructions").single<{ payment_instructions: string | null }>(),
  ]);
  const pending = (orders ?? []).filter((o) => o.status === "pending");
  const history = (orders ?? []).filter((o) => o.status !== "pending");
  const earned = new Map<string, number>();
  for (const o of history) if (o.status === "paid") earned.set(o.currency, (earned.get(o.currency) ?? 0) + o.amount_cents);

  return (
    <div className="space-y-16">
      <header>
        <h1 className="font-display text-4xl font-light text-ink">Payments</h1>
        <p className="mt-2 text-muted">
          {earned.size
            ? `Confirmed so far: ${[...earned].map(([c, v]) => formatAmount(v, c)).join(" and ")}.`
            : "No confirmed payments yet."}
        </p>
      </header>

      <section>
        <h2 className="font-display text-2xl font-normal text-ink">Waiting for you</h2>
        {pending.length ? (
          <ul className="ruled mt-6">
            {pending.map((o) => (
              <li key={o.id} className="grid gap-4 py-5 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-center">
                <div>
                  <p className="text-ink">
                    {o.profiles?.full_name ?? "Student"} paid {formatAmount(o.amount_cents, o.currency)} for{" "}
                    {o.courses?.title ?? "a course"}
                  </p>
                  <p className="text-sm text-muted">
                    Reference <span className="num text-ink">{o.reference}</span>, sent {formatDate(o.created_at)}
                  </p>
                </div>
                <ConfirmForm
                  action={reviewOrder}
                  onlyFor="reject"
                  message={`Mark this payment from ${o.profiles?.full_name ?? "the student"} as not received? They will see it as “Not confirmed” on their Payments page, with your note if you wrote one.`}
                  className="flex flex-wrap items-center gap-3"
                >
                  <input type="hidden" name="id" value={o.id} />
                  <input
                    name="note"
                    aria-label={`Note to ${o.profiles?.full_name ?? "student"} (optional)`}
                    placeholder="Note to student (optional)"
                    className="rounded-sm border border-line bg-surface px-3 py-2 text-sm text-ink outline-none focus-visible:border-ink"
                  />
                  <button
                    name="decision"
                    value="approve"
                    className="btn min-h-11"
                    aria-label={`Confirm payment from ${o.profiles?.full_name ?? "student"} and enroll them`}
                  >
                    Confirm and enroll
                  </button>
                  <button
                    name="decision"
                    value="reject"
                    className="link text-sm"
                    aria-label={`Payment from ${o.profiles?.full_name ?? "student"} not received`}
                  >
                    Not received
                  </button>
                </ConfirmForm>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-4 text-ink-2">Nothing to check right now.</p>
        )}
      </section>

      <section>
        <h2 className="font-display text-2xl font-normal text-ink">How students pay you</h2>
        <div className="stock mt-6 p-8">
          <InstructionsForm value={settings?.payment_instructions ?? null} />
        </div>
      </section>

      {history.length > 0 && (
        <section>
          <h2 className="font-display text-2xl font-normal text-ink">History</h2>
          <ul className="ruled mt-6">
            {history.map((o) => (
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
