import { serializeArticle, type DatabaseArticle } from '../../_shared/cms'
import { jsonResponse } from '../../_shared/http'
import type { PagesContext } from '../../_shared/types'

export async function onRequestGet(context: PagesContext): Promise<Response> {
  try {
    const result = await context.env.CMS_DB.prepare(
      `SELECT * FROM cms_articles
       WHERE status = 'published'
       ORDER BY published_at DESC`
    ).all<DatabaseArticle>()
    if (!result.success) throw new Error('D1 did not return published articles.')

    const articles = (result.results || []).map(serializeArticle)
    return Response.json({ articles }, {
      headers: {
        'Cache-Control': 'public, max-age=60, s-maxage=300',
        'X-Content-Type-Options': 'nosniff',
      },
    })
  } catch (error) {
    console.error('Failed to export published CMS articles.', error)
    return jsonResponse({ error: 'Published articles are temporarily unavailable.' }, 500)
  }
}
