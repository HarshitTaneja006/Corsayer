import { NextResponse } from 'next/server'
import { movieDetail, tvDetail, getTitle } from '@/lib/tmdb'
import { EMBED_SOURCES, embedSourcesFor } from '@/lib/sources'
import { withErrors, ok, validate, fail } from '@/lib/api'
import { rateLimit, getClientIp } from '@/lib/rate-limit'
import { getOrCreateUser } from '@/lib/user'
import { db } from '@/lib/db'
import { z } from 'zod'

export const dynamic = 'force-dynamic'

const ParamsSchema = z.object({
  type: z.enum(['movie', 'tv']),
  id: z.coerce.number().int().positive(),
})

const QuerySchema = z.object({
  season: z.coerce.number().int().min(1).optional(),
  episode: z.coerce.number().int().min(1).optional(),
})

export async function GET(
  req: Request,
  { params }: { params: Promise<{ type: string; id: string }> }
) {
  return withErrors(async () => {
    const ip = getClientIp(req)
    const rl = rateLimit(`watch:${ip}`, { limit: 60, windowMs: 60_000 })
    if (!rl.ok) return NextResponse.json({ error: 'Too many requests' }, { status: 429 })

    const { type, id } = await params
    const p = validate(ParamsSchema, { type, id })
    if (!p.ok) return p.response
    const { type: t, id: tid } = p.data

    const { searchParams } = new URL(req.url)
    const q = validate(QuerySchema, {
      season: searchParams.get('season') ?? undefined,
      episode: searchParams.get('episode') ?? undefined,
    })
    if (!q.ok) return q.response
    const { season, episode } = q.data

    // Fetch metadata to get IMDb/TVDB IDs (some embed providers prefer them)
    const detail = t === 'movie' ? await movieDetail(tid) : await tvDetail(tid)
    const imdbId = detail.imdb_id || detail.external_ids?.imdb_id
    const tvdbId = detail.external_ids?.tvdb_id

    // Resolve user config (sources + debrid + scraper endpoints)
    const user = await getOrCreateUser()
    const [userSources, debridConfigs, scraperEndpoints] = await Promise.all([
      db.sourceConfig.findMany({ where: { userId: user.id, enabled: true }, orderBy: { priority: 'asc' } }),
      db.debridConfig.findMany({ where: { userId: user.id, enabled: true } }),
      db.scraperEndpoint.findMany({ where: { userId: user.id, enabled: true }, orderBy: { priority: 'asc' } }),
    ])

    // Build embed sources — merge defaults with user overrides
    const defaultSources = embedSourcesFor(t).map(s => {
      const userOverride = userSources.find(us => us.sourceKey === s.key)
      // User's sandboxMode override takes precedence, then source default, then none
      const sandboxMode = (userOverride?.sandboxMode as 'full' | 'minimal' | 'none' | null) ?? s.sandboxMode ?? 'none'
      return {
        key: s.key,
        name: userOverride?.name ?? s.name,
        tier: s.tier,
        url: s.buildUrl({ mediaType: t, tmdbId: tid, season, episode, imdbId, tvdbId }),
        description: s.description,
        qualities: s.qualities,
        sandboxMode,
        enabled: userOverride?.enabled ?? s.defaultEnabled,
      }
    })

    // Custom user-defined embed sources
    const customSources = userSources
      .filter(us => us.sourceKey === 'custom' || !EMBED_SOURCES.find(s => s.key === us.sourceKey))
      .map(us => ({
        key: `custom-${us.id}`,
        name: us.name,
        tier: 'embed' as const,
        url: us.urlTemplate
          .replace('{tmdb_id}', String(tid))
          .replace('{imdb_id}', imdbId ?? '')
          .replace('{tvdb_id}', tvdbId ?? '')
          .replace('{season}', String(season ?? 1))
          .replace('{episode}', String(episode ?? 1))
          .replace('{type}', t),
        description: 'Custom source',
        qualities: ['HD'],
        sandboxMode: (us.sandboxMode as 'full' | 'minimal' | 'none' | null) ?? 'none',
        enabled: us.enabled,
      }))

    // Debrid options (no URL — handled via /api/debrid/resolve)
    const debridOptions = debridConfigs.map(dc => ({
      key: `debrid-${dc.provider}`,
      name: `Debrid · ${dc.provider}`,
      tier: 'debrid' as const,
      provider: dc.provider,
      label: dc.label,
      status: dc.lastStatus,
      url: null,
      requiresResolve: true,
    }))

    // Scraper endpoints
    const scraperOptions = scraperEndpoints.map(se => ({
      key: `scraper-${se.id}`,
      name: se.name,
      tier: 'scraper' as const,
      scraperType: se.type,
      baseUrl: se.baseUrl,
      url: null,
      requiresResolve: true,
    }))

    return ok({
      title: getTitle(detail),
      type: t,
      tmdbId: tid,
      imdbId,
      tvdbId,
      season,
      episode,
      posterPath: detail.poster_path,
      sources: [
        ...defaultSources.filter(s => s.enabled),
        ...customSources,
        ...debridOptions,
        ...scraperOptions,
      ],
    })
  })()
}
