import { connection } from "next/server";
import { requireProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export const instant = false;

type StudentRow = {
  id: string;
  full_name: string | null;
  phone: string | null;
  created_at: string;
};

export default async function StudentsPage() {
  await connection();
  await requireProfile("admin");
  const supabase = await createClient();
  const now = new Date().toISOString();

  const [{ data: students }, { data: upcoming }, { data: enrollments }] = await Promise.all([
    supabase.from("profiles").select("id, full_name, phone, created_at").eq("role", "student").order("created_at", { ascending: false }).returns<StudentRow[]>(),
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
  const joined = new Intl.DateTimeFormat("en", { day: "numeric", month: "short", year: "numeric" });

  return (
    <>
      <h1 className="font-display text-4xl font-light text-ink">Students</h1>
      <p className="mt-2 text-muted">
        {students?.length ?? 0} {students?.length === 1 ? "student has" : "students have"} signed up.
      </p>

      {students?.length ? (
        <div className="mt-10 overflow-x-auto">
          <table className="w-full min-w-[36rem] text-left">
            <thead className="border-b border-ink text-sm text-muted">
              <tr>
                <th className="py-3 pr-4 font-normal">Name</th>
                <th className="py-3 pr-4 font-normal">Phone</th>
                <th className="py-3 pr-4 font-normal">Upcoming classes</th>
                <th className="py-3 pr-4 font-normal">Courses</th>
                <th className="py-3 font-normal">Joined</th>
              </tr>
            </thead>
            <tbody>
              {students.map((s) => (
                <tr key={s.id} className="border-b border-rule">
                  <td className="py-4 pr-4 text-ink">{s.full_name ?? "Unnamed student"}</td>
                  <td className="py-4 pr-4 text-ink-2">{s.phone ?? ""}</td>
                  <td className="num py-4 pr-4 text-ink-2">{classes.get(s.id) ?? 0}</td>
                  <td className="num py-4 pr-4 text-ink-2">{courses.get(s.id) ?? 0}</td>
                  <td className="py-4 text-ink-2">{joined.format(new Date(s.created_at))}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="mt-10 text-ink-2">No students yet. They appear here as soon as they create an account.</p>
      )}
    </>
  );
}
