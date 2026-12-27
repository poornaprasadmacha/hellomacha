const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i

export function jsonResponse(data: unknown, status = 200): Response {
  return Response.json(data, {
    status,
    headers: {
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
      'X-Frame-Options': 'DENY',
      'Referrer-Policy': 'no-referrer',
      'Cross-Origin-Resource-Policy': 'same-origin',
      'X-Robots-Tag': 'noindex, nofollow',
      'Vary': 'Origin',
    },
  })
}

export async function parseJsonRequest(request: Request): Promise<unknown | Response> {
  if (!request.headers.get('content-type')?.toLowerCase().includes('application/json')) {
    return jsonResponse({ error: 'Content-Type must be application/json.' }, 415)
  }
  try {
    const body = await request.text()
    if (body.length > 1_000_000) return jsonResponse({ error: 'Request is too large.' }, 413)
    return JSON.parse(body) as unknown
  } catch {
    return jsonResponse({ error: 'Request body must be valid JSON.' }, 400)
  }
}

export function requireSameOrigin(request: Request): Response | null {
  const secFetchSite = request.headers.get('sec-fetch-site')?.toLowerCase()
  if (secFetchSite === 'cross-site') {
    return jsonResponse({ error: 'Cross-site requests are not allowed.' }, 403)
  }

  const origin = request.headers.get('origin')
  if (!origin || origin !== new URL(request.url).origin) {
    return jsonResponse({ error: 'Request origin is not allowed.' }, 403)
  }
  return null
}

export function rejectCrossOriginRead(request: Request): Response | null {
  const secFetchSite = request.headers.get('sec-fetch-site')?.toLowerCase()
  if (secFetchSite === 'cross-site') {
    return jsonResponse({ error: 'Cross-site requests are not allowed.' }, 403)
  }

  const origin = request.headers.get('origin')
  if (origin && origin !== new URL(request.url).origin) {
    return jsonResponse({ error: 'Request origin is not allowed.' }, 403)
  }
  return null
}

export function isValidUuid(value: unknown): value is string {
  return typeof value === 'string' && UUID_REGEX.test(value)
}
