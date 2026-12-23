import type { Metadata } from 'next'
import Link from 'next/link'
import ContactEmail from '../../components/ContactEmail'

export const metadata: Metadata = {
  title: 'Cookie Policy | HelloMacha',
  description: 'HelloMacha cookie policy -how we use cookies and similar technologies on our site.',
  alternates: {
    canonical: 'https://hellomacha.com/cookie-policy',
  },
  openGraph: {
    title: 'Cookie Policy | HelloMacha',
    description: 'Read the HelloMacha cookie policy to understand how we use cookies and similar technologies.',
    url: 'https://hellomacha.com/cookie-policy',
    siteName: 'HelloMacha',
    images: [{ url: 'https://hellomacha.com/og-image.png', width: 1200, height: 630, alt: 'HelloMacha Cookie Policy' }],
    type: 'website',
  },
}

export default function CookiePolicyPage() {
  return (
    <div className="mx-auto w-full max-w-4xl px-4 pb-16 pt-6 sm:px-5 sm:pt-8">
      <nav className="mb-5 text-xs text-[var(--muted)]" aria-label="Breadcrumb">
        <Link href="/" className="hover:text-[var(--brand-red)]">Home</Link>
        <span className="px-2">/</span>
        <span>Cookie Policy</span>
      </nav>
      <div className="rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-6 sm:p-8">
        <h1 className="mb-6 font-heading text-3xl font-bold tracking-tight text-[var(--ink)] sm:text-4xl">
          Cookie Policy
        </h1>
        <p className="mb-4 text-sm text-[var(--muted)]">
          Last updated: October 30, 2026
        </p>

        <p className="mb-6 text-base leading-relaxed text-[var(--ink)]">
          HelloMacha (&apos;we&apos;, &apos;us&apos;, &apos;our&apos;) uses cookies and similar technologies on hellomacha.com (&apos;the Site&apos;). This cookie policy explains what cookies are, how we use them, and your choices regarding their use.
        </p>

        <h2 className="mb-4 text-xl font-bold text-[var(--ink)]">1. What are cookies</h2>
        <p className="mb-6 text-base leading-relaxed text-[var(--muted)]">
          Cookies are small text files placed on your device when you visit a website. They help the site remember your preferences, improve functionality, and analyze how visitors interact with the site.
        </p>

        <h2 className="mb-4 text-xl font-bold text-[var(--ink)]">2. Types of cookies we use</h2>
        <p className="mb-6 text-base leading-relaxed text-[var(--muted)]">
          <strong>Essential cookies:</strong> Necessary for the Site to function properly, including security and session management.<br />
          <strong>Analytics cookies:</strong> Help us understand how visitors use the Site so we can improve performance and content. These may be provided by third-party analytics services.<br />
          <strong>Preference cookies:</strong> Remember your settings and choices, such as language or display preferences.
        </p>

        <h2 className="mb-4 text-xl font-bold text-[var(--ink)]">3. Third-party cookies</h2>
        <p className="mb-6 text-base leading-relaxed text-[var(--muted)]">
          Third parties, such as analytics providers, may set cookies on your device when you visit the Site. These cookies are subject to the third party&apos;s own privacy policy, not ours.
        </p>

        <h2 className="mb-4 text-xl font-bold text-[var(--ink)]">4. Your choices</h2>
        <p className="mb-6 text-base leading-relaxed text-[var(--muted)]">
          You can accept or decline cookies through your browser settings. Most browsers allow you to block or delete cookies. Disabling cookies may affect the functionality of some parts of the Site.
        </p>

        <h2 className="mb-4 text-xl font-bold text-[var(--ink)]">5. Contact us</h2>
        <p className="mb-6 text-base leading-relaxed text-[var(--muted)]">
          If you have questions about this cookie policy, email us at <ContactEmail /> or visit our{' '}
          <Link href="/contact" className="font-semibold text-[var(--brand-red)] hover:underline">Contact page</Link>.
        </p>
      </div>
    </div>
  )
}
