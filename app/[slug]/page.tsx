import fs from 'fs'
import path from 'path'
import matter from 'gray-matter'
import { notFound } from 'next/navigation'
import { MDXRemote } from 'next-mdx-remote/rsc'
import remarkGfm from 'remark-gfm'
import Link from 'next/link'
import type { Metadata } from 'next'
import type { ImgHTMLAttributes, ReactNode, TableHTMLAttributes } from 'react'
import { articleSeoMetadata } from '../../content/articles/seoMetadata'

import ScrollToTop from '@/components/ScrollToTop'
import ShareButtons from '@/components/ShareButtons'
import CmsArticleBody from '@/components/CmsArticleBody'
import RentalYieldCalculator from '@/components/RentalYieldCalculator'
import { getCmsArticles, getCmsArticleSlugs } from '../../lib/cms-content'
import type { RichTextNode } from '../../functions/_shared/cms'
import {
  formatArticleAuthor,
  formatArticleDate,
  getArticleSection,
  getArticleTopicLinks,
} from '../../lib/article-classification'
import { getResponsiveBloggerImageSources } from '../../lib/responsive-image-url'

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
  category?: string
  tags?: string[]
  thumbnail?: string
  thumbnailAlt?: string
  thumbnailCredit?: string
  seoKeywords?: string[]
  geoRegion?: string
  geoPlacename?: string
  geoPosition?: string
  sources?: { name: string; url: string }[]
  authorCredentials?: string
  reviewer?: string
  reviewerCredentials?: string
  lastUpdatedDate?: string
  faqs?: { question: string; answer: string }[]
  affiliateDisclosure?: boolean
  canonicalUrl?: string
  noindex?: boolean
  thumbnailWidth?: number | null
  thumbnailHeight?: number | null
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
    'pm-shram-yogi-maandhan-yojana',
    'personal-finance-tips',
    'financial-freedom-low-salary',
    'build-wealth-7-proven-money-laws',
  ],
  [
    '21-powerful-business-strategies',
    'pricing-strategy-in-business',
    'best-billing-software-small-business-india',
    'free-pitch-deck-download',
    'quit-job-to-start-business',
    'marwari-business-principles',
    'vdumpling-dynasty-success-story',
  ],
  [
    'personal-finance-tips',
    '10-money-rules-for-financial-freedom',
    'financial-freedom-low-salary',
    'save-money-on-a-tight-budget-start-with-100',
    'warren-buffett-investment-tips-10-real-stories',
    'how-to-reduce-monthly-expenses-india',
    'emergency-fund-how-much-do-you-need',
    'money-management-tips-secure-financial-future',
    'middle-class-20000-salary-40-lakh-debt-financial-freedom',
    'become-rich-15-money-lessons',
    'build-wealth-7-proven-money-laws',
    'earn-1-crore-real-story-plan',
  ],
  [
    'buying-your-rented-house-financial-checklist',
    'how-rich-people-use-debt-to-build-wealth',
    'never-be-a-surety-for-someone-elses-loan',
    'home-loan-interest-reduction',
    'how-to-buy-land-with-low-salary',
    'middle-class-20000-salary-40-lakh-debt-financial-freedom',
  ],
  [
    'term-insurance-vs-ulip-separate-mutual-funds',
    'best-insurance-sbi-accident-policy-review',
    'best-mutual-fund-5-4-3-2-1-rule',
    'bachatt-app-review-referral-code',
    'passive-income-in-india-through-investments',
    'Dividend-Reinvestment-Strategy-Turn-Dividend-Income-Into-Long-Term-Wealth',
    'digital-gold-savings-vs-gold-etf',
    'land-vs-mutual-funds',
    'build-wealth-7-proven-money-laws',
    'personal-finance-tips',
  ],
  [
    'how-to-file-itr-online-india',
    'tax-on-fd-interest-india-rules-2026',
    'pm-shram-yogi-maandhan-yojana',
    'upi-charges-2026',
    'personal-finance-tips',
  ],
  [
    'govtmatch-review-government-jobs-profile-matching-tool',
    'bachatt-app-review-referral-code',
    'slice-bank-review',
    'best-billing-software-small-business-india',
    'best-laptops-under-50000',
    'save-money-on-a-tight-budget-start-with-100',
    'personal-finance-tips',
  ],
  [
    'slice-bank-review',
    'curie-money',
    'phonepe-review-2026-worth-it-or-not',
    'bachatt-app-review-referral-code',
    'tide-bank',
    'personal-finance-tips',
    'emergency-fund-how-much-do-you-need',
  ],
  [
    'tv-buying-guide-india',
    'most-power-efficient-tvs-india',
    'best-dishwashers-india',
  ],
  [
    'best-laptops-under-50000',
    'best-i7-14th-gen-laptops-india',
  ],
  [
    'best-dishwashers-india',
    'best-cold-pressed-oils-india',
    'cold-pressed-groundnut-oil',
  ],
]

