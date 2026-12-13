'use client'

import Link from 'next/link'
import { startTransition, useEffect, useState } from 'react'
import { FiArrowRight, FiClock, FiSearch } from 'react-icons/fi'
import ScrollToTop from '@/components/ScrollToTop'
import type { ArticleMeta } from './page'
import {
  formatArticleAuthor,
  formatArticleDate,
  getArticleSection,
  type ArticleSection,
} from '@/lib/article-classification'
import { getResponsiveBloggerImageSources } from '@/lib/responsive-image-url'

function ArticleCard({ article }: { article: ArticleMeta }) {
  const date = formatArticleDate(article.date)
  const section = getArticleSection(article.slug, article.category)
  const imageSources = getResponsiveBloggerImageSources(article.thumbnail)

  return (
    <article className="h-full">
      <Link
        href={`/${article.slug}`}
        className="group flex h-full flex-col border border-[var(--line)] bg-[var(--surface)] transition-colors hover:border-[var(--brand-red)]"
      >
        <div className="aspect-[16/9] overflow-hidden bg-[var(--surface-hover)]">
          <img
            src={imageSources?.src ?? article.thumbnail}
            srcSet={imageSources?.srcSet}
            sizes="(min-width: 1280px) 33vw, (min-width: 640px) 50vw, 100vw"
            alt={article.title}
            loading="lazy"
            decoding="async"
            width={800}
            height={450}
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
          />
        </div>
        <div className="flex flex-1 flex-col p-4 sm:p-5">
          <p className="text-xs font-bold uppercase tracking-[0.12em] text-[var(--brand-red)]">{section}</p>
          <h3 className="mt-2 font-serif text-xl font-bold leading-snug text-[var(--ink)] group-hover:text-[var(--brand-red)]">
            {article.title}
          </h3>
          <p className="mt-3 line-clamp-3 text-sm leading-6 text-[var(--muted)]">{article.description}</p>
          <div className="mt-auto flex flex-wrap items-center justify-between gap-x-3 gap-y-1 border-t border-[var(--line)] pt-3">
            <span className="text-xs text-[var(--muted)]">
              By {formatArticleAuthor(article.author)}
            </span>
            {date && (
              <time dateTime={article.date} className="text-xs text-[var(--muted)]">
                {date}
              </time>
            )}
          </div>
        </div>
      </Link>
    </article>
  )
}

