"use client";

/**
 * Corsayer Recommendations Engine
 * ─────────────────────────────────────────────────────────────────────────────
 * A pure-function engine that computes personalized recommendations from the
 * user's watch history + watchlist.
 *
 * The engine is deterministic: given the same inputs (watchHistory, watchlist,
 * options, and a stable CATALOG) it always returns the same ranked output.
 * Randomness is intentionally avoided so the "Refresh" button on the home view
 * produces a stable, explainable ordering (the user can re-trigger a render
 * without seeing recommendations dance around).
 *
 * Algorithm overview (see `getRecommendations` for the full implementation):
 *   1. Genre affinity  — top 3 genres from watch history (weighted by
 *      progress + recency). Catalog titles in those genres → score 60-80.
 *   2. Similar titles  — for each watched title (progress > 30%), pull
 *      `similarTitles()` + `fansAlsoWatched()` → score 70-90 based on the
 *      watched title's progress.
 *   3. Trending fallback — when watch history is short (< 3 titles),
 *      supplement with top-rated catalog titles → score 40-50.
 *   4. New releases     — always include 2-3 recent titles (year >= 2024)
 *      not yet watched → score 50-60.
 *   5. Deduplicate by id, exclude already-watched (unless disabled), exclude
 *      watchlist items (lower priority), sort by score desc, cap at `limit`.
 */

import type { Title } from "@/lib/types";
import { CATALOG, similarTitles, fansAlsoWatched, getTitle } from "@/lib/catalog";

export interface RecommendationResult {
  title: Title;
  /** Human-readable reason, e.g. "Because you watched Dune: Part Two". */
  reason: string;
  /** 0-100 confidence. Higher = more relevant. */
  score: number;
  source: "genre" | "similar" | "trending" | "new_release";
}

export interface WatchHistoryEntry {
  id: string;
  /** 0-100 watch progress. */
  progress: number;
  /** Epoch ms of the last watch event. */
  updatedAt: number;
}

export interface WatchlistEntry {
  id: string;
}

interface GetRecommendationsOptions {
  /** Max number of results to return. Defaults to 10. */
  limit?: number;
  /**
   * When true (default), titles already in the user's watch history are
   * excluded from the result set. Set to false to allow re-recommending
   * titles the user has already seen (e.g. for a "watch again" rail).
   */
  excludeWatched?: boolean;
}

/** Number of recent titles to inject as "new releases" (year >= 2024). */
const NEW_RELEASE_TARGET = 3;
/** Score band floors/ceilings — kept here so the algorithm is self-documenting. */
const SCORE = {
  genreMin: 60,
  genreMax: 80,
  similarMin: 70,
  similarMax: 90,
  trendingMin: 40,
  trendingMax: 50,
  newReleaseMin: 50,
  newReleaseMax: 60,
} as const;

/** Recency weight cutoff (ms) — 30 days. Entries older than this decay toward 0. */
const RECENCY_WINDOW_MS = 1000 * 60 * 60 * 24 * 30;
/** Progress threshold above which a watched title counts as "actually watched". */
const MEANINGFUL_PROGRESS = 30;

/**
 * Linearly map a 0-1 value into an inclusive [min, max] integer range.
 * Used to convert normalized affinity signals into the score bands above.
 */
function band(value01: number, min: number, max: number): number {
  const clamped = Math.max(0, Math.min(1, value01));
  const raw = min + (max - min) * clamped;
  return Math.round(raw);
}

/**
 * Recency weight: 1.0 for entries updated in the last 24h, linearly decaying
 * to 0 over `RECENCY_WINDOW_MS`. Older entries contribute negligibly to genre
 * affinity so a one-off watch years ago doesn't dominate recommendations.
 */
function recencyWeight(updatedAt: number, now = Date.now()): number {
  const age = now - updatedAt;
  if (age <= 0) return 1;
  if (age >= RECENCY_WINDOW_MS) return 0;
  return 1 - age / RECENCY_WINDOW_MS;
}

/**
 * Compute the user's top genres from watch history.
 *
 * Each watched title contributes to each of its genres a weight of
 * `(progress/100) * recencyWeight`. Genres are then sorted by total weight
 * descending and the top N are returned (most-loved first).
 *
 * Returns an empty array when watch history is empty.
 */
export function getTopGenres(
  watchHistory: Array<{ id: string }>,
  options?: { limit?: number; progressMap?: Record<string, number>; updatedAtMap?: Record<string, number> }
): string[] {
  const limit = options?.limit ?? 3;
  if (watchHistory.length === 0) return [];

  // Genre → cumulative weighted score.
  const scores = new Map<string, number>();
  for (const entry of watchHistory) {
    const title = getTitle(entry.id);
    if (!title) continue;
    const progress = (options?.progressMap?.[entry.id] ?? 0) / 100;
    const recency = options?.updatedAtMap?.[entry.id]
      ? recencyWeight(options.updatedAtMap[entry.id])
      : 1;
    // Weight: progress (0..1) × recency (0..1). A title with 0% progress
    // contributes nothing — we only want genres the user has *actually* engaged
    // with, not just titles they added to history and immediately abandoned.
    const weight = Math.max(0, progress) * recency;
    if (weight <= 0) continue;
    for (const g of title.genres) {
      scores.set(g, (scores.get(g) ?? 0) + weight);
    }
  }

  return Array.from(scores.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit)
    .map(([g]) => g);
}

