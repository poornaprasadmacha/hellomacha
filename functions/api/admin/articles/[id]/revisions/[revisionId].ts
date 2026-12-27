import { isAdminResponse, requireAdmin } from '../../../../../_shared/auth'
import {
  getWordCount,
  normalizeDraftInput,
  serializeArticle,
  validateArticleInput,
  type DatabaseArticle,
} from '../../../../../_shared/cms'
import { isPagesDeployHook } from '../../../../../_shared/deploy'
import { isValidUuid, jsonResponse, requireSameOrigin } from '../../../../../_shared/http'
import { checkRateLimit } from '../../../../../_shared/rate-limit'
import type { PagesContext } from '../../../../../_shared/types'

interface ArticleRevision {
  snapshot_json: string
}

export async function onRequestPost(context: PagesContext): Promise<Response> {
  const originError = requireSameOrigin(context.request)
  if (originError) return originError

  const rateError = checkRateLimit(context.request, 'admin-write', 20)
  if (rateError) return rateError

  const admin = await requireAdmin(context)
  if (isAdminResponse(admin)) return admin

  if (!isValidUuid(context.params.id) || !isValidUuid(context.params.revisionId)) {
    return jsonResponse({ error: 'Revision not found.' }, 404)
  }

  try {
    const [current, revision] = await Promise.all([
      context.env.CMS_DB.prepare('SELECT * FROM cms_articles WHERE id = ?')
        .bind(context.params.id).first<DatabaseArticle>(),
      context.env.CMS_DB.prepare(
        `SELECT snapshot_json FROM cms_article_revisions
         WHERE id = ? AND article_id = ?`
      ).bind(context.params.revisionId, context.params.id).first<ArticleRevision>(),
    ])
    if (!current) return jsonResponse({ error: 'Article not found.' }, 404)
    if (!revision) return jsonResponse({ error: 'Revision not found.' }, 404)

    const parsedSnapshot: unknown = JSON.parse(revision.snapshot_json)
    let restored = normalizeDraftInput(parsedSnapshot)
    if (current.status === 'published') {
      const validation = validateArticleInput(parsedSnapshot)
      if (validation.errors.length || !validation.input) {
        return jsonResponse({
          error: 'This revision does not meet current publish requirements.',
          details: validation.errors,
        }, 400)
      }
      restored = validation.input
    }

    const now = new Date().toISOString()
    const effectiveSlug = restored.slug || current.slug || `draft-${current.id}`
    const statements = [
      context.env.CMS_DB.prepare(
        `INSERT INTO cms_article_revisions (id, article_id, snapshot_json, created_at)
         VALUES (?, ?, ?, ?)`
      ).bind(crypto.randomUUID(), context.params.id, JSON.stringify(serializeArticle(current)), now),
      context.env.CMS_DB.prepare(
        `UPDATE cms_articles SET
          slug = ?, title = ?, seo_title = ?, seo_description = ?, focus_keyword = ?,
          excerpt = ?, body_json = ?, category = ?, tags_json = ?, thumbnail_url = ?,
          thumbnail_alt = ?, thumbnail_credit = ?, author = ?, author_credentials = ?,
          reviewer = ?, reviewer_credentials = ?, last_updated_date = ?, sources_json = ?,
          affiliate_disclosure = ?, faqs_json = ?, canonical_url = ?, noindex = ?,
          thumbnail_width = ?, thumbnail_height = ?, word_count = ?, rebuild_pending = ?, updated_at = ?
         WHERE id = ?`
      ).bind(
        effectiveSlug,
        restored.title,
        restored.seoTitle,
        restored.seoDescription,
        restored.focusKeyword,
        restored.excerpt,
        JSON.stringify(restored.body),
        restored.category,
        JSON.stringify(restored.tags),
        restored.thumbnailUrl || null,
        restored.thumbnailAlt,
        restored.thumbnailCredit || null,
        restored.author,
        restored.authorCredentials,
        restored.reviewer,
        restored.reviewerCredentials,
        restored.lastUpdatedDate || null,
        JSON.stringify(restored.sources),
        restored.affiliateDisclosure ? 1 : 0,
        JSON.stringify(restored.faqs),
        restored.canonicalUrl || null,
        restored.noindex ? 1 : 0,
        restored.thumbnailWidth,
        restored.thumbnailHeight,
        getWordCount(restored.body),
        current.status === 'published' ? 1 : 0,
        now,
        context.params.id
      ),
    ]
    const results = await context.env.CMS_DB.batch(statements)
    if (results.some((result) => !result.success)) throw new Error('D1 did not restore the article revision.')

    let rebuildStarted = false
    const deployHook = context.env.PAGES_DEPLOY_HOOK_URL
    if (current.status === 'published' && deployHook && isPagesDeployHook(deployHook)) {
      const deployResponse = await fetch(deployHook, { method: 'POST' })
      if (deployResponse.ok) {
        rebuildStarted = true
        await context.env.CMS_DB.prepare(
          `UPDATE cms_articles SET rebuild_pending = 0 WHERE id = ? AND status = 'published'`
        ).bind(context.params.id).run()
      }
    }

    return jsonResponse({ id: context.params.id, updatedAt: now, rebuildStarted })
  } catch (error) {
    console.error('Failed to restore CMS article revision.', error)
    return jsonResponse({ error: 'Unable to restore that revision right now.' }, 500)
  }
}
