import Link from 'next/link'
import { FiHome, FiCompass } from 'react-icons/fi'

export default function NotFound() {
  return (
    <div className="mx-auto flex min-h-[70vh] max-w-2xl flex-col items-center justify-center px-4 py-20 text-center">
      <h1 className="font-heading text-7xl font-bold tracking-tight text-[var(--ink)] sm:text-9xl">
        404<span className="text-[var(--brand-red)]">.</span>
      </h1>

      <h2 className="mt-4 font-heading text-2xl font-bold text-[var(--ink)] sm:text-3xl">
        Page Not Found
      </h2>

      <p className="mt-4 max-w-lg text-base leading-relaxed text-[var(--muted)]">
        This page may have been moved, renamed, or retired. Use the links below to head back to our guides and calculators.
      </p>

      <div className="mt-8 flex w-full flex-col items-center justify-center gap-4 sm:w-auto sm:flex-row">
        <Link
          href="/"
          className="inline-flex min-h-12 w-full items-center justify-center gap-2.5 rounded-lg bg-[var(--brand-red)] px-6 py-3 text-base font-semibold text-white transition hover:bg-[var(--brand-red-dark)] sm:w-auto !no-underline"
        >
          <FiHome size={18} aria-hidden="true" />
          Back to Homepage
        </Link>

        <Link
          href="/sitemap"
          className="inline-flex min-h-12 w-full items-center justify-center gap-2.5 rounded-lg border border-[var(--line)] bg-[var(--surface)] px-6 py-3 text-base font-semibold text-[var(--ink)] transition hover:border-[var(--brand-red)] hover:text-[var(--brand-red)] sm:w-auto !no-underline"
        >
          <FiCompass size={18} aria-hidden="true" />
          Site Directory
        </Link>
      </div>

      <div className="mt-12 w-full border-t border-[var(--line)] pt-8 text-left">
        <h2 className="text-lg font-bold text-[var(--ink)]">Popular sections</h2>
        <nav className="mt-4 grid gap-3 sm:grid-cols-2" aria-label="Popular sections">
          <Link
            href="/topics"
            className="rounded-lg border border-[var(--line)] bg-[var(--surface)] p-4 transition hover:border-[var(--brand-red)]"
          >
            <span className="text-base font-bold text-[var(--ink)] sm:text-sm">Finance topics</span>
            <span className="mt-1 block text-sm leading-relaxed text-[var(--muted)] sm:text-xs">Guides on money, investing, retirement, loans, and tax.</span>
          </Link>
          <Link
            href="/financial-calculators"
            className="rounded-lg border border-[var(--line)] bg-[var(--surface)] p-4 transition hover:border-[var(--brand-red)]"
          >
            <span className="text-base font-bold text-[var(--ink)] sm:text-sm">Financial calculators</span>
            <span className="mt-1 block text-sm leading-relaxed text-[var(--muted)] sm:text-xs">Free SIP, EMI, inflation, and retirement tools.</span>
          </Link>
          <Link
            href="/learn"
            className="rounded-lg border border-[var(--line)] bg-[var(--surface)] p-4 transition hover:border-[var(--brand-red)]"
          >
            <span className="text-base font-bold text-[var(--ink)] sm:text-sm">Learn hub</span>
            <span className="mt-1 block text-sm leading-relaxed text-[var(--muted)] sm:text-xs">Guides on money, business, and technology.</span>
          </Link>
          <Link
            href="/authors/sivarama-krishna"
            className="rounded-lg border border-[var(--line)] bg-[var(--surface)] p-4 transition hover:border-[var(--brand-red)]"
          >
            <span className="text-base font-bold text-[var(--ink)] sm:text-sm">Our authors</span>
            <span className="mt-1 block text-sm leading-relaxed text-[var(--muted)] sm:text-xs">Read about who writes and verifies HelloMacha guides.</span>
          </Link>
        </nav>
      </div>
    </div>
  )
}
