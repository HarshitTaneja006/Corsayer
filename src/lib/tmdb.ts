/**
 * TMDB (The Movie Database) API client.
 *
 * Uses the v3 API. The API key is read from TMDB_API_KEY env var.
 * Falls back to a public demo key path that proxies through our own /api/tmdb
 * route to keep the key server-side and rate-limited.
 *
 * All responses are cached in the TmdbCache table for the duration specified
 * by the endpoint type (configurable; defaults below).
 */

import { db } from '@/lib/db'

const TMDB_BASE = 'https://api.themoviedb.org/3'
export const TMDB_IMG_BASE = 'https://image.tmdb.org/t/p'

// Cache TTLs in seconds
const TTL: Record<string, number> = {
  trending: 60 * 30,        // 30 min
  movie_detail: 60 * 60 * 12, // 12h
  tv_detail: 60 * 60 * 12,
  season: 60 * 60 * 24,     // 24h
  search: 60 * 10,          // 10 min
  discover: 60 * 30,
  genres: 60 * 60 * 24 * 7, // 1 week
  default: 60 * 60,
}

function getApiKey(): string {
  const k = process.env.TMDB_API_KEY
  if (!k) {
    // In dev, allow an empty key path so we can show a helpful error in UI
    return ''
  }
  return k
}

interface FetchOpts {
  /** cache TTL override (seconds) */
  ttl?: number
  /** skip cache read */
  skipCache?: boolean
  /** skip cache write */
  noStore?: boolean
  /** query params */
  query?: Record<string, string | number | boolean | undefined>
  /** fetch timeout ms */
  timeoutMs?: number
}

/**
 * Internal raw fetch with timeout + abort.
 */
async function rawFetch(path: string, opts: FetchOpts = {}): Promise<any> {
  const apiKey = getApiKey()
  if (!apiKey) {
    throw new Error('TMDB_API_KEY not configured. Set it in .env')
  }

  const url = new URL(TMDB_BASE + path)
  url.searchParams.set('api_key', apiKey)
  if (opts.query) {
    for (const [k, v] of Object.entries(opts.query)) {
      if (v !== undefined && v !== null) url.searchParams.set(k, String(v))
    }
  }

  const controller = new AbortController()
  const t = setTimeout(() => controller.abort(), opts.timeoutMs ?? 8000)
  try {
    const res = await fetch(url.toString(), {
      signal: controller.signal,
      headers: { 'Accept': 'application/json' },
      next: { revalidate: 0 },
    })
    if (!res.ok) {
      const body = await res.text().catch(() => '')
      throw new Error(`TMDB ${res.status}: ${body.slice(0, 200)}`)
    }
    return await res.json()
  } finally {
    clearTimeout(t)
  }
}

/**
 * Cached TMDB fetch. Key includes path + sorted query.
 */
export async function tmdbFetch<T = any>(path: string, opts: FetchOpts = {}): Promise<T> {
  const cacheKey = buildCacheKey(path, opts.query)
  const ttl = opts.ttl ?? TTL[path.split('/')[1] ?? 'default'] ?? TTL.default

  // Try cache
  if (!opts.skipCache) {
    const cached = await db.tmdbCache.findUnique({ where: { cacheKey } })
    if (cached && cached.expiresAt > new Date()) {
      return JSON.parse(cached.body) as T
    }
  }

  const data = await rawFetch(path, opts)

  // Write cache
  if (!opts.noStore) {
    const expiresAt = new Date(Date.now() + ttl * 1000)
    const body = JSON.stringify(data)
    try {
      await db.tmdbCache.upsert({
        where: { cacheKey },
        create: { cacheKey, body, expiresAt },
        update: { body, expiresAt, fetchedAt: new Date() },
      })
    } catch {
      // ignore cache write errors (e.g. body too large)
    }
  }
  return data
}

function buildCacheKey(path: string, query?: Record<string, any>): string {
  if (!query) return path
  const sorted = Object.keys(query).sort().map(k => `${k}=${query[k]}`).join('&')
  return `${path}?${sorted}`
}

// ============= Typed endpoint helpers =============

export interface TmdbPage<T> {
  page: number
  results: T[]
  total_pages: number
  total_results: number
}

export interface TmdbMedia {
  id: number
  title?: string
  name?: string
  original_title?: string
  original_name?: string
  overview: string
  poster_path: string | null
  backdrop_path: string | null
  vote_average: number
  vote_count: number
  release_date?: string
  first_air_date?: string
  genre_ids?: number[]
  media_type?: 'movie' | 'tv' | 'person'
  popularity: number
  adult?: boolean
  origin_country?: string[]
  original_language?: string
}

export function trending(mediaType: 'movie' | 'tv' | 'all' = 'all', window: 'day' | 'week' = 'week') {
  return tmdbFetch<TmdbPage<TmdbMedia>>(`/trending/${mediaType}/${window}`)
}

