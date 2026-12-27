import { isAdminResponse, requireAdmin } from '../../_shared/auth'
import { validateArticleInput, normalizeDraftInput, getWordCount, serializeArticle } from '../../_shared/cms'
import { jsonResponse, parseJsonRequest, rejectCrossOriginRead, requireSameOrigin } from '../../_shared/http'
import { checkRateLimit } from '../../_shared/rate-limit'
import type { DatabaseArticle } from '../../_shared/cms'
import type { PagesContext } from '../../_shared/types'

export async function onRequestGet(context: PagesContext): Promise<Response> {
  const corsError = rejectCrossOriginRead(context.request)
  if (corsError) return corsError

  const rateError = checkRateLimit(context.request, 'admin-read', 60)
  if (rateError) return rateError

  const admin = await requireAdmin(context)
  if (isAdminResponse(admin)) return admin

  try {
    const result = await context.env.CMS_DB
      .prepare('SELECT * FROM cms_articles ORDER BY updated_at DESC')
      .all<DatabaseArticle>()
    if (!result.success) throw new Error('D1 did not return the article list.')
    return jsonResponse({ articles: (result.results || []).map(serializeArticle) })
  } catch (error) {
    console.error('Failed to load CMS articles.', error)
    return jsonResponse({ error: 'Unable to load articles right now.' }, 500)
  }
}

export async function onRequestPost(context: PagesContext): Promise<Response> {
  const originError = requireSameOrigin(context.request)
  if (originError) return originError

  const rateError = checkRateLimit(context.request, 'admin-write', 30)
  if (rateError) return rateError

  const admin = await requireAdmin(context)
  if (isAdminResponse(admin)) return admin

  const body = await parseJsonRequest(context.request)
  if (body instanceof Response) return body

  const draftRequest = context.request.headers.get('X-Article-Draft') === 'true'
  const validation = draftRequest
    ? { input: normalizeDraftInput(body), errors: [] }
    : validateArticleInput(body)
  if (validation.errors.length || !validation.input) {
    return jsonResponse({ error: 'Please fix the article fields.', details: validation.errors }, 400)
  }

  const input = validation.input
  const id = crypto.randomUUID()
  const now = new Date().toISOString()
  const wordCount = getWordCount(input.body)
  const slug = input.slug || `draft-${id}`

  try {
    const result = await context.env.CMS_DB.prepare(
      `INSERT INTO cms_articles (
        id, slug, title, seo_title, seo_description, focus_keyword, excerpt,
        body_json, category, tags_json, thumbnail_url, thumbnail_alt, thumbnail_credit, author,
        author_credentials, reviewer, reviewer_credentials, last_updated_date, sources_json,
        affiliate_disclosure, faqs_json, canonical_url, noindex, thumbnail_width, thumbnail_height,
        status, word_count, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'draft', ?, ?, ?)`
    ).bind(
      id,
      slug,
      input.title,
      input.seoTitle,
      input.seoDescription,
      input.focusKeyword,
      input.excerpt,
      JSON.stringify(input.body),
      input.category,
      JSON.stringify(input.tags),
      input.thumbnailUrl || null,
      input.thumbnailAlt,
      input.thumbnailCredit,
      input.author,
      input.authorCredentials,
      input.reviewer,
      input.reviewerCredentials,
      input.lastUpdatedDate || null,
      JSON.stringify(input.sources),
      input.affiliateDisclosure ? 1 : 0,
      JSON.stringify(input.faqs),
      input.canonicalUrl || null,
      input.noindex ? 1 : 0,
      input.thumbnailWidth,
      input.thumbnailHeight,
      wordCount,
      now,
      now
    ).run()
    if (!result.success) throw new Error('D1 did not create the article.')
    return jsonResponse({ id, status: 'draft' }, 201)
  } catch (error) {
    console.error('Failed to create CMS article.', error)
    if (error instanceof Error && /UNIQUE constraint failed/i.test(error.message)) {
      return jsonResponse({ error: 'That article slug is already in use.' }, 409)
    }
    return jsonResponse({ error: 'Unable to create the article right now.' }, 500)
  }
}
