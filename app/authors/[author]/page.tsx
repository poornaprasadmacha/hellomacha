import fs from 'fs'
import path from 'path'
import matter from 'gray-matter'
import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import ContactEmail from '../../../components/ContactEmail'

type AuthorTopic = {
  label: string
  href: string
}

type AuthorProfile = {
  name: string
  focus: string
  bio: string
  philosophy: string
  expectations: string
  topics: AuthorTopic[]
  articles: string[]
}

const authors: Record<string, AuthorProfile> = {
  'sivarama-krishna': {
    name: 'Macha Venkata Sivarama Krishna',
    focus: 'Personal finance, investing, money habits, and long-term wealth building for Indian readers.',
    bio: 'Macha Venkata Sivarama Krishna is the founder and lead researcher at HelloMacha. With over a decade of experience in financial technology and personal finance writing, he specialises in translating complex financial concepts into practical, everyday guidance for Indian households. His work focuses on budgeting, debt management, long-term investing, and the financial decisions that shape everyday life in India.',
    philosophy: 'Macha Venkata Sivarama Krishna aims to ground financial guides in primary sources such as scheme documents, RBI notifications, fund fact sheets, and official portals. His approach is practical: explain compound interest, tax rules, and inflation in terms Indian households can use, while stating assumptions and avoiding promises of guaranteed outcomes.',
    expectations: 'Financial guides aim to use primary and official sources, label estimates and assumptions, and show calculations in rupees. Articles are updated when important rules, rates, or terms change. Some articles contain affiliate or referral links; any commission or reward does not determine editorial conclusions.',
    topics: [
      { label: 'Personal finance', href: '/topics/finance' },
      { label: 'Mutual funds and SIPs', href: '/topics/mutual-funds' },
      { label: 'Retirement planning', href: '/topics/retirement' },
      { label: 'Loans and debt', href: '/topics/loans' },
      { label: 'Tax and compliance', href: '/topics/tax' },
      { label: 'Government schemes', href: '/topics/government-schemes' },
    ],
    articles: ['Personal finance and budgeting', 'Mutual funds and SIP investing', 'Debt, loans, and financial decisions', 'Practical wealth-building plans'],
  },
  'poorna-prasad': {
    name: 'Poorna Prasad',
    focus: 'Technology and home-product research that helps Indian buyers compare features, value, and everyday usability.',
    bio: 'Poorna Prasad researches technology and home-product guides for HelloMacha, including televisions, laptops, kitchen appliances, and everyday tech. Her guides compare specifications, pricing, availability, and practical considerations for Indian households.',
    philosophy: 'Poorna Prasad focuses product research on the factors Indian buyers can verify and compare, such as specifications, warranty, availability, service support, and price. Guides distinguish published product information from firsthand testing; real-world performance claims are made only when supported by testing or evidence.',
    expectations: 'Buying guides should explain what was compared, the sources used, and whether hands-on testing was performed. Prices and availability can change, so readers should confirm current details with the seller or manufacturer. Some articles contain affiliate or referral links; commercial relationships do not determine the guide’s conclusions.',
    topics: [
      { label: 'Television buying guide (4K, QLED, OLED)', href: '/tv-buying-guide-india' },
      { label: 'Power-efficient TVs in India', href: '/most-power-efficient-tvs-india' },
      { label: 'Laptops under ₹50,000', href: '/best-laptops-under-50000' },
      { label: 'Home appliances (Dishwashers)', href: '/best-dishwashers-india' },
      { label: 'Kitchen essentials (Cold-pressed oils)', href: '/best-cold-pressed-oils-india' },
    ],
    articles: ['Technology buying guides', 'Televisions and laptops', 'Home appliances', 'Product research and comparisons'],
  },
  chaitanya: {
    name: 'Chaitanya',
    focus: 'Business strategy, entrepreneurship, pricing, and founder stories for people building practical businesses.',
    bio: 'Chaitanya writes about business strategy, entrepreneurship, and pricing for HelloMacha. His articles cover practical business decisions, founder experiences, and the operational choices that shape growing companies. He focuses on real examples and actionable frameworks rather than abstract theory.',
    philosophy: 'Chaitanya builds his articles around real decisions rather than frameworks. He studies how founders actually price, hire, and grow -then distils the patterns into checklists and trade-offs a reader can apply this week. His writing favours concrete numbers and documented outcomes over abstraction, and every strategy piece ends with the operational steps that make the idea executable.',
    expectations: 'Every business guide names its assumptions and points to the evidence behind the strategy -case studies, data, or documented founder experiences. Chaitanya avoids one-size-fits-all advice: each framework comes with its trade-offs and the situations where it breaks. Articles are updated when market conditions, costs, or rules affect the advice, and readers are invited to challenge the reasoning.',
    topics: [
      { label: 'Business strategy', href: '/21-powerful-business-strategies' },
      { label: 'Entrepreneurship', href: '/quit-job-to-start-business' },
      { label: 'Pricing and customer psychology', href: '/pricing-strategy-in-business' },
      { label: 'Founder stories', href: '/vdumpling-dynasty-success-story' },
    ],
    articles: ['Business strategy', 'Entrepreneurship', 'Pricing and customer psychology', 'Founder stories'],
  },
}

