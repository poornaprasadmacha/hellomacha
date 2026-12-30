import './globals.css'
import { Suspense } from 'react'
import Link from 'next/link'
import Script from 'next/script'
import { IBM_Plex_Sans, Source_Serif_4 } from 'next/font/google'
import HelloMachaLogo from '../components/HelloMachaLogo'
import Header from '../components/Header'
import CookieConsent from '../components/CookieConsent'
import GoogleAnalytics from '../components/GoogleAnalytics'

import type { Metadata, Viewport } from 'next'

export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#ffffff' },
    { media: '(prefers-color-scheme: dark)', color: '#1b1b1b' },
  ],
  width: 'device-width',
  initialScale: 1,
}

const ibmPlexSans = IBM_Plex_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-plex',
  display: 'swap',
})

const sourceSerif = Source_Serif_4({
  subsets: ['latin'],
  weight: ['400', '600', '700'],
  variable: '--font-serif',
  display: 'swap',
})

const OG_IMAGE_URL = 'https://hellomacha.com/og-image.png'

const websiteSchema = {
  '@type': 'WebSite',
  '@id': 'https://hellomacha.com/#website',
  name: 'HelloMacha',
  url: 'https://hellomacha.com',
  description:
    'Your trusted source for tech reviews, financial tips, and home products.',
  publisher: {
    '@id': 'https://hellomacha.com/#organization',
  },
  potentialAction: {
    '@type': 'SearchAction',
    target: 'https://hellomacha.com/learn?q={search_term_string}',
    'query-input': 'required name=search_term_string',
  },
}

const organizationSchema = {
  '@type': 'Organization',
  '@id': 'https://hellomacha.com/#organization',
  name: 'HelloMacha',
  url: 'https://hellomacha.com',
  logo: {
    '@type': 'ImageObject',
    url: 'https://hellomacha.com/icon.png',
  },
  publishingPrinciples: 'https://hellomacha.com/editorial-policy',
  correctionsPolicy: 'https://hellomacha.com/editorial-policy',
  address: {
    '@type': 'PostalAddress',
    streetAddress: 'HelloMacha Editorial Office',
    addressLocality: 'Visakhapatnam',
    addressRegion: 'Andhra Pradesh',
    postalCode: '530003',
    addressCountry: 'IN',
  },
  contactPoint: {
    '@type': 'ContactPoint',
    contactType: 'customer service',
    url: 'https://hellomacha.com/contact',
  },
  sameAs: [
    'https://www.youtube.com/@HelloMacha',
    'https://x.com/HelloMacha',
    'https://www.instagram.com/hellomacha',
  ],
}

const structuredData = {
  '@context': 'https://schema.org',
  '@graph': [websiteSchema, organizationSchema],
}

