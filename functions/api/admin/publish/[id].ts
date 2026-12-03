import { isAdminResponse, requireAdmin } from '../../../_shared/auth'
import { jsonResponse, requireSameOrigin } from '../../../_shared/http'
import type { PagesContext } from '../../../_shared/types'

function isPagesDeployHook(value: string): boolean {
  try {
    const url = new URL(value)
    return url.protocol === 'https:'
      && url.hostname === 'api.cloudflare.com'
      && /^\/client\/v4\/pages\/webhooks\/deploy_hooks\/[^/]+$/.test(url.pathname)
  } catch {
    return false
  }
}

export async function onRequestPost(context: PagesContext): Promise<Response> {
  const originError = requireSameOrigin(context.request)
  if (originError) return originError

  const admin = await requireAdmin(context)
  if (isAdminResponse(admin)) return admin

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
      'SELECT id, status, word_count FROM cms_articles WHERE id = ?'
    ).bind(context.params.id).first<{ id: string; status: 'draft' | 'published'; word_count: number }>()
    if (!article) return jsonResponse({ error: 'Article not found.' }, 404)
    if (article.word_count < 500) {
      return jsonResponse({ error: 'Add at least 500 words before publishing to avoid thin content.' }, 400)
    }

    const now = new Date().toISOString()
    const updateResult = await context.env.CMS_DB.prepare(
      `UPDATE cms_articles SET status = 'published',
        published_at = COALESCE(published_at, ?), updated_at = ? WHERE id = ?`
    ).bind(now, now, context.params.id).run()
    if (!updateResult.success) throw new Error('D1 did not publish the article.')

    const response = await fetch(deployHook, { method: 'POST' })
    if (!response.ok) {
      console.error('Pages deploy hook returned an unsuccessful status.', response.status)
      return jsonResponse({
        error: 'The article is published in the CMS, but the site rebuild could not be started. Retry publishing to trigger it again.',
      }, 502)
    }

    return jsonResponse({ status: 'published', rebuildStarted: true }, 202)
  } catch (error) {
    console.error('Failed to publish CMS article.', error)
    return jsonResponse({ error: 'Unable to publish the article right now.' }, 500)
  }
}
