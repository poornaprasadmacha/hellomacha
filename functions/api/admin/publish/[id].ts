import { isAdminResponse, requireAdmin } from '../../../_shared/auth'
import { isPagesDeployHook } from '../../../_shared/deploy'
import { serializeArticle, validateArticleInput, type DatabaseArticle } from '../../../_shared/cms'
import { isValidUuid, jsonResponse, requireSameOrigin } from '../../../_shared/http'
import { checkRateLimit } from '../../../_shared/rate-limit'
import type { PagesContext } from '../../../_shared/types'

export async function onRequestPost(context: PagesContext): Promise<Response> {
  const originError = requireSameOrigin(context.request)
  if (originError) return originError

  const rateError = checkRateLimit(context.request, 'admin-publish', 15)
  if (rateError) return rateError

  const admin = await requireAdmin(context)
  if (isAdminResponse(admin)) return admin

  if (!isValidUuid(context.params.id)) {
    return jsonResponse({ error: 'Article not found.' }, 404)
  }

  const deployHook = context.env.PAGES_DEPLOY_HOOK_URL
  if (!deployHook) {
    return jsonResponse({ error: 'Publishing is not configured. Add the Pages deploy hook first.' }, 503)
  }
  if (!isPagesDeployHook(deployHook)) {
    return jsonResponse({
      error: "The deployment hook is not a Cloudflare Pages hook. Configure PAGES_DEPLOY_HOOK_URL with this project's Pages deploy hook for the production branch.",
    }, 503)
  }

  try {
    const article = await context.env.CMS_DB.prepare(
      'SELECT * FROM cms_articles WHERE id = ?'
    ).bind(context.params.id).first<DatabaseArticle>()
    if (!article) return jsonResponse({ error: 'Article not found.' }, 404)
    if (article.word_count < 500) {
      return jsonResponse({ error: 'Add at least 500 words before publishing to avoid thin content.' }, 400)
    }
    const validation = validateArticleInput(serializeArticle(article))
    if (validation.errors.length) {
      return jsonResponse({
        error: 'Complete the publish checklist before publishing.',
        details: validation.errors,
      }, 400)
    }

    const now = new Date().toISOString()
    const updateResult = await context.env.CMS_DB.prepare(
      `UPDATE cms_articles SET status = 'published',
        published_at = COALESCE(published_at, ?), scheduled_at = NULL,
        rebuild_pending = 1, updated_at = ? WHERE id = ?`
    ).bind(now, now, context.params.id).run()
    if (!updateResult.success) throw new Error('D1 did not publish the article.')

    const response = await fetch(deployHook, { method: 'POST' })
    if (!response.ok) {
      console.error('Pages deploy hook returned an unsuccessful status.', response.status)
      return jsonResponse({
        error: 'The article is published in the CMS, but the site rebuild could not be started. Retry publishing to trigger it again.',
      }, 502)
    }

    const clearPending = await context.env.CMS_DB.prepare(
      `UPDATE cms_articles SET rebuild_pending = 0
       WHERE id = ? AND status = 'published' AND rebuild_pending = 1`
    ).bind(context.params.id).run()
    if (!clearPending.success) throw new Error('D1 did not clear the rebuild status.')

    return jsonResponse({ status: 'published', rebuildStarted: true }, 202)
  } catch (error) {
    console.error('Failed to publish CMS article.', error)
    return jsonResponse({ error: 'Unable to publish the article right now.' }, 500)
  }
}
