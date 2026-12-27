import { isAdminResponse, requireAdmin } from '../../../_shared/auth'
import {
  extractMediaKeysFromArticle,
  getWordCount,
  normalizeDraftInput,
  serializeArticle,
  validateArticleInput,
} from '../../../_shared/cms'
import { isValidUuid, jsonResponse, parseJsonRequest, rejectCrossOriginRead, requireSameOrigin } from '../../../_shared/http'
import { checkRateLimit } from '../../../_shared/rate-limit'
import type { DatabaseArticle } from '../../../_shared/cms'
import type { PagesContext } from '../../../_shared/types'

export async function onRequestGet(context: PagesContext): Promise<Response> {
  const corsError = rejectCrossOriginRead(context.request)
  if (corsError) return corsError

  const rateError = checkRateLimit(context.request, 'admin-read', 60)
  if (rateError) return rateError

  const admin = await requireAdmin(context)
  if (isAdminResponse(admin)) return admin

  if (!isValidUuid(context.params.id)) {
    return jsonResponse({ error: 'Article not found.' }, 404)
  }

  try {
    const article = await context.env.CMS_DB.prepare(
      'SELECT * FROM cms_articles WHERE id = ?'
    ).bind(context.params.id).first<DatabaseArticle>()
    return article
      ? jsonResponse({ article: serializeArticle(article) })
      : jsonResponse({ error: 'Article not found.' }, 404)
  } catch (error) {
    console.error('Failed to load CMS article.', error)
    return jsonResponse({ error: 'Unable to load the article right now.' }, 500)
  }
}

export async function onRequestPut(context: PagesContext): Promise<Response> {
  const originError = requireSameOrigin(context.request)
  if (originError) return originError

  const rateError = checkRateLimit(context.request, 'admin-write', 30)
  if (rateError) return rateError

  const admin = await requireAdmin(context)
  if (isAdminResponse(admin)) return admin

  if (!isValidUuid(context.params.id)) {
    return jsonResponse({ error: 'Article not found.' }, 404)
  }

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
  const now = new Date().toISOString()
  try {
    const currentArticle = await context.env.CMS_DB.prepare(
      'SELECT * FROM cms_articles WHERE id = ?'
    ).bind(context.params.id).first<DatabaseArticle>()
    if (!currentArticle) return jsonResponse({ error: 'Article not found.' }, 404)
    if (draftRequest && currentArticle.status !== 'draft') {
      return jsonResponse({ error: 'Published articles must pass full validation when saving.' }, 409)
    }

    const effectiveSlug = draftRequest
      ? (input.slug || currentArticle.slug || `draft-${currentArticle.id}`)
      : input.slug

    const statements = []
    if (!draftRequest) {
      statements.push(context.env.CMS_DB.prepare(
        `INSERT INTO cms_article_revisions (id, article_id, snapshot_json, created_at)
         VALUES (?, ?, ?, ?)`
      ).bind(crypto.randomUUID(), context.params.id, JSON.stringify(serializeArticle(currentArticle)), now))
    }

    statements.push(context.env.CMS_DB.prepare(
      `UPDATE cms_articles SET
        slug = ?, title = ?, seo_title = ?, seo_description = ?, focus_keyword = ?,
        excerpt = ?, body_json = ?, category = ?, tags_json = ?, thumbnail_url = ?,
        thumbnail_alt = ?, thumbnail_credit = ?, author = ?, author_credentials = ?,
        reviewer = ?, reviewer_credentials = ?, last_updated_date = ?, sources_json = ?,
        affiliate_disclosure = ?, faqs_json = ?, canonical_url = ?, noindex = ?,
        thumbnail_width = ?, thumbnail_height = ?, word_count = ?, updated_at = ?
      WHERE id = ?`
    ).bind(
      effectiveSlug,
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
      input.thumbnailCredit || null,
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
      getWordCount(input.body),
      now,
      context.params.id
    ))
    const results = await context.env.CMS_DB.batch(statements)
    if (results.some((result) => !result.success)) throw new Error('D1 did not update the article.')
    const result = results[results.length - 1]

    return result?.meta?.changes
      ? jsonResponse({ id: context.params.id, updatedAt: now })
      : jsonResponse({ error: 'Article not found.' }, 404)
  } catch (error) {
    console.error('Failed to update CMS article.', error)
    if (error instanceof Error && /UNIQUE constraint failed/i.test(error.message)) {
      return jsonResponse({ error: 'That article slug is already in use.' }, 409)
    }
    return jsonResponse({ error: 'Unable to save the article right now.' }, 500)
  }
}

export async function onRequestDelete(context: PagesContext): Promise<Response> {
  const originError = requireSameOrigin(context.request)
  if (originError) return originError

  const rateError = checkRateLimit(context.request, 'admin-write', 20)
  if (rateError) return rateError

  const admin = await requireAdmin(context)
  if (isAdminResponse(admin)) return admin

  if (!isValidUuid(context.params.id)) {
    return jsonResponse({ error: 'Draft not found. Published articles cannot be deleted here.' }, 404)
  }

  try {
    const draft = await context.env.CMS_DB.prepare(
      'SELECT * FROM cms_articles WHERE id = ? AND status = ?'
    ).bind(context.params.id, 'draft').first<DatabaseArticle>()
    if (!draft) {
      return jsonResponse({ error: 'Draft not found. Published articles cannot be deleted here.' }, 404)
    }

    const result = await context.env.CMS_DB.prepare(
      'DELETE FROM cms_articles WHERE id = ? AND status = ?'
    ).bind(context.params.id, 'draft').run()
    if (!result.success) throw new Error('D1 did not delete the draft.')
    if (!result.meta?.changes) {
      return jsonResponse({ error: 'Draft not found. Published articles cannot be deleted here.' }, 404)
    }

    if (context.env.CMS_IMAGES?.delete) {
      const candidateKeys = extractMediaKeysFromArticle(draft.thumbnail_url, serializeArticle(draft).body)
      for (const key of candidateKeys) {
        const mediaPath = `/api/media/${key}`
        const [articleRef, revisionRef] = await Promise.all([
          context.env.CMS_DB.prepare(
            'SELECT id FROM cms_articles WHERE thumbnail_url = ? OR body_json LIKE ? LIMIT 1'
          ).bind(mediaPath, `%${mediaPath}%`).first<{ id: string }>(),
          context.env.CMS_DB.prepare(
            'SELECT id FROM cms_article_revisions WHERE snapshot_json LIKE ? LIMIT 1'
          ).bind(`%${mediaPath}%`).first<{ id: string }>(),
        ])
        if (!articleRef && !revisionRef) {
          await context.env.CMS_IMAGES.delete(key).catch((cleanupError) => {
            console.warn(`Failed to clean up orphaned media ${key}.`, cleanupError)
          })
        }
      }
    }

    return jsonResponse({ deleted: true })
  } catch (error) {
    console.error('Failed to delete CMS draft.', error)
    return jsonResponse({ error: 'Unable to delete the draft right now.' }, 500)
  }
}
