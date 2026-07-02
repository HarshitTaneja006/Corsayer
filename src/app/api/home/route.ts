import { NextResponse } from 'next/server'
import { trending, popularMovies, popularTv, topRatedMovies, topRatedTv, imageUrl, backdropUrl, getTitle, getYear } from '@/lib/tmdb'
import { withErrors, ok } from '@/lib/api'
import { rateLimit, getClientIp } from '@/lib/rate-limit'

export const dynamic = 'force-dynamic'

export const GET = withErrors(async (req: Request) => {
  const ip = getClientIp(req)
  const rl = rateLimit(`home:${ip}`, { limit: 30, windowMs: 60_000 })
  if (!rl.ok) return NextResponse.json({ error: 'Too many requests' }, { status: 429 })

  const [trendingAll, trendingMovies, trendingTv, popMovies, popTv, topMovies, topTv] = await Promise.all([
    trending('all', 'week'),
    trending('movie', 'week'),
    trending('tv', 'week'),
    popularMovies(1),
    popularTv(1),
    topRatedMovies(1),
    topRatedTv(1),
  ])

  const map = (m: any, fallbackType?: 'movie' | 'tv') => ({
    id: m.id,
    type: (m.media_type as 'movie' | 'tv') || fallbackType || 'movie',
    title: getTitle(m),
    posterPath: imageUrl(m.poster_path, 'w500'),
    backdropPath: backdropUrl(m.backdrop_path, 'w1280'),
    year: getYear(m),
    rating: m.vote_average ?? 0,
    overview: m.overview ?? '',
  })

  return ok({
    hero: trendingAll.results.slice(0, 6).map((m: any) => map(m)),
    trending: trendingAll.results.slice(0, 20).map((m: any) => map(m)),
    trendingMovies: trendingMovies.results.slice(0, 20).map((m: any) => map(m, 'movie')),
    trendingTv: trendingTv.results.slice(0, 20).map((m: any) => map(m, 'tv')),
    popularMovies: popMovies.results.slice(0, 20).map((m: any) => map(m, 'movie')),
    popularTv: popTv.results.slice(0, 20).map((m: any) => map(m, 'tv')),
    topRatedMovies: topMovies.results.slice(0, 20).map((m: any) => map(m, 'movie')),
    topRatedTv: topTv.results.slice(0, 20).map((m: any) => map(m, 'tv')),
  })
})
