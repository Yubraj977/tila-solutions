import Link from "next/link";

export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col px-4">
      <header className="flex items-center justify-between py-5">
        <span className="font-display text-2xl">Tila</span>
        <Link href="/login" className="text-sm font-medium text-accent hover:underline">
          Sign in
        </Link>
      </header>
      <section className="flex flex-1 flex-col justify-center py-20">
        <h1 className="max-w-3xl font-display text-5xl leading-tight sm:text-6xl">
          Learn with Tila, live and online.
        </h1>
        <p className="mt-6 max-w-xl text-lg text-ink-muted">
          Book a class at a time that suits you, join from anywhere, and keep every lesson and
          note in one place.
        </p>
        <div className="mt-10 flex flex-wrap gap-3">
          <Link
            href="/login"
            className="rounded-lg bg-accent px-5 py-3 font-medium text-accent-ink hover:opacity-90"
          >
            Book your first class
          </Link>
        </div>
      </section>
    </main>
  );
}