export function popularMovies(page = 1) {
  return tmdbFetch<TmdbPage<TmdbMedia>>(`/movie/popular`, { query: { page } })
}

export function topRatedMovies(page = 1) {
  return tmdbFetch<TmdbPage<TmdbMedia>>(`/movie/top_rated`, { query: { page } })
}

export function popularTv(page = 1) {
  return tmdbFetch<TmdbPage<TmdbMedia>>(`/tv/popular`, { query: { page } })
}

export function topRatedTv(page = 1) {
  return tmdbFetch<TmdbPage<TmdbMedia>>(`/tv/top_rated`, { query: { page } })
}

export function movieDetail(id: number) {
  return tmdbFetch<any>(`/movie/${id}`, {
    query: { append_to_response: 'credits,recommendations,similar,images,videos,watch/providers,release_dates' },
  })
}

export function tvDetail(id: number) {
  return tmdbFetch<any>(`/tv/${id}`, {
    query: { append_to_response: 'credits,recommendations,similar,images,videos,watch/providers,content_ratings,external_ids' },
  })
}

export function seasonDetail(tvId: number, season: number) {
  return tmdbFetch<any>(`/tv/${tvId}/season/${season}`, {
    query: { append_to_response: 'credits,images,videos' },
  })
}

export function search(query: string, page = 1, mediaType: 'movie' | 'tv' | 'multi' = 'multi') {
  return tmdbFetch<TmdbPage<TmdbMedia>>(`/search/${mediaType}`, {
    query: { query, page, include_adult: false },
  })
}

export function discover(opts: {
  mediaType: 'movie' | 'tv'
  page?: number
  withGenres?: number[]
  sortBy?: string
  year?: number
  voteAverageGte?: number
  withOriginCountry?: string
  withOriginalLanguage?: string
  /** TMDB date filter: primary_release_date.lte (movies) / first_air_date.lte (TV) */
  releaseDateLte?: string
  /** TMDB date filter: primary_release_date.gte (movies) / first_air_date.gte (TV) */
  releaseDateGte?: string
}) {
  const path = `/discover/${opts.mediaType}`
  const dateLteKey = opts.mediaType === 'movie' ? 'primary_release_date.lte' : 'first_air_date.lte'
  const dateGteKey = opts.mediaType === 'movie' ? 'primary_release_date.gte' : 'first_air_date.gte'
  return tmdbFetch<TmdbPage<TmdbMedia>>(path, {
    query: {
      page: opts.page ?? 1,
      with_genres: opts.withGenres?.join(','),
      sort_by: opts.sortBy ?? 'popularity.desc',
      primary_release_year: opts.mediaType === 'movie' ? opts.year : undefined,
      first_air_date_year: opts.mediaType === 'tv' ? opts.year : undefined,
      'vote_average.gte': opts.voteAverageGte,
      with_origin_country: opts.withOriginCountry,
      with_original_language: opts.withOriginalLanguage,
      [dateLteKey]: opts.releaseDateLte,
      [dateGteKey]: opts.releaseDateGte,
      include_adult: false,
    },
  })
}

export function genres(mediaType: 'movie' | 'tv') {
  return tmdbFetch<{ genres: { id: number; name: string }[] }>(`/genre/${mediaType}/list`)
}

export function popularPeople(page = 1) {
  return tmdbFetch<TmdbPage<any>>(`/person/popular`, { query: { page } })
}

export function personDetail(id: number) {
  return tmdbFetch<any>(`/person/${id}`, {
    query: { append_to_response: 'movie_credits,tv_credits,images,external_ids,combined_credits' },
  })
}

// ============= Image URL helpers =============

export function imageUrl(path: string | null | undefined, size: 'w92' | 'w154' | 'w185' | 'w342' | 'w500' | 'w780' | 'original' = 'w500'): string {
  if (!path) return ''
  if (path.startsWith('http')) return path
  return `${TMDB_IMG_BASE}/${size}${path}`
}

export function backdropUrl(path: string | null | undefined, size: 'w300' | 'w780' | 'w1280' | 'original' = 'w1280'): string {
  if (!path) return ''
  if (path.startsWith('http')) return path
  return `${TMDB_IMG_BASE}/${size}${path}`
}

export function profileUrl(path: string | null | undefined, size: 'w45' | 'w185' | 'h632' | 'original' = 'w185'): string {
  if (!path) return ''
  if (path.startsWith('http')) return path
  return `${TMDB_IMG_BASE}/${size}${path}`
}

/** Get a title from a media object regardless of movie/tv */
export function getTitle(m: TmdbMedia | any): string {
  return m?.title || m?.name || m?.original_title || m?.original_name || 'Untitled'
}

/** Get the release year from a media object */
export function getYear(m: TmdbMedia | any): string {
  const d = m?.release_date || m?.first_air_date
  return d ? String(d).slice(0, 4) : ''
}