export const metadata: Metadata = {
  metadataBase: new URL('https://hellomacha.com'),
  title: 'HelloMacha | Financial Tips, Tech Reviews & Buying Guides',
  description: 'Practical insight for everyday decisions. Actionable guides, clear recommendations, and honest reviews to help you decide faster on finance, tech, and home products.',
  applicationName: 'HelloMacha',
  authors: [{ name: 'HelloMacha' }],
  keywords: ['financial tips', 'tech reviews', 'money advice', 'product guides'],
  alternates: {
    canonical: 'https://hellomacha.com',
    languages: {
      'en-IN': 'https://hellomacha.com',
      'en': 'https://hellomacha.com',
    },
    types: {
      'application/rss+xml': 'https://hellomacha.com/feed.xml',
    },
  },
  openGraph: {
    title: 'HelloMacha | Financial Tips, Tech Reviews & Buying Guides',
    description: 'Practical insight for everyday decisions. Actionable guides, clear recommendations, and honest reviews to help you decide faster on finance, tech, and home products.',
    url: 'https://hellomacha.com',
    siteName: 'HelloMacha',
    images: [{ url: OG_IMAGE_URL, width: 1200, height: 630, alt: 'HelloMacha practical guides and financial tools' }],
    locale: 'en_IN',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'HelloMacha | Financial Tips, Tech Reviews & Buying Guides',
    description: 'Practical insight for everyday decisions. Actionable guides, clear recommendations, and honest reviews to help you decide faster on finance, tech, and home products.',
    images: [{ url: OG_IMAGE_URL, width: 1200, height: 630, alt: 'HelloMacha practical guides and financial tools' }],
  },
  icons: {
    icon: [
      { url: '/favicon.ico' },
      { url: '/favicon.png', type: 'image/png' },
    ],
    shortcut: '/favicon.ico',
    apple: '/apple-touch-icon.png',
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: 'default',
    title: 'HelloMacha',
  },
  other: {
    'google-adsense-account': 'ca-pub-7224147187406212',
    'geo.region': 'IN-AP',
    'geo.placename': 'Andhra Pradesh, India',
  },
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${ibmPlexSans.variable} ${sourceSerif.variable} scroll-pt-24`} suppressHydrationWarning>
      <head>
        <Script id="theme-preference" strategy="beforeInteractive">
          {`(() => {
              const root = document.documentElement
              const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches
              try {
                const savedTheme = window.localStorage.getItem('hellomacha-theme')
                root.dataset.theme = savedTheme === 'light' || savedTheme === 'dark'
                  ? savedTheme
                  : prefersDark ? 'dark' : 'light'
                const savedConsent = window.localStorage.getItem('hellomacha-cookie-consent')
                if (savedConsent === 'accepted' || savedConsent === 'rejected') {
                  root.dataset.cookieConsent = savedConsent
                }
              } catch (error) {
                console.error('Unable to read the saved color theme.', error)
                root.dataset.theme = prefersDark ? 'dark' : 'light'
              }
            })()`}
        </Script>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData).replace(/</g, '\\u003c') }}
        />
      </head>
      <body className="min-h-screen flex flex-col bg-[var(--page)] text-[var(--ink)]" suppressHydrationWarning>
        <Script
          id="google-adsense"
          strategy="afterInteractive"
          async
          src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-7224147187406212"
          crossOrigin="anonymous"
        />
        <a href="#main-content" className="sr-only focus:not-sr-only focus:absolute focus:top-4 focus:left-4 z-50 p-4 text-[var(--ink)] bg-white border border-[var(--brand-red)]">Skip to main content</a>
        <Header />
        <Suspense fallback={null}>
          <GoogleAnalytics />
        </Suspense>

        <main id="main-content" className="mx-auto w-full max-w-6xl flex-grow px-4 pt-16 md:pt-20 pb-6 sm:px-5 sm:pb-8 min-h-[60vh]">
          {children}
        </main>

        <footer className="mt-16 border-t border-[var(--line)] bg-[var(--surface)] text-[var(--muted)]">
          <div className="mx-auto max-w-6xl px-4 py-10 sm:px-5 sm:py-12">
            <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr]">
              <div className="max-w-sm">
                <HelloMachaLogo textOnly />
                <p className="mt-3 text-base leading-relaxed text-[var(--muted)] sm:text-sm">
                  Clear, practical guides for everyday decisions.
                </p>
                <Link href="/contact" className="mt-2 inline-flex min-h-12 items-center text-base font-semibold text-[var(--brand-red)] hover:underline sm:text-sm">
                  Contact HelloMacha
                </Link>
              </div>

              <nav className="flex flex-col gap-1 sm:gap-2.5 text-base sm:text-sm" aria-label="Explore HelloMacha">
                <p className="mb-1 text-base font-semibold text-[var(--ink)] sm:text-sm">Explore</p>
                <Link href="/" className="inline-flex min-h-12 items-center transition hover:text-[var(--brand-red)] sm:min-h-0">Home</Link>
                <Link href="/learn" className="inline-flex min-h-12 items-center transition hover:text-[var(--brand-red)] sm:min-h-0">Learn</Link>
                <Link href="/topics" className="inline-flex min-h-12 items-center transition hover:text-[var(--brand-red)] sm:min-h-0">Topics</Link>
                <Link href="/financial-calculators" className="inline-flex min-h-12 items-center transition hover:text-[var(--brand-red)] sm:min-h-0">Financial calculators</Link>
                <Link href="/about" className="inline-flex min-h-12 items-center transition hover:text-[var(--brand-red)] sm:min-h-0">About</Link>
              </nav>

              <nav className="flex flex-col gap-1 sm:gap-2.5 text-base sm:text-sm" aria-label="Legal and policy pages">
                <p className="mb-1 text-base font-semibold text-[var(--ink)] sm:text-sm">Policies</p>
                <Link href="/privacy-policy" className="inline-flex min-h-12 items-center transition hover:text-[var(--brand-red)] sm:min-h-0">Privacy policy</Link>
                <Link href="/cookie-policy" className="inline-flex min-h-12 items-center transition hover:text-[var(--brand-red)] sm:min-h-0">Cookie policy</Link>
                <Link href="/terms-and-conditions" className="inline-flex min-h-12 items-center transition hover:text-[var(--brand-red)] sm:min-h-0">Terms and conditions</Link>
                <Link href="/disclaimer" className="inline-flex min-h-12 items-center transition hover:text-[var(--brand-red)] sm:min-h-0">Disclaimer</Link>
                <Link href="/editorial-policy" className="inline-flex min-h-12 items-center transition hover:text-[var(--brand-red)] sm:min-h-0">Editorial policy</Link>
              </nav>
            </div>

            <div className="mt-8 flex flex-col gap-3 border-t border-[var(--line)] pt-5 text-sm sm:flex-row sm:items-center sm:justify-between">
              <span>© {new Date().getFullYear()} HelloMacha. All rights reserved.</span>
              <div className="flex gap-5">
                <Link href="/sitemap" className="inline-flex min-h-12 items-center hover:text-[var(--brand-red)] sm:min-h-0">Site directory</Link>
                <a href="/feed.xml" className="inline-flex min-h-12 items-center hover:text-[var(--brand-red)] sm:min-h-0">RSS feed</a>
              </div>
            </div>
          </div>
        </footer>

        <CookieConsent />
      </body>
    </html>
  )
}