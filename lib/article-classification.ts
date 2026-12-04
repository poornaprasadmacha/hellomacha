export type ArticleSection = 'Money' | 'Business' | 'Tech Reviews'

export interface ArticleTopicLink {
  label: string
  href: string
}

export function formatArticleDate(value?: string): string {
  if (!value) return ''
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ''
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(date)
}

export function formatArticleAuthor(value?: string): string {
  const author = value?.trim()
  if (!author) return 'HelloMacha Editorial Team'

  const normalized = author.toLowerCase()
  if (
    normalized === 'srkmacha' ||
    normalized === 'sivarama krishna' ||
    normalized === 'sivarama krishna macha' ||
    normalized === 'macha venkata sivarama krishna'
  ) {
    return 'Macha Venkata Sivarama Krishna'
  }
  return author
}

const businessArticles = new Set([
  '21-powerful-business-strategies',
  'best-billing-software-small-business-india',
  'free-pitch-deck-download',
  'pricing-strategy-in-business',
  'quit-job-to-start-business',
  'tide-bank',
  'vdumpling-dynasty-success-story',
])

const techReviewArticles = new Set([
  'best-4k-tvs-india',
  'best-cold-pressed-oils-india',
  'best-dishwashers-india',
  'best-i7-13th-gen-laptops-india',
  'best-i7-14th-gen-laptops-india',
  'best-laptops-under-50000',
  'best-oled-tvs-india',
  'best-qled-tvs-india',
  'cold-pressed-groundnut-oil',
  'most-power-efficient-tvs-india',
  'tv-buying-guide-india',
])

const topicLinks: Record<string, ArticleTopicLink[]> = {
  business: [
    { label: 'Business', href: '/#business' },
    { label: 'Technology reviews', href: '/#tech-reviews' },
  ],
  tech: [
    { label: 'Technology reviews', href: '/#tech-reviews' },
    { label: 'Business', href: '/#business' },
  ],
  government: [
    { label: 'Government schemes', href: '/topics/government-schemes' },
    { label: 'Retirement planning', href: '/topics/retirement' },
    { label: 'Personal finance', href: '/topics/finance' },
  ],
  tax: [
    { label: 'Tax and compliance', href: '/topics/tax' },
    { label: 'Government schemes', href: '/topics/government-schemes' },
    { label: 'Personal finance', href: '/topics/finance' },
  ],
  investing: [
    { label: 'Mutual funds and investing', href: '/topics/mutual-funds' },
    { label: 'Personal finance', href: '/topics/finance' },
    { label: 'Retirement planning', href: '/topics/retirement' },
  ],
  retirement: [
    { label: 'Retirement planning', href: '/topics/retirement' },
    { label: 'Government schemes', href: '/topics/government-schemes' },
    { label: 'Personal finance', href: '/topics/finance' },
  ],
  debt: [
    { label: 'Loans and debt', href: '/topics/loans' },
    { label: 'Personal finance', href: '/topics/finance' },
    { label: 'Tax and compliance', href: '/topics/tax' },
  ],
  money: [
    { label: 'Personal finance', href: '/topics/finance' },
    { label: 'Mutual funds and investing', href: '/topics/mutual-funds' },
    { label: 'Loans and debt', href: '/topics/loans' },
  ],
}

export function getArticleSection(slug: string, category = ''): ArticleSection {
  if (businessArticles.has(slug) || category.toLowerCase().includes('business')) return 'Business'
  if (
    techReviewArticles.has(slug) ||
    /technology|tech review|appliance|consumer product/i.test(category)
  ) {
    return 'Tech Reviews'
  }
  return 'Money'
}

export function getArticleTopicLinks(slug: string, category = ''): ArticleTopicLink[] {
  if (getArticleSection(slug, category) === 'Business') return topicLinks.business
  if (getArticleSection(slug, category) === 'Tech Reviews') return topicLinks.tech

  if (
    slug === 'PM-Shram-Yogi-Maandhan-Yojana' ||
    slug === 'pm-shram-yogi-maandhan-yojana'
  ) {
    return topicLinks.government
  }
  if (
    slug === 'file-itr-self-own' ||
    slug === 'how-to-file-itr-online-india' ||
    slug === 'upi-charges-2026'
  ) {
    return topicLinks.tax
  }
  if (
    slug.includes('mutual-fund') ||
    slug.includes('gold-etf') ||
    slug.includes('dividend-reinvestment') ||
    slug.includes('passive-income')
  ) {
    return topicLinks.investing
  }
  if (slug.includes('epf') || slug.includes('retirement') || slug.includes('pension')) {
    return topicLinks.retirement
  }
  if (slug.includes('loan') || slug.includes('debt') || slug.includes('credit')) {
    return topicLinks.debt
  }
  if (/tax|itr/.test(category.toLowerCase())) return topicLinks.tax
  if (/invest|fund|sip/.test(category.toLowerCase())) return topicLinks.investing
  if (/retire|pension|epf/.test(category.toLowerCase())) return topicLinks.retirement
  if (/loan|debt|credit/.test(category.toLowerCase())) return topicLinks.debt
  return topicLinks.money
}
