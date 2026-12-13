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
  const isCoreCalculator = calculator.formula === undefined

  return {
    title: `${calculator.title} | HelloMacha`,
    description: calculator.seoDescription,
    keywords: calculator.keywords,
    alternates: { canonical: canonicalUrl },
    robots: { index: isCoreCalculator, follow: true },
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
    ],
  }

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData).replace(/</g, '\\u003c') }} />
      <CalculatorClient calculator={calculator} />
    </>
  )
}