export default function ArticleClient({ articles }: { articles: ArticleMeta[] }) {
  const [searchQuery, setSearchQuery] = useState('')
  const [publishedArticles, setPublishedArticles] = useState(articles)

  useEffect(() => {
    startTransition(() => {
      setSearchQuery(new URLSearchParams(window.location.search).get('q')?.trim() || '')
    })
  }, [])

  useEffect(() => {
    let active = true

    async function refreshPublishedArticles() {
      const response = await fetch('/api/public/articles?index=1', { cache: 'no-store' })
      if (!response.ok) {
        throw new Error(`Published article index request failed with HTTP ${response.status}.`)
      }

      const payload: unknown = await response.json()
      if (
        typeof payload !== 'object' ||
        payload === null ||
        !('articles' in payload) ||
        !Array.isArray(payload.articles)
      ) {
        throw new Error('Published article index returned an invalid response.')
      }

      const cmsArticles = payload.articles.map((value): ArticleMeta => {
        if (
          typeof value !== 'object' ||
          value === null ||
          !('slug' in value) ||
          !('title' in value) ||
          !('excerpt' in value) ||
          !('publishedAt' in value) ||
          !('wordCount' in value)
        ) {
          throw new Error('Published article index contains an invalid article.')
        }
        if (
          typeof value.slug !== 'string' ||
          typeof value.title !== 'string' ||
          typeof value.excerpt !== 'string' ||
          typeof value.publishedAt !== 'string' ||
          typeof value.wordCount !== 'number'
        ) {
          throw new Error('Published article index contains an invalid article.')
        }

        return {
          slug: value.slug,
          title: value.title,
          description: value.excerpt,
          date: value.publishedAt,
          thumbnail: 'thumbnailUrl' in value && typeof value.thumbnailUrl === 'string' ? value.thumbnailUrl || '/icon.png' : '/icon.png',
          author: 'author' in value && typeof value.author === 'string' ? value.author : undefined,
          category: 'category' in value && typeof value.category === 'string' ? value.category : undefined,
          readingTime: Math.max(1, Math.ceil(value.wordCount / 225)),
        }
      })

      if (!active) return
      setPublishedArticles((current) => {
        const bySlug = new Map(current.map((article) => [article.slug, article]))
        for (const article of cmsArticles) bySlug.set(article.slug, article)
        return [...bySlug.values()].sort((a, b) => {
          const dateA = a.date ? Date.parse(a.date) : 0
          const dateB = b.date ? Date.parse(b.date) : 0
          return (Number.isFinite(dateB) ? dateB : 0) - (Number.isFinite(dateA) ? dateA : 0)
        })
      })
    }

    refreshPublishedArticles().catch((error: unknown) => {
      console.error('Unable to refresh published articles for the homepage.', error)
    })

    return () => {
      active = false
    }
  }, [])

  const filteredArticles = searchQuery
    ? publishedArticles.filter((article) => {
        const haystack = `${article.title} ${article.description} ${article.category || ''}`.toLowerCase()
        return haystack.includes(searchQuery.toLowerCase())
      })
    : publishedArticles

  if (filteredArticles.length === 0) {
    return (
      <div className="min-h-[60vh] py-8">
        <p className="text-sm font-bold uppercase tracking-[0.14em] text-[var(--brand-red)]">Search HelloMacha</p>
        <h1 className="mt-3 font-serif text-4xl font-bold tracking-tight text-[var(--ink)]">
          Nothing matches “{searchQuery}”
        </h1>
        <p className="mt-4 max-w-xl text-base text-[var(--muted)]">
          Try another keyword or browse the latest guides.
        </p>
        <form action="/" method="get" className="mt-6 max-w-xl">
          <label htmlFor="empty-search" className="sr-only">Search articles</label>
          <div className="search-pill">
            <FiSearch size={16} aria-hidden="true" />
            <input
              id="empty-search"
              type="search"
              name="q"
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
              placeholder="Search guides..."
            />
          </div>
        </form>
        <ScrollToTop />
      </div>
    )
  }

  const featured = filteredArticles[0]
  const otherArticles = filteredArticles.filter((article) => article.slug !== featured.slug)
  const latestArticles = otherArticles.slice(0, 6)
  const sections: ArticleSection[] = ['Money', 'Business', 'Tech Reviews']
  const sectionIds: Record<ArticleSection, string> = {
    Money: 'money',
    Business: 'business',
    'Tech Reviews': 'tech-reviews',
  }
  const topicArticles = sections.map((section) => ({
    section,
    articles: otherArticles
      .filter((article) => getArticleSection(article.slug, article.category) === section)
      .slice(0, 3),
  }))
  const featuredImageSources = getResponsiveBloggerImageSources(featured.thumbnail)

  return (
    <div className="pb-8">
      <section className="mb-8 border-b border-[var(--line)] pb-7">
        {searchQuery ? (
          <>
            <h1 className="font-serif text-3xl font-bold text-[var(--ink)]">Search results</h1>
            <div className="mt-4 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-sm text-[var(--muted)]">
                Showing {filteredArticles.length} {filteredArticles.length === 1 ? 'result' : 'results'} for{' '}
                <strong className="text-[var(--ink)]">“{searchQuery}”</strong>
              </p>
              <form action="/" method="get" className="w-full sm:max-w-sm">
                <label htmlFor="homepage-search" className="sr-only">Search guides</label>
                <div className="search-pill">
                  <FiSearch size={16} aria-hidden="true" />
                  <input
                    id="homepage-search"
                    type="search"
                    name="q"
                    value={searchQuery}
                    onChange={(event) => setSearchQuery(event.target.value)}
                    placeholder="Search guides..."
                  />
                </div>
              </form>
            </div>
          </>
        ) : (
          <>
            <h1 className="max-w-3xl font-serif text-4xl font-bold leading-tight text-[var(--ink)] sm:text-5xl">
              Clear answers for everyday decisions.
            </h1>
            <div className="mt-4 flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
              <p className="max-w-2xl text-base leading-7 text-[var(--muted)]">
                Practical guides for money, business and buying decisions in India.
              </p>
              <form action="/" method="get" className="w-full sm:max-w-sm">
                <label htmlFor="homepage-search" className="sr-only">Search guides</label>
                <div className="search-pill">
                  <FiSearch size={16} aria-hidden="true" />
                  <input
                    id="homepage-search"
                    type="search"
                    name="q"
                    value={searchQuery}
                    onChange={(event) => setSearchQuery(event.target.value)}
                    placeholder="Search guides..."
                  />
                </div>
              </form>
            </div>
          </>
        )}
      </section>

      <section className="mb-12" aria-labelledby="featured-heading">
        <div className="grid overflow-hidden border border-[var(--line)] bg-[var(--surface)] lg:grid-cols-[1.1fr_0.9fr]">
          <Link href={`/${featured.slug}`} className="relative block aspect-[16/9] self-center bg-[var(--surface-hover)]">
            <img
              src={featuredImageSources?.src ?? featured.thumbnail}
              srcSet={featuredImageSources?.srcSet}
              sizes="(min-width: 1024px) 55vw, 100vw"
              alt={featured.title}
              loading="eager"
              fetchPriority="high"
              decoding="async"
              width={1200}
              height={675}
              className="h-full w-full object-cover"
            />
          </Link>
          <div className="flex flex-col justify-center p-5 sm:p-8 lg:p-10">
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-[var(--brand-red)]">
              Featured guide · {getArticleSection(featured.slug, featured.category)}
            </p>
            <h2 id="featured-heading" className="mt-3 font-serif text-3xl font-bold leading-tight text-[var(--ink)] sm:text-4xl">
              <Link href={`/${featured.slug}`} className="hover:text-[var(--brand-red)]">
                {featured.title}
              </Link>
            </h2>
            <p className="mt-4 text-base leading-7 text-[var(--muted)]">{featured.description}</p>
            <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-[var(--muted)]">
              <span>By {formatArticleAuthor(featured.author)}</span>
              {formatArticleDate(featured.date) && (
                <time dateTime={featured.date}>{formatArticleDate(featured.date)}</time>
              )}
              {featured.readingTime ? (
                <span className="inline-flex items-center gap-1"><FiClock size={14} /> {featured.readingTime} min read</span>
              ) : null}
            </div>
            <Link href={`/${featured.slug}`} className="mt-6 inline-flex items-center gap-2 text-sm font-bold text-[var(--brand-red)] hover:underline">
              Read the guide <FiArrowRight size={16} aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>

      {latestArticles.length > 0 && (
        <section id="latest" className="mb-12 scroll-mt-24" aria-labelledby="latest-heading">
          <div className="mb-5 flex items-end justify-between border-b-2 border-[var(--ink)] pb-3">
            <h2 id="latest-heading" className="font-serif text-2xl font-bold text-[var(--ink)]">
              {searchQuery ? 'More results' : 'The Latest'}
            </h2>
            <span className="text-sm text-[var(--muted)]">{filteredArticles.length} guides</span>
          </div>
          <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
            {latestArticles.map((article) => <ArticleCard key={article.slug} article={article} />)}
          </div>
        </section>
      )}

      {!searchQuery && topicArticles.map(({ section, articles: sectionArticles }) => (
        sectionArticles.length > 0 ? (
          <section
            key={section}
            id={sectionIds[section]}
            className="mb-12 scroll-mt-24"
            aria-labelledby={`${sectionIds[section]}-heading`}
          >
            <div className="mb-5 flex items-end justify-between border-b-2 border-[var(--ink)] pb-3">
              <h2 id={`${sectionIds[section]}-heading`} className="font-serif text-2xl font-bold text-[var(--ink)]">
                {section}
              </h2>
              <Link
                href={section === 'Money' ? '/topics/finance' : `/#${sectionIds[section]}`}
                className="text-sm font-semibold text-[var(--brand-red)] hover:underline"
              >
                Explore
              </Link>
            </div>
            <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
              {sectionArticles.map((article) => <ArticleCard key={article.slug} article={article} />)}
            </div>
          </section>
        ) : null
      ))}
      <ScrollToTop />
    </div>
  )
}
