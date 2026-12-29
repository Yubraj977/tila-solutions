import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { requireProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export const instant = false;
export const metadata: Metadata = { title: "Students" };

type StudentRow = {
  id: string;
  full_name: string | null;
  phone: string | null;
  created_at: string;
};

export default async function StudentsPage({ searchParams }: PageProps<"/admin/students">) {
  await connection();
  const { q: rawQ } = await searchParams;
  const q = (typeof rawQ === "string" ? rawQ : "").trim().slice(0, 60).replace(/[%_,()\\]/g, " ");
  await requireProfile("admin");
  const supabase = await createClient();
  const now = new Date().toISOString();

  const [{ data: students }, { data: upcoming }, { data: enrollments }] = await Promise.all([
    (() => {
      const query = supabase.from("profiles").select("id, full_name, phone, created_at").eq("role", "student");
      return (q ? query.ilike("full_name", `%${q}%`) : query).order("created_at", { ascending: false }).returns<StudentRow[]>();
    })(),
    supabase.from("bookings").select("student_id").eq("status", "confirmed").gte("ends_at", now),
    supabase.from("enrollments").select("student_id"),
  ]);
  const count = (rows: { student_id: string }[] | null) => {
    const m = new Map<string, number>();
    for (const r of rows ?? []) m.set(r.student_id, (m.get(r.student_id) ?? 0) + 1);
    return m;
  };
  const classes = count(upcoming);
  const courses = count(enrollments);
  const joined = new Intl.DateTimeFormat("en-US", { day: "numeric", month: "short", year: "numeric" });

  return (
    <>
      <h1 className="font-display text-4xl font-light text-ink">Students</h1>
      <p className="mt-2 text-muted">
        {q
          ? `${students?.length ?? 0} ${students?.length === 1 ? "match" : "matches"} for “${q}”.`
          : `${students?.length ?? 0} ${students?.length === 1 ? "student has" : "students have"} signed up.`}
      </p>

      <form role="search" className="mt-6 flex max-w-md gap-3">
        <label htmlFor="q" className="visually-hidden">
          Search students by name
        </label>
        <input
          id="q"
          name="q"
          type="search"
          defaultValue={q}
          placeholder="Search by name"
          className="min-h-11 flex-1 border border-rule bg-card px-3"
        />
        <button className="btn min-h-11">Search</button>
        {q && (
          <Link href="/admin/students" className="link self-center text-sm whitespace-nowrap">
            Clear
          </Link>
        )}
      </form>

      {students?.length ? (
        <div className="mt-10 overflow-x-auto">
          <table className="w-full min-w-[36rem] text-left">
            <caption className="visually-hidden">{q ? `Students matching “${q}”` : "All students"}</caption>
            <thead className="border-b border-ink text-sm text-muted">
              <tr>
                <th scope="col" className="py-3 pr-4 font-normal">Name</th>
                <th scope="col" className="py-3 pr-4 font-normal">Phone</th>
                <th scope="col" className="py-3 pr-4 font-normal">Upcoming classes</th>
                <th scope="col" className="py-3 pr-4 font-normal">Courses</th>
                <th scope="col" className="py-3 font-normal">Joined</th>
              </tr>
            </thead>
            <tbody>
              {students.map((s) => (
                <tr key={s.id} className="border-b border-rule">
                  <td className="py-4 pr-4 text-ink">{s.full_name ?? "Unnamed student"}</td>
                  <td className="py-4 pr-4 text-ink-2">
                    {s.phone ? (
                      <a href={`tel:${s.phone.replace(/[^\d+]/g, "")}`} className="link">
                        {s.phone}
                      </a>
                    ) : (
                      ""
                    )}
                  </td>
                  <td className="num py-4 pr-4 text-ink-2">{classes.get(s.id) ?? 0}</td>
                  <td className="num py-4 pr-4 text-ink-2">{courses.get(s.id) ?? 0}</td>
                  <td className="py-4 text-ink-2">{joined.format(new Date(s.created_at))}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="mt-10 text-ink-2">{q ? "No student matches that name." : "No students yet. They appear here as soon as they create an account."}</p>
      )}
    </>
  );
}
