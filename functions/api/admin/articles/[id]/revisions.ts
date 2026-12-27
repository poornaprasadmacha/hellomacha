import { isAdminResponse, requireAdmin } from '../../../../_shared/auth'
import { isValidUuid, jsonResponse, rejectCrossOriginRead } from '../../../../_shared/http'
import { checkRateLimit } from '../../../../_shared/rate-limit'
import type { PagesContext } from '../../../../_shared/types'

interface ArticleRevision {
  id: string
  snapshot_json: string
  created_at: string
}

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
    const result = await context.env.CMS_DB.prepare(
      `SELECT id, snapshot_json, created_at
       FROM cms_article_revisions
       WHERE article_id = ?
       ORDER BY created_at DESC
       LIMIT 50`
    ).bind(context.params.id).all<ArticleRevision>()
    if (!result.success) throw new Error('D1 did not return article revisions.')

    return jsonResponse({
      revisions: (result.results || []).map((revision) => ({
        id: revision.id,
        createdAt: revision.created_at,
        snapshot: JSON.parse(revision.snapshot_json),
      })),
    })
  } catch (error) {
    console.error('Failed to load CMS article revisions.', error)
    return jsonResponse({ error: 'Unable to load revision history right now.' }, 500)
  }
}
