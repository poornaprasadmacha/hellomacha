import { serializeArticle, validateArticleInput, type DatabaseArticle } from '../../_shared/cms'
import { isPagesDeployHook } from '../../_shared/deploy'
import { jsonResponse } from '../../_shared/http'
import { checkRateLimit } from '../../_shared/rate-limit'
import type { PagesContext } from '../../_shared/types'

interface ArticleId {
  id: string
}

async function constantTimeEquals(a: string, b: string): Promise<boolean> {
  const encoder = new TextEncoder()
  const [hashA, hashB] = await Promise.all([
    crypto.subtle.digest('SHA-256', encoder.encode(a)),
    crypto.subtle.digest('SHA-256', encoder.encode(b)),
  ])
  const bytesA = new Uint8Array(hashA)
  const bytesB = new Uint8Array(hashB)
  let diff = a.length === b.length ? 0 : 1
  for (let index = 0; index < bytesA.length; index++) {
    diff |= bytesA[index] ^ bytesB[index]
  }
  return diff === 0
}

export async function onRequestPost(context: PagesContext): Promise<Response> {
  const rateError = checkRateLimit(context.request, 'cron-publish', 12)
  if (rateError) return rateError

  const secFetchSite = context.request.headers.get('sec-fetch-site')?.toLowerCase()
  if (secFetchSite === 'cross-site' || secFetchSite === 'same-origin' || secFetchSite === 'same-site') {
    return jsonResponse({ error: 'Browser requests are not allowed on cron endpoints.' }, 403)
  }

  const scheduleToken = context.env.CMS_SCHEDULE_TOKEN?.trim()
  if (!scheduleToken) {
    return jsonResponse({ error: 'Scheduled publishing is not configured.' }, 503)
  }
  const authorization = context.request.headers.get('Authorization') || ''
  if (!authorization.startsWith('Bearer ') || !(await constantTimeEquals(authorization, `Bearer ${scheduleToken}`))) {
    return jsonResponse({ error: 'Unauthorized.' }, 401)
  }

  const now = new Date().toISOString()

  try {
    const dueResult = await context.env.CMS_DB.prepare(
      `SELECT * FROM cms_articles
       WHERE status = 'draft' AND scheduled_at <= ? AND word_count >= 500`
    ).bind(now).all<DatabaseArticle>()
    if (!dueResult.success) throw new Error('D1 did not return scheduled articles.')

    let publishedCount = 0
    for (const article of dueResult.results || []) {
      const validation = validateArticleInput(serializeArticle(article))
      if (validation.errors.length) {
        console.error(`Skipping scheduled publish for invalid article ${article.id}:`, validation.errors)
        continue
      }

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
