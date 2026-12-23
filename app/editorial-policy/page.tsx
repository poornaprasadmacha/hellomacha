import type { Metadata } from 'next'
import Link from 'next/link'
import ContactEmail from '../../components/ContactEmail'

export const metadata: Metadata = {
  title: 'Editorial Policy | HelloMacha',
  description: 'HelloMacha editorial policy: how we research, write, source, and update every guide. Source-first, India context, kept current.',
  alternates: {
    canonical: 'https://hellomacha.com/editorial-policy',
  },
  openGraph: {
    title: 'Editorial Policy | HelloMacha',
    description: 'How HelloMacha researches, writes, sources, and updates every finance and consumer guide.',
    url: 'https://hellomacha.com/editorial-policy',
    siteName: 'HelloMacha',
    images: [{ url: 'https://hellomacha.com/og-image.png', width: 1200, height: 630, alt: 'HelloMacha Editorial Policy' }],
    type: 'website',
  },
}

export default function EditorialPolicyPage() {
  return (
    <div className="mx-auto w-full max-w-4xl px-4 pb-16 pt-6 sm:px-5 sm:pt-8">
      <nav className="mb-5 text-xs text-[var(--muted)]" aria-label="Breadcrumb">
        <Link href="/" className="hover:text-[var(--brand-red)]">Home</Link>
        <span className="px-2">/</span>
        <span>Editorial Policy</span>
      </nav>
      <div className="rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-6 sm:p-8">
        <h1 className="mb-6 font-heading text-3xl font-bold tracking-tight text-[var(--ink)] sm:text-4xl">
          Editorial Policy
        </h1>

        <p className="mb-6 text-base leading-relaxed text-[var(--ink)]">
          This page explains how HelloMacha researches, writes, sources, and updates every article and buying guide. It applies to all content published on hellomacha.com.
        </p>

        <h2 className="mb-4 text-xl font-bold text-[var(--ink)]">1. Source-first research</h2>
        <p className="mb-6 text-base leading-relaxed text-[var(--muted)]">
          We aim to use primary and official sources -scheme documents, RBI notifications, fund fact sheets, government portals (EPFO, PIB, Income Tax Department), and press releases. Where a fact, rate, or rule is stated, we identify and link the source wherever possible, and distinguish reported facts from our explanations.
        </p>

        <h2 className="mb-4 text-xl font-bold text-[var(--ink)]">2. India context</h2>
        <p className="mb-6 text-base leading-relaxed text-[var(--muted)]">
          All content is written for Indian readers. Prices, tax rules, scheme limits, and product availability are stated for the Indian market. Calculations are shown in rupees. Product reviews evaluate items as Indian buyers would use them -on Indian voltage, bandwidth, budgets, and after-sales support.
        </p>

        <h2 className="mb-4 text-xl font-bold text-[var(--ink)]">3. Estimates and assumptions labelled</h2>
        <p className="mb-6 text-base leading-relaxed text-[var(--muted)]">
          Where exact figures are not available, estimates are clearly labelled as estimates. Assumptions behind calculations (e.g., expected returns, inflation, tax slabs) are stated out loud so readers can adjust them for their own situation.
        </p>

        <h2 className="mb-4 text-xl font-bold text-[var(--ink)]">4. Kept current</h2>
        <p className="mb-6 text-base leading-relaxed text-[var(--muted)]">
          Articles are updated when tax rules, scheme rates, product prices, or terms change. Each article shows a &quot;Last updated&quot; date. Corrections from readers are treated as sources, not noise, and credible corrections are applied promptly.
        </p>

        <h2 className="mb-4 text-xl font-bold text-[var(--ink)]">5. Product and service evaluation</h2>
        <p className="mb-6 text-base leading-relaxed text-[var(--muted)]">
          Product and service guides may draw on official specifications, terms, pricing, product documentation, independent sources, and firsthand experience when available. Not every product or service is hands-on tested. We describe testing only when it was actually performed and distinguish firsthand observations from information supplied by a provider.
        </p>

        <h2 className="mb-4 text-xl font-bold text-[var(--ink)]">6. Affiliate links and commercial relationships</h2>
        <p className="mb-6 text-base leading-relaxed text-[var(--muted)]">
          Some articles contain affiliate or referral links or codes. HelloMacha or an author may earn a commission or reward if a reader uses them, at no additional cost to the reader. These relationships do not determine our conclusions. If we publish sponsored content or paid placement, it will be clearly identified in that content.
        </p>

        <h2 className="mb-4 text-xl font-bold text-[var(--ink)]">7. Authorship and accountability</h2>
        <p className="mb-6 text-base leading-relaxed text-[var(--muted)]">
          Every article carries a visible byline linking to the author&apos;s profile page, which describes their background, focus areas, and writing philosophy. Readers can contact the editorial team at{' '}
          <ContactEmail className="text-[var(--brand-red)] hover:underline" />{' '}
          with questions, corrections, or topic suggestions.
        </p>

        <h2 className="mb-4 text-xl font-bold text-[var(--ink)]">8. Corrections</h2>
        <p className="mb-0 text-base leading-relaxed text-[var(--muted)]">
          If you spot an error or outdated information, email us with the article URL and the correction needed. We review credible reports and publish corrections with a note on what changed and when.
        </p>
      </div>
    </div>
  )
}
