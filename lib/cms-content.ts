import fs from 'node:fs'
import path from 'node:path'
import type { CmsArticleRecord, RichTextNode } from '../functions/_shared/cms'

const exportPath = path.join(process.cwd(), 'content', 'cms-export.json')

export interface PublishedCmsArticle extends Omit<CmsArticleRecord, 'status'> {
  status: 'published'
}

function isRichTextNode(value: unknown): value is RichTextNode {
  if (typeof value !== 'object' || value === null || !('type' in value) || typeof value.type !== 'string') {
    return false
  }
  if ('text' in value && typeof value.text !== 'string') return false
  if ('content' in value && (!Array.isArray(value.content) || !value.content.every(isRichTextNode))) {
    return false
  }
  return true
}

function isPublishedArticle(value: unknown): value is PublishedCmsArticle {
  if (typeof value !== 'object' || value === null) return false
  const article = value as Record<string, unknown>
  return (
    typeof article.id === 'string' &&
    typeof article.slug === 'string' &&
    typeof article.title === 'string' &&
    typeof article.seoTitle === 'string' &&
    typeof article.seoDescription === 'string' &&
    typeof article.focusKeyword === 'string' &&
    typeof article.excerpt === 'string' &&
    isRichTextNode(article.body) &&
    typeof article.category === 'string' &&
    Array.isArray(article.tags) &&
    typeof article.thumbnailUrl === 'string' &&
    typeof article.thumbnailAlt === 'string' &&
    typeof article.author === 'string' &&
    article.status === 'published' &&
    typeof article.wordCount === 'number' &&
    typeof article.createdAt === 'string' &&
    typeof article.updatedAt === 'string' &&
    typeof article.publishedAt === 'string'
  )
}

export function getCmsArticles(): PublishedCmsArticle[] {
  if (!fs.existsSync(exportPath)) return []

  const parsed: unknown = JSON.parse(fs.readFileSync(exportPath, 'utf8'))
  if (!Array.isArray(parsed)) {
    throw new Error('The generated CMS article export must contain an array.')
  }

  return parsed.map((value): PublishedCmsArticle => {
    if (!isPublishedArticle(value)) {
      throw new Error('The generated CMS article export contains an invalid article.')
    }
    return value
  })
}

export function getCmsArticleSlugs(): string[] {
  return getCmsArticles().map((article) => article.slug)
}

export function getCmsWordCount(body: RichTextNode): number {
  const text = body.type === 'text' ? body.text || '' : ''
  const children = (body.content || []).map(getCmsWordCount).join(' ')
  const words = `${text} ${children}`.trim()
  return words ? words.split(/\s+/).length : 0
}
