import type { Metadata } from 'next'
import Link from 'next/link'
import { FiArrowRight, FiGrid } from 'react-icons/fi'
import { calculators } from './calculatorData'

export const metadata: Metadata = {
  title: 'Financial Calculators for India and the U.S. | HelloMacha',
  description: 'Explore free SIP, retirement, loan, savings, tax, and investing calculators with clear assumptions and editable inputs.',
  keywords: [
    'financial calculators India',
    'investment calculator',
    'SIP calculator',
    'retirement calculator',
    'mutual fund calculator',
  ],
  alternates: { canonical: 'https://hellomacha.com/financial-calculators' },
  openGraph: {
    title: 'Financial Calculators for India | HelloMacha',
    description: 'Free calculators for SIPs, EPF, PPF, NPS, fixed deposits, retirement planning, home loans, and savings.',
    url: 'https://hellomacha.com/financial-calculators',
    siteName: 'HelloMacha',
    images: [{ url: 'https://hellomacha.com/og-image.png', width: 1200, height: 630, alt: 'HelloMacha Financial Calculators' }],
    type: 'website',
    locale: 'en_IN',
  },
  twitter: {
    card: 'summary',
    title: 'Financial Calculators for India and the U.S. | HelloMacha',
    description: 'Free calculators for SIPs, retirement planning, loans, taxes, savings, and long-term investing.',
  },
}

