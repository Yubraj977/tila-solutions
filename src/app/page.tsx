import Link from "next/link";
import { BookingCard } from "./_landing/booking-card";
import { ClassSwitcher } from "./_landing/class-switcher";

const CLOSING_PHOTO =
  "https://upload.wikimedia.org/wikipedia/commons/thumb/d/d2/Writing_in_a_notebook_with_a_feather_pen_while_enjoying_coffee_at_a_desk_surrounded_by_flowers.jpg/1280px-Writing_in_a_notebook_with_a_feather_pen_while_enjoying_coffee_at_a_desk_surrounded_by_flowers.jpg";

export default function Home() {
  return (
    <>
      <header className="wrap flex items-center gap-8 py-6">
        <Link href="/" className="font-display text-3xl text-ink no-underline">
          Tila
        </Link>
        <nav aria-label="Main" className="hidden flex-1 gap-6 text-sm text-ink-2 md:flex">
          <a href="#classes" className="link no-underline hover:underline">
            Classes
          </a>
          <a href="#online" className="link no-underline hover:underline">
            How it works online
          </a>
        </nav>
        <div className="ml-auto flex items-center gap-5">
          <Link href="/login" className="link text-sm">
            Sign in
          </Link>
          <Link href="/login?next=/student/book" className="btn hidden min-h-11 sm:inline-flex">
            Book a class
          </Link>
        </div>
      </header>

      <main id="main">
        <section className="grain wrap grid items-center gap-12 py-[var(--section-gap-s)] lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
          <div>
            <h1 className="text-ink">Live lessons with Tila, from anywhere.</h1>
            <p className="lead mt-8 text-ink-2">
              Book a one-to-one or group class at a time that suits you, or study at your own pace with Tila’s courses.
            </p>
          </div>
          <div className="flex lg:justify-end">
            <BookingCard />
          </div>
        </section>

        <section id="classes" className="wrap py-[var(--section-gap)]">
          <h2 className="text-ink">Three ways to learn</h2>
          <ClassSwitcher />
        </section>

        <section id="online" className="bg-paper-2 py-[var(--section-gap)]">
          <div className="wrap grid gap-12 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
            <h2 className="text-ink">Everything happens in your account</h2>
            <dl className="ruled">
              {[
                ["Your timetable", "Every class you book, with its video link, in one calendar."],
                ["Your materials", "Notes, worksheets and recordings stay after the class ends."],
                ["Your courses and payments", "Buy a course, send your payment reference, and it opens as soon as Tila confirms it. Every payment is listed in your account."],
              ].map(([term, desc]) => (
                <div key={term} className="grid gap-2 py-6 sm:grid-cols-[minmax(0,4fr)_minmax(0,8fr)]">
                  <dt className="font-display text-xl text-ink">{term}</dt>
                  <dd className="text-ink-2">{desc}</dd>
                </div>
              ))}
            </dl>
          </div>
        </section>

        <section className="wrap grid items-center gap-12 py-[var(--section-gap)] lg:grid-cols-[minmax(0,6fr)_minmax(0,6fr)]">
          <figure>
            <div data-slot="tila-desk" data-alt="Tila at work" className="aspect-[4/3]">
              {/* eslint-disable-next-line @next/next/no-img-element -- a slot Tila's own photo replaces */}
              <img
                src={CLOSING_PHOTO}
                alt="Hands writing in a notebook beside a cup"
                loading="lazy"
                style={{ objectPosition: "55% 60%" }}
              />
            </div>
          </figure>
          <div>
            <h2 className="text-ink">Your first class starts with a time</h2>
            <p className="mt-6 text-ink-2">
              Pick a day, choose one-to-one or a group, and you will get the video link by email.
            </p>
            <Link href="/login?next=/student/book" className="btn mt-10">
              Book a class
            </Link>
          </div>
        </section>
      </main>

      <footer className="border-t border-rule">
        <div className="wrap py-16">
          <p className="max-w-[24ch] font-display text-[length:var(--text-display-s)] font-light leading-[1.05] text-ink">
            Learn with Tila.
          </p>
          <div className="mt-12 flex flex-wrap items-end justify-between gap-6 text-sm text-muted">
            <nav aria-label="Footer" className="flex gap-6">
              <a href="#classes" className="link">Classes</a>
              <Link href="/login" className="link">Sign in</Link>
            </nav>
            <p>
              Photograph:{" "}
              <a
                className="link"
                href="https://commons.wikimedia.org/wiki/File:Writing_in_a_notebook_with_a_feather_pen_while_enjoying_coffee_at_a_desk_surrounded_by_flowers.jpg"
              >
                Shixart1985
              </a>{" "}
              (CC BY 2.0)
            </p>
          </div>
        </div>
      </footer>
    </>
  );
}
