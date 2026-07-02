import { NextResponse } from 'next/server'
import { movieDetail, tvDetail, seasonDetail, imageUrl, backdropUrl, profileUrl, getTitle, getYear } from '@/lib/tmdb'
import { withErrors, ok, validate, fail } from '@/lib/api'
import { rateLimit, getClientIp } from '@/lib/rate-limit'
import { z } from 'zod'

export const dynamic = 'force-dynamic'

const ParamsSchema = z.object({
  type: z.enum(['movie', 'tv']),
  id: z.coerce.number().int().positive(),
})

export async function GET(
  req: Request,
  { params }: { params: Promise<{ type: string; id: string }> }
) {
  return withErrors(async () => {
    const ip = getClientIp(req)
    const rl = rateLimit(`title:${ip}`, { limit: 60, windowMs: 60_000 })
    if (!rl.ok) return NextResponse.json({ error: 'Too many requests' }, { status: 429 })

    const { type, id } = await params
    const parsed = validate(ParamsSchema, { type, id })
    if (!parsed.ok) return parsed.response
    const { type: t, id: tid } = parsed.data

    let data: any
    if (t === 'movie') {
      data = await movieDetail(tid)
    } else {
      data = await tvDetail(tid)
    }

    // Map common fields
    const title = getTitle(data)
    const year = getYear(data)
    const cast = (data.credits?.cast ?? []).slice(0, 20).map((c: any) => ({
      id: c.id,
      name: c.name,
      character: c.character,
      profilePath: profileUrl(c.profile_path, 'w185'),
    }))

    const recommendations = (data.recommendations?.results ?? []).slice(0, 18).map((m: any) => ({
      id: m.id,
      type: t,
      title: getTitle(m),
      posterPath: imageUrl(m.poster_path, 'w500'),
      backdropPath: backdropUrl(m.backdrop_path, 'w780'),
      year: getYear(m),
      rating: m.vote_average ?? 0,
      overview: m.overview ?? '',
    }))

    const similar = (data.similar?.results ?? []).slice(0, 18).map((m: any) => ({
      id: m.id,
      type: t,
      title: getTitle(m),
      posterPath: imageUrl(m.poster_path, 'w500'),
      backdropPath: backdropUrl(m.backdrop_path, 'w780'),
      year: getYear(m),
      rating: m.vote_average ?? 0,
      overview: m.overview ?? '',
    }))

    const videos = (data.videos?.results ?? [])
      .filter((v: any) => v.site === 'YouTube' && (v.type === 'Trailer' || v.type === 'Teaser'))
      .slice(0, 5)
      .map((v: any) => ({
        id: v.id,
        key: v.key,
        name: v.name,
        type: v.type,
        site: v.site,
      }))

    const images = {
      backdrops: (data.images?.backdrops ?? []).slice(0, 8).map((i: any) => backdropUrl(i.file_path, 'w1280')),
      posters: (data.images?.posters ?? []).slice(0, 8).map((i: any) => imageUrl(i.file_path, 'w500')),
    }

    // TV-specific: seasons & episodes
    let seasons: any[] = []
    let episodes: any[] = []
    if (t === 'tv') {
      seasons = (data.seasons ?? []).filter((s: any) => s.season_number > 0).map((s: any) => ({
        id: s.id,
        seasonNumber: s.season_number,
        name: s.name,
        overview: s.overview,
        posterPath: imageUrl(s.poster_path, 'w342'),
        episodeCount: s.episode_count,
        airDate: s.air_date,
      }))

      // Fetch episodes for the requested season (or the first season by default)
      if (seasons.length > 0) {
        try {
          const seasonQuery = new URL(req.url).searchParams.get('season')
          const seasonNum = seasonQuery ? parseInt(seasonQuery, 10) : seasons[0].seasonNumber
          // Validate the season exists, fall back to first
          const validSeason = seasons.find(s => s.seasonNumber === seasonNum) ?? seasons[0]
          const first = await seasonDetail(tid, validSeason.seasonNumber)
          episodes = (first.episodes ?? []).map((e: any) => ({
            id: e.id,
            episodeNumber: e.episode_number,
            seasonNumber: e.season_number,
            name: e.name,
            overview: e.overview,
            stillPath: e.still_path ? imageUrl(e.still_path, 'w300') : null,
            airDate: e.air_date,
            runtime: e.runtime,
            voteAverage: e.vote_average,
          }))
        } catch { /* ignore */ }
      }
    }

    return ok({
      id: data.id,
      type: t,
      title,
      originalTitle: data.original_title || data.original_name,
      tagline: data.tagline,
      overview: data.overview,
      posterPath: imageUrl(data.poster_path, 'w500'),
      backdropPath: backdropUrl(data.backdrop_path, 'w1280'),
      year,
      releaseDate: data.release_date || data.first_air_date,
      runtime: data.runtime || data.episode_run_time?.[0],
      voteAverage: data.vote_average,
      voteCount: data.vote_count,
      genres: (data.genres ?? []).map((g: any) => ({ id: g.id, name: g.name })),
      status: data.status,
      // TV-specific
      numberOfSeasons: data.number_of_seasons,
      numberOfEpisodes: data.number_of_episodes,
      seasons,
      episodes,
      // Movie-specific
      budget: data.budget,
      revenue: data.revenue,
      imdbId: data.imdb_id || data.external_ids?.imdb_id,
      tvdbId: data.external_ids?.tvdb_id,
      // Common
      cast,
      recommendations,
      similar,
      videos,
      images,
      watchProviders: data['watch/providers']?.results?.US?.flatrate ?? [],
      homepage: data.homepage,
      productionCompanies: (data.production_companies ?? []).slice(0, 6).map((c: any) => ({
        id: c.id,
        name: c.name,
        logoPath: c.logo_path ? imageUrl(c.logo_path, 'w154') : null,
      })),
    })
  })()
}
