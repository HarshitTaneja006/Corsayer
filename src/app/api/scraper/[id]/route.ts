import { NextResponse } from 'next/server'
import { withErrors, ok, validate, fail } from '@/lib/api'
import { rateLimit, getClientIp } from '@/lib/rate-limit'
import { getOrCreateUser } from '@/lib/user'
import { db } from '@/lib/db'
import { z } from 'zod'

export const dynamic = 'force-dynamic'

const UpdateSchema = z.object({
  enabled: z.boolean().optional(),
  name: z.string().min(1).max(80).optional(),
  priority: z.number().int().min(0).max(1000).optional(),
  baseUrl: z.string().url().max(500).refine(u => {
    try { const p = new URL(u).protocol; return p === 'http:' || p === 'https:' } catch { return false }
  }, 'URL must be http(s)').optional(),
})

export async function DELETE(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  return withErrors(async () => {
    const ip = getClientIp(req)
    const rl = rateLimit(`scraper:${ip}`, { limit: 20, windowMs: 60_000 })
    if (!rl.ok) return NextResponse.json({ error: 'Too many requests' }, { status: 429 })

    const user = await getOrCreateUser()
    const { id } = await params

    const cfg = await db.scraperEndpoint.findUnique({ where: { id } })
    if (!cfg || cfg.userId !== user.id) return fail('Not found', 404)

    await db.scraperEndpoint.delete({ where: { id } })
    return ok({ deleted: true })
  })()
}

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  return withErrors(async () => {
    const ip = getClientIp(req)
    const rl = rateLimit(`scraper:${ip}`, { limit: 20, windowMs: 60_000 })
    if (!rl.ok) return NextResponse.json({ error: 'Too many requests' }, { status: 429 })

    const user = await getOrCreateUser()
    const { id } = await params
    const body = await req.json().catch(() => null)
    const parsed = validate(UpdateSchema, body)
    if (!parsed.ok) return parsed.response

    const cfg = await db.scraperEndpoint.findUnique({ where: { id } })
    if (!cfg || cfg.userId !== user.id) return fail('Not found', 404)

    const updated = await db.scraperEndpoint.update({ where: { id }, data: parsed.data })
    return ok({ id: updated.id, enabled: updated.enabled, name: updated.name, priority: updated.priority })
  })()
}
