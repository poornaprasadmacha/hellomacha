export interface D1Result<T = unknown> {
  success: boolean
  results?: T[]
  meta?: { changes?: number }
}

export interface D1PreparedStatement {
  bind(...values: (string | number | null)[]): D1PreparedStatement
  all<T = unknown>(): Promise<D1Result<T>>
  first<T = unknown>(): Promise<T | null>
  run(): Promise<D1Result>
}

export interface D1Database {
  prepare(query: string): D1PreparedStatement
  batch<T = unknown>(statements: D1PreparedStatement[]): Promise<D1Result<T>[]>
}

export interface CmsImageBucket {
  put(
    key: string,
    value: ArrayBuffer,
    options: { httpMetadata: { contentType: string; cacheControl: string } }
  ): Promise<unknown>
  get(key: string): Promise<{
    body: ReadableStream<Uint8Array>
    httpMetadata?: { contentType?: string }
    size: number
  } | null>
  delete?: (key: string | string[]) => Promise<void>
}

export interface CmsEnvironment {
  CMS_DB: D1Database
  CMS_IMAGES?: CmsImageBucket
  CF_ACCESS_ISSUER?: string
  CF_ACCESS_AUD?: string
  CMS_ADMIN_EMAIL?: string
  PAGES_DEPLOY_HOOK_URL?: string
  CMS_SCHEDULE_TOKEN?: string
}

export interface PagesContext {
  request: Request
  env: CmsEnvironment
  params: Record<string, string>
}
