import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import CalculatorClient from '../CalculatorClient'
import { calculatorBySlug, calculators } from '../calculatorData'

export const dynamicParams = false

export function generateStaticParams() {
  return calculators.map(({ slug }) => ({ slug }))
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params
  const calculator = calculatorBySlug[slug]
  if (!calculator) return {}
  const canonicalUrl = `https://hellomacha.com/financial-calculators/${slug}`
  const locale = calculator.region === 'United States' ? 'en_US' : 'en_IN'

  return {
    title: `${calculator.title} | HelloMacha`,
    description: calculator.seoDescription,
    keywords: calculator.keywords,
    alternates: { canonical: canonicalUrl },
    robots: { index: true, follow: true },
    openGraph: {
      title: `${calculator.title} | HelloMacha`,
      description: calculator.seoDescription,
      url: canonicalUrl,
      siteName: 'HelloMacha',
      type: 'website',
      locale,
      images: [{ url: 'https://hellomacha.com/og-image.png', width: 1200, height: 630, alt: `${calculator.title} | HelloMacha` }],
    },
    twitter: {
      card: 'summary',
      title: `${calculator.title} | HelloMacha`,
      description: calculator.seoDescription,
      images: ['https://hellomacha.com/og-image.png'],
    },
  }
}

export default async function CalculatorPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const calculator = calculatorBySlug[slug]
  if (!calculator) notFound()

  const canonicalUrl = `https://hellomacha.com/financial-calculators/${slug}`
  const locale = calculator.region === 'United States' ? 'en_US' : 'en_IN'
  const structuredData = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'SoftwareApplication',
        name: calculator.title,
        url: canonicalUrl,
        description: calculator.seoDescription,
        applicationCategory: 'FinanceApplication',
        operatingSystem: 'Web',
        isAccessibleForFree: true,
        inLanguage: locale.replace('_', '-'),
        offers: {
          '@type': 'Offer',
          price: '0',
          priceCurrency: calculator.currency ?? 'INR',
          availability: 'https://schema.org/InStock',
        },
        provider: {
          '@type': 'Organization',
          name: 'HelloMacha',
          url: 'https://hellomacha.com',
        },
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://hellomacha.com' },
          { '@type': 'ListItem', position: 2, name: 'Financial Calculators', item: 'https://hellomacha.com/financial-calculators' },
          { '@type': 'ListItem', position: 3, name: calculator.title, item: canonicalUrl },
        ],
      },
      {
        '@type': 'FAQPage',
        mainEntity: [
          {
            '@type': 'Question',
            name: 'Are these calculator results guaranteed?',
            acceptedAnswer: { '@type': 'Answer', text: 'No. They are educational estimates based on the inputs and assumptions shown on the page.' },
          },
          {
            '@type': 'Question',
            name: 'Do the results include tax and fees?',
            acceptedAnswer: { '@type': 'Answer', text: 'No. Unless stated otherwise, taxes, fees, charges, and product-specific rules are not included.' },
          },
          {
            '@type': 'Question',
            name: 'How should I use the result?',
            acceptedAnswer: { '@type': 'Answer', text: 'Use it to compare scenarios, then verify current product documents and seek qualified advice before making a decision.' },
          },
        ],
      },
    ],
  }

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData).replace(/</g, '\\u003c') }} />
      <CalculatorClient calculator={calculator} />
    </>
  )
}
