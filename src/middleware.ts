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
export function middleware(req: NextRequest) {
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
    if (safeEqual(u, username) && safeEqual(p, password)) {
      return NextResponse.next()
    }
  }

  return new NextResponse('Authentication required', {
    status: 401,
    headers: { 'WWW-Authenticate': 'Basic realm="Corsayer", charset="UTF-8"' },
  })
}

/** Length-independent constant-time-ish string compare. */
function safeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false
  let diff = 0
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i)
  return diff === 0
}

export const config = {
  // Gate everything except Next internals and static assets.
  matcher: ['/((?!_next/static|_next/image|favicon.ico|logo.svg|robots.txt|sitemap.xml).*)'],
}
