"use client";

import { useEffect } from "react";
import { AlertTriangle, RefreshCw } from "lucide-react";

/** Any page that crashes shows this instead of a blank screen. */
export default function PageError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);
  return (
    <div className="mx-auto mt-16 max-w-md rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm dark:border-gray-800 dark:bg-gray-900" role="alert">
      <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-amber-50 text-amber-600 dark:bg-amber-950/40">
        <AlertTriangle className="h-6 w-6" />
      </div>
      <h1 className="text-lg font-bold text-slate-900 dark:text-white">This page didn&apos;t load</h1>
      <p className="mt-1 text-sm text-slate-500">
        Something went wrong while showing it. Your data is safe. Try again, or open another page from the menu.
      </p>
      <button
        onClick={reset}
        className="mt-5 inline-flex items-center gap-2 rounded-lg bg-sky-600 px-4 py-2 text-sm font-semibold text-white hover:bg-sky-500"
      >
        <RefreshCw className="h-4 w-4" /> Try again
      </button>
    </div>
  );
}
