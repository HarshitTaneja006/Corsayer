"use client";

import type { Title, MediaType } from "./types";
import { searchTitles } from "./catalog";

/**
 * TMDB live-mode client lib.
 *
 * All requests go through `/api/tmdb` (server-side proxy). The server route
 * checks both `process.env.CORSAYER_TMDB_KEY` / `process.env.TMDB_API_KEY` AND
 * the AppSetting db row, so the user can paste a key at runtime via Settings
 * without restarting the app.
 *
 * When live mode is OFF (no key), every function transparently falls back to
 * the built-in 38-title catalog so the app keeps working exactly as before.
 */

export interface TMDBSearchResult {
  results: Title[];
  totalResults: number;
  page: number;
  totalPages: number;
  live: boolean;
}

// ────────────────────────── isLiveMode ──────────────────────────

let liveModeCache: { value: boolean; at: number } | null = null;
const LIVE_CACHE_TTL = 5 * 60 * 1000;

/**
 * Returns true if a TMDB API key is configured (env or AppSetting db row).
 * Result is cached in-memory for 5 minutes to avoid hammering the server.
 *
 * Implementation: fetch /api/tmdb?endpoint=genre/movie/list — when no key is
 * configured the route returns `{ error, live: false }` immediately without
 * calling TMDB. When a key exists, the route proxies to TMDB and returns the
 * real genre list. Either way we can tell live mode from the response shape.
 */
export async function isLiveMode(force = false): Promise<boolean> {
  if (!force && liveModeCache && Date.now() - liveModeCache.at < LIVE_CACHE_TTL) {
    return liveModeCache.value;
  }
  try {
    const res = await fetch(
      "/api/tmdb?endpoint=genre/movie/list",
      { cache: "no-store" }
    );
    if (!res.ok) {
      liveModeCache = { value: false, at: Date.now() };
      return false;
    }
    const data: unknown = await res.json();
    // No-key response: { error, live: false }
    if (data && typeof data === "object" && "live" in data) {
      const v = (data as { live: unknown }).live;
      const value = v !== false;
      liveModeCache = { value, at: Date.now() };
      return value;
    }
    // Real TMDB response: { genres: [...] }
    liveModeCache = { value: true, at: Date.now() };
    return true;
  } catch {
    liveModeCache = { value: false, at: Date.now() };
    return false;
  }
}

/** Invalidate the cached liveness check (e.g. after the user saves a key). */
export function invalidateLiveModeCache(): void {
  liveModeCache = null;
}

// ────────────────────────── mapping ──────────────────────────

interface TMDBGenre {
  id: number;
  name: string;
}
interface TMDBCastMember {
  name: string;
  character?: string;
  profile_path: string | null;
}
interface TMDBCrewMember {
  job: string;
  name: string;
}
interface TMDBSeason {
  season_number: number;
  name: string;
  episode_count: number;
  air_date: string | null;
  overview?: string;
}
interface TMDBCredits {
  cast?: TMDBCastMember[];
  crew?: TMDBCrewMember[];
}
interface TMDBMovieDetail {
  id: number;
  title?: string;
  name?: string;
  overview?: string;
  poster_path?: string | null;
  backdrop_path?: string | null;
  release_date?: string;
  vote_average?: number;
  vote_count?: number;
  genres?: TMDBGenre[];
  runtime?: number | null;
  tagline?: string | null;
  status?: string | null;
  credits?: TMDBCredits;
}
interface TMDBTvDetail extends Omit<TMDBMovieDetail, "title" | "release_date" | "runtime"> {
  title?: never;
  name?: string;
  first_air_date?: string;
  episode_run_time?: number[];
  runtime?: never;
  created_by?: { name: string }[];
  seasons?: TMDBSeason[];
}
interface TMDBSearchItem {
  id: number;
  media_type?: "movie" | "tv" | "person";
  title?: string;
  name?: string;
  overview?: string;
  poster_path?: string | null;
  backdrop_path?: string | null;
  release_date?: string;
  first_air_date?: string;
  vote_average?: number;
  vote_count?: number;
  genre_ids?: number[];
}

