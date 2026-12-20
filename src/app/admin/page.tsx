import { EmptyCard } from "@/components/app-shell";
import { requireProfile } from "@/lib/auth";

export default async function AdminHome() {
  const profile = await requireProfile("admin");

  return (
    <>
      <h1 className="font-display text-3xl">Hello, {profile.full_name ?? "Tila"}</h1>
      <p className="mt-2 text-ink-muted">Here’s what’s happening with your classes.</p>
      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <EmptyCard title="Upcoming classes" body="No classes booked yet." />
        <EmptyCard title="Students" body="Students appear here once they sign up." />
        <EmptyCard title="Courses" body="You haven't published a course yet." />
        <EmptyCard title="Earnings" body="Payments are set up in a later step." />
      </div>
    </>
  );
}
