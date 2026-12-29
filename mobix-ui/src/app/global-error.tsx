"use client";
import { TriangleAlert } from "lucide-react";
import "./globals.css";

// Replaces the root layout, so it can't rely on the header or any provider.
export default function GlobalError({ retry }: { error: unknown; retry: () => void }) {
  return (
    <html lang="en">
      <body className="flex min-h-screen items-center justify-center p-6 text-center font-sans">
        <title>Something went wrong | Mobix</title>
        <div className="max-w-md">
          <TriangleAlert className="mx-auto size-14 text-danger" strokeWidth={1.5} aria-hidden="true" />
          <h1 className="mt-4 text-2xl font-bold text-navy">Mobix couldn&apos;t load</h1>
          <p className="mt-2 text-muted">An unexpected error stopped the app.</p>
          <div className="mt-6 flex justify-center gap-3">
            <button type="button" onClick={() => retry()} className="rounded-xl bg-brand px-4 py-2 text-sm font-semibold text-white">Try again</button>
            <button type="button" onClick={() => history.back()} className="rounded-xl border border-line bg-surface px-4 py-2 text-sm font-semibold">Go back</button>
            {/* A full page load clears whatever broke. */}
            {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
            <a href="/" className="rounded-xl border border-line bg-surface px-4 py-2 text-sm font-semibold">Return home</a>
          </div>
        </div>
      </body>
    </html>
  );
}