/**
 * "Because you watched X" — recommendations derived from a single watched
 * title. Pulls similar titles + fans-also-watched from the catalog and tags
 * each with the human-readable reason. Excludes the source title itself.
 *
 * Useful for rail headings like "Because you watched Dune: Part Two".
 */
export function getBecauseYouWatched(
  watchedTitleId: string,
  limit = 8
): RecommendationResult[] {
  const source = getTitle(watchedTitleId);
  if (!source) return [];

  const similar = similarTitles(source, limit);
  const fans = fansAlsoWatched(source, similar, Math.max(0, limit - similar.length));
  const combined = [...similar, ...fans];
  const reason = `Because you watched ${source.title}`;

  const seen = new Set<string>([source.id]);
  const out: RecommendationResult[] = [];
  for (const title of combined) {
    if (seen.has(title.id)) continue;
    seen.add(title.id);
    // Score similar titles higher than fans-also-watched — similar titles share
    // more genre overlap, so they're a stronger signal.
    const isSimilar = similar.some((s) => s.id === title.id);
    const baseScore = isSimilar ? SCORE.similarMin + 10 : SCORE.similarMin;
    out.push({
      title,
      reason,
      score: Math.min(SCORE.similarMax, baseScore),
      source: "similar",
    });
    if (out.length >= limit) break;
  }
  return out;
}

/**
 * Main entry point — compute personalized recommendations.
 *
 * @param watchHistory  User's continue-watching entries (id + progress + updatedAt).
 * @param watchlist     User's watchlist entries (id only — used for deprioritization).
 * @param options       limit (default 10), excludeWatched (default true).
 */