type ArticleCardItem = {
  slug: string
  title: string
  thumbnail: string
  thumbnailAlt?: string
  date?: string
  section: string
}

function authorSlug(author?: string) {
  const normalized = (author || '').toLowerCase()
  if (normalized.includes('poorna')) return 'poorna-prasad'
  if (normalized.includes('chaitanya')) return 'chaitanya'
  if (
    normalized === 'srkmacha' ||
    normalized.includes('sivarama') ||
    normalized.includes('macha venkata')
  ) {
    return 'sivarama-krishna'
  }
  return ''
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

  const items: { title: string; id: string; level: number }[] = []
  let inCodeFence = false
  for (const line of mdxContent.split(/\r?\n/)) {
    if (/^\s*```/.test(line)) {
      inCodeFence = !inCodeFence
      continue
    }
    if (inCodeFence) continue
    const match = line.match(/^##\s+(.+)$/)
    if (!match) continue
    const title = match[1]
      .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
      .replace(/\*\*/g, '')
      .replace(/[#*_`]/g, '')
      .trim()
    const id = slugifyHeading(title)
    if (title && id) items.push({ title, id, level: 2 })
  }
  return items
}

function isSafeSourceUrl(value: string): boolean {
  try {
    const parsed = new URL(value)
    return parsed.protocol === 'https:' || parsed.protocol === 'http:'
  } catch {
    return false
  }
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

type MdxNode = {
  type: string
  name?: string | null
  children?: MdxNode[]
}

const mdxInlineElements = new Set([
  'a', 'p', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'span', 'button', 'label',
  'strong', 'em', 'b', 'i', 'small', 'sup', 'sub', 'code', 'figcaption',
])

function flattenMdxParagraphWrappers() {
  return (tree: MdxNode) => {
    const visit = (node: MdxNode) => {
      if (node.type === 'mdxJsxFlowElement' && node.name && mdxInlineElements.has(node.name)) {
        node.children = (node.children ?? []).flatMap((child) =>
          child.type === 'paragraph' ? child.children ?? [] : [child],
        )
      }

      node.children?.forEach(visit)
    }

    visit(tree)
  }
}

const mdxRenderOptions = {
  mdxOptions: {
    remarkPlugins: [remarkGfm, flattenMdxParagraphWrappers],
  },
}

const articleMdxComponents = {
  RentalYieldCalculator,
  img: (props: ImgHTMLAttributes<HTMLImageElement>) => {
    const classNames = props.className?.split(/\s+/) ?? []
    const isSquareProductImage = classNames.includes('max-w-[220px]')
    const isAmazonLogo = typeof props.src === 'string' && props.src.includes('Amazon_logo.svg')
    const hasExplicitDimensions = props.width !== undefined && props.height !== undefined
    const hasFixedHeight = classNames.some((className) => className.startsWith('h-') && className !== 'h-auto')
    const needsFallbackRatio = !hasExplicitDimensions
      && !isSquareProductImage
      && !isAmazonLogo
      && !hasFixedHeight
      && props.style?.height === undefined
    const hasObjectFitClass = classNames.includes('object-cover') || classNames.includes('object-contain')
    const style = needsFallbackRatio
      ? {
          width: '100%',
          aspectRatio: '16 / 9',
          ...(hasObjectFitClass ? {} : { objectFit: 'contain' as const }),
          ...props.style,
        }
      : props.style

    return (
      <img
        {...props}
        width={props.width ?? (isSquareProductImage ? 600 : isAmazonLogo ? 1280 : undefined)}
        height={props.height ?? (isSquareProductImage ? 600 : isAmazonLogo ? 387 : undefined)}
        style={style}
        alt={props.alt ?? ''}
        loading={props.loading ?? 'lazy'}
        decoding={props.decoding ?? 'async'}
      />
    )
  },
  table: (props: TableHTMLAttributes<HTMLTableElement>) => (
    <div className="my-6 w-full overflow-x-auto">
      <table {...props} />
    </div>
  ),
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
  const shadowedStaticRoutes = new Set([
    'about',
    'cookie-policy',
    'disclaimer',
    'editorial-policy',
    'privacy-policy',
    'terms-and-conditions',
  ])
  const pageSlugs = getSlugsFromDirectory(pagesDir).filter(
    (slug) => !shadowedStaticRoutes.has(slug)
  )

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
        updatedDate: cmsArticle.lastUpdatedDate || undefined,
        author: cmsArticle.author,
        authorCredentials: cmsArticle.authorCredentials,
        reviewer: cmsArticle.reviewer,
        reviewerCredentials: cmsArticle.reviewerCredentials,
        category: cmsArticle.category,
        tags: cmsArticle.tags,
        thumbnail: cmsArticle.thumbnailUrl || undefined,
        thumbnailAlt: cmsArticle.thumbnailAlt,
        thumbnailCredit: cmsArticle.thumbnailCredit,
        sources: cmsArticle.sources,
        faqs: cmsArticle.faqs,
        affiliateDisclosure: cmsArticle.affiliateDisclosure,
        canonicalUrl: cmsArticle.canonicalUrl || undefined,
        noindex: cmsArticle.noindex,
        thumbnailWidth: cmsArticle.thumbnailWidth,
        thumbnailHeight: cmsArticle.thumbnailHeight,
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

function getAllArticleCards(): ArticleCardItem[] {
  const localCards: ArticleCardItem[] = getSlugsFromDirectory(articlesDir).flatMap((articleSlug) => {
    const item = readContentFile(articlesDir, articleSlug, 'article')
    if (!item || item.data.noindex) return []
    return [
      {
        slug: articleSlug,
        title: item.data.title,
        thumbnail: item.data.thumbnail || '/og-image.png',
        thumbnailAlt: item.data.thumbnailAlt,
        date: typeof item.data.date === 'string' ? item.data.date : undefined,
        section: getArticleSection(articleSlug, item.data.category),
      },
    ]
  })

  const cmsCards: ArticleCardItem[] = getCmsArticles()
    .filter((article) => !article.noindex)
    .map((article) => ({
      slug: article.slug,
      title: article.title,
      thumbnail: article.thumbnailUrl || '/og-image.png',
      thumbnailAlt: article.thumbnailAlt,
      date: article.publishedAt || undefined,
      section: getArticleSection(article.slug, article.category),
    }))

  const bySlug = new Map<string, ArticleCardItem>()
  for (const card of [...localCards, ...cmsCards]) {
    bySlug.set(card.slug, card)
  }

  return Array.from(bySlug.values()).sort((a, b) => {
    const dateA = a.date ? Date.parse(a.date) : 0
    const dateB = b.date ? Date.parse(b.date) : 0
    return (Number.isFinite(dateB) ? dateB : 0) - (Number.isFinite(dateA) ? dateA : 0)
  })
}

function getRelatedArticles(
  slug: string,
  allCards: ArticleCardItem[],
  currentSection: string,
  limit = 6
): ArticleCardItem[] {
  const cardBySlug = new Map(allCards.map((card) => [card.slug, card]))
  const picked: ArticleCardItem[] = []
  const seen = new Set<string>([slug])

  // Prioritize curated topic groups containing this article.
  for (const group of relatedArticleGroups) {
    if (!group.includes(slug)) continue
    for (const candidateSlug of group) {
      if (seen.has(candidateSlug)) continue
      const card = cardBySlug.get(candidateSlug)
      if (!card) continue
      picked.push(card)
      seen.add(candidateSlug)
      if (picked.length >= limit) return picked
    }
  }

  // Fill remaining slots from the same editorial section so every guide has visual suggestions.
  for (const card of allCards) {
    if (seen.has(card.slug)) continue
    if (card.section !== currentSection) continue
    picked.push(card)
    seen.add(card.slug)
    if (picked.length >= limit) return picked
  }

  return picked
}

function getLatestArticles(
  slug: string,
  allCards: ArticleCardItem[],
  excludeSlugs: Set<string>,
  limit = 12
): ArticleCardItem[] {
  const distinct = allCards.filter((card) => card.slug !== slug && !excludeSlugs.has(card.slug))
  if (distinct.length >= limit) {
    return distinct.slice(0, limit)
  }
  return allCards.filter((card) => card.slug !== slug).slice(0, limit)
}

function ArticleSuggestionGrid({
  headingId,
  title,
  actionHref,
  actionLabel,
  articles,
}: {
  headingId: string
  title: string
  actionHref: string
  actionLabel: string
  articles: ArticleCardItem[]
}) {
  if (articles.length === 0) return null

  return (
    <nav className="mt-10 border-t border-[var(--line)] pt-7" aria-labelledby={headingId}>
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id={headingId} className="font-serif text-2xl font-bold text-[var(--ink)]">
          {title}
        </h2>
        <Link href={actionHref} className="inline-flex min-h-10 items-center text-sm font-semibold text-[var(--brand-red)] hover:underline sm:min-h-0">
          {actionLabel}
        </Link>
      </div>
      <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {articles.map((article) => {
          const responsiveThumb = getResponsiveBloggerImageSources(article.thumbnail)
          const dateLabel = formatArticleDate(article.date)
          return (
            <Link
              key={article.slug}
              href={`/${article.slug}`}
              className="group flex h-full flex-col overflow-hidden border border-[var(--line)] bg-[var(--surface)] transition-colors hover:border-[var(--brand-red)]"
            >
              <div className="aspect-[16/9] overflow-hidden bg-[var(--surface-hover)]">
                <img
                  src={responsiveThumb?.src ?? article.thumbnail}
                  srcSet={responsiveThumb?.srcSet}
                  sizes="(min-width: 1024px) 280px, (min-width: 640px) 46vw, 94vw"
                  alt={article.thumbnailAlt || article.title}
                  loading="lazy"
                  decoding="async"
                  width={800}
                  height={450}
                  className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
                />
              </div>
              <div className="flex flex-1 flex-col p-4">
                <span className="text-xs font-semibold text-[var(--brand-red)]">
                  {article.section}
                </span>
                <h3 className="mt-1.5 font-serif text-base font-bold leading-snug text-[var(--ink)] group-hover:text-[var(--brand-red)]">
                  {article.title}
                </h3>
                {dateLabel && (
                  <time dateTime={article.date} className="mt-auto pt-3 text-xs text-[var(--muted)]">
                    {dateLabel}
                  </time>
                )}
              </div>
            </Link>
          )
        })}
      </div>
    </nav>
  )
}

/* -------------------------------------------------------
   DATE FORMAT
------------------------------------------------------- */

function formatDisplayDate(dateStr?: string): string {
  return formatArticleDate(dateStr)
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
  const rawMetadataAuthorName = data.author?.trim()
  const metadataAuthorName = rawMetadataAuthorName
    ? formatArticleAuthor(rawMetadataAuthorName)
    : 'HelloMacha Editorial Team'
  const metadataAuthorSlug = rawMetadataAuthorName ? authorSlug(rawMetadataAuthorName) : ''
  const section = getArticleSection(slug, data.category)
  const articleTags = [...new Set([...(data.tags || []), ...(data.seoKeywords || [])])].filter(Boolean)
  const canonicalUrl = data.canonicalUrl || `https://hellomacha.com/${slug}`

  const resolveImageUrl = (url?: string) => {
    if (!url) return 'https://hellomacha.com/og-image.png'
    try {
      return new URL(url, 'https://hellomacha.com').toString()
    } catch {
      return 'https://hellomacha.com/og-image.png'
    }
  }

  const imageUrl = resolveImageUrl(data.thumbnail)

  const resolvedSeoTitle =
    data.seoTitle && data.seoTitle.length <= 60
      ? data.seoTitle
      : articleSeo?.title || data.seoTitle || `${data.title} | HelloMacha`

  const baseMetadata: Metadata = {
    title: resolvedSeoTitle,
    description: data.seoDescription || articleSeo?.description || data.description,
    keywords: data.primaryKeyword
      ? [data.primaryKeyword, ...(data.seoKeywords || [])]
      : articleSeo
        ? [articleSeo.primaryKeyword]
        : data.seoKeywords,
    ...(type === 'article'
      ? {
          authors: [{
            name: metadataAuthorName,
            ...(metadataAuthorSlug
              ? { url: `https://hellomacha.com/authors/${metadataAuthorSlug}` }
              : {}),
          }],
        }
      : {}),
    alternates: {
      canonical: canonicalUrl,
    },
    ...(data.noindex ? { robots: { index: false, follow: false } } : {}),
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
      ...(type === 'article'
        ? {
            section,
            tags: articleTags,
            ...(data.updatedDate || data.updated || data.lastUpdated
              ? { modifiedTime: data.updatedDate || data.updated || data.lastUpdated }
              : {}),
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
  const articleSection = getArticleSection(slug, data.category)
  const articleTopics = getArticleTopicLinks(slug, data.category)
  const allArticleCards = type === 'article' ? getAllArticleCards() : []
  const relatedArticles =
    type === 'article'
      ? getRelatedArticles(slug, allArticleCards, articleSection, 6)
      : []
  const latestArticles =
    type === 'article'
      ? getLatestArticles(
          slug,
          allArticleCards,
          new Set(relatedArticles.map((article) => article.slug)),
          12
        )
      : []

  const resolveImageUrl = (url?: string) => {
    if (!url) return 'https://hellomacha.com/og-image.png'
    try {
      return new URL(url, 'https://hellomacha.com').toString()
    } catch {
      return 'https://hellomacha.com/og-image.png'
    }
  }

  const imageUrl = resolveImageUrl(data.thumbnail)
  const thumbnailSources = data.thumbnail ? getResponsiveBloggerImageSources(imageUrl) : null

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

  const rawAuthorName = data.author?.trim()
  const authorName = formatArticleAuthor(rawAuthorName)
  const profileSlug = rawAuthorName ? authorSlug(rawAuthorName) : ''

  /* -------------------------------------------------------
     DATE
  ------------------------------------------------------- */

  const rawUpdatedDate =
    data.updatedDate ||
    data.updated ||
    data.lastUpdated
  const formattedPublishedDate = formatDisplayDate(data.date)
  const formattedUpdatedDate = formatDisplayDate(rawUpdatedDate)
  const articleCategory = data.category?.trim() || articleSection

  /* -------------------------------------------------------
     CANONICAL URL
  ------------------------------------------------------- */

  const canonicalUrl =
    data.canonicalUrl || `https://hellomacha.com/${slug}`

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
          articleSection,
          author: rawAuthorName
            ? {
                '@type': 'Person',
                name: authorName,
                ...(profileSlug ? { url: `https://hellomacha.com/authors/${profileSlug}` } : {}),
                ...(data.authorCredentials ? { description: data.authorCredentials } : {}),
              }
            : {
                '@type': 'Organization',
                name: 'HelloMacha Editorial Team',
                url: 'https://hellomacha.com/editorial-policy',
              },
          publisher: {
            '@id': 'https://hellomacha.com/#organization',
            '@type': 'Organization',
            name: 'HelloMacha',
            url: 'https://hellomacha.com',
            logo: {
              '@type': 'ImageObject',
              url: 'https://hellomacha.com/icon.png',
            },
          },
          mainEntityOfPage: {
            '@type': 'WebPage',
            '@id': canonicalUrl,
          },
          ...(data.reviewer
            ? {
                reviewedBy: {
                  '@type': 'Person',
                  name: data.reviewer,
                  ...(data.reviewerCredentials ? { description: data.reviewerCredentials } : {}),
                },
              }
            : {}),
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

        <nav className="mb-6 flex flex-wrap items-center gap-y-1 text-xs text-[var(--muted)]" aria-label="Breadcrumb">
          <Link href="/" className="inline-flex min-h-10 items-center hover:text-[var(--brand-red)] sm:min-h-0">Home</Link>
          <span className="px-2">/</span>
          <span>{data.title}</span>
        </nav>

        {/* Article Schema */}
        {articleSchema && (
          <script
            type="application/ld+json"
            dangerouslySetInnerHTML={{
              __html: JSON.stringify(articleSchema).replace(/</g, '\\u003c'),
            }}
          />
        )}

        {/* Breadcrumb Schema */}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(breadcrumbSchema).replace(/</g, '\\u003c'),
          }}
        />

        <header className="mb-7">
          <h1 className="article-title mb-4 font-bold text-[var(--ink)]">
            {data.title}
          </h1>

          <div className="mb-5 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-[var(--muted)]">
            <span className="font-semibold text-[var(--brand-red)]">{articleCategory}</span>
            <span aria-hidden="true">·</span>
            <span className="font-semibold text-[var(--ink)]">By </span>
            {profileSlug ? (
              <Link href={`/authors/${profileSlug}`} className="font-semibold text-[var(--ink)] hover:text-[var(--brand-red)] hover:underline">
                {authorName}
              </Link>
            ) : (
              <span className="font-semibold text-[var(--ink)]">{authorName}</span>
            )}
            {formattedPublishedDate && (
              <>
                <span aria-hidden="true">·</span>
                <time dateTime={data.date}>Published {formattedPublishedDate}</time>
              </>
            )}
            {formattedUpdatedDate && formattedUpdatedDate !== formattedPublishedDate && (
              <>
                <span aria-hidden="true">·</span>
                <time dateTime={rawUpdatedDate}>Updated {formattedUpdatedDate}</time>
              </>
            )}
            <span aria-hidden="true">·</span>
            <span>{readingTime} min read</span>
          </div>

          {data.thumbnail && (
            <figure className="mb-5">
              <img
                src={thumbnailSources?.src ?? imageUrl}
                srcSet={thumbnailSources?.srcSet}
                sizes="(min-width: 1024px) 1024px, 100vw"
                alt={data.thumbnailAlt || data.title}
                loading="eager"
                fetchPriority="high"
                decoding="async"
                width={data.thumbnailWidth || 1200}
                height={data.thumbnailHeight || 630}
                className="block h-auto w-full"
              />
              {data.thumbnailCredit?.trim() && (
                <figcaption className="mt-2 text-xs text-[var(--muted)]">
                  Photo credit: {data.thumbnailCredit}
                </figcaption>
              )}
            </figure>
          )}

          {data.reviewer && (
            <p className="mb-5 text-sm text-[var(--muted)]">
              Reviewed by <strong className="text-[var(--ink)]">{data.reviewer}</strong>
              {data.reviewerCredentials ? ` · ${data.reviewerCredentials}` : ''}
            </p>
          )}

          <ShareButtons title={data.title} slug={slug} />
        </header>

        {data.description?.trim() && (
          <aside className="mb-6 rounded-lg border border-[var(--line)] bg-[var(--surface-hover)] px-5 py-4" aria-label="Article summary">
            <h2 className="font-serif text-xl font-bold text-[var(--ink)]">Summary</h2>
            <p className="mt-2 text-base leading-7 text-[var(--muted)]">{data.description}</p>
          </aside>
        )}

        {tableOfContents.length > 0 && (
          <details className="mb-8 rounded-lg border border-[var(--line)] bg-[var(--surface)]">
            <summary className="cursor-pointer px-5 py-4 text-base font-semibold text-[var(--ink)] marker:text-[var(--brand-red)]">
              Table of contents
            </summary>
            <ol className="space-y-2 border-t border-[var(--line)] px-5 py-4 text-sm">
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
          </details>
        )}

        {/* Article Content */}
        <div className="article-content prose prose-lg max-w-none text-[var(--article-text)]">
          {cmsBody ? <CmsArticleBody document={cmsBody} /> : <MDXRemote source={content} components={articleMdxComponents} options={mdxRenderOptions} />}
        </div>

        {data.sources && data.sources.length > 0 && (
          <section className="mt-10 border-t border-[var(--line)] pt-6">
            <h2 className="text-xl font-bold text-[var(--ink)]">Sources and references</h2>
            <ul className="mt-3 space-y-2 text-sm text-[var(--muted)]">
              {data.sources.map((source, index) => (
                <li key={`${source.url}-${index}`}>
                  {isSafeSourceUrl(source.url) ? (
                    <a href={source.url} target="_blank" rel="noopener noreferrer" className="text-[var(--brand-red)] underline-offset-2 hover:underline">
                      {source.name}
                    </a>
                  ) : (
                    <span>{source.name}</span>
                  )}
                </li>
              ))}
            </ul>
          </section>
        )}

        {data.faqs && data.faqs.length > 0 && (
          <>
            <script
              type="application/ld+json"
              dangerouslySetInnerHTML={{
                __html: JSON.stringify({
                  '@context': 'https://schema.org',
                  '@type': 'FAQPage',
                  mainEntity: data.faqs.map((faq) => ({
                    '@type': 'Question',
                    name: faq.question,
                    acceptedAnswer: { '@type': 'Answer', text: faq.answer },
                  })),
                }).replace(/</g, '\\u003c'),
              }}
            />
            <section className="mt-10 border-t border-[var(--line)] pt-6" aria-labelledby="article-faq-heading">
              <h2 id="article-faq-heading" className="text-xl font-bold text-[var(--ink)]">Frequently asked questions</h2>
              <div className="mt-4 space-y-4">
                {data.faqs.map((faq) => (
                  <details key={faq.question} className="rounded-lg border border-[var(--line)] p-4">
                    <summary className="cursor-pointer font-semibold text-[var(--ink)]">{faq.question}</summary>
                    <p className="mt-3 text-sm leading-6 text-[var(--muted)]">{faq.answer}</p>
                  </details>
                ))}
              </div>
            </section>
          </>
        )}

        <section className="mt-10 border-y border-[var(--line)] py-6" aria-label="About the author">
          <h2 className="font-serif text-2xl font-bold text-[var(--ink)]">About {authorName}</h2>
          <p className="mt-2 text-sm leading-6 text-[var(--muted)]">
            {data.authorCredentials || (rawAuthorName
              ? 'Read more about the author and their work at HelloMacha.'
              : 'This guide is published by the HelloMacha editorial team. Read our editorial standards and correction policy.')}
          </p>
          <Link
            href={profileSlug ? `/authors/${profileSlug}` : '/editorial-policy'}
            className="mt-2 inline-flex min-h-11 items-center text-sm font-semibold text-[var(--brand-red)] hover:underline sm:min-h-0"
          >
            {profileSlug ? 'View author profile' : 'Our editorial standards'}
          </Link>
        </section>

        <nav className="mt-8 pb-1" aria-label="Related topics">
          <h2 className="font-serif text-xl font-bold text-[var(--ink)]">
            Read more on {articleCategory.toLowerCase()} and related topics
          </h2>
          <ul className="mt-3 flex flex-wrap gap-2.5">
            {articleTopics.map((topic) => (
              <li key={topic.href}>
                <Link
                  href={topic.href}
                  className="inline-flex min-h-11 items-center border border-[var(--line)] px-4 py-2 text-sm text-[var(--brand-red)] hover:border-[var(--brand-red)]"
                >
                  {topic.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <ArticleSuggestionGrid
          headingId="related-guides-heading"
          title="Related guides"
          actionHref={articleTopics[0]?.href || '/learn'}
          actionLabel="Explore topic"
          articles={relatedArticles}
        />

        <ArticleSuggestionGrid
          headingId="latest-articles-heading"
          title="Latest articles"
          actionHref="/"
          actionLabel="View all guides"
          articles={latestArticles}
        />

        {(!cmsBody || data.affiliateDisclosure) && (
        <aside className="mt-10 border-y border-[var(--line)] py-4 text-sm leading-relaxed text-[var(--muted)]" aria-label="Affiliate and referral disclosure">
          Some articles contain affiliate or referral links. HelloMacha or an author may earn a commission or reward if you use them, at no extra cost to you. Commercial relationships do not determine our conclusions. Offers can change, so confirm current terms with the provider.{' '}
          <Link href="/editorial-policy" className="font-semibold text-[var(--brand-red)] hover:underline">
            Read our editorial policy.
          </Link>
        </aside>
        )}

        {/* Scroll To Top */}
        <ScrollToTop />

      </article>
    )
  }

  /* -------------------------------------------------------
     STANDALONE PAGE
  ------------------------------------------------------- */

  return (
    <div className="mx-auto w-full max-w-5xl px-4 pb-12 pt-6 sm:px-6">

      {/* Breadcrumb Schema */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(breadcrumbSchema).replace(/</g, '\\u003c'),
        }}
      />

      <div className="article-content prose prose-lg prose-stone max-w-none text-[var(--article-text)]">
        <MDXRemote source={content} options={mdxRenderOptions} />
      </div>

    </div>
  )
}
