import { NextResponse } from 'next/server'
import { withErrors, ok, validate, fail } from '@/lib/api'
import { rateLimit, getClientIp } from '@/lib/rate-limit'
import { getOrCreateUser } from '@/lib/user'
import { resolveDebridStream } from '@/lib/debrid'
import { z } from 'zod'

export const dynamic = 'force-dynamic'

const Schema = z.object({
  provider: z.string(),
  infoHash: z.string().regex(/^[a-fA-F0-9]{40}$/, 'Invalid info hash'),
})

export const POST = withErrors(async (req: Request) => {
  const ip = getClientIp(req)
  const rl = rateLimit(`debrid-resolve:${ip}`, { limit: 10, windowMs: 60_000 })
  if (!rl.ok) return NextResponse.json({ error: 'Too many requests' }, { status: 429 })

  const user = await getOrCreateUser()
  const body = await req.json().catch(() => null)
  const parsed = validate(Schema, body)
  if (!parsed.ok) return parsed.response

  const { provider, infoHash } = parsed.data

  const stream = await resolveDebridStream(user.id, provider, infoHash, `magnet:?xt=urn:btih:${infoHash.toLowerCase()}`)
  return ok({ stream })
})
