import type { Metadata } from 'next'
import EmergencyFundClient from '../EmergencyFundClient'

const PAGE_URL = 'https://hellomacha.com/financial-calculators/emergency-fund'
const PAGE_TITLE = 'Emergency Fund Calculator (2026) India | HelloMacha'
const PAGE_DESCRIPTION =
  'Calculate your emergency fund target free with our Emergency Fund Calculator. Size a 3 to 12-month cash buffer for India today.'

const EMERGENCY_FAQS = [
  {
    question: 'Should I include mutual funds or stocks inside my emergency fund?',
    answer:
      'Keep emergency reserves out of equity shares and volatile equity funds, because market downturns frequently coincide with job losses or urgent cash needs. Stick to savings accounts, sweep-in FDs, or liquid funds you can access safely.',
  },
  {
    question: 'Should I build an emergency fund before starting a monthly SIP?',
    answer:
      'Building at least 3 months of essential expenses before locking money into long-term SIPs prevents forced loan borrowing or redeeming mutual funds during an unexpected crisis or market dip.',
  },
  {
    question: 'Are health insurance and an emergency fund the same thing?',
    answer:
      'No. Health insurance handles covered hospital bills, whereas cash reserves cover policy deductibles, room-rent sub-limits, out-of-pocket tests, job transitions, and non-medical family emergencies.',
  },
  {
    question: 'How safe is keeping a large emergency fund in bank fixed deposits?',
    answer:
      'Bank deposits enjoy DICGC insurance cover up to ₹5 lakh per depositor per bank. Splitting larger reserves across two scheduled banks keeps capital protected while maintaining premature withdrawal liquidity.',
  },
  {
    question: 'When should I recalculate my Emergency Fund Calculator target?',
    answer:
      'Re-run your numbers once a year and immediately after taking a new home loan EMI, welcoming a child, supporting ageing parents, or switching from salaried employment to freelance or business income.',
  },
]

export const metadata: Metadata = {
  title: PAGE_TITLE,
  description: PAGE_DESCRIPTION,
  keywords: [
    'Emergency Fund Calculator',
    'emergency fund calculator India',
    'emergency savings calculator',
    'contingency fund calculator',
    'how much emergency fund do I need',
  ],
  alternates: { canonical: PAGE_URL },
  robots: { index: true, follow: true },
  openGraph: {
    title: PAGE_TITLE,
    description: PAGE_DESCRIPTION,
    url: PAGE_URL,
    siteName: 'HelloMacha',
    images: [{ url: 'https://hellomacha.com/og-image.png', width: 1200, height: 630, alt: PAGE_TITLE }],
    type: 'website',
    locale: 'en_IN',
  },
  twitter: {
    card: 'summary',
    title: PAGE_TITLE,
    description: PAGE_DESCRIPTION,
    images: ['https://hellomacha.com/og-image.png'],
  },
}

export default function EmergencyFundPage() {
  const structuredData = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'SoftwareApplication',
        name: 'Emergency Fund Calculator',
        url: PAGE_URL,
        description: PAGE_DESCRIPTION,
        applicationCategory: 'FinanceApplication',
        operatingSystem: 'Web',
        isAccessibleForFree: true,
        inLanguage: 'en-IN',
        offers: {
          '@type': 'Offer',
          price: '0',
          priceCurrency: 'INR',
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
          { '@type': 'ListItem', position: 3, name: 'Emergency Fund Calculator', item: PAGE_URL },
        ],
      },
      {
        '@type': 'FAQPage',
        mainEntity: EMERGENCY_FAQS.map((faq) => ({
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
      <EmergencyFundClient faqs={EMERGENCY_FAQS} />
    </>
  )
}
