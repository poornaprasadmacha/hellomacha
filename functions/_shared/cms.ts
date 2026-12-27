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

export interface CmsArticleSource {
  name: string
  url: string
}

export interface CmsArticleFaq {
  question: string
  answer: string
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
  authorCredentials: string
  reviewer: string
  reviewerCredentials: string
  lastUpdatedDate: string
  sources: CmsArticleSource[]
  affiliateDisclosure: boolean
  faqs: CmsArticleFaq[]
  canonicalUrl: string
  noindex: boolean
  thumbnailWidth: number | null
  thumbnailHeight: number | null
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
  author_credentials: string
  reviewer: string
  reviewer_credentials: string
  last_updated_date: string | null
  sources_json: string
  affiliate_disclosure: number
  faqs_json: string
  canonical_url: string | null
  noindex: number
  thumbnail_width: number | null
  thumbnail_height: number | null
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
  'table',
  'tableRow',
  'tableHeader',
  'tableCell',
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

function hasControlCharsOrOversized(value: string): boolean {
  if (value.length === 0 || value.length > 2048) return true
  for (let i = 0; i < value.length; i += 1) {
    const code = value.charCodeAt(i)
    if (code < 32 || code === 127) return true
  }
  return false
}

function sanitizeSafeNodeAttrs(type: string, attrs: unknown): Record<string, unknown> | undefined {
  if (!isRecord(attrs)) return undefined

  if (type === 'codeBlock' && typeof attrs.language === 'string' && /^[a-z0-9_+-]{1,32}$/i.test(attrs.language)) {
    return { language: attrs.language }
  }

  if (type === 'tableCell' || type === 'tableHeader') {
    const clean: Record<string, unknown> = {}
    if (Number.isInteger(attrs.colspan) && Number(attrs.colspan) >= 1 && Number(attrs.colspan) <= 20) {
      clean.colspan = Number(attrs.colspan)
    }
    if (Number.isInteger(attrs.rowspan) && Number(attrs.rowspan) >= 1 && Number(attrs.rowspan) <= 50) {
      clean.rowspan = Number(attrs.rowspan)
    }
    if (Array.isArray(attrs.colwidth) && attrs.colwidth.length <= 20 && attrs.colwidth.every((n) => Number.isInteger(n) && Number(n) > 0 && Number(n) <= 2000)) {
      clean.colwidth = attrs.colwidth.map((n) => Number(n))
    }
    return Object.keys(clean).length > 0 ? clean : undefined
  }

  return undefined
}

function safeUrl(value: string): boolean {
  if (hasControlCharsOrOversized(value)) return false
  if ((value.startsWith('/') && !value.startsWith('//')) || value.startsWith('#')) return true

  try {
    const url = new URL(value)
    if (url.username || url.password) return false
    return url.protocol === 'https:' || url.protocol === 'http:' || url.protocol === 'mailto:'
  } catch {
    return false
  }
}

function safeImageUrl(value: string): boolean {
  if (hasControlCharsOrOversized(value)) return false
  if (value.startsWith('/') && !value.startsWith('//')) return true

  try {
    const url = new URL(value)
    if (url.username || url.password) return false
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
      typeof value.attrs.alt !== 'string' ||
      (value.attrs.width !== undefined && (!Number.isInteger(value.attrs.width) || Number(value.attrs.width) < 1)) ||
      (value.attrs.height !== undefined && (!Number.isInteger(value.attrs.height) || Number(value.attrs.height) < 1))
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

function getImageErrors(node: RichTextNode): string[] {
  const errors: string[] = []
  if (node.type === 'image') {
    const src = cleanString(node.attrs?.src)
    if (!cleanString(node.attrs?.alt)) errors.push('Add alt text to every article image.')
    if (!src.startsWith('/api/media/')) {
      errors.push('Upload every article image to HelloMacha hosting before publishing.')
    }
    if (!Number.isInteger(node.attrs?.width) || !Number.isInteger(node.attrs?.height)) {
      errors.push('Every article image must have saved width and height.')
    }
  }
  for (const child of node.content || []) errors.push(...getImageErrors(child))
  return errors
}

function isValidHttpUrl(value: string): boolean {
  if (hasControlCharsOrOversized(value)) return false
  try {
    const url = new URL(value)
    if (url.username || url.password) return false
    return url.protocol === 'https:' || url.protocol === 'http:'
  } catch {
    return false
  }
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
    authorCredentials: cleanString(value.authorCredentials),
    reviewer: cleanString(value.reviewer),
    reviewerCredentials: cleanString(value.reviewerCredentials),
    lastUpdatedDate: cleanString(value.lastUpdatedDate),
    sources: Array.isArray(value.sources)
      ? value.sources.map((source) => isRecord(source)
        ? { name: cleanString(source.name), url: cleanString(source.url) }
        : { name: '', url: '' })
      : [],
    affiliateDisclosure: value.affiliateDisclosure === true,
    faqs: Array.isArray(value.faqs)
      ? value.faqs.map((faq) => isRecord(faq)
        ? { question: cleanString(faq.question), answer: cleanString(faq.answer) }
        : { question: '', answer: '' })
      : [],
    canonicalUrl: cleanString(value.canonicalUrl),
    noindex: value.noindex === true,
    thumbnailWidth: Number.isInteger(value.thumbnailWidth) ? Number(value.thumbnailWidth) : null,
    thumbnailHeight: Number.isInteger(value.thumbnailHeight) ? Number(value.thumbnailHeight) : null,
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
  if (input.thumbnailUrl && !input.thumbnailAlt.trim()) {
    errors.push('Add alt text for the featured image before publishing.')
  }
  if (input.thumbnailUrl && !input.thumbnailUrl.startsWith('/api/media/')) {
    errors.push('Upload the featured image to HelloMacha hosting before publishing.')
  }
  if (input.thumbnailUrl && (!input.thumbnailWidth || !input.thumbnailHeight)) {
    errors.push('The featured image must have saved width and height.')
  }
  if (input.thumbnailCredit.length > 200) {
    errors.push('The featured image credit must be 200 characters or fewer.')
  }
  if (input.author.length < 2 || input.author.length > 100) {
    errors.push('Add an author name between 2 and 100 characters.')
  }
  if (input.authorCredentials.length < 2 || input.authorCredentials.length > 160) {
    errors.push('Add the author’s credentials or relevant experience.')
  }
  if (input.reviewer.length > 100 || input.reviewerCredentials.length > 160) {
    errors.push('Reviewer name or credentials are too long.')
  }
  if (input.reviewer && input.reviewerCredentials.length < 2) {
    errors.push('Add credentials for the named reviewer.')
  }
  if (
    input.lastUpdatedDate &&
    (!/^\d{4}-\d{2}-\d{2}$/.test(input.lastUpdatedDate) ||
      Number.isNaN(Date.parse(`${input.lastUpdatedDate}T00:00:00Z`)))
  ) {
    errors.push('Choose a valid last-updated date.')
  }
  if (input.sources.length > 50 || input.sources.some((source) =>
    !source.name || source.name.length > 160 || !isValidHttpUrl(source.url)
  )) {
    errors.push('Each source needs a name and a valid HTTP or HTTPS URL.')
  }
  if (input.faqs.length > 20 || input.faqs.some((faq) =>
    !faq.question || faq.question.length > 300 || !faq.answer || faq.answer.length > 3000
  )) {
    errors.push('Each FAQ needs a question and answer; keep to 20 FAQs maximum.')
  }
  if (input.canonicalUrl && !isValidHttpUrl(input.canonicalUrl)) {
    errors.push('The canonical URL must be a valid HTTP or HTTPS URL.')
  }
  if (
    (value.affiliateDisclosure !== undefined && typeof value.affiliateDisclosure !== 'boolean') ||
    (value.noindex !== undefined && typeof value.noindex !== 'boolean')
  ) {
    errors.push('Disclosure and noindex settings must be enabled or disabled.')
  }
  if (input.thumbnailUrl && (
    (input.thumbnailWidth !== null && input.thumbnailWidth < 1) ||
    (input.thumbnailHeight !== null && input.thumbnailHeight < 1)
  )) {
    errors.push('Image width and height must be positive values.')
  }
  if (validateNode(input.body) && input.body.type === 'doc') {
    errors.push(...getImageErrors(input.body))
  }

  return { input, errors }
}

function sanitizeDraftNode(value: unknown, depth = 0): RichTextNode | null {
  if (!isRecord(value) || depth > 20 || typeof value.type !== 'string') return null
  if (!allowedNodes.has(value.type)) return null

  if (value.type === 'text') {
    if (typeof value.text !== 'string') return null
    const marks = Array.isArray(value.marks)
      ? value.marks.filter((mark): mark is RichTextMark => {
          if (!isRecord(mark) || typeof mark.type !== 'string' || !allowedMarks.has(mark.type)) return false
          if (mark.type === 'link') {
            return isRecord(mark.attrs) && typeof mark.attrs.href === 'string' && safeUrl(mark.attrs.href)
          }
          return true
        })
      : undefined

    return {
      type: 'text',
      text: value.text,
      ...(marks && marks.length > 0 ? { marks } : {}),
    }
  }

  if (value.type === 'image') {
    if (
      !isRecord(value.attrs) ||
      typeof value.attrs.src !== 'string' ||
      !safeImageUrl(value.attrs.src) ||
      typeof value.attrs.alt !== 'string'
    ) {
      return null
    }
    const attrs: Record<string, unknown> = {
      src: value.attrs.src,
      alt: value.attrs.alt,
    }
    if (Number.isInteger(value.attrs.width) && Number(value.attrs.width) >= 1) {
      attrs.width = Number(value.attrs.width)
    }
    if (Number.isInteger(value.attrs.height) && Number(value.attrs.height) >= 1) {
      attrs.height = Number(value.attrs.height)
    }
    return { type: 'image', attrs }
  }

  if (value.type === 'heading') {
    const level = isRecord(value.attrs) && [2, 3, 4, 5, 6].includes(Number(value.attrs.level))
      ? Number(value.attrs.level)
      : 2
    const content = Array.isArray(value.content)
      ? value.content
          .map((child) => sanitizeDraftNode(child, depth + 1))
          .filter((child): child is RichTextNode => child !== null)
      : undefined
    return { type: 'heading', attrs: { level }, ...(content ? { content } : {}) }
  }

  const content = Array.isArray(value.content)
    ? value.content
        .map((child) => sanitizeDraftNode(child, depth + 1))
        .filter((child): child is RichTextNode => child !== null)
    : undefined

  const cleanAttrs = sanitizeSafeNodeAttrs(value.type, value.attrs)
  return {
    type: value.type,
    ...(cleanAttrs ? { attrs: cleanAttrs } : {}),
    ...(content ? { content } : {}),
  }
}

export function extractMediaKeysFromArticle(thumbnailUrl: string | null | undefined, body: RichTextNode): string[] {
  const keys = new Set<string>()
  const addUrl = (url: unknown) => {
    if (typeof url !== 'string' || !url.startsWith('/api/media/')) return
    const key = url.slice('/api/media/'.length).split('?')[0]
    if (/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}\.webp$/i.test(key)) {
      keys.add(key)
    }
  }
  const walk = (node: RichTextNode) => {
    if (node.type === 'image') addUrl(node.attrs?.src)
    for (const child of node.content || []) walk(child)
  }
  addUrl(thumbnailUrl)
  walk(body)
  return [...keys]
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
    authorCredentials: '',
    reviewer: '',
    reviewerCredentials: '',
    lastUpdatedDate: '',
    sources: [],
    affiliateDisclosure: false,
    faqs: [],
    canonicalUrl: '',
    noindex: false,
    thumbnailWidth: null,
    thumbnailHeight: null,
  }

  const sanitizedBody = sanitizeDraftNode(value.body)
  const body = sanitizedBody && sanitizedBody.type === 'doc'
    ? (sanitizedBody.content && sanitizedBody.content.length > 0
        ? sanitizedBody
        : { type: 'doc', content: [{ type: 'paragraph' }] })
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
    authorCredentials: cleanString(value.authorCredentials),
    reviewer: cleanString(value.reviewer),
    reviewerCredentials: cleanString(value.reviewerCredentials),
    lastUpdatedDate: cleanString(value.lastUpdatedDate),
    sources: Array.isArray(value.sources)
      ? value.sources.filter(isRecord).map((source) => ({
          name: cleanString(source.name),
          url: cleanString(source.url),
        })).slice(0, 50)
      : [],
    affiliateDisclosure: value.affiliateDisclosure === true,
    faqs: Array.isArray(value.faqs)
      ? value.faqs.filter(isRecord).map((faq) => ({
          question: cleanString(faq.question),
          answer: cleanString(faq.answer),
        })).slice(0, 20)
      : [],
    canonicalUrl: cleanString(value.canonicalUrl),
    noindex: value.noindex === true,
    thumbnailWidth: Number.isInteger(value.thumbnailWidth) ? Number(value.thumbnailWidth) : null,
    thumbnailHeight: Number.isInteger(value.thumbnailHeight) ? Number(value.thumbnailHeight) : null,
  }
}

export function serializeArticle(row: DatabaseArticle): CmsArticleRecord {
  let body: RichTextNode
  let tags: string[]
  let sources: CmsArticleSource[]
  let faqs: CmsArticleFaq[]
  try {
    body = JSON.parse(row.body_json) as RichTextNode
    tags = JSON.parse(row.tags_json) as string[]
    sources = JSON.parse(row.sources_json) as CmsArticleSource[]
    faqs = JSON.parse(row.faqs_json) as CmsArticleFaq[]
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
    authorCredentials: row.author_credentials || '',
    reviewer: row.reviewer || '',
    reviewerCredentials: row.reviewer_credentials || '',
    lastUpdatedDate: row.last_updated_date || '',
    sources,
    affiliateDisclosure: row.affiliate_disclosure === 1,
    faqs,
    canonicalUrl: row.canonical_url || '',
    noindex: row.noindex === 1,
    thumbnailWidth: row.thumbnail_width,
    thumbnailHeight: row.thumbnail_height,
    status: row.status,
    wordCount: row.word_count,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    publishedAt: row.published_at,
    scheduledAt: row.scheduled_at,
  }
}

export type { DatabaseArticle }
