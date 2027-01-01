import type { Metadata } from 'next'
import Link from 'next/link'
import ContactEmail from '../../components/ContactEmail'

export const metadata: Metadata = {
  title: 'About HelloMacha | Our Team and Editorial Approach',
  description: 'About HelloMacha -an independent Indian personal finance and consumer advice site. Meet the editorial team, our mission, and how we research and write every guide.',
  alternates: {
    canonical: 'https://hellomacha.com/about',
  },
  openGraph: {
    title: 'About HelloMacha | Our Team and Editorial Approach',
    description: 'Meet the HelloMacha editorial team and learn about our mission to provide practical, evidence-first financial guidance for Indian households.',
    url: 'https://hellomacha.com/about',
    siteName: 'HelloMacha',
    images: [{ url: 'https://hellomacha.com/og-image.png', width: 1200, height: 630, alt: 'About HelloMacha' }],
    type: 'website',
  },
}

export default function AboutPage() {
  return (
    <div className="mx-auto w-full max-w-4xl px-4 pb-16 pt-6 sm:px-5 sm:pt-8">
      <nav className="mb-5 text-xs text-[var(--muted)]" aria-label="Breadcrumb">
        <Link href="/" className="hover:text-[var(--brand-red)]">Home</Link>
        <span className="px-2">/</span>
        <span>About</span>
      </nav>
      <div className="rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-6 sm:p-8">
        <h1 className="mb-6 font-heading text-3xl font-bold tracking-tight text-[var(--ink)] sm:text-4xl">
          About HelloMacha
        </h1>

        <p className="mb-6 text-base leading-relaxed text-[var(--ink)]">
          HelloMacha is an independent editorial site that publishes practical guides for everyday financial and consumer decisions in India. We cover personal finance, taxes, government schemes, mutual funds, loans, insurance, and buying guides for TVs, laptops, appliances, and other household products.
        </p>

        <h2 className="mb-4 text-xl font-bold text-[var(--ink)]">Our mission</h2>
        <p className="mb-6 text-base leading-relaxed text-[var(--muted)]">
          We help Indian households make confident, informed decisions about money and everyday purchases. Every guide is written to be practical, evidence-first, and free of jargon. We translate complex rules -EPF, tax, mutual funds, home loans -into rupee amounts and actions an Indian family can actually use.
        </p>

        <h2 className="mb-4 text-xl font-bold text-[var(--ink)]">Who we are</h2>
        <p className="mb-6 text-base leading-relaxed text-[var(--muted)]">
          HelloMacha is run by a small editorial team based in India. Our lead researcher,{' '}
          <Link href="/authors/sivarama-krishna" className="text-[var(--brand-red)] hover:underline font-semibold">
            Macha Venkata Sivarama Krishna
          </Link>
          , has over a decade of experience in financial technology and personal finance writing. Our product researcher,{' '}
          <Link href="/authors/poorna-prasad" className="text-[var(--brand-red)] hover:underline font-semibold">
            Poorna Prasad
          </Link>
          , reviews televisions, laptops, kitchen appliances, and everyday tech with a focus on real-world usability for Indian households.
        </p>

        <h2 className="mb-4 text-xl font-bold text-[var(--ink)]">What we cover</h2>
        <ul className="mb-6 space-y-2 text-base leading-relaxed text-[var(--ink)] list-disc list-inside">
          <li>Personal finance, budgeting, and debt management</li>
          <li>Tax filing, EPF, and government schemes for Indian employees</li>
          <li>Mutual funds, SIPs, and long-term wealth building</li>
          <li>Home loans, insurance, and financial planning</li>
          <li>TV, laptop, appliance, and kitchen product buying guides</li>
          <li>Business strategy and founder stories</li>
        </ul>

        <h2 className="mb-4 text-xl font-bold text-[var(--ink)]">How we research &amp; verify facts</h2>
        <p className="mb-4 text-base leading-relaxed text-[var(--muted)]">
          Every financial, tax, and technology guide on HelloMacha is researched using primary Indian sources before publication - including Reserve Bank of India (RBI) circulars, Income Tax India provisions (including the Income-tax Act, 2025 updates), SEBI investor disclosures, AMFI distributor records, EPFO notifications, and official bank or product specification sheets.
        </p>
        <p className="mb-6 text-base leading-relaxed text-[var(--muted)]">
          Where we test an app, financial tool, or software workflow ourselves, we state clearly what we paid for, how it worked on real inputs, and any limitations we observed. We never accept payment to hide downsides or invent guaranteed return numbers.
        </p>

        <h2 className="mb-4 text-xl font-bold text-[var(--ink)]">Editorial standards &amp; updates</h2>
        <ul className="mb-6 space-y-2 text-base leading-relaxed text-[var(--muted)] list-disc list-inside">
          <li><strong className="text-[var(--ink)]">Clear labeling:</strong> Estimates, historical returns, and tax examples show the assumptions behind the math.</li>
          <li><strong className="text-[var(--ink)]">Scheduled reviews:</strong> Guides are updated when Union Budgets, RBI repo rates, FD rates, EPF rules, or product terms change.</li>
          <li><strong className="text-[var(--ink)]">Transparent monetization:</strong> Some guides include affiliate or referral links; disclosures appear on those pages and never determine our conclusions.</li>
          <li><strong className="text-[var(--ink)]">Independent journalism:</strong> Sponsored reviews or paid placements are declined or clearly separated from independent editorial work.</li>
        </ul>
        <p className="mb-6 text-sm text-[var(--muted)]">
          Read our full{' '}
          <Link href="/editorial-policy" className="font-semibold text-[var(--brand-red)] hover:underline">Editorial Policy</Link>,{' '}
          <Link href="/disclaimer" className="font-semibold text-[var(--brand-red)] hover:underline">Financial Disclaimer</Link>, and{' '}
          <Link href="/privacy-policy" className="font-semibold text-[var(--brand-red)] hover:underline">Privacy Policy</Link>.
        </p>

        <div className="mt-8 border-t border-[var(--line)] pt-6">
          <h2 className="mb-4 text-xl font-bold text-[var(--ink)]">Contact us</h2>
          <p className="mb-2 text-sm text-[var(--ink)]">
            <span className="font-semibold">Editorial Office:</span> Visakhapatnam, Andhra Pradesh 530003, India
          </p>
          <p className="mb-2 text-sm text-[var(--ink)]">
            <span className="font-semibold">Email:</span>{' '}
            <ContactEmail className="text-[var(--brand-red)] hover:underline" />
          </p>
          <p className="mb-2 text-sm text-[var(--ink)]">
            <span className="font-semibold">Phone:</span>{' '}
            <a href="tel:+917075864991" className="text-[var(--brand-red)] hover:underline">
              +91 70758 64991
            </a>
          </p>
          <p className="mb-0 text-sm text-[var(--muted)]">
            Reader corrections and feedback typically receive a response within 1–3 business days.
          </p>
        </div>
      </div>
    </div>
  )
}
