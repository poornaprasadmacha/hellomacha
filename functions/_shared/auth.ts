import { createRemoteJWKSet, jwtVerify } from 'jose'
import type { PagesContext } from './types'
import { jsonResponse } from './http'

let cachedJwks: { issuer: string; keySet: ReturnType<typeof createRemoteJWKSet> } | undefined

function getJwks(issuer: string) {
  if (!cachedJwks || cachedJwks.issuer !== issuer) {
    cachedJwks = {
      issuer,
      keySet: createRemoteJWKSet(new URL(`${issuer}/cdn-cgi/access/certs`)),
    }
  }
  return cachedJwks.keySet
}

export async function requireAdmin(
  context: PagesContext
): Promise<{ email: string } | Response> {
  const issuer = context.env.CF_ACCESS_ISSUER?.replace(/\/+$/, '')
  const audience = context.env.CF_ACCESS_AUD
  const adminEmail = context.env.CMS_ADMIN_EMAIL?.trim().toLowerCase()

  if (!issuer || !audience || !adminEmail) {
    return jsonResponse({ error: 'Admin authentication is not configured.' }, 503)
  }

  const token = context.request.headers.get('cf-access-jwt-assertion')
  if (!token) {
    return jsonResponse({ error: 'Cloudflare Access authentication is required.' }, 401)
  }

  try {
    const { payload } = await jwtVerify(token, getJwks(issuer), {
      issuer,
      audience,
    })
    const email = typeof payload.email === 'string' ? payload.email.toLowerCase() : ''

    if (!email || email !== adminEmail) {
      return jsonResponse({ error: 'This account is not authorized to manage articles.' }, 403)
    }
    return { email }
  } catch {
    return jsonResponse({ error: 'Cloudflare Access token is invalid or expired.' }, 401)
  }
}

export function isAdminResponse(value: Response | { email: string }): value is Response {
  return value instanceof Response
}
