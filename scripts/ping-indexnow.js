import { readFile, readdir } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const DOMAIN = 'hellomacha.com'
const SITE_URL = `https://${DOMAIN}`
const INDEXNOW_ENDPOINT = 'https://api.indexnow.org/indexnow'
const PUBLIC_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../public')
const sleep = (milliseconds) => new Promise((resolve) => setTimeout(resolve, milliseconds))

async function fetchWithRetry(url, attempts = 5) {
  let lastError = new Error(`Request failed for ${url}`)

  for (let attempt = 1; attempt <= attempts; attempt += 1) {
    try {
      const response = await fetch(url, { signal: AbortSignal.timeout(15_000) })
      if (response.ok) return response

      lastError = new Error(`${url} returned HTTP ${response.status}`)
      await response.body?.cancel()
    } catch (error) {
      lastError = error
    }

    if (attempt < attempts) await sleep(5_000)
  }

  throw lastError
}

async function getIndexNowKey() {
  const keyFiles = (await readdir(PUBLIC_DIR)).filter((file) => /^[a-f0-9-]{36}\.txt$/i.test(file))
  if (keyFiles.length !== 1) {
    throw new Error(`Expected one IndexNow key file in ${PUBLIC_DIR}; found ${keyFiles.length}.`)
  }

  const keyFile = keyFiles[0]
  const key = keyFile.slice(0, -4)
  const keyContents = (await readFile(path.join(PUBLIC_DIR, keyFile), 'utf8')).trim()
  if (keyContents !== key) {
    throw new Error('The IndexNow key file name and contents do not match.')
  }

  return key
}

async function getSitemapUrls() {
  const response = await fetchWithRetry(`${SITE_URL}/sitemap.xml`)
  const xml = await response.text()
  const urls = [...xml.matchAll(/<loc>([\s\S]*?)<\/loc>/g)]
    .map(([, url]) => url.replace(/&amp;/g, '&').trim())
  const uniqueUrls = [...new Set(urls)]

  if (uniqueUrls.length === 0 || uniqueUrls.length > 10_000) {
    throw new Error(`Unexpected sitemap URL count: ${uniqueUrls.length}.`)
  }

  for (const url of uniqueUrls) {
    const parsedUrl = new URL(url)
    if (parsedUrl.protocol !== 'https:' || parsedUrl.hostname !== DOMAIN) {
      throw new Error(`Sitemap contains a URL outside https://${DOMAIN}: ${url}`)
    }
  }

  return uniqueUrls
}

async function pingIndexNow() {
  const key = await getIndexNowKey()
  const keyLocation = `${SITE_URL}/${key}.txt`
  const [keyResponse, urlList] = await Promise.all([
    fetchWithRetry(keyLocation),
    getSitemapUrls(),
  ])
  const publishedKey = (await keyResponse.text()).trim()
  if (publishedKey !== key) {
    throw new Error('The deployed IndexNow key file does not match the local key.')
  }

  console.log(`Submitting ${urlList.length} published sitemap URLs to IndexNow.`)
  if (process.argv.includes('--dry-run')) {
    console.log('Dry run complete; no IndexNow request was sent.')
    return
  }

  const response = await fetch(INDEXNOW_ENDPOINT, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
    body: JSON.stringify({
      host: DOMAIN,
      key,
      keyLocation,
      urlList,
    }),
    signal: AbortSignal.timeout(30_000),
  })

  const responseBody = await response.text()
  if (response.status !== 200 && response.status !== 202) {
    throw new Error(`IndexNow returned HTTP ${response.status}: ${responseBody}`)
  }

  console.log(`IndexNow accepted the URL list (HTTP ${response.status}).`)
}

pingIndexNow().catch((error) => {
  console.error('IndexNow submission failed:', error)
  process.exitCode = 1
})
