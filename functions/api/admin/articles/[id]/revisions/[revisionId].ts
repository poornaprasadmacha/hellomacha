import { isAdminResponse, requireAdmin } from '../../../../../_shared/auth'
import { getWordCount, normalizeDraftInput, serializeArticle, type DatabaseArticle } from '../../../../../_shared/cms'
import { jsonResponse, requireSameOrigin } from '../../../../../_shared/http'
import type { PagesContext } from '../../../../../_shared/types'

interface ArticleRevision {
  snapshot_json: string
}

export async function onRequestPost(context: PagesContext): Promise<Response> {
  const originError = requireSameOrigin(context.request)
  if (originError) return originError

  const admin = await requireAdmin(context)
  if (isAdminResponse(admin)) return admin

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

    const restored = normalizeDraftInput(JSON.parse(revision.snapshot_json))
    const now = new Date().toISOString()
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
          thumbnail_width = ?, thumbnail_height = ?, word_count = ?, updated_at = ?
         WHERE id = ?`
      ).bind(
        restored.slug || current.slug,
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
        now,
        context.params.id
      ),
    ]
    const results = await context.env.CMS_DB.batch(statements)
    if (results.some((result) => !result.success)) throw new Error('D1 did not restore the article revision.')

    return jsonResponse({ id: context.params.id, updatedAt: now })
  } catch (error) {
    console.error('Failed to restore CMS article revision.', error)
    return jsonResponse({ error: 'Unable to restore that revision right now.' }, 500)
  }
}
