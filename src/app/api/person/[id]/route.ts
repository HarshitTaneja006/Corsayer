import { NextResponse } from 'next/server'
import { personDetail, imageUrl, profileUrl, getTitle, getYear } from '@/lib/tmdb'
import { withErrors, ok, validate, fail } from '@/lib/api'
import { rateLimit, getClientIp } from '@/lib/rate-limit'
import { z } from 'zod'

export const dynamic = 'force-dynamic'

const ParamsSchema = z.object({
  id: z.coerce.number().int().positive(),
})

export async function GET(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  return withErrors(async () => {
    const ip = getClientIp(req)
    const rl = rateLimit(`person:${ip}`, { limit: 60, windowMs: 60_000 })
    if (!rl.ok) return NextResponse.json({ error: 'Too many requests' }, { status: 429 })

    const { id } = await params
    const parsed = validate(ParamsSchema, { id })
    if (!parsed.ok) return parsed.response
    const { id: pid } = parsed.data

    const data = await personDetail(pid)

    // Build filmography from combined_credits (sorted by popularity desc)
    const credits = (data.combined_credits?.cast ?? data.movie_credits?.cast ?? [])
      .filter((c: any) => c.poster_path || c.backdrop_path)
      .sort((a: any, b: any) => (b.popularity ?? 0) - (a.popularity ?? 0))
      .slice(0, 24)
      .map((c: any) => ({
        id: c.id,
        type: (c.media_type as 'movie' | 'tv') ?? 'movie',
        title: getTitle(c),
        character: c.character,
        posterPath: imageUrl(c.poster_path, 'w342'),
        backdropPath: imageUrl(c.backdrop_path, 'w780'),
        year: getYear(c),
        rating: c.vote_average ?? 0,
        overview: c.overview ?? '',
      }))

    // Crew credits (directing/writing/creating)
    const crewCredits = (data.combined_credits?.crew ?? [])
      .filter((c: any) => (c.job === 'Director' || c.job === 'Writer' || c.job === 'Creator' || c.job === 'Executive Producer') && (c.poster_path || c.backdrop_path))
      .sort((a: any, b: any) => (b.popularity ?? 0) - (a.popularity ?? 0))
      .slice(0, 12)
      .map((c: any) => ({
        id: c.id,
        type: (c.media_type as 'movie' | 'tv') ?? 'movie',
        title: getTitle(c),
        job: c.job,
        posterPath: imageUrl(c.poster_path, 'w342'),
        year: getYear(c),
        rating: c.vote_average ?? 0,
      }))

    // Profile images
    const images = (data.images?.profiles ?? []).slice(0, 6).map((i: any) => profileUrl(i.file_path, 'h632'))

    return ok({
      id: data.id,
      name: data.name,
      profilePath: profileUrl(data.profile_path, 'h632'),
      birthday: data.birthday,
      deathday: data.deathday,
      placeOfBirth: data.place_of_birth,
      biography: data.biography,
      knownForDepartment: data.known_for_department,
      homepage: data.homepage,
      imdbId: data.imdb_id,
      filmography: credits,
      crewCredits,
      images,
    })
  })()
}
