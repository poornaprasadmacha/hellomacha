import fs from 'fs'
import path from 'path'
import matter from 'gray-matter'
import type { MetadataRoute } from 'next'
import { calculators } from './financial-calculators/calculatorData'
import { topics } from './topics/topicData'
import { getCmsArticles } from '../lib/cms-content'

export const dynamic = 'force-static'

function getFileMtime(relativePath: string): Date {
  try {
    return fs.statSync(path.join(process.cwd(), relativePath)).mtime
  } catch {
    return new Date('2026-01-01T00:00:00.000Z')
  }
}

function parseValidDate(value: unknown, fallback: Date): Date {
  if (typeof value !== 'string' && !(value instanceof Date)) return fallback
  const parsed = new Date(value)
  return Number.isNaN(parsed.getTime()) ? fallback : parsed
}

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = 'https://hellomacha.com'

  // 1. Get all articles
  const articlesDir = path.join(process.cwd(), 'content/articles')
  let articles: MetadataRoute.Sitemap = []

  if (fs.existsSync(articlesDir)) {
    const fileNames = fs.readdirSync(articlesDir)
    articles = fileNames
      .filter((file) => file.endsWith('.mdx') || file.endsWith('.md'))
      .map((file) => {
        const filePath = path.join(articlesDir, file)
        const { data } = matter(fs.readFileSync(filePath, 'utf8'))
        const contentDate =
          data.updatedDate || data.updated || data.lastUpdated || data.date
        const lastModified = parseValidDate(contentDate, fs.statSync(filePath).mtime)

        return {
          url: `${baseUrl}/${file.replace(/\.mdx?$/, '')}`,
          lastModified,
          changeFrequency: 'weekly' as const,
          priority: 0.8,
        }
      })
  }
  articles.push(
    ...getCmsArticles()
      .filter((article) => !article.noindex)
      .map((article) => ({
        url: `${baseUrl}/${article.slug}`,
        lastModified: parseValidDate(
          article.lastUpdatedDate || article.publishedAt || article.updatedAt,
          new Date(article.updatedAt)
        ),
        changeFrequency: 'weekly' as const,
        priority: 0.8,
      }))
  )

  // 2. Active standalone company and policy pages
  const staticPages: MetadataRoute.Sitemap = [
    'about',
    'privacy-policy',
    'cookie-policy',
    'terms-and-conditions',
    'disclaimer',
    'editorial-policy',
  ].map((slug) => ({
    url: `${baseUrl}/${slug}`,
    lastModified: getFileMtime(`app/${slug}/page.tsx`),
    changeFrequency: 'monthly',
    priority: 0.5,
  }))

  const topicsMtime = getFileMtime('app/topics/topicData.ts')
  const topicPageMtime = getFileMtime('app/topics/[topic]/page.tsx')
  const latestTopicMtime = topicsMtime > topicPageMtime ? topicsMtime : topicPageMtime
  const authorsMtime = getFileMtime('app/authors/[author]/page.tsx')
  const calculatorsMtime = getFileMtime('app/financial-calculators/calculatorData.ts')

  // 3. Return the complete sitemap array
  return [
    {
      url: baseUrl,
      lastModified: getFileMtime('app/page.tsx'),
      changeFrequency: 'daily',
      priority: 1,
    },
    ...staticPages,
    ...articles,
    {
      url: `${baseUrl}/financial-calculators`,
      lastModified: getFileMtime('app/financial-calculators/page.tsx'),
      changeFrequency: 'monthly',
      priority: 0.8,
    },
    {
      url: `${baseUrl}/contact`,
      lastModified: getFileMtime('app/contact/page.tsx'),
      changeFrequency: 'yearly',
      priority: 0.5,
    },
    {
      url: `${baseUrl}/learn`,
      lastModified: getFileMtime('app/learn/page.tsx'),
      changeFrequency: 'weekly',
      priority: 0.8,
    },
    {
      url: `${baseUrl}/sitemap`,
      lastModified: getFileMtime('app/sitemap/page.tsx'),
      changeFrequency: 'monthly',
      priority: 0.4,
    },
    {
      url: `${baseUrl}/topics`,
      lastModified: getFileMtime('app/topics/page.tsx'),
      changeFrequency: 'monthly',
      priority: 0.8,
    },
    ...topics.map(({ slug }) => ({
      url: `${baseUrl}/topics/${slug}`,
      lastModified: latestTopicMtime,
      changeFrequency: 'weekly' as const,
      priority: 0.7,
    })),
    ...['sivarama-krishna', 'poorna-prasad', 'chaitanya'].map((author) => ({
      url: `${baseUrl}/authors/${author}`,
      lastModified: authorsMtime,
      changeFrequency: 'monthly' as const,
      priority: 0.5,
    })),
    {
      url: `${baseUrl}/financial-calculators/emergency-fund`,
      lastModified: getFileMtime('app/financial-calculators/emergency-fund/page.tsx'),
      changeFrequency: 'monthly',
      priority: 0.8,
    },
    ...calculators
      .filter((c) => c.formula === undefined)
      .map(({ slug }) => ({
        url: `${baseUrl}/financial-calculators/${slug}`,
        lastModified: calculatorsMtime,
        changeFrequency: 'monthly' as const,
        priority: 0.7,
      })),
  ]
}