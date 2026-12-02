import fs from 'fs'
import path from 'path'
import matter from 'gray-matter'
import type { MetadataRoute } from 'next'
import { calculators } from './financial-calculators/calculatorData'
import { topics } from './topics/topicData'
import { getCmsArticles } from '../lib/cms-content'

export const dynamic = 'force-static'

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
        const parsedDate = contentDate ? new Date(contentDate) : null
        const lastModified =
          parsedDate && !Number.isNaN(parsedDate.getTime())
            ? parsedDate
            : fs.statSync(filePath).mtime

        return {
          url: `${baseUrl}/${file.replace(/\.mdx?$/, '')}`,
          lastModified,
          changeFrequency: 'weekly' as const,
          priority: 0.8,
        }
      })
  }
  articles.push(...getCmsArticles().map((article) => ({
    url: `${baseUrl}/${article.slug}`,
    lastModified: new Date(article.updatedAt),
    changeFrequency: 'weekly' as const,
    priority: 0.8,
  })))

  // 2. Get all standalone pages (About, Terms, etc.)
  const pagesDir = path.join(process.cwd(), 'content/pages')
  let pages: MetadataRoute.Sitemap = []
  
  if (fs.existsSync(pagesDir)) {
    const fileNames = fs.readdirSync(pagesDir)
    pages = fileNames
      .filter((file) => file.endsWith('.mdx') || file.endsWith('.md'))
      .map((file) => ({
        url: `${baseUrl}/${file.replace(/\.mdx?$/, '')}`,
        lastModified: new Date(),
        changeFrequency: 'monthly',
        priority: 0.5,
      }))
  }

  // 3. Return the complete sitemap array
  return [
    {
      url: baseUrl,
      lastModified: new Date(),
      changeFrequency: 'daily',
      priority: 1,
    },
    ...pages,
    ...articles,
    {
      url: `${baseUrl}/financial-calculators`,
      lastModified: new Date(),
      changeFrequency: 'monthly',
      priority: 0.8,
    },
    {
      url: `${baseUrl}/contact`,
      lastModified: new Date(),
      changeFrequency: 'yearly',
      priority: 0.5,
    },
    {
      url: `${baseUrl}/learn`,
      lastModified: new Date(),
      changeFrequency: 'weekly',
      priority: 0.8,
    },
    {
      url: `${baseUrl}/sitemap`,
      lastModified: new Date(),
      changeFrequency: 'monthly',
      priority: 0.4,
    },
    {
      url: `${baseUrl}/topics`,
      lastModified: new Date(),
      changeFrequency: 'monthly',
      priority: 0.8,
    },
    ...topics.map(({ slug }) => ({
      url: `${baseUrl}/topics/${slug}`,
      lastModified: new Date(),
      changeFrequency: 'weekly' as const,
      priority: 0.7,
    })),
    ...['sivarama-krishna', 'poorna-prasad', 'chaitanya'].map((author) => ({
      url: `${baseUrl}/authors/${author}`,
      lastModified: new Date(),
      changeFrequency: 'monthly' as const,
      priority: 0.5,
    })),
    {
      url: `${baseUrl}/financial-calculators/emergency-fund`,
      lastModified: new Date(),
      changeFrequency: 'monthly',
      priority: 0.8,
    },
    ...calculators.map(({ slug }) => ({
      url: `${baseUrl}/financial-calculators/${slug}`,
      lastModified: new Date(),
      changeFrequency: 'monthly' as const,
      priority: 0.7,
    })),
  ]
}