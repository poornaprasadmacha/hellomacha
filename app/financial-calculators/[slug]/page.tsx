import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import CalculatorClient from '../CalculatorClient'
import { calculatorBySlug, calculators } from '../calculatorData'
import { getCalculatorFaqs, getCalculatorSeoDescription, getCalculatorSeoTitle } from '../calculatorSeo'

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
  const seoTitle = getCalculatorSeoTitle(calculator)
  const seoDescription = getCalculatorSeoDescription(calculator)

  return {
    title: seoTitle,
    description: seoDescription,
    keywords: calculator.keywords,
    alternates: { canonical: canonicalUrl },
    robots: { index: true, follow: true },
    openGraph: {
      title: seoTitle,
      description: seoDescription,
      url: canonicalUrl,
      siteName: 'HelloMacha',
      type: 'website',
      locale,
      images: [{ url: 'https://hellomacha.com/og-image.png', width: 1200, height: 630, alt: seoTitle }],
    },
    twitter: {
      card: 'summary',
      title: seoTitle,
      description: seoDescription,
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
  const seoDescription = getCalculatorSeoDescription(calculator)
  const faqs = getCalculatorFaqs(calculator)
  const structuredData = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'SoftwareApplication',
        name: calculator.title,
        url: canonicalUrl,
        description: seoDescription,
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
        mainEntity: faqs.map((faq) => ({
          '@type': 'Question',
          name: faq.question,
          acceptedAnswer: {
            '@type': 'Answer',
            text: faq.answer,
          },
        })),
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
