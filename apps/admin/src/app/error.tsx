"use client"

import Link from "next/link"
import { useEffect } from "react"

/**
 * Branded fallback for any unexpected server/render failure, so visitors
 * get a way forward instead of the framework's bare error screen.
 */
export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error)
  }, [error])

  return (
    <main className="mx-auto flex min-h-[70vh] max-w-md flex-col items-center justify-center gap-4 px-6 text-center">
      <p className="text-xs font-semibold uppercase tracking-[0.2em] text-neutral-500">Bawi</p>
      <h1 className="text-2xl font-semibold text-neutral-900">Something went wrong</h1>
      <p className="text-sm text-neutral-500">
        We couldn&apos;t load this page. Please try again in a moment.
      </p>
      <div className="mt-2 flex gap-3">
        <button
          type="button"
          onClick={reset}
          className="rounded-md bg-neutral-900 px-5 py-2.5 text-sm font-medium text-white hover:bg-neutral-800"
        >
          Try again
        </button>
        <Link
          href="/"
          className="rounded-md border border-neutral-300 px-5 py-2.5 text-sm font-medium text-neutral-900 hover:bg-neutral-50"
        >
          Go home
        </Link>
      </div>
      {error.digest ? <p className="text-xs text-neutral-400">Reference: {error.digest}</p> : null}
    </main>
  )
}
