import { jsonResponse } from '../../_shared/http'
import { checkRateLimit } from '../../_shared/rate-limit'
import type { PagesContext } from '../../_shared/types'

export async function onRequestGet(context: PagesContext): Promise<Response> {
  const rateError = checkRateLimit(context.request, 'media-read', 180)
  if (rateError) return rateError

  const bucket = context.env.CMS_IMAGES
  if (!bucket) return jsonResponse({ error: 'Image storage is not configured.' }, 503)

  const key = context.params.key
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}\.webp$/i.test(key)) {
    return jsonResponse({ error: 'Image not found.' }, 404)
  }

  try {
    const image = await bucket.get(key)
    if (!image) return jsonResponse({ error: 'Image not found.' }, 404)

    return new Response(image.body, {
      headers: {
        'Content-Type': 'image/webp',
        'Content-Length': String(image.size),
        'Cache-Control': 'public, max-age=31536000, immutable',
        'X-Content-Type-Options': 'nosniff',
        'Content-Security-Policy': "default-src 'none'; sandbox",
        'Cross-Origin-Resource-Policy': 'same-site',
      },
    })
  } catch (error) {
    console.error('Failed to read CMS image.', error)
    return jsonResponse({ error: 'Unable to load this image right now.' }, 500)
  }
}
