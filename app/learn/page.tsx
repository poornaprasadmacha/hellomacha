import fs from 'fs'
import path from 'path'
import matter from 'gray-matter'
import { Metadata } from 'next'
import LearnClient, { ArticleMeta } from './LearnClient'
import { getCmsArticles } from '../../lib/cms-content'

export const dynamic = 'force-static'

export const metadata: Metadata = {
  title: 'Learn Hub | HelloMacha - Guides, Finance Tools & Insights',
  description:
    'Master personal finance, strategic wealth building, home buying, and technology with step-by-step guides and interactive tools.',
  alternates: {
    canonical: 'https://hellomacha.com/learn',
  },
  openGraph: {
    title: 'Learn Hub | HelloMacha - Guides, Finance Tools & Insights',
    description:
      'Master personal finance, strategic wealth building, home buying, and technology with step-by-step guides and interactive tools.',
    url: 'https://hellomacha.com/learn',
    siteName: 'HelloMacha',
    images: [{ url: 'https://hellomacha.com/og-image.png', width: 1200, height: 630, alt: 'HelloMacha Learn Hub' }],
    type: 'website',
  },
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
      const { data } = matter(fileContents)

      return {
        slug,
        title: data.title || 'Untitled Guide',
        thumbnail: data.thumbnail || '/icon.png',
        date: typeof data.date === 'string' ? data.date : '',
        description: data.description || '',
        category: typeof data.category === 'string' ? data.category : undefined,
      }
    })

  const cmsArticles = getCmsArticles()
    .filter((article) => !article.noindex)
    .map((article) => ({
      slug: article.slug,
      title: article.title,
      thumbnail: article.thumbnailUrl || '/icon.png',
      date: article.publishedAt || article.updatedAt,
      description: article.excerpt,
      category: article.category,
    }))

  return [...articles, ...cmsArticles].sort((a, b) => {
    const msA = a.date ? Date.parse(a.date) : 0
    const msB = b.date ? Date.parse(b.date) : 0
    return (Number.isFinite(msB) ? msB : 0) - (Number.isFinite(msA) ? msA : 0)
  })
}

export default function LearnPage() {
  const articles = getArticles()
  return <LearnClient articles={articles} />
}
