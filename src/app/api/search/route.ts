import { NextResponse } from 'next/server'
import { search, imageUrl, getTitle, getYear } from '@/lib/tmdb'
import { withErrors, ok, validate } from '@/lib/api'
import { rateLimit, getClientIp } from '@/lib/rate-limit'
import { z } from 'zod'

export const dynamic = 'force-dynamic'

const QuerySchema = z.object({
  q: z.string().min(1).max(100),
  page: z.coerce.number().int().min(1).max(1000).default(1),
  type: z.enum(['multi', 'movie', 'tv']).default('multi'),
})

export const GET = withErrors(async (req: Request) => {
  const ip = getClientIp(req)
  const rl = rateLimit(`search:${ip}`, { limit: 30, windowMs: 60_000 })
  if (!rl.ok) return NextResponse.json({ error: 'Too many requests' }, { status: 429 })

  const { searchParams } = new URL(req.url)
  const parsed = validate(QuerySchema, {
    q: searchParams.get('q') ?? '',
    page: searchParams.get('page') ?? '1',
    type: searchParams.get('type') ?? 'multi',
  })
  if (!parsed.ok) return parsed.response

  const data = await search(parsed.data.q, parsed.data.page, parsed.data.type)

  const results = data.results
    .filter((r: any) => r.media_type !== 'person' && (r.poster_path || r.backdrop_path))
    .map((r: any) => ({
      id: r.id,
      type: r.media_type as 'movie' | 'tv',
      title: getTitle(r),
      posterPath: imageUrl(r.poster_path, 'w500'),
      backdropPath: imageUrl(r.backdrop_path, 'w780'),
      year: getYear(r),
      rating: r.vote_average ?? 0,
      overview: r.overview ?? '',
    }))

  return ok({
    page: data.page,
    totalPages: data.total_pages,
    totalResults: data.total_results,
    results,
  })
})
