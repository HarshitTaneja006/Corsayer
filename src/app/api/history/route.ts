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
  season: z.coerce.number().int().min(1).optional(),
  episode: z.coerce.number().int().min(1).optional(),
  position: z.coerce.number().int().min(0).default(0),
  duration: z.coerce.number().int().min(0).default(0),
  finished: z.boolean().default(false),
  sourceUsed: z.string().optional(),
})

export const GET = withErrors(async (req: Request) => {
  const ip = getClientIp(req)
  const rl = rateLimit(`history:${ip}`, { limit: 60, windowMs: 60_000 })
  if (!rl.ok) return NextResponse.json({ error: 'Too many requests' }, { status: 429 })

  const user = await getOrCreateUser()
  const items = await db.watchHistory.findMany({
    where: { userId: user.id, finished: false },
    orderBy: { watchedAt: 'desc' },
    take: 50,
  })
  return ok({ items })
})

export const POST = withErrors(async (req: Request) => {
  const ip = getClientIp(req)
  const rl = rateLimit(`history:${ip}`, { limit: 120, windowMs: 60_000 })
  if (!rl.ok) return NextResponse.json({ error: 'Too many requests' }, { status: 429 })

  const user = await getOrCreateUser()
  const body = await req.json().catch(() => null)
  const parsed = validate(BodySchema, body)
  if (!parsed.ok) return parsed.response

  const { mediaType, tmdbId, season, episode, position, duration, finished, sourceUsed } = parsed.data

  const item = await db.watchHistory.upsert({
    where: {
      userId_mediaType_tmdbId_season_episode: {
        userId: user.id,
        mediaType,
        tmdbId,
        season: season ?? 0,
        episode: episode ?? 0,
      },
    },
    create: {
      userId: user.id,
      mediaType,
      tmdbId,
      season: season ?? 0,
      episode: episode ?? 0,
      position,
      duration,
      finished,
      sourceUsed,
      watchedAt: new Date(),
    },
    update: {
      position,
      duration,
      finished,
      sourceUsed,
      watchedAt: new Date(),
    },
  })
  return ok({ item })
})

export const DELETE = withErrors(async (req: Request) => {
  const ip = getClientIp(req)
  const rl = rateLimit(`history:${ip}`, { limit: 30, windowMs: 60_000 })
  if (!rl.ok) return NextResponse.json({ error: 'Too many requests' }, { status: 429 })

  const user = await getOrCreateUser()
  const { searchParams } = new URL(req.url)
  const id = searchParams.get('id')
  if (id) {
    await db.watchHistory.deleteMany({ where: { id, userId: user.id } }).catch(() => {})
  } else {
    // Clear all unfinished
    await db.watchHistory.deleteMany({ where: { userId: user.id, finished: false } })
  }
  return ok({ deleted: true })
})
