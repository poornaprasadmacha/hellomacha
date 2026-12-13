import fs from 'fs'
import path from 'path'
import matter from 'gray-matter'
import { getCmsArticles } from '../../lib/cms-content'

export const dynamic = 'force-static'

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;')
}

function escapeCdata(value: string): string {
  return value.replace(/]]>/g, ']]]]><![CDATA[>')
}

function toTimestamp(value: string): number {
  const ms = Date.parse(value)
  return Number.isFinite(ms) ? ms : 0
}

function toRfc822Date(value: string): string {
  const ms = Date.parse(value)
  return new Date(Number.isFinite(ms) ? ms : 0).toUTCString()
}

export function GET() {
  const directory = path.join(process.cwd(), 'content/articles')
  const fileItems = fs.existsSync(directory)
    ? fs.readdirSync(directory)
        .filter((file) => /\.mdx?$/i.test(file))
        .map((file) => {
          const fullPath = path.join(directory, file)
          const { data } = matter(fs.readFileSync(fullPath, 'utf8'))
          const slug = file.replace(/\.mdx?$/i, '')
          const rawDate = typeof data.updatedDate === 'string'
            ? data.updatedDate
            : typeof data.date === 'string'
              ? data.date
              : ''
          const parsedMs = rawDate ? Date.parse(rawDate) : Number.NaN
          const date = Number.isFinite(parsedMs)
            ? new Date(parsedMs).toISOString()
            : fs.statSync(fullPath).mtime.toISOString()

          return {
            title: String(data.title || slug),
            description: String(data.description || ''),
            date,
            url: `https://hellomacha.com/${slug}`,
          }
        })
    : []

  const cmsItems = getCmsArticles()
    .filter((article) => !article.noindex)
    .map((article) => ({
      title: article.title,
      description: article.seoDescription || article.excerpt,
      date: article.publishedAt || article.updatedAt,
      url: `https://hellomacha.com/${article.slug}`,
    }))

  const items = [...fileItems, ...cmsItems]
    .sort((a, b) => toTimestamp(b.date) - toTimestamp(a.date))
    .slice(0, 30)

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0">
  <channel>
    <title>HelloMacha</title>
    <link>https://hellomacha.com</link>
    <description>Personal finance, business, technology, and practical buying guides.</description>
    <language>en-IN</language>
    ${items.map((item) => `<item><title><![CDATA[${escapeCdata(item.title)}]]></title><link>${escapeXml(item.url)}</link><guid>${escapeXml(item.url)}</guid><pubDate>${toRfc822Date(item.date)}</pubDate><description><![CDATA[${escapeCdata(item.description)}]]></description></item>`).join('')}
  </channel>
</rss>`

  return new Response(xml, { headers: { 'Content-Type': 'application/rss+xml; charset=utf-8' } })
}
