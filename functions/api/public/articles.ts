import { serializeArticle, type DatabaseArticle } from '../../_shared/cms'
import { jsonResponse, rejectCrossOriginRead } from '../../_shared/http'
import { checkRateLimit } from '../../_shared/rate-limit'
import type { PagesContext } from '../../_shared/types'

export async function onRequestGet(context: PagesContext): Promise<Response> {
  const corsError = rejectCrossOriginRead(context.request)
  if (corsError) return corsError

  const rateError = checkRateLimit(context.request, 'public-articles', 120)
  if (rateError) return rateError

  try {
    if (new URL(context.request.url).searchParams.get('index') === '1') {
      const result = await context.env.CMS_DB.prepare(
        `SELECT slug, title, excerpt, category, thumbnail_url, author,
          published_at, updated_at, word_count
         FROM cms_articles
         WHERE status = 'published' AND noindex = 0
         ORDER BY published_at DESC`
      ).all<{
        slug: string
        title: string
        excerpt: string
        category: string
        thumbnail_url: string | null
        author: string
        published_at: string | null
        updated_at: string
        word_count: number
      }>()
      if (!result.success) throw new Error('D1 did not return published article summaries.')

      return jsonResponse({
        articles: (result.results || []).map((article) => ({
          slug: article.slug,
          title: article.title,
          excerpt: article.excerpt,
          category: article.category,
          thumbnailUrl: article.thumbnail_url || '',
          author: article.author,
          publishedAt: article.published_at || article.updated_at,
          wordCount: article.word_count,
        })),
      })
    }

    const result = await context.env.CMS_DB.prepare(
      `SELECT * FROM cms_articles
       WHERE status = 'published'
       ORDER BY published_at DESC`
    ).all<DatabaseArticle>()
    if (!result.success) throw new Error('D1 did not return published articles.')

    const articles = (result.results || []).map(serializeArticle)
    return jsonResponse({ articles })
  } catch (error) {
    console.error('Failed to export published CMS articles.', error)
    return jsonResponse({ error: 'Published articles are temporarily unavailable.' }, 500)
  }
}
