import { NextResponse } from 'next/server'
import { withErrors, ok, fail } from '@/lib/api'
import { rateLimit, getClientIp } from '@/lib/rate-limit'
import { getOrCreateUser } from '@/lib/user'
import { db } from '@/lib/db'

export const dynamic = 'force-dynamic'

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
    const body = await req.json().catch(() => ({}))

    const cfg = await db.scraperEndpoint.findUnique({ where: { id } })
    if (!cfg || cfg.userId !== user.id) return fail('Not found', 404)

    const update: any = {}
    if (typeof body.enabled === 'boolean') update.enabled = body.enabled
    if (typeof body.name === 'string') update.name = body.name
    if (typeof body.priority === 'number') update.priority = body.priority

    const updated = await db.scraperEndpoint.update({ where: { id }, data: update })
    return ok({ id: updated.id, enabled: updated.enabled, name: updated.name, priority: updated.priority })
  })()
}
