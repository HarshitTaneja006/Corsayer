"use client";

/**
 * Demo data seeding for the Stats view.
 *
 * On first visit to the Stats view (when there is no real watch history AND
 * the `corsayer-stats-seeded` localStorage flag is not set), we populate the
 * Zustand store with a realistic demo watch history so the charts/insights
 * look rich instead of empty.
 *
 * The seeding is idempotent — once the flag is written, subsequent calls are
 * no-ops. The user's real watch history (if any) is never clobbered.
 *
 * IMPORTANT: This module is CLIENT-ONLY. It must never be imported by a
 * Server Component.
 */

import { getTitle } from "@/lib/catalog";
import { useApp } from "@/lib/store";
import type { StreamSourceKey } from "@/lib/types";

/** Shape of a single watch-history entry (mirrors `WatchItem` in store.ts). */
export interface WatchHistoryEntry {
  id: string;
  title: string;
  posterPath: string | null;
  backdropPath: string | null;
  type: "movie" | "tv";
  year: string | null;
  progress: number; // 0-100
  season?: number;
  episode?: number;
  source?: StreamSourceKey;
  updatedAt: number; // epoch ms
}

const SEED_FLAG = "corsayer-stats-seeded";
const COUNTS_KEY = "corsayer-stats-watch-counts";

/**
 * Curated demo seed plan.
 *
 * - 17 titles (mix of movies + TV) spanning Sci-Fi, Drama, Action, Crime,
 *   Thriller, Animation, Mystery, Adventure.
 * - `hoursAgo` spreads the entries across the last 7 days so the "Watching
 *   Activity" bar chart and the "Weekly Pattern" heatmap both look populated.
 * - `progress` is varied: a few "just started" (5-20%), several "halfway"
 *   (40-70%), and a few "finished" (90-100%) so the Insights cards have
 *   interesting data to compute from.
 * - TV entries include `season`/`episode` so the detail-view deep links work.
 */
interface SeedPlanItem {
  titleId: string;
  hoursAgo: number;
  progress: number;
  season?: number;
  episode?: number;
  source?: StreamSourceKey;
}

const SEED_PLAN: SeedPlanItem[] = [
  // ── Today (a few hours ago) ────────────────────────────────────────────
  { titleId: "movie-693134", hoursAgo: 2, progress: 78, source: "vidlink" }, // Dune: Part Two
  { titleId: "tv-1396", hoursAgo: 4, progress: 45, season: 5, episode: 7, source: "vidlink" }, // Breaking Bad
  // ── Yesterday ──────────────────────────────────────────────────────────
  { titleId: "movie-157336", hoursAgo: 26, progress: 95, source: "vidlink" }, // Interstellar
  { titleId: "tv-94605", hoursAgo: 28, progress: 62, season: 1, episode: 4, source: "vidlink" }, // Arcane
  { titleId: "movie-872585", hoursAgo: 30, progress: 12, source: "vidlink" }, // Oppenheimer
  // ── 2 days ago ─────────────────────────────────────────────────────────
  { titleId: "tv-66732", hoursAgo: 50, progress: 88, season: 1, episode: 8, source: "vidlink" }, // Stranger Things
  { titleId: "movie-414906", hoursAgo: 52, progress: 30, source: "vidlink" }, // The Batman
  // ── 3 days ago ─────────────────────────────────────────────────────────
  { titleId: "tv-76479", hoursAgo: 74, progress: 75, season: 2, episode: 3, source: "vidlink" }, // The Boys
  { titleId: "movie-27205", hoursAgo: 76, progress: 100, source: "vidlink" }, // Inception
  { titleId: "movie-496243", hoursAgo: 78, progress: 55, source: "vidlink" }, // Parasite
  // ── 4 days ago ─────────────────────────────────────────────────────────
  { titleId: "tv-82856", hoursAgo: 100, progress: 40, season: 1, episode: 5, source: "vidlink" }, // The Mandalorian
  { titleId: "movie-155", hoursAgo: 102, progress: 90, source: "vidlink" }, // The Dark Knight
  // ── 5 days ago ─────────────────────────────────────────────────────────
  { titleId: "tv-95180", hoursAgo: 122, progress: 22, season: 1, episode: 2, source: "vidlink" }, // Severance
  { titleId: "movie-603", hoursAgo: 124, progress: 65, source: "vidlink" }, // The Matrix
  // ── 6 days ago ─────────────────────────────────────────────────────────
  { titleId: "tv-60574", hoursAgo: 146, progress: 80, season: 1, episode: 6, source: "vidlink" }, // Peaky Blinders
  { titleId: "movie-603692", hoursAgo: 148, progress: 18, source: "vidlink" }, // John Wick: Chapter 4
  // ── 7 days ago ─────────────────────────────────────────────────────────
  { titleId: "tv-93405", hoursAgo: 168, progress: 50, season: 1, episode: 3, source: "vidlink" }, // Squid Game
];

