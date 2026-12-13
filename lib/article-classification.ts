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
  const normalizedSlug = slug.toLowerCase()
  const normalizedCategory = category.toLowerCase()
  if (businessArticles.has(normalizedSlug) || normalizedCategory.includes('business')) return 'Business'
  if (
    techReviewArticles.has(normalizedSlug) ||
    /technology|tech review|appliance|consumer product/i.test(category)
  ) {
    return 'Tech Reviews'
  }
  return 'Money'
}

export function getArticleTopicLinks(slug: string, category = ''): ArticleTopicLink[] {
  const normalizedSlug = slug.toLowerCase()
  const normalizedCategory = category.toLowerCase()
  if (getArticleSection(normalizedSlug, category) === 'Business') return topicLinks.business
  if (getArticleSection(normalizedSlug, category) === 'Tech Reviews') return topicLinks.tech

  if (normalizedSlug === 'pm-shram-yogi-maandhan-yojana') {
    return topicLinks.government
  }
  if (
    normalizedSlug === 'file-itr-self-own' ||
    normalizedSlug === 'how-to-file-itr-online-india' ||
    normalizedSlug === 'upi-charges-2026'
  ) {
    return topicLinks.tax
  }
  if (
    normalizedSlug.includes('mutual-fund') ||
    normalizedSlug.includes('gold-etf') ||
    normalizedSlug.includes('dividend-reinvestment') ||
    normalizedSlug.includes('passive-income')
  ) {
    return topicLinks.investing
  }
  if (normalizedSlug.includes('epf') || normalizedSlug.includes('retirement') || normalizedSlug.includes('pension')) {
    return topicLinks.retirement
  }
  if (normalizedSlug.includes('loan') || normalizedSlug.includes('debt') || normalizedSlug.includes('credit')) {
    return topicLinks.debt
  }
  if (/tax|itr/.test(normalizedCategory)) return topicLinks.tax
  if (/invest|fund|sip/.test(normalizedCategory)) return topicLinks.investing
  if (/retire|pension|epf/.test(normalizedCategory)) return topicLinks.retirement
  if (/loan|debt|credit/.test(normalizedCategory)) return topicLinks.debt
  return topicLinks.money
}
