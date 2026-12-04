import { isPagesDeployHook } from '../../_shared/deploy'
import { jsonResponse } from '../../_shared/http'
import type { PagesContext } from '../../_shared/types'

interface ArticleId {
  id: string
}

export async function onRequestPost(context: PagesContext): Promise<Response> {
  const scheduleToken = context.env.CMS_SCHEDULE_TOKEN
  if (!scheduleToken) {
    return jsonResponse({ error: 'Scheduled publishing is not configured.' }, 503)
  }
  if (context.request.headers.get('Authorization') !== `Bearer ${scheduleToken}`) {
    return jsonResponse({ error: 'Unauthorized.' }, 401)
  }

  const now = new Date().toISOString()

  try {
    const dueResult = await context.env.CMS_DB.prepare(
      `SELECT id FROM cms_articles
       WHERE status = 'draft' AND scheduled_at <= ? AND word_count >= 500`
    ).bind(now).all<ArticleId>()
    if (!dueResult.success) throw new Error('D1 did not return scheduled articles.')

    let publishedCount = 0
    for (const article of dueResult.results || []) {
      const result = await context.env.CMS_DB.prepare(
        `UPDATE cms_articles SET status = 'published',
          published_at = COALESCE(published_at, scheduled_at),
          scheduled_at = NULL, rebuild_pending = 1, updated_at = ?
         WHERE id = ? AND status = 'draft'
           AND scheduled_at <= ? AND word_count >= 500`
      ).bind(now, article.id, now).run()
      if (!result.success) throw new Error(`D1 did not publish scheduled article ${article.id}.`)
      publishedCount += result.meta?.changes || 0
    }

    const pendingResult = await context.env.CMS_DB.prepare(
      `SELECT id FROM cms_articles
       WHERE status = 'published' AND rebuild_pending = 1`
    ).all<ArticleId>()
    if (!pendingResult.success) throw new Error('D1 did not return pending site rebuilds.')
    const pendingArticles = pendingResult.results || []
    if (pendingArticles.length === 0) {
      return jsonResponse({ publishedCount, rebuildStarted: false })
    }

    const deployHook = context.env.PAGES_DEPLOY_HOOK_URL
    if (!deployHook || !isPagesDeployHook(deployHook)) {
      return jsonResponse({ error: 'A valid Pages deploy hook is required to publish scheduled articles.' }, 503)
    }

    const deployResponse = await fetch(deployHook, { method: 'POST' })
    if (!deployResponse.ok) {
      console.error('Scheduled publishing deploy hook returned an unsuccessful status.', deployResponse.status)
      return jsonResponse({ error: 'Articles were published in the CMS, but the site rebuild could not be started.' }, 502)
    }

    for (const article of pendingArticles) {
      const result = await context.env.CMS_DB.prepare(
        `UPDATE cms_articles SET rebuild_pending = 0
         WHERE id = ? AND status = 'published' AND rebuild_pending = 1`
      ).bind(article.id).run()
      if (!result.success) throw new Error(`D1 did not clear rebuild status for article ${article.id}.`)
    }

    return jsonResponse({ publishedCount, rebuildStarted: true }, 202)
  } catch (error) {
    console.error('Failed to process scheduled CMS articles.', error)
    return jsonResponse({ error: 'Unable to process scheduled articles right now.' }, 500)
  }
}
