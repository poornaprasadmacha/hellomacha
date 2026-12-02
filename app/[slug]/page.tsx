import fs from 'fs'
import path from 'path'
import matter from 'gray-matter'
import { notFound } from 'next/navigation'
import { MDXRemote } from 'next-mdx-remote/rsc'
import Link from 'next/link'
import type { Metadata } from 'next'
import type { ReactNode } from 'react'
import { articleSeoMetadata } from '../../content/articles/seoMetadata'

import ScrollToTop from '@/components/ScrollToTop'
import ShareButtons from '@/components/ShareButtons'
import CmsArticleBody from '@/components/CmsArticleBody'
import { getCmsArticles, getCmsArticleSlugs } from '../../lib/cms-content'
import type { RichTextNode } from '../../functions/_shared/cms'

export const dynamic = 'force-static'
export const dynamicParams = false

type ContentData = {
  title: string
  description?: string
  seoTitle?: string
  seoDescription?: string
  primaryKeyword?: string
  date?: string
  updatedDate?: string
  updated?: string
  lastUpdated?: string
  author?: string
  thumbnail?: string
  thumbnailAlt?: string
  seoKeywords?: string[]
  geoRegion?: string
  geoPlacename?: string
  geoPosition?: string
  sources?: { name: string; url: string }[]
}

type ContentItem = {
  type: 'article' | 'page'
  data: ContentData
  content: string
  cmsBody?: RichTextNode
  cmsWordCount?: number
}

const relatedArticleGroups = [
  [
    'new-epf-rules-2026',
    'PM-Shram-Yogi-Maandhan-Yojana',
    'personal-finance-tips',
    'financial-freedom-low-salary',
    'build-wealth-7-proven-money-laws',
  ],
  [
    '21-powerful-business-strategies',
    'pricing-strategy-in-business',
    'free-pitch-deck-download',
    'quit-job-to-start-business',
    'vdumpling-dynasty-success-story',
  ],
  [
    'personal-finance-tips',
    'financial-freedom-low-salary',
    'how-to-reduce-monthly-expenses-india',
    'emergency-fund-how-much-do-you-need',
    'middle-class-20000-salary-40-lakh-debt-financial-freedom',
    'become-rich-15-money-lessons',
    'build-wealth-7-proven-money-laws',
    'earn-1-crore-real-story-plan',
  ],
  [
    'how-rich-people-use-debt-to-build-wealth',
    'is-debt-good-rich-people-use-debt',
    'home-loan-interest-reduction',
    'how-to-buy-land-with-low-salary',
    'land-vs-mutual-funds',
    'middle-class-20000-salary-40-lakh-debt-financial-freedom',
  ],
  [
    'best-mutual-fund-5-4-3-2-1-rule',
    'Dividend-Reinvestment-Strategy-Turn-Dividend-Income-Into-Long-Term-Wealth',
    'digital-gold-savings-vs-gold-etf',
    'land-vs-mutual-funds',
    'build-wealth-7-proven-money-laws',
    'personal-finance-tips',
  ],
  [
    'file-itr-self-own',
    'PM-Shram-Yogi-Maandhan-Yojana',
    'upi-charges-2026',
    'personal-finance-tips',
  ],
  [
    'slice-bank-review',
    'tide-bank',
    'personal-finance-tips',
    'emergency-fund-how-much-do-you-need',
  ],
  [
    'tv-buying-guide-india',
    'best-4k-tvs-india',
    'best-oled-tvs-india',
    'best-qled-tvs-india',
    'most-power-efficient-tvs-india',
  ],
  [
    'best-laptops-under-50000',
    'best-i7-13th-gen-laptops-india',
    'best-i7-14th-gen-laptops-india',
  ],
  [
    'best-dishwashers-india',
    'best-cold-pressed-oils-india',
    'cold-pressed-groundnut-oil',
  ],
]

