import Link from "next/link";

export default function NotFound() {
  return (
    <main className="flex flex-1 items-center justify-center px-4 py-24">
      <div className="max-w-md">
        <p className="font-display text-2xl">Tila</p>
        <h1 className="mt-8 font-display text-4xl font-light text-ink">This page isn’t here</h1>
        <p className="mt-4 text-ink-2">The link may be old, or the page was moved.</p>
        <Link href="/" className="btn btn-solid mt-8">
          Go to the home page
        </Link>
      </div>
    </main>
  );
}