function mapMovie(item: TMDBMovieDetail | TMDBSearchItem): Title {
  const id = "id" in item ? item.id : 0;
  return {
    id: `movie-${id}`,
    tmdbId: id,
    type: "movie",
    title: item.title || item.name || "Untitled",
    overview: item.overview || "",
    posterPath: item.poster_path ?? null,
    backdropPath: item.backdrop_path ?? null,
    year: item.release_date ? item.release_date.slice(0, 4) : null,
    voteAverage: typeof item.vote_average === "number" ? item.vote_average : 0,
    voteCount: typeof item.vote_count === "number" ? item.vote_count : 0,
    genres:
      (item as TMDBMovieDetail).genres?.map((g) => g.name) || [],
    runtime: (item as TMDBMovieDetail).runtime ?? null,
    tagline: (item as TMDBMovieDetail).tagline ?? null,
    status: (item as TMDBMovieDetail).status ?? null,
    director:
      (item as TMDBMovieDetail).credits?.crew?.find(
        (c) => c.job === "Director"
      )?.name ?? null,
    cast:
      (item as TMDBMovieDetail).credits?.cast?.slice(0, 10).map((c) => ({
        name: c.name,
        character: c.character || "",
        profilePath: c.profile_path ?? null,
      })) || undefined,
  };
}

function mapTv(item: TMDBTvDetail | TMDBSearchItem): Title {
  const id = "id" in item ? item.id : 0;
  const detail = item as TMDBTvDetail;
  return {
    id: `tv-${id}`,
    tmdbId: id,
    type: "tv",
    title: item.name || item.title || "Untitled",
    overview: item.overview || "",
    posterPath: item.poster_path ?? null,
    backdropPath: item.backdrop_path ?? null,
    year: item.first_air_date
      ? item.first_air_date.slice(0, 4)
      : null,
    voteAverage: typeof item.vote_average === "number" ? item.vote_average : 0,
    voteCount: typeof item.vote_count === "number" ? item.vote_count : 0,
    genres: detail.genres?.map((g) => g.name) || [],
    runtime: detail.episode_run_time?.[0] ?? null,
    tagline: detail.tagline ?? null,
    status: detail.status ?? null,
    director: detail.created_by?.[0]?.name ?? null,
    cast:
      detail.credits?.cast?.slice(0, 10).map((c) => ({
        name: c.name,
        character: c.character || "",
        profilePath: c.profile_path ?? null,
      })) || undefined,
    seasons:
      detail.seasons?.map((s) => ({
        seasonNumber: s.season_number,
        name: s.name,
        episodeCount: s.episode_count,
        airDate: s.air_date ?? null,
        overview: s.overview || undefined,
      })) || undefined,
  };
}

function mapSearchItem(item: TMDBSearchItem): Title | null {
  // multi-search returns "person" results too — skip them.
  if (item.media_type === "person") return null;
  if (item.media_type === "tv") return mapTv(item);
  // default to movie (covers both media_type==="movie" and the bare search/movie
  // responses which don't include media_type)
  return mapMovie(item);
}

// ────────────────────────── search ──────────────────────────

interface TMDBSearchResponse {
  page?: number;
  total_pages?: number;
  total_results?: number;
  results?: TMDBSearchItem[];
}

/**
 * Search TMDB for titles. When live mode is off, falls back to the built-in
 * catalog search so callers don't need to special-case anything.
 */
