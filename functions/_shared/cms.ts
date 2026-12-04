export interface RichTextMark {
  type: 'bold' | 'italic' | 'strike' | 'underline' | 'code' | 'link'
  attrs?: Record<string, unknown>
}

export interface RichTextNode {
  type: string
  attrs?: Record<string, unknown>
  text?: string
  marks?: RichTextMark[]
  content?: RichTextNode[]
}

export interface CmsArticleInput {
  slug: string
  title: string
  seoTitle: string
  seoDescription: string
  focusKeyword: string
  excerpt: string
  body: RichTextNode
  category: string
  tags: string[]
  thumbnailUrl: string
  thumbnailAlt: string
  thumbnailCredit: string
  author: string
}

export interface CmsArticleRecord extends CmsArticleInput {
  id: string
  status: 'draft' | 'published'
  wordCount: number
  createdAt: string
  updatedAt: string
  publishedAt: string | null
  scheduledAt: string | null
}

interface DatabaseArticle {
  id: string
  slug: string
  title: string
  seo_title: string
  seo_description: string
  focus_keyword: string
  excerpt: string
  body_json: string
  category: string
  tags_json: string
  thumbnail_url: string | null
  thumbnail_alt: string
  thumbnail_credit: string | null
  author: string
  status: 'draft' | 'published'
  word_count: number
  created_at: string
  updated_at: string
  published_at: string | null
  scheduled_at: string | null
}

const allowedNodes = new Set([
  'doc',
  'paragraph',
  'heading',
  'bulletList',
  'orderedList',
  'listItem',
  'blockquote',
  'codeBlock',
  'horizontalRule',
  'hardBreak',
  'image',
  'text',
])

const allowedMarks = new Set([
  'bold',
  'italic',
  'strike',
  'underline',
  'code',
  'link',
])

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function safeUrl(value: string): boolean {
  if (value.startsWith('/') && !value.startsWith('//')) return true

  try {
    const url = new URL(value)
    return url.protocol === 'https:' || url.protocol === 'http:' || url.protocol === 'mailto:'
  } catch {
    return false
  }
}

function safeImageUrl(value: string): boolean {
  if (value.startsWith('/') && !value.startsWith('//')) return true

  try {
    const url = new URL(value)
    return url.protocol === 'https:' || url.protocol === 'http:'
  } catch {
    return false
  }
}

function validateNode(value: unknown, depth = 0): value is RichTextNode {
  if (!isRecord(value) || depth > 20 || typeof value.type !== 'string') return false
  if (!allowedNodes.has(value.type)) return false
  if (value.type === 'text' && typeof value.text !== 'string') return false
  if (value.content !== undefined) {
    if (!Array.isArray(value.content) || !value.content.every((node) => validateNode(node, depth + 1))) {
      return false
    }
  }
  if (value.marks !== undefined) {
    if (!Array.isArray(value.marks)) return false
    for (const mark of value.marks) {
      if (!isRecord(mark) || typeof mark.type !== 'string' || !allowedMarks.has(mark.type)) return false
      if (
        mark.type === 'link' &&
        (!isRecord(mark.attrs) || typeof mark.attrs.href !== 'string' || !safeUrl(mark.attrs.href))
      ) {
        return false
      }
    }
  }
  if (value.type === 'image') {
    if (
      !isRecord(value.attrs) ||
      typeof value.attrs.src !== 'string' ||
      !safeImageUrl(value.attrs.src) ||
      typeof value.attrs.alt !== 'string'
    ) {
      return false
    }
  }
  if (value.type === 'heading') {
    if (!isRecord(value.attrs) || ![2, 3, 4, 5, 6].includes(Number(value.attrs.level))) return false
  }
  return true
}

export function getWordCount(node: RichTextNode): number {
  if (node.type === 'text') {
    const words = (node.text || '').trim()
    return words ? words.split(/\s+/).filter(Boolean).length : 0
  }

  return (node.content || []).reduce((total, child) => total + getWordCount(child), 0)
}

function cleanString(value: unknown): string {
  return typeof value === 'string' ? value.trim() : ''
}

