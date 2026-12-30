import fs from 'fs'
import path from 'path'
import matter from 'gray-matter'
import Link from 'next/link'
import type { Metadata } from 'next'
import { calculators } from '../financial-calculators/calculatorData'
import { topics } from '../topics/topicData'
import { getCmsArticles } from '../../lib/cms-content'

export const metadata: Metadata = {
  title: 'Sitemap | HelloMacha',
  description: 'Browse every HelloMacha article, finance topic, calculator, author profile, and policy page.',
  alternates: {
    canonical: 'https://hellomacha.com/sitemap',
  },
  openGraph: {
    title: 'Sitemap | HelloMacha',
    description: 'Browse every HelloMacha article, finance topic, calculator, author profile, and policy page.',
    url: 'https://hellomacha.com/sitemap',
    siteName: 'HelloMacha',
    images: [{ url: 'https://hellomacha.com/og-image.png', width: 1200, height: 630, alt: 'HelloMacha Site Directory' }],
    type: 'website',
  },
}

// Helper to read files and extract the titles
function getLinks(directory: string, prefix: string) {
  const fullPath = path.join(process.cwd(), `content/${directory}`)
  
  if (!fs.existsSync(fullPath)) return []

  const fileNames = fs.readdirSync(fullPath)
  
  return fileNames
    .filter((file) => file.endsWith('.mdx') || file.endsWith('.md'))
    .map((file) => {
      const slug = file.replace(/\.mdx?$/, '')
      const fileContents = fs.readFileSync(path.join(fullPath, file), 'utf8')
      const { data } = matter(fileContents)
      
      return {
        slug,
        title: data.title || slug,
        url: prefix ? `/${prefix}/${slug}` : `/${slug}`
      }
    })
}

export default function SitemapPage() {
  const articles = [
    ...getLinks('articles', ''),
    ...getCmsArticles()
      .filter((article) => !article.noindex)
      .map((article) => ({
        slug: article.slug,
        title: article.title,
        url: `/${article.slug}`,
      })),
  ]
  const pages = [
    { slug: 'about', title: 'About HelloMacha', url: '/about' },
    { slug: 'privacy-policy', title: 'Privacy Policy', url: '/privacy-policy' },
    { slug: 'cookie-policy', title: 'Cookie Policy', url: '/cookie-policy' },
    { slug: 'terms-and-conditions', title: 'Terms and Conditions', url: '/terms-and-conditions' },
    { slug: 'disclaimer', title: 'Disclaimer', url: '/disclaimer' },
    { slug: 'editorial-policy', title: 'Editorial Policy', url: '/editorial-policy' },
  ]

  return (
    <div className="max-w-6xl mx-auto py-12 px-4 md:px-0">
      <div className="sitemap-hero text-center">
        <h1 className="text-3xl font-extrabold text-[var(--ink)]">Site Directory</h1>
        <div className="sitemap-meta text-sm">{articles.length} articles • {pages.length} pages</div>
      </div>

      <div className="sitemap-grid mt-8">
        <aside className="sitemap-card">
          <h2>Articles & Reviews</h2>
          <p className="sitemap-meta mb-4">Latest and evergreen guides.</p>
          {articles.length === 0 ? (
            <div className="sitemap-item text-sm text-[var(--muted)] italic">No articles published yet.</div>
          ) : (
            <ul className="sitemap-list">
              {articles.map((article, i) => (
                <li key={article.slug} className={`sitemap-item animate-fade-up`} style={{ animationDelay: `${i * 45}ms` }}>
                  <Link href={article.url} className="sitemap-link">{article.title}</Link>
                </li>
              ))}
            </ul>
          )}
        </aside>

        <aside className="sitemap-card">
          <h2>Company Pages</h2>
          <p className="sitemap-meta mb-4">Key site pages and legal resources.</p>
          <ul className="sitemap-list">
            <li className="sitemap-item" ><Link href="/" className="sitemap-link">Home</Link></li>
            <li className="sitemap-item"><Link href="/contact" className="sitemap-link">Contact</Link></li>
            <li className="sitemap-item"><Link href="/learn" className="sitemap-link">Learn hub</Link></li>
            <li className="sitemap-item"><Link href="/topics" className="sitemap-link">Finance topics</Link></li>
            <li className="sitemap-item"><Link href="/financial-calculators" className="sitemap-link">Financial calculators</Link></li>
            {pages.map((page) => (
              <li key={page.slug} className="sitemap-item">
                <Link href={page.url} className="sitemap-link">{page.title}</Link>
              </li>
            ))}
          </ul>
        </aside>
        <aside className="sitemap-card">
          <h2>Topics</h2>
          <ul className="sitemap-list">
            {topics.map((topic) => (
              <li key={topic.slug} className="sitemap-item">
                <Link href={`/topics/${topic.slug}`} className="sitemap-link">{topic.name}</Link>
              </li>
            ))}
          </ul>
        </aside>
        <aside className="sitemap-card">
          <h2>Financial calculators</h2>
          <ul className="sitemap-list">
            <li className="sitemap-item">
              <Link href="/financial-calculators/emergency-fund" className="sitemap-link">Emergency Fund Calculator</Link>
            </li>
            {calculators
              .filter((c) => c.formula === undefined)
              .map((calculator) => (
                <li key={calculator.slug} className="sitemap-item">
                  <Link href={`/financial-calculators/${calculator.slug}`} className="sitemap-link">{calculator.title}</Link>
                </li>
              ))}
          </ul>
        </aside>
        <aside className="sitemap-card">
          <h2>Authors</h2>
          <ul className="sitemap-list">
            {[
              { slug: 'sivarama-krishna', name: 'Macha Venkata Sivarama Krishna' },
              { slug: 'poorna-prasad', name: 'Poorna Prasad' },
              { slug: 'chaitanya', name: 'Chaitanya' },
            ].map((author) => (
              <li key={author.slug} className="sitemap-item">
                <Link href={`/authors/${author.slug}`} className="sitemap-link">{author.name}</Link>
              </li>
            ))}
          </ul>
        </aside>
      </div>
    </div>
  )
}