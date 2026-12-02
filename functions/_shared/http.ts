export function jsonResponse(data: unknown, status = 200): Response {
  return Response.json(data, {
    status,
    headers: {
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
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
  const origin = request.headers.get('origin')
  if (!origin || origin !== new URL(request.url).origin) {
    return jsonResponse({ error: 'Request origin is not allowed.' }, 403)
  }
  return null
}