export function validateArticleInput(value: unknown): {
  input?: CmsArticleInput
  errors: string[]
} {
  if (!isRecord(value)) return { errors: ['Article data must be an object.'] }

  const errors: string[] = []
  const input: CmsArticleInput = {
    slug: cleanString(value.slug),
    title: cleanString(value.title),
    seoTitle: cleanString(value.seoTitle),
    seoDescription: cleanString(value.seoDescription),
    focusKeyword: cleanString(value.focusKeyword),
    excerpt: cleanString(value.excerpt),
    body: value.body as RichTextNode,
    category: cleanString(value.category),
    tags: Array.isArray(value.tags)
      ? value.tags.filter((tag): tag is string => typeof tag === 'string').map((tag) => tag.trim())
      : [],
    thumbnailUrl: cleanString(value.thumbnailUrl),
    thumbnailAlt: cleanString(value.thumbnailAlt),
    thumbnailCredit: cleanString(value.thumbnailCredit),
    author: cleanString(value.author),
  }

  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(input.slug)) {
    errors.push('Use a lowercase, hyphen-separated URL slug.')
  }
  if (input.title.length < 20 || input.title.length > 120) {
    errors.push('The article title must be between 20 and 120 characters.')
  }
  if (input.seoTitle.length < 20 || input.seoTitle.length > 70) {
    errors.push('The SEO title must be between 20 and 70 characters.')
  }
  if (input.seoDescription.length < 50 || input.seoDescription.length > 170) {
    errors.push('The SEO description must be between 50 and 170 characters.')
  }
  if (input.focusKeyword.length < 2 || input.focusKeyword.length > 80) {
    errors.push('Add a focus keyword between 2 and 80 characters.')
  }
  if (input.excerpt.length < 50 || input.excerpt.length > 240) {
    errors.push('The article summary must be between 50 and 240 characters.')
  }
  if (!validateNode(input.body) || input.body.type !== 'doc') {
    errors.push('The article body contains unsupported or invalid formatting.')
  }
  if (input.category.length < 2 || input.category.length > 80) {
    errors.push('Add a category between 2 and 80 characters.')
  }
  if (input.tags.length > 8 || input.tags.some((tag) => !tag || tag.length > 40)) {
    errors.push('Use up to 8 tags, each no longer than 40 characters.')
  }
  if (input.thumbnailUrl && !safeImageUrl(input.thumbnailUrl)) {
    errors.push('The featured image URL must use HTTP or HTTPS, or be a site-relative path.')
  }
  if (input.thumbnailCredit.length > 200) {
    errors.push('The featured image credit must be 200 characters or fewer.')
  }
  if (input.author.length < 2 || input.author.length > 100) {
    errors.push('Add an author name between 2 and 100 characters.')
  }

  return { input, errors }
}

export function normalizeDraftInput(value: unknown): CmsArticleInput {
  if (!isRecord(value)) return {
    slug: '',
    title: '',
    seoTitle: '',
    seoDescription: '',
    focusKeyword: '',
    excerpt: '',
    body: { type: 'doc', content: [{ type: 'paragraph' }] },
    category: '',
    tags: [],
    thumbnailUrl: '',
    thumbnailAlt: '',
    thumbnailCredit: '',
    author: 'Macha Venkata Sivarama Krishna',
  }

  const body = validateNode(value.body) && (value.body as RichTextNode).type === 'doc'
    ? value.body as RichTextNode
    : { type: 'doc', content: [{ type: 'paragraph' }] }

  const slug = cleanString(value.slug)
  const title = cleanString(value.title)
  return {
    slug: /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)
      ? slug
      : '',
    title,
    seoTitle: cleanString(value.seoTitle),
    seoDescription: cleanString(value.seoDescription),
    focusKeyword: cleanString(value.focusKeyword),
    excerpt: cleanString(value.excerpt),
    body,
    category: cleanString(value.category),
    tags: Array.isArray(value.tags)
      ? value.tags.filter((tag): tag is string => typeof tag === 'string').map((tag) => tag.trim()).filter(Boolean).slice(0, 8)
      : [],
    thumbnailUrl: cleanString(value.thumbnailUrl),
    thumbnailAlt: cleanString(value.thumbnailAlt),
    thumbnailCredit: cleanString(value.thumbnailCredit),
    author: cleanString(value.author) || 'Macha Venkata Sivarama Krishna',
  }
}

export function serializeArticle(row: DatabaseArticle): CmsArticleRecord {
  let body: RichTextNode
  let tags: string[]
  try {
    body = JSON.parse(row.body_json) as RichTextNode
    tags = JSON.parse(row.tags_json) as string[]
  } catch {
    throw new Error(`CMS article ${row.id} contains invalid JSON.`)
  }

  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    seoTitle: row.seo_title,
    seoDescription: row.seo_description,
    focusKeyword: row.focus_keyword,
    excerpt: row.excerpt,
    body,
    category: row.category,
    tags,
    thumbnailUrl: row.thumbnail_url || '',
    thumbnailAlt: row.thumbnail_alt,
    thumbnailCredit: row.thumbnail_credit || '',
    author: row.author,
    status: row.status,
    wordCount: row.word_count,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    publishedAt: row.published_at,
    scheduledAt: row.scheduled_at,
  }
}

export type { DatabaseArticle }