export async function searchTMDB(
  query: string,
  opts?: { type?: "movie" | "tv" | "all"; page?: number }
): Promise<TMDBSearchResult> {
  const q = query.trim();
  const page = Math.max(1, Math.min(500, opts?.page ?? 1));
  const type = opts?.type ?? "all";

  // Empty query — short-circuit (also avoids an unnecessary API call).
  if (!q) {
    return { results: [], totalResults: 0, page: 1, totalPages: 0, live: false };
  }

  const endpoint =
    type === "tv" ? "search/tv" : type === "movie" ? "search/movie" : "search/multi";
  const url =
    `/api/tmdb?endpoint=${encodeURIComponent(endpoint)}` +
    `&query=${encodeURIComponent(q)}` +
    `&page=${page}&include_adult=false`;

  try {
    const res = await fetch(url, { cache: "no-store" });
    if (!res.ok) {
      // Network/server error — fall back to catalog.
      return fallbackSearch(q, type, page);
    }
    const data: unknown = await res.json();
    if (data && typeof data === "object" && "live" in data) {
      // live:false — no API key configured. Fall back to catalog.
      return fallbackSearch(q, type, page);
    }
    const tmdb = data as TMDBSearchResponse;
    const items = Array.isArray(tmdb.results) ? tmdb.results : [];
    const titles: Title[] = [];
    for (const item of items) {
      const t = mapSearchItem(item);
      if (t) titles.push(t);
    }
    return {
      results: titles,
      totalResults: typeof tmdb.total_results === "number" ? tmdb.total_results : titles.length,
      page: typeof tmdb.page === "number" ? tmdb.page : page,
      totalPages: typeof tmdb.total_pages === "number" ? tmdb.total_pages : 1,
      live: true,
    };
  } catch {
    return fallbackSearch(q, type, page);
  }
}

function fallbackSearch(
  q: string,
  type: "movie" | "tv" | "all",
  page: number
): TMDBSearchResult {
  const results = searchTitles(q, { type });
  const pageSize = 20;
  const totalPages = Math.max(1, Math.ceil(results.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const start = (safePage - 1) * pageSize;
  return {
    results: results.slice(start, start + pageSize),
    totalResults: results.length,
    page: safePage,
    totalPages,
    live: false,
  };
}

// ────────────────────────── details ──────────────────────────

/**
 * Fetch full TMDB details for a single title. Returns null when live mode is
 * off, the title isn't found, or the request fails.
 */
export async function getTMDBDetails(
  tmdbId: number,
  type: MediaType
): Promise<Title | null> {
  if (!Number.isInteger(tmdbId) || tmdbId <= 0) return null;
  // Pass append_to_response as a separate query param — the route will forward
  // it through to TMDB alongside the api_key.
  const url =
    `/api/tmdb?endpoint=${encodeURIComponent(`${type}/${tmdbId}`)}` +
    `&append_to_response=credits`;
  try {
    const res = await fetch(url, { cache: "no-store" });
    if (!res.ok) return null;
    const data: unknown = await res.json();
    if (data && typeof data === "object" && "live" in data) return null;
    return type === "movie"
      ? mapMovie(data as TMDBMovieDetail)
      : mapTv(data as TMDBTvDetail);
  } catch {
    return null;
  }
}

// ────────────────────────── trending ──────────────────────────

/**
 * Fetch the trending movies list. Returns an empty array when live mode is off.
 */
export async function getTMDBTrending(
  window: "day" | "week" = "week"
): Promise<Title[]> {
  const endpoint = `trending/movie/${window}`;
  const url = `/api/tmdb?endpoint=${encodeURIComponent(endpoint)}`;
  try {
    const res = await fetch(url, { cache: "no-store" });
    if (!res.ok) return [];
    const data: unknown = await res.json();
    if (data && typeof data === "object" && "live" in data) return [];
    const tmdb = data as TMDBSearchResponse;
    const items = Array.isArray(tmdb.results) ? tmdb.results : [];
    const titles: Title[] = [];
    for (const item of items) {
      // trending results include media_type — only keep movies.
      if (item.media_type && item.media_type !== "movie") continue;
      const t = mapMovie(item);
      titles.push(t);
    }
    return titles;
  } catch {
    return [];
  }
}
