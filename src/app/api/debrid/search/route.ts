/**
 * Debrid search: searches a user-configured scraper endpoint (Jackett/Prowlarr)
 * for torrents matching a query, returns the list. The frontend then displays
 * these as alternative sources; when the user picks one, /api/debrid/resolve
 * is called with the infohash to get a direct stream.
 */
import { NextResponse } from 'next/server'
import { withErrors, ok, validate, fail } from '@/lib/api'
import { rateLimit, getClientIp } from '@/lib/rate-limit'
import { getOrCreateUser } from '@/lib/user'
import { db } from '@/lib/db'
import { decrypt } from '@/lib/crypto'
import { assertSafeFetchUrl, SsrfError } from '@/lib/ssrf'
import { z } from 'zod'

export const dynamic = 'force-dynamic'

const Schema = z.object({
  query: z.string().min(1).max(200),
  scraperId: z.string().optional(),
})

export const POST = withErrors(async (req: Request) => {
  const ip = getClientIp(req)
  const rl = rateLimit(`debrid-search:${ip}`, { limit: 10, windowMs: 60_000 })
  if (!rl.ok) return NextResponse.json({ error: 'Too many requests' }, { status: 429 })

  const user = await getOrCreateUser()
  const body = await req.json().catch(() => null)
  const parsed = validate(Schema, body)
  if (!parsed.ok) return parsed.response

  const { query, scraperId } = parsed.data

  // Find a Jackett/Prowlarr scraper endpoint
  const where: any = { userId: user.id, enabled: true, type: { in: ['jackett', 'prowlarr'] } }
  if (scraperId) where.id = scraperId

  const scrapers = await db.scraperEndpoint.findMany({ where, orderBy: { priority: 'asc' } })
  if (scrapers.length === 0) {
    return fail('No Jackett/Prowlarr scraper configured. Add one in Settings → Scrapers.', 400)
  }

  const scraper = scrapers[0]
  let apiKey: string | undefined
  if (scraper.apiKeyEnc) {
    try { apiKey = decrypt(scraper.apiKeyEnc) } catch { /* rotated */ }
  }

  // Determine API path based on scraper type
  const baseUrl = scraper.baseUrl.replace(/\/$/, '')
  try {
    await assertSafeFetchUrl(scraper.baseUrl)
  } catch (e) {
    if (e instanceof SsrfError) return fail(`Scraper URL rejected: ${e.message}`, 400)
    throw e
  }
  let url: string
  if (scraper.type === 'jackett') {
    url = `${baseUrl}/api/v2.0/indexers/all/results?apikey=${encodeURIComponent(apiKey ?? '')}&Query=${encodeURIComponent(query)}`
  } else if (scraper.type === 'prowlarr') {
    url = `${baseUrl}/api/v1/search?query=${encodeURIComponent(query)}&apikey=${encodeURIComponent(apiKey ?? '')}`
  } else {
    return fail('Unsupported scraper type for torrent search', 400)
  }

  const controller = new AbortController()
  const t = setTimeout(() => controller.abort(), 8000)
  try {
    const res = await fetch(url, { signal: controller.signal, headers: { 'Accept': 'application/json' } })
    if (!res.ok) {
      const txt = await res.text().catch(() => '')
      console.error('[debrid-search] scraper error', res.status, txt.slice(0, 500))
      return fail(`Scraper error (status ${res.status})`, 502)
    }
    const data = await res.json()

    // Normalize results from Jackett vs Prowlarr
    let results: any[] = []
    if (scraper.type === 'jackett') {
      results = (data.Results ?? []).map((r: any) => ({
        infoHash: (r.InfoHash || '').toLowerCase(),
        title: r.Title,
        size: r.Size,
        seeders: r.Seeders ?? 0,
        leechers: r.Peers ?? 0,
        magnet: r.MagnetUri,
        indexer: r.Indexer,
        publishDate: r.PublishDate,
      })).filter((r: any) => r.infoHash)
    } else {
      // Prowlarr
      results = (data ?? []).map((r: any) => ({
        infoHash: (r.infoHash || r.infohash || '').toLowerCase(),
        title: r.title,
        size: r.size,
        seeders: r.seeders ?? 0,
        leechers: r.leechers ?? 0,
        magnet: r.magnetUrl,
        indexer: r.indexer,
        publishDate: r.publishDate,
      })).filter((r: any) => r.infoHash)
    }

    return ok({ results: results.slice(0, 30) })
  } finally {
    clearTimeout(t)
  }
})