export function generateStaticParams() {
  return Object.keys(authors).map((author) => ({ author }))
}

export const dynamicParams = false

export async function generateMetadata({ params }: { params: Promise<{ author: string }> }): Promise<Metadata> {
  const { author } = await params
  const profile = authors[author]
  if (!profile) return {}
  return {
    title: `${profile.name} | HelloMacha`,
    description: `${profile.name} writes for HelloMacha about ${profile.focus.toLowerCase()}. Explore practical guides, research, and expert commentary on personal finance, technology, and business.`,
    alternates: { canonical: `https://hellomacha.com/authors/${author}` },
    openGraph: {
      title: `${profile.name} | HelloMacha`,
      description: profile.focus,
      url: `https://hellomacha.com/authors/${author}`,
      siteName: 'HelloMacha',
      images: [{ url: 'https://hellomacha.com/og-image.png', width: 1200, height: 630, alt: `${profile.name} | HelloMacha` }],
      type: 'profile',
      locale: 'en_IN',
    },
  }
}

function getArticlesForAuthor(authorSlugKey: string) {
  const articlesDirectory = path.join(process.cwd(), 'content/articles')
  if (!fs.existsSync(articlesDirectory)) return []

  const matchesAuthor = (rawAuthor: string) => {
    const normalized = rawAuthor.toLowerCase()
    if (authorSlugKey === 'poorna-prasad') return normalized.includes('poorna')
    if (authorSlugKey === 'chaitanya') return normalized.includes('chaitanya')
    return (
      normalized === 'srkmacha' ||
      normalized.includes('sivarama') ||
      normalized.includes('macha venkata') ||
      normalized === ''
    )
  }

  return fs
    .readdirSync(articlesDirectory)
    .filter((file) => file.endsWith('.mdx') || file.endsWith('.md'))
    .map((file) => {
      const slug = file.replace(/\.mdx?$/, '')
      const { data } = matter(fs.readFileSync(path.join(articlesDirectory, file), 'utf8'))
      return {
        slug,
        title: typeof data.title === 'string' ? data.title : slug,
        description: typeof data.description === 'string' ? data.description : '',
        date: typeof data.date === 'string' ? data.date : '',
        author: typeof data.author === 'string' ? data.author : '',
      }
    })
    .filter((item) => matchesAuthor(item.author))
    .sort((a, b) => (Date.parse(b.date || '') || 0) - (Date.parse(a.date || '') || 0))
    .slice(0, 12)
}

