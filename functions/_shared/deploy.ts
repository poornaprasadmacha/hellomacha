export function isPagesDeployHook(value: string): boolean {
  try {
    const url = new URL(value)
    return url.protocol === 'https:'
      && url.hostname === 'api.cloudflare.com'
      && /^\/client\/v4\/pages\/webhooks\/deploy_hooks\/[^/]+$/.test(url.pathname)
  } catch {
    return false
  }
}
