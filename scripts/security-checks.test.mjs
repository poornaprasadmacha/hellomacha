import assert from 'node:assert/strict'
import test from 'node:test'

import { validateArticleInput, normalizeDraftInput } from '../functions/_shared/cms.ts'
import { isPagesDeployHook } from '../functions/_shared/deploy.ts'
import { isValidUuid, jsonResponse, rejectCrossOriginRead, requireSameOrigin } from '../functions/_shared/http.ts'
import { checkRateLimit } from '../functions/_shared/rate-limit.ts'

test('isValidUuid accepts strict UUIDs and rejects injection strings', () => {
  assert.equal(isValidUuid('550e8400-e29b-41d4-a716-446655440000'), true)
  assert.equal(isValidUuid("' OR 1=1 --"), false)
  assert.equal(isValidUuid('../etc/passwd'), false)
})

test('requireSameOrigin and rejectCrossOriginRead block cross-site/origin mismatches', () => {
  const sameOriginReq = new Request('https://hellomacha.com/api/admin/articles', {
    method: 'POST',
    headers: {
      origin: 'https://hellomacha.com',
      'sec-fetch-site': 'same-origin',
    },
  })
  assert.equal(requireSameOrigin(sameOriginReq), null)

  const evilOriginReq = new Request('https://hellomacha.com/api/admin/articles', {
    method: 'POST',
    headers: { origin: 'https://evil.example' },
  })
  assert.equal(requireSameOrigin(evilOriginReq)?.status, 403)

  const crossSiteGet = new Request('https://hellomacha.com/api/admin/articles', {
    method: 'GET',
    headers: { 'sec-fetch-site': 'cross-site' },
  })
  assert.equal(rejectCrossOriginRead(crossSiteGet)?.status, 403)
})

test('jsonResponse sets protective security headers', () => {
  const res = jsonResponse({ ok: true })
  assert.equal(res.headers.get('X-Frame-Options'), 'DENY')
  assert.equal(res.headers.get('X-Content-Type-Options'), 'nosniff')
  assert.equal(res.headers.get('Cross-Origin-Resource-Policy'), 'same-origin')
  assert.equal(res.headers.get('Cache-Control'), 'no-store')
})

test('checkRateLimit enforces cap and emits 429 with Retry-After', () => {
  const req = new Request('https://hellomacha.com/api/public/articles', {
    headers: { 'cf-connecting-ip': '203.0.113.42' },
  })
  assert.equal(checkRateLimit(req, 'test-bucket', 2, 60_000), null)
  assert.equal(checkRateLimit(req, 'test-bucket', 2, 60_000), null)
  const blocked = checkRateLimit(req, 'test-bucket', 2, 60_000)
  assert.ok(blocked)
  assert.equal(blocked.status, 429)
  assert.ok(Number(blocked.headers.get('Retry-After')) >= 1)
})

test('CMS sanitizer blocks XSS links, embedded credentials, and strips unexpected attrs', () => {
  const draft = normalizeDraftInput({
    slug: 'safe-article-slug',
    title: 'Test Security Hardening Guide For Users',
    body: {
      type: 'doc',
      content: [
        {
          type: 'paragraph',
          attrs: { onclick: 'alert(1)', malicious: true },
          content: [
            {
              type: 'text',
              text: 'bad link',
              marks: [{ type: 'link', attrs: { href: 'javascript:alert(1)' } }],
            },
            {
              type: 'text',
              text: 'phishing link',
              marks: [{ type: 'link', attrs: { href: 'https://user:pass@evil.com/login' } }],
            },
            {
              type: 'text',
              text: 'good link',
              marks: [{ type: 'link', attrs: { href: 'https://hellomacha.com/about' } }],
            },
          ],
        },
      ],
    },
  })

  const paragraph = draft.body.content?.[0]
  assert.equal(paragraph?.attrs, undefined)
  assert.equal(paragraph?.content?.[0]?.marks, undefined)
  assert.equal(paragraph?.content?.[1]?.marks, undefined)
  assert.equal(paragraph?.content?.[2]?.marks?.[0]?.attrs?.href, 'https://hellomacha.com/about')

  const badPublish = validateArticleInput({
    slug: 'bad-slug',
    title: 'A Valid Article Title With Enough Length',
    seoTitle: 'A Valid SEO Title With Enough Length',
    seoDescription: 'A valid SEO description that meets the minimum character length requirement for publishing.',
    focusKeyword: 'security',
    excerpt: 'A valid article summary that meets the minimum character length requirement for publishing.',
    body: {
      type: 'doc',
      content: [
        {
          type: 'paragraph',
          content: [
            {
              type: 'text',
              text: 'click',
              marks: [{ type: 'link', attrs: { href: 'https://admin:secret@phish.test/' } }],
            },
          ],
        },
      ],
    },
    category: 'Security',
    author: 'Tester',
    authorCredentials: 'Security Reviewer',
    canonicalUrl: 'javascript:alert(1)',
  })
  assert.ok(badPublish.errors.length >= 2)
})

test('isPagesDeployHook prevents SSRF to non-Cloudflare deploy hook URLs', () => {
  assert.equal(
    isPagesDeployHook('https://api.cloudflare.com/client/v4/pages/webhooks/deploy_hooks/abc123'),
    true
  )
  assert.equal(isPagesDeployHook('http://169.254.169.254/latest/meta-data/'), false)
  assert.equal(isPagesDeployHook('https://evil.example/client/v4/pages/webhooks/deploy_hooks/abc'), false)
})
