import { isAdminResponse, requireAdmin } from '../../../_shared/auth'
import { serializeArticle, validateArticleInput, type DatabaseArticle } from '../../../_shared/cms'
import { isValidUuid, jsonResponse, parseJsonRequest, requireSameOrigin } from '../../../_shared/http'
import { checkRateLimit } from '../../../_shared/rate-limit'
import type { PagesContext } from '../../../_shared/types'

interface ScheduleRequest {
  scheduledAt: string
}

function isScheduleRequest(value: unknown): value is ScheduleRequest {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false
  const scheduledAt = (value as Record<string, unknown>).scheduledAt
  return typeof scheduledAt === 'string'
    && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(scheduledAt)
}

export async function onRequestPost(context: PagesContext): Promise<Response> {
  const originError = requireSameOrigin(context.request)
  if (originError) return originError

  const rateError = checkRateLimit(context.request, 'admin-schedule', 20)
  if (rateError) return rateError

  const admin = await requireAdmin(context)
  if (isAdminResponse(admin)) return admin

  if (!isValidUuid(context.params.id)) {
    return jsonResponse({ error: 'Article not found.' }, 404)
  }

  const body = await parseJsonRequest(context.request)
  if (body instanceof Response) return body
  if (!isScheduleRequest(body)) {
    return jsonResponse({ error: 'Choose a valid date and time for scheduled publishing.' }, 400)
  }

  const scheduledDate = new Date(body.scheduledAt)
  if (
    !Number.isFinite(scheduledDate.getTime())
    || scheduledDate.toISOString() !== body.scheduledAt
    || scheduledDate.getTime() <= Date.now()
  ) {
    return jsonResponse({ error: 'The scheduled publishing time must be in the future.' }, 400)
  }

  try {
    const article = await context.env.CMS_DB.prepare(
      'SELECT * FROM cms_articles WHERE id = ?'
    ).bind(context.params.id).first<DatabaseArticle>()
    if (!article) return jsonResponse({ error: 'Article not found.' }, 404)
    if (article.status !== 'draft') {
      return jsonResponse({ error: 'Only drafts can be scheduled.' }, 409)
    }
    if (article.word_count < 500) {
      return jsonResponse({ error: 'Add at least 500 words before scheduling this article.' }, 400)
    }
    const validation = validateArticleInput(serializeArticle(article))
    if (validation.errors.length) {
      return jsonResponse({
        error: 'Complete the publish checklist before scheduling.',
        details: validation.errors,
      }, 400)
    }

    const scheduledAt = scheduledDate.toISOString()
    const updatedAt = new Date().toISOString()
    const result = await context.env.CMS_DB.prepare(
      `UPDATE cms_articles SET scheduled_at = ?, updated_at = ?
       WHERE id = ? AND status = 'draft'`
    ).bind(scheduledAt, updatedAt, context.params.id).run()
    if (!result.success) throw new Error('D1 did not schedule the article.')
    if (!result.meta?.changes) {
      return jsonResponse({ error: 'The article could not be scheduled because its status changed.' }, 409)
    }

    return jsonResponse({ scheduledAt })
  } catch (error) {
    console.error('Failed to schedule CMS article.', error)
    return jsonResponse({ error: 'Unable to schedule the article right now.' }, 500)
  }
}

export async function onRequestDelete(context: PagesContext): Promise<Response> {
  const originError = requireSameOrigin(context.request)
  if (originError) return originError

  const rateError = checkRateLimit(context.request, 'admin-schedule', 20)
  if (rateError) return rateError

  const admin = await requireAdmin(context)
  if (isAdminResponse(admin)) return admin

  if (!isValidUuid(context.params.id)) {
    return jsonResponse({ error: 'Article not found.' }, 404)
  }

  try {
    const article = await context.env.CMS_DB.prepare(
      'SELECT status FROM cms_articles WHERE id = ?'
    ).bind(context.params.id).first<{ status: 'draft' | 'published' }>()
    if (!article) return jsonResponse({ error: 'Article not found.' }, 404)
    if (article.status !== 'draft') {
      return jsonResponse({ error: 'Only draft schedules can be cancelled.' }, 409)
    }

    const result = await context.env.CMS_DB.prepare(
      `UPDATE cms_articles SET scheduled_at = NULL, updated_at = ?
       WHERE id = ? AND status = 'draft'`
    ).bind(new Date().toISOString(), context.params.id).run()
    if (!result.success) throw new Error('D1 did not cancel the article schedule.')
    return jsonResponse({ scheduledAt: null })
  } catch (error) {
    console.error('Failed to cancel CMS article schedule.', error)
    return jsonResponse({ error: 'Unable to cancel the schedule right now.' }, 500)
  }
}
