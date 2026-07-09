import { NextResponse } from 'next/server'
import { withErrors, ok, validate, fail } from '@/lib/api'
import { rateLimit, getClientIp } from '@/lib/rate-limit'
import { getOrCreateUser } from '@/lib/user'
import { db } from '@/lib/db'
import { EMBED_SOURCES } from '@/lib/sources'
import { z } from 'zod'

export const dynamic = 'force-dynamic'

const BodySchema = z.object({
  sourceKey: z.string().min(1).max(40),
  name: z.string().min(1).max(80),
  urlTemplate: z.string().url().max(500).refine(u => {
    try { const p = new URL(u).protocol; return p === 'http:' || p === 'https:' } catch { return false }
  }, 'URL must be http(s)'),
  enabled: z.boolean().default(true),
  priority: z.number().int().min(0).max(1000).default(100),
  supportsTv: z.boolean().default(true),
  supportsMovie: z.boolean().default(true),
  sandboxMode: z.enum(['full', 'minimal', 'none']).nullable().optional(),
})

export const GET = withErrors(async (req: Request) => {
  const ip = getClientIp(req)
  const rl = rateLimit(`sources:${ip}`, { limit: 60, windowMs: 60_000 })
  if (!rl.ok) return NextResponse.json({ error: 'Too many requests' }, { status: 429 })

  const user = await getOrCreateUser()
  const custom = await db.sourceConfig.findMany({ where: { userId: user.id } })
  return ok({
    defaults: EMBED_SOURCES.map(s => {
      const userOverride = custom.find(c => c.sourceKey === s.key) ?? null
      return {
        key: s.key,
        name: s.name,
        tier: s.tier,
        description: s.description,
        supportsMovie: s.supportsMovie,
        supportsTv: s.supportsTv,
        qualities: s.qualities,
        defaultEnabled: s.defaultEnabled,
        defaultSandboxMode: s.sandboxMode ?? 'none',
        // Effective sandbox mode = user override ?? source default ?? none
        sandboxMode: (userOverride?.sandboxMode as 'full' | 'minimal' | 'none' | null) ?? s.sandboxMode ?? 'none',
        userOverride,
      }
    }),
    custom: custom.filter(c => !EMBED_SOURCES.find(s => s.key === c.sourceKey) || c.sourceKey === 'custom'),
  })
})

export const POST = withErrors(async (req: Request) => {
  const ip = getClientIp(req)
  const rl = rateLimit(`sources:${ip}`, { limit: 20, windowMs: 60_000 })
  if (!rl.ok) return NextResponse.json({ error: 'Too many requests' }, { status: 429 })

  const user = await getOrCreateUser()
  const body = await req.json().catch(() => null)
  const parsed = validate(BodySchema, body)
  if (!parsed.ok) return parsed.response

  const cfg = await db.sourceConfig.upsert({
    where: { userId_sourceKey: { userId: user.id, sourceKey: parsed.data.sourceKey } },
    create: { userId: user.id, ...parsed.data },
    update: parsed.data,
  })
  return ok({ cfg }, { status: 201 })
})
