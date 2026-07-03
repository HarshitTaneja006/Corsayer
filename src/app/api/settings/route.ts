import { NextResponse } from 'next/server'
import { withErrors, ok, validate, fail } from '@/lib/api'
import { rateLimit, getClientIp } from '@/lib/rate-limit'
import { getOrCreateUser } from '@/lib/user'
import { db } from '@/lib/db'
import { z } from 'zod'

export const dynamic = 'force-dynamic'

const UpdateSchema = z.object({
  preferredSource: z.string().optional(),
  autoNext: z.boolean().optional(),
  defaultQuality: z.string().optional(),
  theme: z.enum(['dark', 'light', 'system']).optional(),
  preferredDebrid: z.string().optional().nullable(),
  region: z.string().optional(),
  showAdult: z.boolean().optional(),
  volume: z.number().int().min(0).max(100).optional(),
  playbackSpeed: z.number().min(0.25).max(4).optional(),
  skipIntro: z.boolean().optional(),
})

export const GET = withErrors(async (req: Request) => {
  const ip = getClientIp(req)
  const rl = rateLimit(`settings:${ip}`, { limit: 60, windowMs: 60_000 })
  if (!rl.ok) return NextResponse.json({ error: 'Too many requests' }, { status: 429 })

  const user = await getOrCreateUser()
  const settings = await db.userSettings.upsert({
    where: { userId: user.id },
    create: { userId: user.id },
    update: {},
    include: { user: { select: { name: true, avatarUrl: true } } },
  })
  return ok({ settings, user: { id: user.id, name: settings.user.name, avatarUrl: settings.user.avatarUrl } })
})

export const PATCH = withErrors(async (req: Request) => {
  const ip = getClientIp(req)
  const rl = rateLimit(`settings:${ip}`, { limit: 30, windowMs: 60_000 })
  if (!rl.ok) return NextResponse.json({ error: 'Too many requests' }, { status: 429 })

  const user = await getOrCreateUser()
  const body = await req.json().catch(() => null)
  const parsed = validate(UpdateSchema, body)
  if (!parsed.ok) return parsed.response

  const settings = await db.userSettings.upsert({
    where: { userId: user.id },
    create: { userId: user.id, ...parsed.data },
    update: parsed.data,
  })
  return ok({ settings })
})

export const PUT = withErrors(async (req: Request) => {
  // Update profile name
  const ip = getClientIp(req)
  const rl = rateLimit(`settings:${ip}`, { limit: 30, windowMs: 60_000 })
  if (!rl.ok) return NextResponse.json({ error: 'Too many requests' }, { status: 429 })

  const user = await getOrCreateUser()
  const body = await req.json().catch(() => null)
  const schema = z.object({ name: z.string().min(1).max(40) })
  const parsed = validate(schema, body)
  if (!parsed.ok) return parsed.response

  await db.user.update({ where: { id: user.id }, data: { name: parsed.data.name } })
  return ok({ name: parsed.data.name })
})