export default async function AuthorPage({ params }: { params: Promise<{ author: string }> }) {
  const { author } = await params
  const profile = authors[author]
  if (!profile) notFound()
  const recentArticles = getArticlesForAuthor(author)

  const personSchema = {
    '@context': 'https://schema.org',
    '@type': 'Person',
    name: profile.name,
    url: `https://hellomacha.com/authors/${author}`,
    worksFor: { '@type': 'Organization', name: 'HelloMacha', url: 'https://hellomacha.com' },
    knowsAbout: profile.articles,
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-5 sm:py-12">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(personSchema).replace(/</g, '\\u003c') }} />
      <nav className="mb-6 text-xs text-[var(--muted)]" aria-label="Breadcrumb">
        <Link href="/" className="hover:text-[var(--brand-red)]">Home</Link>
        <span className="px-2">/</span>
        <Link href="/about" className="hover:text-[var(--brand-red)]">Editorial Team</Link>
        <span className="px-2">/</span>
        <span>{profile.name}</span>
      </nav>
      <h1 className="font-heading text-4xl font-bold text-[var(--ink)] sm:text-5xl">{profile.name}</h1>
      <p className="mt-5 max-w-2xl text-lg leading-relaxed text-[var(--muted)]">{profile.focus}</p>

      <div className="mt-10 divide-y divide-[var(--line)] border-t border-[var(--line)]">
        <section className="py-8">
          <h2 className="text-xl font-bold text-[var(--ink)]">About the author</h2>
          <p className="mt-3 text-base leading-relaxed text-[var(--muted)] sm:text-sm">{profile.bio}</p>
        </section>

        <section className="py-8">
          <h2 className="text-xl font-bold text-[var(--ink)]">Writing philosophy</h2>
          <p className="mt-3 text-base leading-relaxed text-[var(--muted)] sm:text-sm">{profile.philosophy}</p>
        </section>

        <section className="py-8">
          <h2 className="text-xl font-bold text-[var(--ink)]">Focus areas</h2>
          <ul className="mt-4 grid gap-3 text-base leading-relaxed text-[var(--muted)] sm:grid-cols-2 sm:text-sm">
            {profile.articles.map((area) => <li key={area}>{area}</li>)}
          </ul>
        </section>

        <section className="py-8">
          <h2 className="text-xl font-bold text-[var(--ink)]">What to expect from our guides</h2>
          <p className="mt-3 text-base leading-relaxed text-[var(--muted)] sm:text-sm">{profile.expectations}</p>
          <ul className="mt-5 space-y-3 text-base leading-relaxed text-[var(--muted)] sm:text-sm">
            <li className="flex gap-3">
              <span className="font-semibold text-[var(--brand-red)]">Source-first</span>
              <span>Primary and official sources are cited wherever facts, rates, or rules are stated.</span>
            </li>
            <li className="flex gap-3">
              <span className="font-semibold text-[var(--brand-red)]">India context</span>
              <span>Every guide is written for Indian readers, with local prices, schemes, and regulations in mind.</span>
            </li>
            <li className="flex gap-3">
              <span className="font-semibold text-[var(--brand-red)]">Kept current</span>
              <span>Articles are updated when facts, rules, or prices change, and corrections are welcomed.</span>
            </li>
          </ul>
        </section>

        <section className="py-8">
          <h2 className="text-xl font-bold text-[var(--ink)]">Recent published guides</h2>
          <p className="mt-3 text-base leading-relaxed text-[var(--muted)] sm:text-sm">
            Browse verified articles researched and published under {profile.name}&apos;s byline on HelloMacha.
          </p>
          {recentArticles.length > 0 ? (
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              {recentArticles.map((article) => (
                <Link
                  key={article.slug}
                  href={`/${article.slug}`}
                  className="group rounded-lg border border-[var(--line)] bg-[var(--surface)] p-4 transition hover:border-[var(--brand-red)]"
                >
                  <p className="text-base font-semibold text-[var(--ink)] group-hover:text-[var(--brand-red)] sm:text-sm">{article.title}</p>
                  {article.description && (
                    <p className="mt-1 line-clamp-2 text-sm leading-relaxed text-[var(--muted)] sm:text-xs">{article.description}</p>
                  )}
                </Link>
              ))}
            </div>
          ) : (
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              {profile.topics.map((topic) => (
                <Link key={topic.href} href={topic.href} className="inline-flex min-h-12 items-center border border-[var(--line)] bg-[var(--surface)] px-4 py-3 text-base font-medium text-[var(--ink)] transition hover:border-[var(--brand-red)] hover:text-[var(--brand-red)] sm:text-sm">
                  {topic.label}
                </Link>
              ))}
            </div>
          )}
        </section>

        <section className="py-8">
          <h2 className="text-xl font-bold text-[var(--ink)]">Articles by topic</h2>
          <p className="mt-3 text-base leading-relaxed text-[var(--muted)] sm:text-sm">
            Explore the topic libraries and categories covered by {profile.name}.
          </p>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {profile.topics.map((topic) => (
              <Link key={topic.href} href={topic.href} className="inline-flex min-h-12 items-center border border-[var(--line)] bg-[var(--surface)] px-4 py-3 text-base font-medium text-[var(--ink)] transition hover:border-[var(--brand-red)] hover:text-[var(--brand-red)] sm:text-sm">
                {topic.label}
              </Link>
            ))}
          </div>
        </section>

        <section className="py-8">
          <h2 className="text-xl font-bold text-[var(--ink)]">How we work</h2>
          <p className="mt-3 text-base leading-relaxed text-[var(--muted)] sm:text-sm">
            Every article on HelloMacha follows our editorial policy. We use primary and official sources wherever possible, label estimates and assumptions, and update content when facts, rules, or prices change.
          </p>
          <Link href="/editorial-policy" className="mt-3 inline-flex min-h-12 items-center text-base font-semibold text-[var(--brand-red)] hover:underline sm:text-sm">
            Read our editorial policy
          </Link>
        </section>
      </div>

      <p className="mt-8 text-sm text-[var(--muted)]">
        Have questions or corrections for {profile.name}?{' '}
        <ContactEmail className="font-semibold text-[var(--brand-red)] hover:underline" />.
      </p>
    </div>
  )
}