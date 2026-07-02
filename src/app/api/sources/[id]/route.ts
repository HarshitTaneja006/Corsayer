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
    const rl = rateLimit(`sources:${ip}`, { limit: 20, windowMs: 60_000 })
    if (!rl.ok) return NextResponse.json({ error: 'Too many requests' }, { status: 429 })

    const user = await getOrCreateUser()
    const { id } = await params

    const cfg = await db.sourceConfig.findUnique({ where: { id } })
    if (!cfg || cfg.userId !== user.id) return fail('Not found', 404)

    await db.sourceConfig.delete({ where: { id } })
    return ok({ deleted: true })
  })()
}