/**
 * Synthetic per-title watch counts for the demo seed.
 *
 * In a real backend this would come from a watch-events table. The Zustand
 * store only keeps the most-recent entry per title id, so we persist this
 * auxiliary map to power the "Top Titles" leaderboard ("Watched N times")
 * and the "Binge watcher detected" insight.
 *
 * Only seeded once, alongside the watch history.
 */
const SEED_COUNTS: Record<string, number> = {
  "movie-693134": 3, // Dune: Part Two — rewatched with friends
  "tv-1396": 4, // Breaking Bad — binged season 5
  "movie-157336": 2, // Interstellar
  "tv-66732": 3, // Stranger Things
  "movie-27205": 2, // Inception
};

/**
 * Reads the persisted Zustand state directly from localStorage.
 *
 * We can't rely on the in-memory store because the StatsView's mount effect
 * may run before `rehydrateApp()` (called by AppShell) has loaded the
 * persisted state into memory. Reading localStorage directly is the source
 * of truth for "does this user already have real watch history?".
 */
function readPersistedHistory(): unknown[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem("corsayer-app");
    if (!raw) return [];
    const parsed = JSON.parse(raw) as { state?: { continueWatching?: unknown[] } };
    const history = parsed?.state?.continueWatching;
    return Array.isArray(history) ? history : [];
  } catch {
    return [];
  }
}

/**
 * Seed the store with a demo watch history IF AND ONLY IF:
 *   1. We haven't seeded before (flag not set), AND
 *   2. The user has no real watch history in persisted storage.
 *
 * Returns `true` if seeding was performed, `false` otherwise. Safe to call
 * multiple times — the flag makes it idempotent.
 */
export function seedDemoStatsIfEmpty(): boolean {
  if (typeof window === "undefined") return false;

  // 1) Idempotency — once we've seeded, never seed again.
  if (window.localStorage.getItem(SEED_FLAG) === "1") return false;

  // 2) Don't clobber real user data. If the user already has any watch
  //    history persisted, mark the flag (so we never check again) and bail.
  const existing = readPersistedHistory();
  if (existing.length > 0) {
    window.localStorage.setItem(SEED_FLAG, "1");
    return false;
  }

  // 3) Build the demo entries from the seed plan + catalog.
  const now = Date.now();
  const HOUR = 60 * 60 * 1000;
  const entries: WatchHistoryEntry[] = [];
  for (const plan of SEED_PLAN) {
    const title = getTitle(plan.titleId);
    if (!title) continue;
    entries.push({
      id: title.id,
      title: title.title,
      posterPath: title.posterPath,
      backdropPath: title.backdropPath,
      type: title.type,
      year: title.year,
      progress: plan.progress,
      season: plan.season,
      episode: plan.episode,
      source: plan.source,
      updatedAt: now - plan.hoursAgo * HOUR,
    });
  }

  if (entries.length === 0) {
    // No catalog match — abort but still mark the flag so we don't loop.
    window.localStorage.setItem(SEED_FLAG, "1");
    return false;
  }

  // Sort newest first (matches how recordWatch prepends).
  entries.sort((a, b) => b.updatedAt - a.updatedAt);

  // Bulk-set continueWatching directly. We bypass `recordWatch` to avoid
  // firing 17 separate state updates + 17 server-sync fetches. Safe because
  // we already verified history is empty.
  useApp.setState({
    continueWatching: entries.slice(0, 20),
  });

  // Persist the synthetic watch-counts map (used by the Top Titles
  // leaderboard + Binge insight).
  try {
    window.localStorage.setItem(COUNTS_KEY, JSON.stringify(SEED_COUNTS));
  } catch {
    /* storage quota / disabled — non-fatal */
  }

  // 4) Set the flag — never seed again.
  window.localStorage.setItem(SEED_FLAG, "1");
  return true;
}

/**
 * Reads the synthetic per-title watch counts (populated by
 * `seedDemoStatsIfEmpty`). Returns an empty object if not set, so callers
 * can default to 1 watch per title. Never throws.
 */
export function getDemoWatchCounts(): Record<string, number> {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.localStorage.getItem(COUNTS_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, number>;
    if (!parsed || typeof parsed !== "object") return {};
    return parsed;
  } catch {
    return {};
  }
}

/**
 * Clears the demo-seed flag (and the watch-counts map). Intended for testing
 * or a future "Reset demo data" button. Does NOT clear the actual watch
 * history — that's the user's data, owned by the store's `clearHistory`.
 */
export function clearDemoStatsSeed(): void {
  if (typeof window === "undefined") return;
  window.localStorage.removeItem(SEED_FLAG);
  window.localStorage.removeItem(COUNTS_KEY);
}
