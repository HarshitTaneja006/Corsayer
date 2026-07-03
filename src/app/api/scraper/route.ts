import { NextResponse } from 'next/server'
import { withErrors, ok, validate, fail } from '@/lib/api'
import { rateLimit, getClientIp } from '@/lib/rate-limit'
import { getOrCreateUser } from '@/lib/user'
import { db } from '@/lib/db'
import { encrypt } from '@/lib/crypto'
import { SCRAPER_TYPES } from '@/lib/sources'
import { z } from 'zod'

export const dynamic = 'force-dynamic'

const BodySchema = z.object({
  name: z.string().min(1).max(80),
  baseUrl: z.string().url().max(500).refine(u => {
    try { const p = new URL(u).protocol; return p === 'http:' || p === 'https:' } catch { return false }
  }, 'URL must be http(s)'),
  type: z.enum(SCRAPER_TYPES.map(s => s.key) as [string, ...string[]]),
  apiKey: z.string().optional(),
  enabled: z.boolean().default(true),
  priority: z.number().int().min(0).max(1000).default(100),
  configJson: z.string().optional(),
})

export const GET = withErrors(async (req: Request) => {
  const ip = getClientIp(req)
  const rl = rateLimit(`scraper:${ip}`, { limit: 60, windowMs: 60_000 })
  if (!rl.ok) return NextResponse.json({ error: 'Too many requests' }, { status: 429 })

  const user = await getOrCreateUser()
  const endpoints = await db.scraperEndpoint.findMany({
    where: { userId: user.id },
    orderBy: { priority: 'asc' },
  })
  return ok({ endpoints, types: SCRAPER_TYPES })
})

export const POST = withErrors(async (req: Request) => {
  const ip = getClientIp(req)
  const rl = rateLimit(`scraper:${ip}`, { limit: 20, windowMs: 60_000 })
  if (!rl.ok) return NextResponse.json({ error: 'Too many requests' }, { status: 429 })

  const user = await getOrCreateUser()
  const body = await req.json().catch(() => null)
  const parsed = validate(BodySchema, body)
  if (!parsed.ok) return parsed.response

  const { apiKey, ...rest } = parsed.data
  const cfg = await db.scraperEndpoint.create({
    data: {
      userId: user.id,
      ...rest,
      apiKeyEnc: apiKey ? encrypt(apiKey) : null,
    },
  })
  return ok({ id: cfg.id }, { status: 201 })
})
