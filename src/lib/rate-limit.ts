/**
 * Simple in-memory rate limiter (per-IP, per-route).
 *
 * For a production deployment behind a reverse proxy, use Upstash Redis or
 * similar. This is sufficient for a single-instance dev server.
 */

interface Bucket {
  count: number
  resetAt: number
}

const buckets = new Map<string, Bucket>()

interface RateLimitOpts {
  /** max requests in window */
  limit: number
  /** window in ms */
  windowMs: number
}

export function rateLimit(key: string, opts: RateLimitOpts): { ok: boolean; remaining: number; resetAt: number } {
  const now = Date.now()
  const b = buckets.get(key)
  if (!b || b.resetAt < now) {
    buckets.set(key, { count: 1, resetAt: now + opts.windowMs })
    return { ok: true, remaining: opts.limit - 1, resetAt: now + opts.windowMs }
  }
  if (b.count >= opts.limit) {
    return { ok: false, remaining: 0, resetAt: b.resetAt }
  }
  b.count++
  return { ok: true, remaining: opts.limit - b.count, resetAt: b.resetAt }
}

/** Get the client IP from a Next.js Request */
export function getClientIp(req: Request): string {
  const xff = req.headers.get('x-forwarded-for')
  if (xff) return xff.split(',')[0].trim()
  const xri = req.headers.get('x-real-ip')
  if (xri) return xri
  return 'unknown'
}
