import { NextResponse } from 'next/server'
import { withErrors, ok, validate, fail } from '@/lib/api'
import { rateLimit, getClientIp } from '@/lib/rate-limit'
import { getOrCreateUser } from '@/lib/user'
import { db } from '@/lib/db'
import { z } from 'zod'

export const dynamic = 'force-dynamic'

const BodySchema = z.object({
  mediaType: z.enum(['movie', 'tv']),
  tmdbId: z.coerce.number().int().positive(),
  title: z.string().optional(),
  posterPath: z.string().optional(),
})

export const GET = withErrors(async (req: Request) => {
  const ip = getClientIp(req)
  const rl = rateLimit(`watchlist:${ip}`, { limit: 60, windowMs: 60_000 })
  if (!rl.ok) return NextResponse.json({ error: 'Too many requests' }, { status: 429 })

  const user = await getOrCreateUser()
  const items = await db.watchlistItem.findMany({
    where: { userId: user.id },
    orderBy: { addedAt: 'desc' },
  })
  return ok({ items })
})

export const POST = withErrors(async (req: Request) => {
  const ip = getClientIp(req)
  const rl = rateLimit(`watchlist:${ip}`, { limit: 30, windowMs: 60_000 })
  if (!rl.ok) return NextResponse.json({ error: 'Too many requests' }, { status: 429 })

  const user = await getOrCreateUser()
  const body = await req.json().catch(() => null)
  const parsed = validate(BodySchema, body)
  if (!parsed.ok) return parsed.response

  const item = await db.watchlistItem.upsert({
    where: { userId_mediaType_tmdbId: { userId: user.id, mediaType: parsed.data.mediaType, tmdbId: parsed.data.tmdbId } },
    create: { userId: user.id, mediaType: parsed.data.mediaType, tmdbId: parsed.data.tmdbId },
    update: {},
  })
  return ok({ item }, { status: 201 })
})

export const DELETE = withErrors(async (req: Request) => {
  const ip = getClientIp(req)
  const rl = rateLimit(`watchlist:${ip}`, { limit: 30, windowMs: 60_000 })
  if (!rl.ok) return NextResponse.json({ error: 'Too many requests' }, { status: 429 })

  const user = await getOrCreateUser()
  const { searchParams } = new URL(req.url)
  const mediaType = searchParams.get('mediaType')
  const tmdbId = searchParams.get('tmdbId')
  if (!mediaType || !tmdbId) return fail('mediaType and tmdbId required', 400)

  await db.watchlistItem.deleteMany({
    where: { userId: user.id, mediaType, tmdbId: parseInt(tmdbId, 10) },
  }).catch(() => {})
  return ok({ deleted: true })
})