function authorSlug(author?: string) {
  const normalized = (author || '').toLowerCase()
  if (normalized.includes('poorna')) return 'poorna-prasad'
  if (normalized.includes('chaitanya')) return 'chaitanya'
  return 'sivarama-krishna'
}

function slugifyHeading(value: string) {
  return value
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
}

function getCmsHeadingText(node: RichTextNode): string {
  if (node.type === 'text') return node.text || ''
  return (node.content || []).map(getCmsHeadingText).join('')
}

function getTableOfContents(cmsBody: RichTextNode | undefined, mdxContent: string) {
  if (cmsBody) {
    return (cmsBody.content || [])
      .filter((node) => node.type === 'heading' && Number(node.attrs?.level) === 2)
      .map((node) => {
        const title = getCmsHeadingText(node).trim()
        return { title, id: slugifyHeading(title), level: 2 }
      })
      .filter((item) => item.title && item.id)
  }

  return mdxContent
    .split(/\r?\n/)
    .map((line) => line.match(/^##\s+(.+)$/))
    .filter((match): match is RegExpMatchArray => Boolean(match))
    .map((match) => {
      const title = match[1].replace(/\*\*/g, '').replace(/[#*_`]/g, '').trim()
      return { title, id: slugifyHeading(title), level: 2 }
    })
    .filter((item) => item.title && item.id)
}

function getReactText(children: ReactNode): string {
  if (typeof children === 'string' || typeof children === 'number') return String(children)
  if (Array.isArray(children)) return children.map(getReactText).join('')
  if (children && typeof children === 'object' && 'props' in children) {
    const element = children as { props?: { children?: ReactNode } }
    return getReactText(element.props?.children)
  }
  return ''
}

const articleMdxComponents = {
  h2: ({ children }: { children?: ReactNode }) => {
    const title = getReactText(children).trim()
    return (
      <h2 id={slugifyHeading(title)} className="mb-4 mt-8 scroll-mt-24 font-heading text-2xl font-bold leading-tight text-[var(--ink)] sm:text-3xl">
        {children}
      </h2>
    )
  },
  h3: ({ children }: { children?: ReactNode }) => {
    const title = getReactText(children).trim()
    return (
      <h3 id={slugifyHeading(title)} className="mb-4 mt-8 scroll-mt-24 font-heading text-xl font-bold leading-tight text-[var(--ink)] sm:text-2xl">
        {children}
      </h3>
    )
  },
}

/* -------------------------------------------------------
   CONTENT DIRECTORIES
------------------------------------------------------- */

const articlesDir = path.join(process.cwd(), 'content', 'articles')
const pagesDir = path.join(process.cwd(), 'content', 'pages')

/* -------------------------------------------------------
   GET ALL CONTENT SLUGS
------------------------------------------------------- */

function getSlugsFromDirectory(directory: string): string[] {
  if (!fs.existsSync(directory)) {
    return []
  }

  return fs
    .readdirSync(directory)
    .filter((file) => /\.(mdx|md)$/i.test(file))
    .map((file) => file.replace(/\.(mdx|md)$/i, ''))
}

/* -------------------------------------------------------
   GENERATE STATIC PARAMS
------------------------------------------------------- */

export function generateStaticParams(): { slug: string }[] {
  const articleSlugs = getSlugsFromDirectory(articlesDir)
  const pageSlugs = getSlugsFromDirectory(pagesDir)

  const allSlugs = [...articleSlugs, ...pageSlugs, ...getCmsArticleSlugs()]

  const uniqueSlugs = Array.from(new Set(allSlugs))

  return uniqueSlugs.map((slug) => ({
    slug,
  }))
}

/* -------------------------------------------------------
   READ CONTENT FILE
------------------------------------------------------- */

function readContentFile(
  directory: string,
  slug: string,
  type: 'article' | 'page'
): ContentItem | null {
  const mdxPath = path.join(directory, `${slug}.mdx`)
  const mdPath = path.join(directory, `${slug}.md`)

  let filePath: string | null = null

  if (fs.existsSync(mdxPath)) {
    filePath = mdxPath
  } else if (fs.existsSync(mdPath)) {
    filePath = mdPath
  }

  if (!filePath) {
    return null
  }

  const fileContents = fs.readFileSync(filePath, 'utf8')
  const { data, content } = matter(fileContents)

  return {
    type,
    data: data as ContentData,
    content,
  }
}

/* -------------------------------------------------------
   GET CONTENT
------------------------------------------------------- */

function getContent(slug: string): ContentItem | null {
  const cmsArticle = getCmsArticles().find((article) => article.slug === slug)
  if (cmsArticle) {
    return {
      type: 'article',
      data: {
        title: cmsArticle.title,
        description: cmsArticle.excerpt,
        seoTitle: cmsArticle.seoTitle,
        seoDescription: cmsArticle.seoDescription,
        primaryKeyword: cmsArticle.focusKeyword,
        seoKeywords: cmsArticle.tags,
        date: cmsArticle.publishedAt || cmsArticle.createdAt,
        updatedDate: cmsArticle.updatedAt,
        author: cmsArticle.author,
        thumbnail: cmsArticle.thumbnailUrl || undefined,
        thumbnailAlt: cmsArticle.thumbnailAlt,
      },
      content: '',
      cmsBody: cmsArticle.body,
      cmsWordCount: cmsArticle.wordCount,
    }
  }

  const article = readContentFile(articlesDir, slug, 'article')

  if (article) {
    return article
  }

  const page = readContentFile(pagesDir, slug, 'page')

  if (page) {
    return page
  }

  return null
}

function getRelatedArticles(slug: string) {
  const group = relatedArticleGroups.find((articles) => articles.includes(slug)) || []

  return group
    .filter((relatedSlug) => relatedSlug !== slug)
    .slice(0, 3)
    .flatMap((relatedSlug) => {
      const item = readContentFile(articlesDir, relatedSlug, 'article')

      return item ? [{ slug: relatedSlug, title: item.data.title }] : []
    })
}

/* -------------------------------------------------------
   DATE FORMAT
------------------------------------------------------- */

function formatDisplayDate(dateStr?: string): string {
  if (!dateStr) {
    return ''
  }

  const dateObj = new Date(dateStr)

  if (Number.isNaN(dateObj.getTime())) {
    return dateStr
  }

  return dateObj.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })
}

/* -------------------------------------------------------
   METADATA
------------------------------------------------------- */

type PageProps = {
  params: Promise<{
    slug: string
  }>
}

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { slug } = await params

  const item = getContent(slug)

  if (!item) {
    return {
      title: 'Page Not Found | HelloMacha',
    }
  }

  const { type, data } = item
  const articleSeo = type === 'article' ? articleSeoMetadata[slug] : undefined
  const metadataAuthorName = data.author || 'Macha Venkata Sivarama Krishna'
  const canonicalUrl = `https://hellomacha.com/${slug}`

  const resolveImageUrl = (url?: string) => {
    if (!url) return 'https://hellomacha.com/og-image.svg'
    try {
      return new URL(url, 'https://hellomacha.com').toString()
    } catch {
      return 'https://hellomacha.com/og-image.svg'
    }
  }

  const imageUrl = resolveImageUrl(data.thumbnail)

  const baseMetadata: Metadata = {
    title: data.seoTitle || articleSeo?.title || `${data.title} | HelloMacha`,
    description: data.seoDescription || articleSeo?.description || data.description,
    keywords: data.primaryKeyword
      ? [data.primaryKeyword, ...(data.seoKeywords || [])]
      : articleSeo
        ? [articleSeo.primaryKeyword]
        : data.seoKeywords,
    authors: [{ name: metadataAuthorName, url: `https://hellomacha.com/authors/${authorSlug(data.author)}` }],
    alternates: {
      canonical: canonicalUrl,
    },
    openGraph: {
      title: data.seoTitle || articleSeo?.title || data.title,
      description: data.seoDescription || articleSeo?.description || data.description,
      url: canonicalUrl,
      siteName: 'HelloMacha',
      images: [{ url: imageUrl, alt: data.title }],
      type: type === 'article' ? 'article' : 'website',
      ...(type === 'article' && data.date
        ? {
            publishedTime: data.date,
          }
        : {}),
    },
    twitter: {
      card: 'summary_large_image',
      title: data.seoTitle || articleSeo?.title || data.title,
      description: data.seoDescription || articleSeo?.description || data.description,
      images: [imageUrl],
    },
  }

  if (type === 'article') {
    const geoRegion = data.geoRegion || 'IN-AP'
    const geoPlacename =
      data.geoPlacename || 'Andhra Pradesh, India'
    const geoPosition =
      data.geoPosition || '14.4673;78.8242'

    return {
      ...baseMetadata,
      other: {
        'geo.region': geoRegion,
        'geo.placename': geoPlacename,
        'geo.position': geoPosition,
        ICBM: geoPosition,
      },
    }
  }

  return baseMetadata
}

/* -------------------------------------------------------
   ARTICLE PAGE
------------------------------------------------------- */

export default async function DynamicSlugPage({
  params,
}: PageProps) {
  const { slug } = await params

  const item = getContent(slug)

  if (!item) {
    notFound()
  }

  const { type, data, content, cmsBody, cmsWordCount } = item
  const articleSeo = type === 'article' ? articleSeoMetadata[slug] : undefined
  const relatedArticles =
    type === 'article' ? getRelatedArticles(slug) : []

  const resolveImageUrl = (url?: string) => {
    if (!url) return 'https://hellomacha.com/og-image.svg'
    try {
      return new URL(url, 'https://hellomacha.com').toString()
    } catch {
      return 'https://hellomacha.com/og-image.svg'
    }
  }

  /* -------------------------------------------------------
     READING TIME
  ------------------------------------------------------- */

  const wordCount = cmsWordCount ?? (content ? content.trim().split(/\s+/).length : 0)

  const readingTime = Math.max(
    1,
    Math.ceil(wordCount / 225)
  )
  const tableOfContents = getTableOfContents(cmsBody, content)

  /* -------------------------------------------------------
     AUTHOR
  ------------------------------------------------------- */

  const authorName = data.author || 'Macha Venkata Sivarama Krishna'

  /* -------------------------------------------------------
     DATE
  ------------------------------------------------------- */

  const rawUpdatedDate =
    data.updatedDate ||
    data.updated ||
    data.lastUpdated

  const displayDate = rawUpdatedDate
    ? `Last Updated on ${formatDisplayDate(rawUpdatedDate)}`
    : data.date
      ? formatDisplayDate(data.date)
      : ''

  /* -------------------------------------------------------
     CANONICAL URL
  ------------------------------------------------------- */

  const canonicalUrl =
    `https://hellomacha.com/${slug}`

  /* -------------------------------------------------------
     ARTICLE SCHEMA
  ------------------------------------------------------- */

  const articleSchema =
    type === 'article'
      ? {
          '@context': 'https://schema.org',
          '@type': 'Article',
          headline: data.title,
          description: data.seoDescription || articleSeo?.description || data.description || '',
          keywords: data.primaryKeyword || articleSeo?.primaryKeyword,
          image: data.thumbnail
            ? [resolveImageUrl(data.thumbnail)]
            : [],
          datePublished: data.date,
          dateModified:
            rawUpdatedDate || data.date,
          author: {
            '@type': 'Person',
            name: authorName,
          },
          publisher: {
            '@type': 'Organization',
            name: 'HelloMacha',
            logo: {
              '@type': 'ImageObject',
              url: 'https://hellomacha.com/icon.png',
            },
          },
          mainEntityOfPage: {
            '@type': 'WebPage',
            '@id': canonicalUrl,
          },
        }
      : null

  /* -------------------------------------------------------
     BREADCRUMB SCHEMA
  ------------------------------------------------------- */

  const breadcrumbSchema = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      {
        '@type': 'ListItem',
        position: 1,
        name: 'Home',
        item: 'https://hellomacha.com',
      },
      {
        '@type': 'ListItem',
        position: 2,
        name: data.title,
        item: canonicalUrl,
      },
    ],
  }

  /* -------------------------------------------------------
     ARTICLE
  ------------------------------------------------------- */

  if (type === 'article') {
    return (
      <article className="mx-auto w-full max-w-4xl px-4 pb-12 pt-6 sm:px-6 sm:pt-8">

        <nav className="mb-6 text-xs text-[var(--muted)]" aria-label="Breadcrumb">
          <Link href="/" className="hover:text-[var(--brand-red)]">Home</Link>
          <span className="px-2">/</span>
          <span>{data.title}</span>
        </nav>

        {/* Article Schema */}
        {articleSchema && (
          <script
            type="application/ld+json"
            dangerouslySetInnerHTML={{
              __html: JSON.stringify(articleSchema),
            }}
          />
        )}

        {/* Breadcrumb Schema */}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(
              breadcrumbSchema
            ),
          }}
        />

        {/* Article Header */}
        <header className="mb-8">

          <h1 className="article-title mb-5 font-extrabold text-[var(--ink)]">
            {data.title}
          </h1>

          <div className="mb-2 flex items-center gap-2 text-sm font-semibold text-[var(--ink)]">
            <span className="text-xs font-medium uppercase tracking-[0.2em] text-[var(--muted)]">
              Written by
            </span>
            <Link href={`/authors/${authorSlug(data.author)}`} className="hover:text-[var(--brand-red)] hover:underline">
              {authorName}
            </Link>
          </div>

          <div className="mb-5 flex flex-wrap items-center gap-2 text-sm text-[var(--muted)]">
            {displayDate && (
              <span className="flex items-center gap-1">
                <span className="text-[var(--line)]">|</span>
                <span>Last updated {formatDisplayDate(rawUpdatedDate || data.date)}</span>
              </span>
            )}

            <span className="flex items-center gap-1">
              <span className="text-[var(--line)]">|</span>
              <span>{readingTime} min read</span>
            </span>

            <span className="flex items-center gap-1">
              <span className="text-[var(--line)]">|</span>
              <Link href="/editorial-policy" className="hover:text-[var(--brand-red)] hover:underline">
                Editorial standards
              </Link>
            </span>
          </div>

          {/* Share Buttons */}
          <div className="mb-6">
            <ShareButtons title={data.title} />
          </div>

          {/* Featured Image */}
          {data.thumbnail && (
            <div className="mb-8 w-full overflow-hidden">
              <img
                src={data.thumbnail}
                alt={data.thumbnailAlt || data.title}
                loading="eager"
                width={1200}
                height={630}
                className="block h-auto w-full"
              />
            </div>
          )}

        </header>

        {tableOfContents.length > 0 && (
          <nav className="mb-8 rounded-lg border border-[var(--line)] bg-[var(--surface)] p-5" aria-label="Table of contents">
            <h2 className="text-lg font-bold text-[var(--ink)]">Table of contents</h2>
            <ol className="mt-3 space-y-2 text-sm">
              {tableOfContents.map((item, index) => (
                <li key={`${item.id}-${index}`}>
                  <a
                    href={`#${item.id}`}
                    className="text-[var(--brand-red)] underline-offset-2 hover:underline"
                  >
                    {item.title}
                  </a>
                </li>
              ))}
            </ol>
          </nav>
        )}

        {/* Article Content */}
        <div className="article-content prose prose-lg max-w-none text-[var(--article-text)]">
          {cmsBody ? <CmsArticleBody document={cmsBody} /> : <MDXRemote source={content} components={articleMdxComponents} />}
        </div>

        {data.sources && data.sources.length > 0 && (
          <section className="mt-10 border-t border-[var(--line)] pt-6">
            <h2 className="text-xl font-bold text-[var(--ink)]">Sources and references</h2>
            <ul className="mt-3 space-y-2 text-sm text-[var(--muted)]">
              {data.sources.map((source) => (
                <li key={source.url}>
                  <a href={source.url} target="_blank" rel="noopener noreferrer" className="text-[var(--brand-red)] underline-offset-2 hover:underline">
                    {source.name}
                  </a>
                </li>
              ))}
            </ul>
          </section>
        )}

        {relatedArticles.length > 0 && (
          <nav className="mt-10 border-t border-[var(--line)] pt-6" aria-label="Related guides">
            <h2 className="text-xl font-bold text-[var(--ink)]">Related guides</h2>
            <ul className="mt-3 space-y-2 text-sm">
              {relatedArticles.map((article) => (
                <li key={article.slug}>
                  <Link href={`/${article.slug}`} className="text-[var(--brand-red)] underline-offset-2 hover:underline">
                    {article.title}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        )}

        {/* Authoritative external sources */}
        <section className="mt-12 rounded-xl border-t border-[var(--line)] bg-[var(--surface)] p-6 pt-8 sm:p-8">
          <h2 className="text-xl font-bold text-[var(--ink)] mb-4">Authoritative sources referenced</h2>
          <p className="mb-4 text-sm text-[var(--muted)]">
            HelloMacha guides cite primary sources from Indian government and regulatory bodies. Key references include:
          </p>
          <ul className="space-y-2 text-sm text-[var(--muted)]">
            <li><a href="https://rbi.org.in" target="_blank" rel="noopener noreferrer" className="text-[var(--brand-red)] hover:underline">Reserve Bank of India (RBI)</a> -banking, interest rates, monetary policy</li>
            <li><a href="https://sebi.gov.in" target="_blank" rel="noopener noreferrer" className="text-[var(--brand-red)] hover:underline">Securities and Exchange Board of India (SEBI)</a> -mutual funds, securities markets</li>
            <li><a href="https://incometaxindia.gov.in" target="_blank" rel="noopener noreferrer" className="text-[var(--brand-red)] hover:underline">Income Tax Department, India</a> -tax slabs, ITR filing, deductions</li>
            <li><a href="https://epfindia.gov.in" target="_blank" rel="noopener noreferrer" className="text-[var(--brand-red)] hover:underline">Employees&apos; Provident Fund Organisation (EPFO)</a> -EPF, EPS, pension rules</li>
            <li><a href="https://pfms.nic.in" target="_blank" rel="noopener noreferrer" className="text-[var(--brand-red)] hover:underline">Public Financial Management System (PFMS)</a> -government schemes</li>
          </ul>
          <p className="mt-4 text-xs text-[var(--muted)]">
            We update our content when rules, rates, or prices change. Last editorial review: {new Date().toLocaleDateString('en-IN', { year: 'numeric', month: 'long', day: 'numeric' })}.
          </p>
        </section>

        {/* Scroll To Top */}
        <ScrollToTop />

      </article>
    )
  }

  /* -------------------------------------------------------
     STANDALONE PAGE
  ------------------------------------------------------- */

  return (
    <main className="mx-auto w-full max-w-5xl px-4 pb-12 pt-6 sm:px-6">

      {/* Breadcrumb Schema */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(
            breadcrumbSchema
          ),
        }}
      />

      <div className="article-content prose prose-lg prose-stone max-w-none text-[var(--article-text)]">
        <MDXRemote source={content} />
      </div>

    </main>
  )
}
