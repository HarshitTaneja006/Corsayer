import { NextResponse } from 'next/server'
import { withErrors, ok, validate, fail } from '@/lib/api'
import { rateLimit, getClientIp } from '@/lib/rate-limit'
import { getOrCreateUser } from '@/lib/user'
import { db } from '@/lib/db'
import { encrypt, maskKey, decrypt } from '@/lib/crypto'
import { DEBRID_PROVIDERS } from '@/lib/sources'
import { z } from 'zod'

export const dynamic = 'force-dynamic'

const CreateSchema = z.object({
  provider: z.enum(DEBRID_PROVIDERS.map(p => p.key) as [string, ...string[]]),
  apiKey: z.string().min(8).max(200),
  label: z.string().max(40).optional(),
  refreshToken: z.string().optional(),
})

export const GET = withErrors(async (req: Request) => {
  const ip = getClientIp(req)
  const rl = rateLimit(`debrid:${ip}`, { limit: 60, windowMs: 60_000 })
  if (!rl.ok) return NextResponse.json({ error: 'Too many requests' }, { status: 429 })

  const user = await getOrCreateUser()
  const configs = await db.debridConfig.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: 'asc' },
  })

  // Mask keys for display
  const safe = configs.map(c => {
    let masked = '••••••••'
    try { masked = maskKey(decrypt(c.apiKeyEnc)) } catch { /* key rotated */ }
    return {
      id: c.id,
      provider: c.provider,
      label: c.label,
      enabled: c.enabled,
      lastStatus: c.lastStatus,
      lastChecked: c.lastChecked,
      maskedKey: masked,
      providerInfo: DEBRID_PROVIDERS.find(p => p.key === c.provider),
    }
  })

  return ok({ configs: safe, providers: DEBRID_PROVIDERS })
})

export const POST = withErrors(async (req: Request) => {
  const ip = getClientIp(req)
  const rl = rateLimit(`debrid:${ip}`, { limit: 10, windowMs: 60_000 })
  if (!rl.ok) return NextResponse.json({ error: 'Too many requests' }, { status: 429 })

  const user = await getOrCreateUser()
  const body = await req.json().catch(() => null)
  const parsed = validate(CreateSchema, body)
  if (!parsed.ok) return parsed.response

  const { provider, apiKey, label, refreshToken } = parsed.data

  // Encrypt before storing
  const apiKeyEnc = encrypt(apiKey)
  const refreshTokenEnc = refreshToken ? encrypt(refreshToken) : null

  const cfg = await db.debridConfig.upsert({
    where: { userId_provider: { userId: user.id, provider } },
    create: {
      userId: user.id,
      provider,
      apiKeyEnc,
      refreshTokenEnc,
      label,
      lastStatus: 'unknown',
    },
    update: {
      apiKeyEnc,
      refreshTokenEnc,
      label,
      lastStatus: 'unknown',
    },
  })

  return ok({
    id: cfg.id,
    provider: cfg.provider,
    label: cfg.label,
    enabled: cfg.enabled,
    maskedKey: maskKey(apiKey),
  }, { status: 201 })
})
