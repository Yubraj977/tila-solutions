import { EmptyCard } from "@/components/app-shell";
import { requireProfile } from "@/lib/auth";

export default async function StudentHome() {
  const profile = await requireProfile("student");
  const firstName = profile.full_name?.split(" ")[0];

  return (
    <>
      <h1 className="font-display text-3xl">Hi{firstName ? `, ${firstName}` : ""}</h1>
      <p className="mt-2 text-ink-muted">Your classes and course materials, all in one place.</p>
      <div className="mt-8 grid gap-4 sm:grid-cols-3">
        <EmptyCard title="Next class" body="You haven't booked a class yet." />
        <EmptyCard title="My courses" body="Courses you enroll in show up here." />
        <EmptyCard title="Payments" body="Your receipts will be listed here." />
      </div>
    </>
  );
}
