import fs from 'fs'
import path from 'path'
import matter from 'gray-matter'
import type { Metadata } from 'next'
import ArticleClient from './ArticleClient'
import Link from 'next/link'
import { getCmsArticles } from '../lib/cms-content'

export const dynamic = 'force-static'

export const metadata: Metadata = {
  title: 'HelloMacha | Financial Tips & Tech Reviews',
  description:
    'Practical insight for everyday decisions. Actionable guides, clear recommendations, and honest reviews to help you decide faster.',
  alternates: {
    canonical: 'https://hellomacha.com/',
  },
  openGraph: {
    title: 'HelloMacha | Financial Tips & Tech Reviews',
    description:
      'Practical insight for everyday decisions. Actionable guides, clear recommendations, and honest reviews to help you decide faster.',
    url: 'https://hellomacha.com/',
    siteName: 'HelloMacha',
    type: 'website',
    locale: 'en_IN',
    images: [{ url: 'https://hellomacha.com/og-image.png', width: 1200, height: 630, alt: 'HelloMacha practical guides and financial tools' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'HelloMacha | Financial Tips & Tech Reviews',
    description:
      'Practical insight for everyday decisions. Actionable guides, clear recommendations, and honest reviews to help you decide faster.',
    images: [{ url: 'https://hellomacha.com/og-image.png', width: 1200, height: 630, alt: 'HelloMacha practical guides and financial tools' }],
    site: '@hellomacha',
    creator: '@hellomacha',
  },
}

export interface ArticleMeta {
  slug: string
  title: string
  thumbnail: string
  date?: string
  description: string
  author?: string
  category?: string
  readingTime?: number
}

function getArticles(): ArticleMeta[] {
  const articlesDirectory = path.join(process.cwd(), 'content/articles')

  if (!fs.existsSync(articlesDirectory)) {
    return []
  }

  const fileNames = fs.readdirSync(articlesDirectory)

  const articles = fileNames
    .filter((fileName) => fileName.endsWith('.mdx') || fileName.endsWith('.md'))
    .map((fileName) => {
      const slug = fileName.replace(/\.mdx?$/, '')
      const fullPath = path.join(articlesDirectory, fileName)
      const fileContents = fs.readFileSync(fullPath, 'utf8')
      const { data, content } = matter(fileContents)
      const wordCount = content ? content.trim().split(/\s+/).length : 0
      const readingTime = Math.max(1, Math.ceil(wordCount / 225))

      return {
        slug,
        title: data.title || 'Untitled Article',
        thumbnail: data.thumbnail || '/icon.png',
        date: typeof data.date === 'string' ? data.date : undefined,
        description: data.description || '',
        author: typeof data.author === 'string' ? data.author : undefined,
        category: typeof data.category === 'string' ? data.category : undefined,
        readingTime,
      }
    })

  const cmsArticles = getCmsArticles()
    .filter((article) => !article.noindex)
    .map((article) => ({
    slug: article.slug,
    title: article.title,
    thumbnail: article.thumbnailUrl || '/icon.png',
    date: article.publishedAt || undefined,
    description: article.excerpt,
    author: article.author,
    category: article.category,
    readingTime: Math.max(1, Math.ceil(article.wordCount / 225)),
  }))

  return [...articles, ...cmsArticles].sort((a, b) => {
    const dateA = a.date ? Date.parse(a.date) : 0
    const dateB = b.date ? Date.parse(b.date) : 0
    return (Number.isFinite(dateB) ? dateB : 0) - (Number.isFinite(dateA) ? dateA : 0)
  })
}

export default function HomePage() {
  const articles = getArticles()

  return (
    <div className="pb-16">
      <ArticleClient articles={articles} />
      <section className="mt-12 border-t border-[var(--line)] pt-12">
        <div className="mx-auto max-w-5xl px-4 sm:px-5">
          <h2 className="font-heading text-3xl font-semibold text-[var(--ink)] sm:text-4xl">Why HelloMacha</h2>
          <p className="mt-4 max-w-2xl text-lg leading-relaxed text-[var(--muted)]">
            We exist to help Indian families make better money and buying choices without guessing. Every guide starts from primary records - RBI circulars, SEBI rules, the Income Tax Act, government portals, and manufacturer specs - explained in plain language.
          </p>
          <p className="mt-4 max-w-2xl text-lg leading-relaxed text-[var(--muted)]">
            From EPF rules and mutual fund taxes to bank FDs, home loans, and appliances, we cover decisions that actually hit your monthly budget, and update pages when rates or rules change.
          </p>
          <dl className="mt-8 divide-y divide-[var(--line)] border-y border-[var(--line)]">
            <div className="grid gap-2 py-5 sm:grid-cols-[14rem_1fr] sm:gap-6">
              <dt className="text-base font-bold text-[var(--ink)]">Source-first writing</dt>
              <dd className="text-base leading-relaxed text-[var(--muted)]">
                Every claim links back to primary documents - RBI notices, SEBI guidelines, tax circulars, and manufacturer datasheets - so you can verify numbers yourself.
              </dd>
            </div>
            <div className="grid gap-2 py-5 sm:grid-cols-[14rem_1fr] sm:gap-6">
              <dt className="text-base font-bold text-[var(--ink)]">Actionable checklists</dt>
              <dd className="text-base leading-relaxed text-[var(--muted)]">
                Guides focus on exact steps: which form applies, what hidden bank or policy fees to watch, what documents to keep, and how alternatives compare.
              </dd>
            </div>
            <div className="grid gap-2 py-5 sm:grid-cols-[14rem_1fr] sm:gap-6">
              <dt className="text-base font-bold text-[var(--ink)]">Built for Indian realities</dt>
              <dd className="text-base leading-relaxed text-[var(--muted)]">
                Tax brackets, EPF limits, DICGC cover, rupee inflation, and city housing costs are modeled specifically for India rather than copied from global blogs.
              </dd>
            </div>
          </dl>
          <div className="mt-8 pt-2">
            <h3 className="text-lg font-bold text-[var(--ink)]">Our editorial standard</h3>
            <ul className="mt-4 space-y-2 text-base leading-relaxed text-[var(--muted)] sm:text-sm">
              <li className="flex items-start gap-2"><span className="text-[var(--brand-red)]">→</span> Primary sources over recycled summaries</li>
              <li className="flex items-start gap-2"><span className="text-[var(--brand-red)]">→</span> Estimates, risks, and assumptions labeled clearly</li>
              <li className="flex items-start gap-2"><span className="text-[var(--brand-red)]">→</span> Affiliate or referral links disclosed plainly on every review</li>
              <li className="flex items-start gap-2"><span className="text-[var(--brand-red)]">→</span> Corrections published promptly whenever facts or rates change</li>
            </ul>
            <Link href="/editorial-policy" className="mt-3 inline-flex min-h-12 items-center text-base font-semibold text-[var(--brand-red)] hover:underline sm:text-sm">
              Read our full editorial policy
            </Link>
          </div>
        </div>
      </section>
    </div>
  )
}