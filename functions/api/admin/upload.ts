import { isAdminResponse, requireAdmin } from '../../_shared/auth'
import { jsonResponse, requireSameOrigin } from '../../_shared/http'
import { checkRateLimit } from '../../_shared/rate-limit'
import type { PagesContext } from '../../_shared/types'

const maxUploadBytes = 8 * 1024 * 1024
const maxWebpBytes = 2 * 1024 * 1024

export async function onRequestPost(context: PagesContext): Promise<Response> {
  const originError = requireSameOrigin(context.request)
  if (originError) return originError

  const rateError = checkRateLimit(context.request, 'admin-upload', 15)
  if (rateError) return rateError

  const admin = await requireAdmin(context)
  if (isAdminResponse(admin)) return admin

  const bucket = context.env.CMS_IMAGES
  if (!bucket) return jsonResponse({ error: 'Image storage is not configured.' }, 503)

  const contentLength = Number(context.request.headers.get('content-length') || 0)
  if (Number.isFinite(contentLength) && contentLength > maxUploadBytes) {
    return jsonResponse({ error: 'Choose an image smaller than 8 MB before processing.' }, 413)
  }

  try {
    const form = await context.request.formData()
    const file = form.get('file')
    const alt = form.get('alt')
    if (!(file instanceof Blob) || typeof alt !== 'string' || !alt.trim() || alt.trim().length > 300) {
      return jsonResponse({ error: 'Provide an image file and concise descriptive alt text.' }, 400)
    }
    if (file.type !== 'image/webp' || file.size === 0 || file.size > maxWebpBytes) {
      return jsonResponse({ error: 'Upload a WebP image smaller than 2 MB.' }, 400)
    }

    const bytes = await file.arrayBuffer()
    if (bytes.byteLength === 0 || bytes.byteLength > maxWebpBytes) {
      return jsonResponse({ error: 'Upload a WebP image smaller than 2 MB.' }, 400)
    }
    const signature = new Uint8Array(bytes.slice(0, 12))
    if (
      signature.length < 12 ||
      String.fromCharCode(...signature.slice(0, 4)) !== 'RIFF' ||
      String.fromCharCode(...signature.slice(8, 12)) !== 'WEBP'
    ) {
      return jsonResponse({ error: 'The uploaded file is not a valid WebP image.' }, 400)
    }

    const key = `${crypto.randomUUID()}.webp`
    await bucket.put(key, bytes, {
      httpMetadata: {
        contentType: 'image/webp',
        cacheControl: 'public, max-age=31536000, immutable',
      },
    })
    return jsonResponse({ url: `/api/media/${key}` })
  } catch (error) {
    console.error('Failed to store CMS image.', error)
    return jsonResponse({ error: 'Unable to store this image right now.' }, 500)
  }
}
