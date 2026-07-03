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

const SWEEP_EVERY = 500
let callsSinceSweep = 0

function sweepExpired(now: number) {
  for (const [key, b] of buckets) {
    if (b.resetAt < now) buckets.delete(key)
  }
}

interface RateLimitOpts {
  /** max requests in window */
  limit: number
  /** window in ms */
  windowMs: number
}

export function rateLimit(key: string, opts: RateLimitOpts): { ok: boolean; remaining: number; resetAt: number } {
  const now = Date.now()
  if (++callsSinceSweep >= SWEEP_EVERY) {
    callsSinceSweep = 0
    sweepExpired(now)
  }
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

/**
 * Get the client IP from a Next.js Request.
 *
 * X-Forwarded-For / X-Real-IP are client-supplied and trivially spoofable, so
 * they are only honored when TRUST_PROXY=1 (i.e. a trusted reverse proxy
 * rewrites them — see .env.example). Route handlers do not expose the socket
 * address, so without a trusted proxy all requests share one bucket. That is
 * stricter than per-IP limiting but cannot be bypassed by forging headers.
 */
export function getClientIp(req: Request): string {
  if (process.env.TRUST_PROXY === '1') {
    const xff = req.headers.get('x-forwarded-for')
    if (xff) return xff.split(',')[0].trim()
    const xri = req.headers.get('x-real-ip')
    if (xri) return xri
  }
  return 'direct'
}
