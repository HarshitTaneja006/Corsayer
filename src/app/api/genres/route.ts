import { NextResponse } from 'next/server'
import { genres } from '@/lib/tmdb'
import { withErrors, ok, validate } from '@/lib/api'
import { rateLimit, getClientIp } from '@/lib/rate-limit'
import { z } from 'zod'

export const dynamic = 'force-dynamic'

const Schema = z.object({
  type: z.enum(['movie', 'tv']).default('movie'),
})

export const GET = withErrors(async (req: Request) => {
  const ip = getClientIp(req)
  const rl = rateLimit(`genres:${ip}`, { limit: 60, windowMs: 60_000 })
  if (!rl.ok) return NextResponse.json({ error: 'Too many requests' }, { status: 429 })

  const { searchParams } = new URL(req.url)
  const parsed = validate(Schema, { type: searchParams.get('type') ?? 'movie' })
  if (!parsed.ok) return parsed.response

  const data = await genres(parsed.data.type)
  return ok({ genres: data.genres })
})
