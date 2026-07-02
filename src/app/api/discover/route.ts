import { NextResponse } from 'next/server'
import { discover } from '@/lib/tmdb'
import { withErrors, ok, validate } from '@/lib/api'
import { rateLimit, getClientIp } from '@/lib/rate-limit'
import { z } from 'zod'

export const dynamic = 'force-dynamic'

const Schema = z.object({
  type: z.enum(['movie', 'tv']).default('movie'),
  page: z.coerce.number().int().min(1).max(1000).default(1),
  genres: z.string().optional(),
  year: z.coerce.number().int().min(1900).max(2100).optional(),
  rating: z.coerce.number().min(0).max(10).optional(),
  sort: z.string().default('popularity.desc'),
  country: z.string().optional(),
  language: z.string().optional(),
})

export const GET = withErrors(async (req: Request) => {
  const ip = getClientIp(req)
  const rl = rateLimit(`discover:${ip}`, { limit: 30, windowMs: 60_000 })
  if (!rl.ok) return NextResponse.json({ error: 'Too many requests' }, { status: 429 })

  const { searchParams } = new URL(req.url)
  const parsed = validate(Schema, {
    type: searchParams.get('type') ?? 'movie',
    page: searchParams.get('page') ?? '1',
    genres: searchParams.get('genres') ?? undefined,
    year: searchParams.get('year') ?? undefined,
    rating: searchParams.get('rating') ?? undefined,
    sort: searchParams.get('sort') ?? 'popularity.desc',
    country: searchParams.get('country') ?? undefined,
    language: searchParams.get('language') ?? undefined,
  })
  if (!parsed.ok) return parsed.response

  const { type, page, genres: g, year, rating, sort, country, language } = parsed.data

  const data = await discover({
    mediaType: type,
    page,
    withGenres: g ? g.split(',').map(n => parseInt(n, 10)).filter(Boolean) : undefined,
    year,
    voteAverageGte: rating,
    sortBy: sort,
    withOriginCountry: country,
    withOriginalLanguage: language,
  })

  const map = (m: any) => ({
    id: m.id,
    type,
    title: m.title || m.name || 'Untitled',
    posterPath: m.poster_path ? `https://image.tmdb.org/t/p/w500${m.poster_path}` : null,
    backdropPath: m.backdrop_path ? `https://image.tmdb.org/t/p/w780${m.backdrop_path}` : null,
    year: (m.release_date || m.first_air_date || '').slice(0, 4),
    rating: m.vote_average ?? 0,
    overview: m.overview ?? '',
  })

  return ok({
    page: data.page,
    totalPages: data.total_pages,
    totalResults: data.total_results,
    results: data.results.map(map),
  })
})