export default function CalculatorsPage() {
  const coreCalculators = calculators.filter((c) => c.formula === undefined || c.slug === 'loan-calculator')
  const additionalCalculators = calculators.filter((c) => c.formula !== undefined && c.slug !== 'loan-calculator')

  return (
    <div className="mx-auto max-w-6xl px-4 py-5 sm:px-6 sm:py-9">
      <section className="mb-8 overflow-hidden rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-5 sm:p-8 lg:p-10">
        <nav className="mb-4 text-xs text-[var(--muted)]" aria-label="Breadcrumb">
          <Link href="/" className="hover:text-[var(--brand-red)]">Home</Link>
          <span className="px-2">/</span>
          <span>Financial Calculators</span>
        </nav>
        <h1 className="font-heading text-3xl font-bold leading-tight text-[var(--ink)] sm:text-5xl">Financial calculators for clearer decisions</h1>
        <p className="mt-4 max-w-2xl text-base leading-relaxed text-[var(--muted)]">
          Explore {coreCalculators.length + 1} core India &amp; personal finance calculators for SIPs, EPF, PPF, NPS, fixed deposits, home loans, emergency funds, and retirement, plus {additionalCalculators.length} specialized Indian scheme &amp; tax calculators below.
        </p>
        <div className="mt-5 flex flex-wrap gap-2 text-xs font-semibold text-[var(--muted)]">
          <span className="rounded-full border border-[var(--line)] bg-[var(--surface)] px-3.5 py-2">No sign-up required</span>
          <span className="rounded-full border border-[var(--line)] bg-[var(--surface)] px-3.5 py-2">India &amp; global scenarios</span>
          <span className="rounded-full border border-[var(--line)] bg-[var(--surface)] px-3.5 py-2">Clear assumptions</span>
        </div>
      </section>

      <section>
        <div className="mb-5 border-b border-[var(--line)] pb-4">
          <h2 className="font-heading text-2xl font-bold text-[var(--ink)]">Core financial calculators</h2>
          <p className="mt-1 text-sm leading-relaxed text-[var(--muted)]">Start with our primary planning calculators. Each page explains the formula, step-by-step inputs, and common pitfalls.</p>
        </div>
        <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
        <Link
          href="/financial-calculators/emergency-fund"
          className="group flex min-h-0 flex-col rounded-xl border border-[var(--brand-red)]/30 bg-[var(--surface)] p-4 transition hover:border-[var(--brand-red)] focus-visible:outline-2 focus-visible:outline-[var(--brand-red)] sm:min-h-48 sm:p-5"
        >
          <span className="mb-3 inline-flex h-9 w-9 items-center justify-center rounded-lg bg-[var(--surface-hover)] text-[var(--brand-red)] sm:mb-4"><FiGrid size={17} /></span>
          <h3 className="text-base font-bold text-[var(--ink)] group-hover:text-[var(--brand-red)]">Emergency Fund Calculator</h3>
          <p className="mt-2 text-sm leading-relaxed text-[var(--muted)]">Plan a cash buffer from essential expenses, income stability, dependants, health costs, and current savings.</p>
          <span className="mt-auto inline-flex items-center gap-2 pt-5 text-xs font-semibold text-[var(--brand-red)]">
            Open calculator <FiArrowRight size={13} />
          </span>
        </Link>
        {coreCalculators.map((calculator) => (
          <Link
            key={calculator.slug}
            href={`/financial-calculators/${calculator.slug}`}
            className="group flex min-h-0 flex-col rounded-xl border border-[var(--line)] bg-[var(--surface)] p-4 transition hover:border-[var(--brand-red)]/50 hover:bg-[var(--surface-hover)] focus-visible:outline-2 focus-visible:outline-[var(--brand-red)] sm:min-h-48 sm:p-5"
          >
            <span className="mb-3 inline-flex h-9 w-9 items-center justify-center rounded-lg bg-[var(--surface-hover)] text-[var(--brand-red)] sm:mb-4"><FiGrid size={17} /></span>
            <span className="mb-2 text-xs font-semibold text-[var(--muted)]">
              {calculator.category ?? 'Personal finance'} · {calculator.region === 'United States' ? 'U.S.' : 'India'}
            </span>
            <h3 className="text-base font-bold text-[var(--ink)] group-hover:text-[var(--brand-red)]">{calculator.title}</h3>
            <p className="mt-2 text-sm leading-relaxed text-[var(--muted)]">{calculator.description}</p>
            <span className="mt-auto inline-flex items-center gap-2 pt-5 text-xs font-semibold text-[var(--brand-red)]">
              Open calculator <FiArrowRight size={13} />
            </span>
          </Link>
        ))}
        </div>
      </section>

      <section className="mt-12 rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-5 sm:p-7">
        <h2 className="font-heading text-xl font-bold text-[var(--ink)]">Specialized &amp; quick utility calculators ({additionalCalculators.length})</h2>
        <p className="mt-1 text-sm text-[var(--muted)]">Additional formula tools for India schemes (SSY, APY, SCSS, HRA, Gratuity, TDS) and specific scenarios.</p>
        <div className="mt-5 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
          {additionalCalculators.map((calculator) => (
            <Link
              key={calculator.slug}
              href={`/financial-calculators/${calculator.slug}`}
              className="flex items-center justify-between gap-2 rounded-lg border border-[var(--line)] bg-[var(--page)] px-3.5 py-2.5 text-sm font-medium text-[var(--ink)] transition hover:border-[var(--brand-red)]/60 hover:text-[var(--brand-red)]"
            >
              <span className="truncate">{calculator.title}</span>
              <span className="shrink-0 text-xs text-[var(--muted)]">{calculator.region === 'United States' ? 'U.S.' : 'India'}</span>
            </Link>
          ))}
        </div>
      </section>

      <section className="mt-8 rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-5 sm:p-7">
        <h2 className="text-xl font-bold text-[var(--ink)]">Why use financial calculators?</h2>
        <div className="prose prose-sm mt-4 max-w-none text-[var(--muted)]">
          <p>Financial calculators turn vague goals into concrete numbers. They help you answer questions like: How much should I invest monthly to reach ₹1 crore in 15 years? What will my expenses look like after 20 years of inflation? How long will my retirement corpus last if I withdraw ₹50,000 monthly?</p>
          <p>Each calculator uses a financial formula and clearly shows the inputs behind its estimate. Change one variable at a time to compare scenarios such as different returns, timelines, or monthly contributions.</p>
          <p><strong>Use results as estimates, not promises.</strong> Taxes, fees, product terms, and market conditions may change what happens in practice. Review the assumptions and seek qualified advice for decisions specific to you.</p>
        </div>
      </section>
    </div>
  )
}
