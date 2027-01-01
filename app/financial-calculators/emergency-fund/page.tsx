import type { Metadata } from 'next'
import EmergencyFundClient from '../EmergencyFundClient'

const PAGE_URL = 'https://hellomacha.com/financial-calculators/emergency-fund'
const PAGE_TITLE = 'Emergency Fund Calculator (2027) India | HelloMacha'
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
  {
    question: 'Where should Indian families park an emergency fund for instant liquidity and tax efficiency?',
    answer:
      'Keep 1 to 2 months of expenses in a savings bank account (preferably separate from daily UPI spending), 3 to 4 months in sweep-in or online bank FDs for instant closure, and any 6–12 month surplus in overnight or liquid mutual funds.',
  },
  {
    question: 'Can a credit card or overdraft replace a dedicated cash emergency fund?',
    answer:
      'No. Credit card revolving interest in India exceeds 36% to 42% APR if a crisis delays repayment, whereas personal cash earns safe interest with zero debt obligation.',
  },
  {
    question: 'Should both working spouses build separate emergency funds or a combined corpus?',
    answer:
      'A combined household fund based on mandatory rent, groceries, school fees, insurance, and EMIs is more efficient - dual stable incomes can sit comfortably at 6 months, while single-earner or variable-income homes should keep 9 to 12 months.',
  },
  {
    question: 'How fast should I rebuild my emergency reserve after withdrawing cash for a crisis?',
    answer:
      'Once the immediate emergency stabilizes, pause non-essential lifestyle upgrades and route extra monthly savings back into your reserve until it reaches full target coverage again.',
  },
  {
    question: 'Does emergency fund FD interest count toward annual Indian income tax and Form 121?',
    answer:
      'Yes. Accrued bank FD and savings account interest counts as normal slab income every financial year. Banks cut 10% TDS once interest per bank exceeds ₹50,000 (₹1,00,000 for senior citizens) unless eligible nil-tax savers file consolidated Form 121.',
  },
  {
    question: 'Should senior citizens and retirees hold a larger 12-month emergency buffer?',
    answer:
      'Yes. Retirees on fixed pensions face higher healthcare sub-limits and claim reimbursement lags, so pairing family health insurance with 9 to 12 months of accessible cash protects long-term investments from distress sales.',
  },
  {
    question: 'Is storing emergency money as gold jewellery or physical cash at home advisable?',
    answer:
      'No. Physical cash loses purchasing power to 6% inflation with zero yield and carries theft risk, while emergency jewellery pledges incur making-charge losses or gold-loan interest - keep emergency funds strictly in insured bank accounts or liquid funds.',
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
