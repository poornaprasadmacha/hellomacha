import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)))
const contentDirectory = path.join(root, 'content')
const exportPath = path.join(contentDirectory, 'cms-export.json')
const apiUrl = process.env.CMS_EXPORT_URL || 'https://hellomacha.com/api/public/articles'

function getStaticSlugs(directory) {
  if (!fs.existsSync(directory)) return []
  return fs.readdirSync(directory)
    .filter((file) => /\.(md|mdx)$/i.test(file))
    .map((file) => file.replace(/\.(md|mdx)$/i, ''))
}

function getStaticAppRouteSlugs(directory) {
  if (!fs.existsSync(directory)) return []
  return fs.readdirSync(directory, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && !entry.name.startsWith('[') && !entry.name.startsWith('('))
    .filter((entry) => ['page.tsx', 'page.ts', 'page.jsx', 'page.js'].some((file) =>
      fs.existsSync(path.join(directory, entry.name, file))
    ))
    .map((entry) => entry.name)
}

async function main() {
  let articles = []
  if (process.env.CF_PAGES === '1' || process.env.CMS_EXPORT_URL) {
    const exportUrl = new URL(apiUrl)
    exportUrl.searchParams.set('_build', Date.now().toString())
    const response = await fetch(exportUrl, { cache: 'no-store' })
    if (
      response.status === 404 &&
      process.env.CF_PAGES === '1' &&
      process.env.CMS_ALLOW_EMPTY_EXPORT === 'true'
    ) {
      console.warn('CMS article API is not deployed yet; generating this initial build without CMS articles.')
    } else {
      if (!response.ok) {
        throw new Error(`CMS article export failed with HTTP ${response.status}.`)
      }
      const result = await response.json()
      if (!Array.isArray(result.articles)) {
        throw new Error('CMS article export returned an invalid response.')
      }
      articles = result.articles
    }
  }

  const existingSlugs = new Set([
    ...getStaticSlugs(path.join(contentDirectory, 'articles')),
    ...getStaticSlugs(path.join(contentDirectory, 'pages')),
    ...getStaticAppRouteSlugs(path.join(root, 'app')),
  ])
  const cmsSlugs = new Set()
  for (const article of articles) {
    if (typeof article.slug !== 'string' || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(article.slug)) {
      throw new Error('CMS article export contains an invalid slug.')
    }
    if (existingSlugs.has(article.slug) || cmsSlugs.has(article.slug)) {
      throw new Error(`CMS article slug "${article.slug}" conflicts with existing site content or an app route.`)
    }
    cmsSlugs.add(article.slug)
  }

  fs.writeFileSync(exportPath, `${JSON.stringify(articles, null, 2)}\n`, 'utf8')
  console.log(`Exported ${articles.length} published CMS article(s).`)
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error)
  process.exitCode = 1
})
