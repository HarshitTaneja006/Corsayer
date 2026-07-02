import { NextResponse } from 'next/server'
import { trending, popularMovies, popularTv, topRatedMovies, topRatedTv, discover, imageUrl, backdropUrl, getTitle, getYear, movieDetail, tvDetail, popularPeople, profileUrl } from '@/lib/tmdb'
import { withErrors, ok } from '@/lib/api'
import { rateLimit, getClientIp } from '@/lib/rate-limit'
import { getOrCreateUser } from '@/lib/user'
import { db } from '@/lib/db'

export const dynamic = 'force-dynamic'

export const GET = withErrors(async (req: Request) => {
  const ip = getClientIp(req)
  const rl = rateLimit(`home:${ip}`, { limit: 30, windowMs: 60_000 })
  if (!rl.ok) return NextResponse.json({ error: 'Too many requests' }, { status: 429 })

  // Fire all TMDB calls + user data in parallel
  const todayDate = new Date()
  const todayStr = todayDate.toISOString().split('T')[0]
  const sixtyDaysAgo = new Date(todayDate)
  sixtyDaysAgo.setDate(sixtyDaysAgo.getDate() - 60)
  const pastStr = sixtyDaysAgo.toISOString().split('T')[0]

  const [trendingAll, trendingMovies, trendingTv, popMovies, popTv, topMovies, topTv, animeMovies, animeTv, people, nowPlaying, upcoming, airingToday, user] = await Promise.all([
    trending('all', 'week'),
    trending('movie', 'week'),
    trending('tv', 'week'),
    popularMovies(1),
    popularTv(1),
    topRatedMovies(1),
    topRatedTv(1),
    // Anime movies: animation genre (16) + Japanese origin + sort by popularity
    discover({ mediaType: 'movie', withGenres: [16], withOriginCountry: 'JP', sortBy: 'popularity.desc' }),
    // Anime TV: animation genre (16) + Japanese origin
    discover({ mediaType: 'tv', withGenres: [16], withOriginCountry: 'JP', sortBy: 'popularity.desc' }),
    // Trending people (actors/directors)
    popularPeople(1),
    // What's New: movies released in last 60 days (date <= today, date >= 60 days ago)
    discover({ mediaType: 'movie', sortBy: 'primary_release_date.desc', releaseDateLte: todayStr, releaseDateGte: pastStr }),
    // Coming Soon: upcoming movies (date > today), sorted by popularity
    discover({ mediaType: 'movie', sortBy: 'popularity.desc', releaseDateGte: todayStr }),
    // What's New TV: TV aired in last 60 days
    discover({ mediaType: 'tv', sortBy: 'first_air_date.desc', releaseDateLte: todayStr, releaseDateGte: pastStr }),
    // Get or create the local user (so we have a userId cookie)
    getOrCreateUser(),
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
    releaseDate: m.release_date || m.first_air_date || null,
  })

  // Build Continue Watching from user's watch history (top 20 unfinished),
  // then fetch each title's metadata in parallel.
  const history = await db.watchHistory.findMany({
    where: { userId: user.id, finished: false },
    orderBy: { watchedAt: 'desc' },
    take: 20,
  })

  // Deduplicate — pick the most recent watch per (mediaType, tmdbId) for movies,
  // or per (mediaType, tmdbId, season, episode) for TV
  const seen = new Set<string>()
  const uniqueHistory = history.filter(h => {
    const key = h.mediaType === 'tv'
      ? `${h.mediaType}-${h.tmdbId}-${h.season}-${h.episode}`
      : `${h.mediaType}-${h.tmdbId}`
    if (seen.has(key)) return false
    seen.add(key)
    return true
  }).slice(0, 12)

  // Fetch metadata for each history item in parallel (with caching, so fast)
  const continueWatching = await Promise.all(
    uniqueHistory.map(async (h) => {
      try {
        const detail = h.mediaType === 'movie' ? await movieDetail(h.tmdbId) : await tvDetail(h.tmdbId)
        const progress = h.duration > 0 ? Math.min(100, Math.round((h.position / h.duration) * 100)) : 0
        return {
          id: h.tmdbId,
          type: h.mediaType as 'movie' | 'tv',
          title: getTitle(detail),
          posterPath: imageUrl(detail.poster_path, 'w500'),
          backdropPath: backdropUrl(detail.backdrop_path, 'w1280'),
          year: getYear(detail),
          rating: detail.vote_average ?? 0,
          overview: detail.overview ?? '',
          progress,
          season: h.season ?? undefined,
          episode: h.episode ?? undefined,
          episodeLabel: h.mediaType === 'tv' ? `S${h.season}·E${h.episode}` : undefined,
          position: h.position,
          duration: h.duration,
        }
      } catch {
        return null
      }
    })
  ).then(items => items.filter(Boolean) as any[])

  // Build My List from watchlist (top 18)
  const watchlist = await db.watchlistItem.findMany({
    where: { userId: user.id },
    orderBy: { addedAt: 'desc' },
    take: 18,
  })
  const myList = await Promise.all(
    watchlist.map(async (w) => {
      try {
        const detail = w.mediaType === 'movie' ? await movieDetail(w.tmdbId) : await tvDetail(w.tmdbId)
        return {
          id: w.tmdbId,
          type: w.mediaType as 'movie' | 'tv',
          title: getTitle(detail),
          posterPath: imageUrl(detail.poster_path, 'w500'),
          backdropPath: backdropUrl(detail.backdrop_path, 'w1280'),
          year: getYear(detail),
          rating: detail.vote_average ?? 0,
          overview: detail.overview ?? '',
        }
      } catch {
        return null
      }
    })
  ).then(items => items.filter(Boolean) as any[])

  // Build "Top Picks for You" — analyze genres from watched titles + watchlist,
  // then discover titles in the user's top genres that they haven't seen yet.
  const allUserTitles = [
    ...uniqueHistory.map(h => ({ tmdbId: h.tmdbId, mediaType: h.mediaType })),
    ...watchlist.map(w => ({ tmdbId: w.tmdbId, mediaType: w.mediaType })),
  ]

  let topPicks: any[] = []
  if (allUserTitles.length > 0) {
    // Fetch genre IDs from all watched/watchlisted titles
    const userGenres = await Promise.all(
      allUserTitles.slice(0, 15).map(async (t) => {
        try {
          const detail = t.mediaType === 'movie' ? await movieDetail(t.tmdbId) : await tvDetail(t.tmdbId)
          return (detail.genres ?? []).map((g: any) => g.id)
        } catch { return [] }
      })
    )
    // Count genre frequency
    const genreCounts: Record<number, number> = {}
    userGenres.flat().forEach(gid => { genreCounts[gid] = (genreCounts[gid] ?? 0) + 1 })
    // Top 2 genres
    const topGenreIds = Object.entries(genreCounts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 2)
      .map(([id]) => parseInt(id, 10))
      .filter(Boolean)

    if (topGenreIds.length > 0) {
      const seenIds = new Set(allUserTitles.map(t => t.tmdbId))
      try {
        const recs = await discover({
          mediaType: 'movie',
          withGenres: topGenreIds,
          sortBy: 'vote_average.desc',
        })
        topPicks = recs.results
          .filter((m: any) => m.poster_path && !seenIds.has(m.id) && (m.vote_average ?? 0) >= 6)
          .slice(0, 20)
          .map((m: any) => map(m, 'movie'))
      } catch { /* ignore */ }
    }
  }

  // Merge anime movies + TV into one row, movies first
  const anime = [
    ...animeMovies.results.slice(0, 10).map((m: any) => map(m, 'movie')),
    ...animeTv.results.slice(0, 10).map((m: any) => map(m, 'tv')),
  ].slice(0, 20)

  // Map trending people
  const trendingPeople = (people?.results ?? []).slice(0, 12).map((p: any) => ({
    id: p.id,
    name: p.name,
    profilePath: profileUrl(p.profile_path, 'w185'),
    knownFor: (p.known_for ?? []).slice(0, 3).map((k: any) => ({
      id: k.id,
      title: getTitle(k),
      type: k.media_type as 'movie' | 'tv',
      posterPath: imageUrl(k.poster_path, 'w185'),
    })),
    knownForDepartment: p.known_for_department,
  }))

  // What's New: TMDB already filtered to last 60 days (releaseDateLte/ releaseDateGte)
  const whatsNew = [
    ...nowPlaying.results.slice(0, 10).map((m: any) => map(m, 'movie')),
    ...airingToday.results.slice(0, 10).map((m: any) => map(m, 'tv')),
  ].slice(0, 20)

  // Coming Soon: TMDB already filtered to future releases (releaseDateGte > today), sorted by popularity
  const comingSoon = upcoming.results.slice(0, 20).map((m: any) => map(m, 'movie'))

  // Fetch trailer keys for hero items (for Netflix-style video backdrop)
  const heroItems = trendingAll.results.slice(0, 6)
  const heroWithTrailers = await Promise.all(
    heroItems.map(async (m: any) => {
      const item = map(m)
      try {
        const detail = item.type === 'movie' ? await movieDetail(item.id) : await tvDetail(item.id)
        const trailer = (detail.videos?.results ?? [])
          .filter((v: any) => v.site === 'YouTube' && (v.type === 'Trailer' || v.type === 'Teaser'))
          .sort((a: any, b: any) => (a.type === 'Trailer' ? -1 : 1) - (b.type === 'Trailer' ? -1 : 1))
          [0]
        return { ...item, trailerKey: trailer?.key ?? null }
      } catch {
        return { ...item, trailerKey: null }
      }
    })
  )

  return ok({
    hero: heroWithTrailers,
    trending: trendingAll.results.slice(0, 20).map((m: any) => map(m)),
    trendingMovies: trendingMovies.results.slice(0, 20).map((m: any) => map(m, 'movie')),
    trendingTv: trendingTv.results.slice(0, 20).map((m: any) => map(m, 'tv')),
    popularMovies: popMovies.results.slice(0, 20).map((m: any) => map(m, 'movie')),
    popularTv: popTv.results.slice(0, 20).map((m: any) => map(m, 'tv')),
    topRatedMovies: topMovies.results.slice(0, 20).map((m: any) => map(m, 'movie')),
    topRatedTv: topTv.results.slice(0, 20).map((m: any) => map(m, 'tv')),
    anime,
    continueWatching,
    myList,
    topPicks,
    trendingPeople,
    whatsNew,
    comingSoon,
  })
})
