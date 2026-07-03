import { NextRequest, NextResponse } from 'next/server'

/**
 * Optional single-gate authentication for network-exposed deployments.
 *
 * If APP_PASSWORD (and optionally APP_USERNAME, default "admin") is set, every
 * request must carry HTTP Basic credentials matching it. If APP_PASSWORD is
 * unset, the app is open — intended ONLY for a strictly-localhost single-user
 * deployment. Set APP_PASSWORD before exposing the instance to any network.
 *
 * This is a coarse whole-app gate, deliberately simple. Multi-user auth should
 * replace it with a real session (next-auth) — see src/lib/user.ts.
 */
export async function middleware(req: NextRequest) {
  const password = process.env.APP_PASSWORD
  if (!password) return NextResponse.next()

  const username = process.env.APP_USERNAME || 'admin'
  const header = req.headers.get('authorization') || ''

  if (header.startsWith('Basic ')) {
    let decoded = ''
    try {
      decoded = atob(header.slice(6))
    } catch {
      decoded = ''
    }
    const idx = decoded.indexOf(':')
    const u = idx >= 0 ? decoded.slice(0, idx) : ''
    const p = idx >= 0 ? decoded.slice(idx + 1) : ''
    const [uOk, pOk] = await Promise.all([safeEqual(u, username), safeEqual(p, password)])
    if (uOk && pOk) {
      return NextResponse.next()
    }
  }

  return new NextResponse('Authentication required', {
    status: 401,
    headers: { 'WWW-Authenticate': 'Basic realm="Corsayer", charset="UTF-8"' },
  })
}

/**
 * Constant-time string compare. Both inputs are hashed to fixed-length
 * SHA-256 digests first, so the comparison neither branches on nor leaks
 * the length of the secret.
 */
async function safeEqual(a: string, b: string): Promise<boolean> {
  const enc = new TextEncoder()
  const [da, db] = await Promise.all([
    crypto.subtle.digest('SHA-256', enc.encode(a)),
    crypto.subtle.digest('SHA-256', enc.encode(b)),
  ])
  const va = new Uint8Array(da)
  const vb = new Uint8Array(db)
  let diff = 0
  for (let i = 0; i < va.length; i++) diff |= va[i] ^ vb[i]
  return diff === 0
}

export const config = {
  // Gate everything except Next internals and static assets.
  matcher: ['/((?!_next/static|_next/image|favicon.ico|logo.svg|robots.txt|sitemap.xml).*)'],
}