export function getRecommendations(
  watchHistory: WatchHistoryEntry[],
  watchlist: WatchlistEntry[],
  options?: GetRecommendationsOptions
): RecommendationResult[] {
  const limit = options?.limit ?? 10;
  const excludeWatched = options?.excludeWatched ?? true;

  // Pre-compute lookup maps for O(1) access inside the loops below.
  const watchedIds = new Set(watchHistory.map((w) => w.id));
  const watchlistIds = new Set(watchlist.map((w) => w.id));
  const progressMap: Record<string, number> = {};
  const updatedAtMap: Record<string, number> = {};
  for (const w of watchHistory) {
    progressMap[w.id] = w.progress;
    updatedAtMap[w.id] = w.updatedAt;
  }

  // ─────────────────────────────────────────────────────────────────────
  // 1) GENRE AFFINITY — top 3 genres from watch history.
  // ─────────────────────────────────────────────────────────────────────
  const topGenres = getTopGenres(watchHistory, {
    limit: 3,
    progressMap,
    updatedAtMap,
  });

  // Build a per-genre "strength" map (0..1) so we can scale the score band.
  // Strength = genreWeight / maxGenreWeight (so the top genre → 1.0).
  const genreWeights = new Map<string, number>();
  for (const entry of watchHistory) {
    const title = getTitle(entry.id);
    if (!title) continue;
    const progress = (progressMap[entry.id] ?? 0) / 100;
    const recency = updatedAtMap[entry.id] ? recencyWeight(updatedAtMap[entry.id]) : 1;
    const weight = Math.max(0, progress) * recency;
    if (weight <= 0) continue;
    for (const g of title.genres) {
      genreWeights.set(g, (genreWeights.get(g) ?? 0) + weight);
    }
  }
  const maxGenreWeight = Array.from(genreWeights.values()).reduce(
    (m, w) => Math.max(m, w),
    0
  );

  // candidateId → RecommendationResult (we mutate scores during dedup/merge).
  const byId = new Map<string, RecommendationResult>();

  const addOrUpgrade = (result: RecommendationResult) => {
    const existing = byId.get(result.title.id);
    if (!existing) {
      byId.set(result.title.id, result);
      return;
    }
    // Keep the higher score + the more specific reason. "Similar" beats
    // "genre" beats "trending"/"new_release" because it carries a concrete
    // watched-title reference.
    const sourceRank: Record<RecommendationResult["source"], number> = {
      similar: 3,
      genre: 2,
      new_release: 1,
      trending: 0,
    };
    if (
      result.score > existing.score ||
      (result.score === existing.score &&
        sourceRank[result.source] > sourceRank[existing.source])
    ) {
      byId.set(result.title.id, result);
    }
  };

  for (const genre of topGenres) {
    const strength = maxGenreWeight > 0 ? (genreWeights.get(genre) ?? 0) / maxGenreWeight : 0;
    const score = band(strength, SCORE.genreMin, SCORE.genreMax);
    const reason = `Because you enjoy ${genre} films`;
    // Catalog titles in this genre that the user hasn't watched.
    const candidates = CATALOG.filter(
      (t) => !watchedIds.has(t.id) && t.genres.includes(genre)
    );
    // Sort by rating desc so the strongest examples surface first.
    candidates.sort((a, b) => b.voteAverage - a.voteAverage);
    for (const title of candidates) {
      addOrUpgrade({
        title,
        reason,
        score,
        source: "genre",
      });
    }
  }

  // ─────────────────────────────────────────────────────────────────────
  // 2) SIMILAR TITLES — for each meaningfully-watched title (progress > 30%).
  // ─────────────────────────────────────────────────────────────────────
  for (const entry of watchHistory) {
    if ((progressMap[entry.id] ?? 0) <= MEANINGFUL_PROGRESS) continue;
    const source = getTitle(entry.id);
    if (!source) continue;
    const recents = similarTitles(source, 8);
    const fans = fansAlsoWatched(source, recents, 6);
    // Progress as a 0..1 value — drives the score band so a 95%-watched title
    // produces stronger recommendations than a 35%-watched one.
    const progress01 = Math.min(1, (progressMap[entry.id] ?? 0) / 100);
    const baseScore = band(progress01, SCORE.similarMin, SCORE.similarMax);
    const reason = `Because you watched ${source.title}`;
    for (const title of [...recents, ...fans]) {
      if (watchedIds.has(title.id)) continue;
      addOrUpgrade({
        title,
        reason,
        score: baseScore,
        source: "similar",
      });
    }
  }

  // ─────────────────────────────────────────────────────────────────────
  // 3) TRENDING FALLBACK — when watch history is short (< 3 titles).
  // ─────────────────────────────────────────────────────────────────────
  if (watchHistory.length < 3) {
    const reason = "Trending now on Corsayer";
    // Top-rated catalog titles the user hasn't watched yet.
    const trending = CATALOG.filter((t) => !watchedIds.has(t.id))
      .sort((a, b) => b.voteCount - a.voteCount)
      .slice(0, 10);
    // Score by popularity rank — #1 → trendingMax, #10 → trendingMin.
    trending.forEach((title, i) => {
      const rank01 = trending.length > 1 ? 1 - i / (trending.length - 1) : 1;
      const score = band(rank01, SCORE.trendingMin, SCORE.trendingMax);
      addOrUpgrade({ title, reason, score, source: "trending" });
    });
  }

  // ─────────────────────────────────────────────────────────────────────
  // 4) NEW RELEASES — always include 2-3 recent titles (year >= 2024).
  // ─────────────────────────────────────────────────────────────────────
  const reason = "New release you might like";
  const newReleases = CATALOG.filter(
    (t) => !watchedIds.has(t.id) && Number(t.year) >= 2024
  )
    .sort((a, b) => Number(b.year) - Number(a.year) || b.voteAverage - a.voteAverage)
    .slice(0, NEW_RELEASE_TARGET + 2); // pull a couple extra so dedup still hits the target
  let newReleaseCount = 0;
  for (const title of newReleases) {
    if (newReleaseCount >= NEW_RELEASE_TARGET) break;
    // New releases get a fixed mid-band score so they're visible but don't
    // crowd out personalized picks.
    const score = band(0.5, SCORE.newReleaseMin, SCORE.newReleaseMax);
    addOrUpgrade({ title, reason, score, source: "new_release" });
    newReleaseCount += 1;
  }

  // ─────────────────────────────────────────────────────────────────────
  // 5) DEDUP / EXCLUDE / RANK / CAP
  // ─────────────────────────────────────────────────────────────────────
  let results = Array.from(byId.values());

  if (excludeWatched) {
    results = results.filter((r) => !watchedIds.has(r.title.id));
  }

  // Watchlist items: lower priority. We don't drop them outright (the user
  // might want a reminder) but we dock their score so non-watchlist picks
  // surface first.
  results = results.map((r) =>
    watchlistIds.has(r.title.id)
      ? { ...r, score: Math.max(0, r.score - 15) }
      : r
  );

  // Sort by score desc, then by title rating desc as a stable tiebreaker.
  results.sort(
    (a, b) =>
      b.score - a.score || b.title.voteAverage - a.title.voteAverage
  );

  return results.slice(0, limit);
}

/**
 * Convenience helper for callers that want recommendations as plain Title[]
 * (e.g. for a `ContentRail` that doesn't need reasons). The reason/score
 * metadata is dropped.
 */
export function getRecommendedTitles(
  watchHistory: WatchHistoryEntry[],
  watchlist: WatchlistEntry[],
  options?: GetRecommendationsOptions
): Title[] {
  return getRecommendations(watchHistory, watchlist, options).map((r) => r.title);
}
