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
    title: 'Financial Calculators for India and the U.S. | HelloMacha',
    description: 'Free calculators for SIPs, retirement planning, loans, taxes, savings, and long-term investing.',
    url: 'https://hellomacha.com/financial-calculators',
    siteName: 'HelloMacha',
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
  return (
    <div className="mx-auto max-w-6xl px-4 py-5 sm:px-6 sm:py-9">
      <section className="mb-6 overflow-hidden rounded-3xl border border-[var(--line)] bg-gradient-to-br from-[#fff8f6] via-white to-[#fff1ed] p-5 sm:p-8 lg:p-10">
        <div className="inline-flex items-center gap-2 rounded-full border border-[var(--brand-red)]/20 bg-white/80 px-3 py-1.5 text-xs font-semibold uppercase tracking-[0.12em] text-[var(--brand-red)]">
          <FiGrid size={14} /> HelloMacha tools
        </div>
        <h1 className="mt-5 font-heading text-3xl font-semibold leading-tight text-[var(--ink)] sm:text-5xl">Financial calculators for clearer decisions</h1>
        <p className="mt-4 max-w-2xl text-base leading-relaxed text-[var(--muted)]">
          Explore {calculators.length + 1} free tools for investing, retirement, loans, savings, taxes, and everyday money decisions. India-focused calculators sit alongside clearly labeled U.S. scenario tools. Adjust the inputs and compare estimates at your own pace.
        </p>
        <div className="mt-5 flex flex-wrap gap-2 text-xs font-semibold text-[var(--muted)]">
          <span className="rounded-full bg-white/80 px-3 py-1.5">No sign-up required</span>
          <span className="rounded-full bg-white/80 px-3 py-1.5">India and U.S. scenarios</span>
          <span className="rounded-full bg-white/80 px-3 py-1.5">Clear assumptions</span>
        </div>
      </section>

      <section className="rounded-2xl border border-[var(--line)] bg-white p-5 shadow-sm sm:p-7">
        <div className="mb-5">
          <h2 className="text-xl font-bold text-[var(--ink)] sm:text-2xl">Choose a calculator</h2>
          <p className="mt-1 text-sm leading-relaxed text-[var(--muted)]">Start with the question you want to answer. You can adjust every input on the calculator page.</p>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <Link
          href="/financial-calculators/emergency-fund"
          className="group flex min-h-0 flex-col rounded-xl border border-[var(--brand-red)]/25 bg-[#fffaf8] p-4 transition hover:border-[var(--brand-red)]/60 hover:shadow-sm focus-visible:outline-2 focus-visible:outline-[var(--brand-red)] sm:min-h-48 sm:p-5"
        >
          <span className="mb-3 inline-flex h-9 w-9 items-center justify-center rounded-lg bg-white text-[var(--brand-red)] sm:mb-4"><FiGrid size={17} /></span>
          <h3 className="text-base font-bold text-[var(--ink)] group-hover:text-[var(--brand-red)]">Emergency Fund Calculator</h3>
          <p className="mt-2 text-sm leading-relaxed text-[var(--muted)]">Plan a cash buffer from essential expenses, income stability, dependants, health costs, and current savings.</p>
          <span className="mt-auto inline-flex items-center gap-2 pt-5 text-xs font-semibold text-[var(--brand-red)]">
            Open calculator <FiArrowRight size={13} />
          </span>
        </Link>
        {calculators.map((calculator) => (
          <Link
            key={calculator.slug}
            href={`/financial-calculators/${calculator.slug}`}
            className="group flex min-h-0 flex-col rounded-xl border border-[var(--line)] bg-white p-4 transition hover:border-[var(--brand-red)]/50 hover:bg-[#fffdfc] hover:shadow-sm focus-visible:outline-2 focus-visible:outline-[var(--brand-red)] sm:min-h-48 sm:p-5"
          >
            <span className="mb-3 inline-flex h-9 w-9 items-center justify-center rounded-lg bg-[#fff7f5] text-[var(--brand-red)] sm:mb-4"><FiGrid size={17} /></span>
            <span className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-[var(--muted)]">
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

      <section className="mt-5 rounded-2xl border border-[var(--line)] bg-white p-5 shadow-sm sm:p-7">
        <h2 className="text-xl font-bold text-[var(--ink)]">Why use financial calculators?</h2>
        <div className="prose prose-sm mt-4 max-w-none text-[var(--muted)]">
          <p>Financial calculators turn vague goals into concrete numbers. They help you answer questions like: How much should I invest monthly to reach ₹1 crore in 15 years-What will my expenses look like after 20 years of inflation-How long will my retirement corpus last if I withdraw ₹50,000 monthly?</p>
          <p>Each calculator uses a financial formula and clearly shows the inputs behind its estimate. Change one variable at a time to compare scenarios such as different returns, timelines, or monthly contributions.</p>
          <p><strong>Use results as estimates, not promises.</strong> Taxes, fees, product terms, and market conditions may change what happens in practice. Review the assumptions and seek qualified advice for decisions specific to you.</p>
        </div>
      </section>
    </div>
  )
}
