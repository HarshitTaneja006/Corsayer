import { NextResponse } from 'next/server'
import { withErrors, ok, fail } from '@/lib/api'
import { rateLimit, getClientIp } from '@/lib/rate-limit'
import { getOrCreateUser } from '@/lib/user'
import { db } from '@/lib/db'
import { getDebridProvider } from '@/lib/debrid'
import { decrypt } from '@/lib/crypto'

export const dynamic = 'force-dynamic'

export async function DELETE(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  return withErrors(async () => {
    const ip = getClientIp(req)
    const rl = rateLimit(`debrid:${ip}`, { limit: 10, windowMs: 60_000 })
    if (!rl.ok) return NextResponse.json({ error: 'Too many requests' }, { status: 429 })

    const user = await getOrCreateUser()
    const { id } = await params

    const cfg = await db.debridConfig.findUnique({ where: { id } })
    if (!cfg || cfg.userId !== user.id) return fail('Not found', 404)

    await db.debridConfig.delete({ where: { id } })
    return ok({ deleted: true })
  })()
}

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  return withErrors(async () => {
    const ip = getClientIp(req)
    const rl = rateLimit(`debrid:${ip}`, { limit: 20, windowMs: 60_000 })
    if (!rl.ok) return NextResponse.json({ error: 'Too many requests' }, { status: 429 })

    const user = await getOrCreateUser()
    const { id } = await params
    const body = await req.json().catch(() => ({}))

    const cfg = await db.debridConfig.findUnique({ where: { id } })
    if (!cfg || cfg.userId !== user.id) return fail('Not found', 404)

    const update: any = {}
    if (typeof body.enabled === 'boolean') update.enabled = body.enabled
    if (typeof body.label === 'string') update.label = body.label

    const updated = await db.debridConfig.update({ where: { id }, data: update })
    return ok({ id: updated.id, enabled: updated.enabled, label: updated.label })
  })()
}

/** POST /api/debrid/[id]?action=test — validate the stored key */
export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  return withErrors(async () => {
    const ip = getClientIp(req)
    const rl = rateLimit(`debrid:${ip}`, { limit: 5, windowMs: 60_000 })
    if (!rl.ok) return NextResponse.json({ error: 'Too many requests' }, { status: 429 })

    const user = await getOrCreateUser()
    const { id } = await params
    const { searchParams } = new URL(req.url)
    const action = searchParams.get('action') ?? 'test'

    if (action !== 'test') return fail('Unknown action', 400)

    const cfg = await db.debridConfig.findUnique({ where: { id } })
    if (!cfg || cfg.userId !== user.id) return fail('Not found', 404)

    const provider = getDebridProvider(cfg.provider)
    if (!provider) return fail('Unknown provider', 400)

    let apiKey: string
    try { apiKey = decrypt(cfg.apiKeyEnc) } catch { return fail('Decryption failed — key may have rotated', 500) }

    try {
      const result = await provider.validate(apiKey)
      await db.debridConfig.update({
        where: { id },
        data: {
          lastStatus: result.valid ? 'valid' : 'invalid',
          lastChecked: new Date(),
        },
      })
      return ok(result)
    } catch (e: any) {
      await db.debridConfig.update({
        where: { id },
        data: { lastStatus: 'invalid', lastChecked: new Date() },
      })
      return ok({ valid: false, error: e?.message ?? 'Validation failed' })
    }
  })()
}
