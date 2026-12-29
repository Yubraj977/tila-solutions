"use client";

import Link from "next/link";
import { useEffect } from "react";

export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main className="flex flex-1 items-center justify-center px-4 py-24">
      <div className="max-w-md">
        <h1 className="font-display text-4xl font-light text-ink">Something went wrong</h1>
        <p className="mt-4 text-ink-2">Try again. If it keeps happening, let Tila know.</p>
        <div className="mt-8 flex items-center gap-6">
          <button onClick={reset} className="btn btn-solid">
            Try again
          </button>
          <Link href="/" className="link">
            Home
          </Link>
        </div>
      </div>
    </main>
  );
}
