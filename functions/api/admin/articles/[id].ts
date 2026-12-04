import { isAdminResponse, requireAdmin } from '../../../_shared/auth'
import { validateArticleInput, normalizeDraftInput, getWordCount, serializeArticle } from '../../../_shared/cms'
import { jsonResponse, parseJsonRequest, requireSameOrigin } from '../../../_shared/http'
import type { DatabaseArticle } from '../../../_shared/cms'
import type { PagesContext } from '../../../_shared/types'

export async function onRequestGet(context: PagesContext): Promise<Response> {
  const admin = await requireAdmin(context)
  if (isAdminResponse(admin)) return admin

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
  const now = new Date().toISOString()
  try {
    const result = await context.env.CMS_DB.prepare(
      `UPDATE cms_articles SET
        slug = ?, title = ?, seo_title = ?, seo_description = ?, focus_keyword = ?,
        excerpt = ?, body_json = ?, category = ?, tags_json = ?, thumbnail_url = ?,
        thumbnail_alt = ?, thumbnail_credit = ?, author = ?, word_count = ?, updated_at = ?
      WHERE id = ?`
    ).bind(
      input.slug,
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
      getWordCount(input.body),
      now,
      context.params.id
    ).run()
    if (!result.success) throw new Error('D1 did not update the article.')

    return result.meta?.changes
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

  const admin = await requireAdmin(context)
  if (isAdminResponse(admin)) return admin

  try {
    const result = await context.env.CMS_DB.prepare(
      'DELETE FROM cms_articles WHERE id = ? AND status = ?'
    ).bind(context.params.id, 'draft').run()
    if (!result.success) throw new Error('D1 did not delete the draft.')
    return result.meta?.changes
      ? jsonResponse({ deleted: true })
      : jsonResponse({ error: 'Draft not found. Published articles cannot be deleted here.' }, 404)
  } catch (error) {
    console.error('Failed to delete CMS draft.', error)
    return jsonResponse({ error: 'Unable to delete the draft right now.' }, 500)
  }
}
