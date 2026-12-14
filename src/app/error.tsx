"use client";

import Link from "next/link";

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <main className="mx-auto flex min-h-[60dvh] max-w-md flex-col items-center justify-center px-4 text-center">
      <h1 className="page-title">Something went wrong</h1>
      <p className="mt-2 text-sm text-gray-600">Please try again. If it keeps happening, sign out and back in.</p>
      <div className="mt-6 flex gap-2">
        <button onClick={reset} className="btn-primary">Try again</button>
        <Link href="/home" className="btn-secondary">Home</Link>
      </div>
    </main>
  );
}
