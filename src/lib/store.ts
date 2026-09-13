"use client";

import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import type { Title, StreamSourceKey, ViewKey } from "./types";
import { notifyAlmostFinished } from "./notifications";

interface WatchItem {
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
  updatedAt: number;
}

interface NavState {
  view: ViewKey;
  detailId: string | null;
  browseType: "movie" | "tv" | "all";
  searchQuery: string;
  setView: (v: ViewKey) => void;
  openDetail: (id: string) => void;
  setBrowseType: (t: "movie" | "tv" | "all") => void;
  setSearchQuery: (q: string) => void;
}

export type BrowseSort = "relevance" | "rating" | "year" | "name";
export type BrowseViewMode = "grid" | "list";
export type WatchlistSort = "added" | "rating" | "year" | "name";

interface PersistState {
  watchlist: Title[];
  /** Internal ordering timestamps for stable "Date Added" sort. */
  watchlistOrder: Record<string, number>;
  /**
   * Per-title tag assignments for the watchlist.
   * Keyed by title id; value is an array of tag ids
   * (e.g. "Watch Later", "Favorites", "With Friends").
   */
  watchlistTags: Record<string, string[]>;
  /**
   * Per-title recently-used streaming servers.
   * Keyed by title id; value is an array of StreamSourceKey strings
   * (max 3 entries, most-recent-first).
   */
  recentlyUsedServers: Record<string, string[]>;
  continueWatching: WatchItem[];
  sourcePrefs: {
    enabled: Record<string, boolean>;
    default: StreamSourceKey;
    preferNative: boolean;
    autoPlay: boolean;
    defaultQuality: "auto" | "4k" | "1080p" | "720p" | "480p";
    autoplayNext: boolean;
    subtitleLang: string;
    skipIntro: boolean;
    notifyStreamReady: boolean;
    notifyNewEpisode: boolean;
    /** When true, recordWatch also fires a POST /api/progress (fire-and-forget). */
    syncToServer: boolean;
  };
  // Recent search history (last 8, most recent first, no duplicates)
  recentSearches: string[];
  // Browse view prefs
  browseSort: BrowseSort;
  browseViewMode: BrowseViewMode;
  browsePageSize: number;
  // Watchlist prefs
  watchlistSort: WatchlistSort;
  // Profile prefs
  displayName: string;
  memberSince: string;
  toggleWatchlist: (t: Title) => void;
  isInWatchlist: (id: string) => boolean;
  removeWatchlist: (id: string) => void;
  clearWatchlist: () => void;
  recordWatch: (item: WatchItem) => void;
  clearHistory: () => void;
  /** Fetch server-side watch history and merge into continueWatching. */
  syncFromServer: () => Promise<void>;
  setSourcePref: (prefs: Partial<PersistState["sourcePrefs"]>) => void;
  setSourceEnabled: (key: StreamSourceKey, enabled: boolean) => void;
  addRecentSearch: (query: string) => void;
  removeRecentSearch: (query: string) => void;
  clearRecentSearches: () => void;
  setBrowseSort: (s: BrowseSort) => void;
  setBrowseViewMode: (m: BrowseViewMode) => void;
  setBrowsePageSize: (n: number) => void;
  setWatchlistSort: (s: WatchlistSort) => void;
  setDisplayName: (name: string) => void;
  /** Replace the entire tag set for a title. */
  setTitleTags: (titleId: string, tags: string[]) => void;
  /** Toggle a single tag on/off for a title. */
  toggleTitleTag: (titleId: string, tag: string) => void;
  /** Remove all tags for a title. */
  clearTitleTags: (titleId: string) => void;
  /** Record that a server was used for a title (most-recent-first, max 3). */
  recordServerUsage: (titleId: string, serverKey: string) => void;
  /** Desktop sidebar collapsed (icon-only) state. Persisted across sessions. */
  sidebarCollapsed: boolean;
  toggleSidebar: () => void;
  setSidebarCollapsed: (collapsed: boolean) => void;
}

export const useNav = create<NavState>((set) => ({
  view: "home",
  detailId: null,
  browseType: "all",
  searchQuery: "",
  setView: (v) => set({ view: v }),
  openDetail: (id) => set({ view: "detail", detailId: id }),
  setBrowseType: (t) => set({ browseType: t }),
  setSearchQuery: (q) => set({ searchQuery: q }),
}));

// Constant for the user's "member since" — set once on first load.
const DEFAULT_MEMBER_SINCE = new Date().toISOString().slice(0, 10);

export const useApp = create<PersistState>()(
  persist(
    (set, get) => ({
      watchlist: [],
      watchlistOrder: {},
      watchlistTags: {},
      recentlyUsedServers: {},
      continueWatching: [],
      sourcePrefs: {
        enabled: {},
        default: "vidlink",
        preferNative: false,
        autoPlay: true,
        defaultQuality: "auto",
        autoplayNext: true,
        subtitleLang: "off",
        skipIntro: false,
        notifyStreamReady: true,
        notifyNewEpisode: true,
        syncToServer: false,
      },
      recentSearches: [],
      browseSort: "relevance",
      browseViewMode: "grid",
      browsePageSize: 12,
      watchlistSort: "added",
      displayName: "Captain",
      memberSince: DEFAULT_MEMBER_SINCE,
      sidebarCollapsed: false,
      toggleSidebar: () => set((s) => ({ sidebarCollapsed: !s.sidebarCollapsed })),
      setSidebarCollapsed: (collapsed) => set({ sidebarCollapsed: collapsed }),
      toggleWatchlist: (t) =>
        set((s) => {
          const exists = s.watchlist.some((x) => x.id === t.id);
          if (exists) {
            // remove
            const nextOrder = { ...s.watchlistOrder };
            delete nextOrder[t.id];
            return {
              watchlist: s.watchlist.filter((x) => x.id !== t.id),
              watchlistOrder: nextOrder,
            };
          }
          // add (most recent first, cap at 100)
          return {
            watchlist: [t, ...s.watchlist].slice(0, 100),
            watchlistOrder: { ...s.watchlistOrder, [t.id]: Date.now() },
          };
        }),
      isInWatchlist: (id) => get().watchlist.some((x) => x.id === id),
      removeWatchlist: (id) =>
        set((s) => {
          const nextOrder = { ...s.watchlistOrder };
          delete nextOrder[id];
          return {
            watchlist: s.watchlist.filter((x) => x.id !== id),
            watchlistOrder: nextOrder,
          };
        }),
      clearWatchlist: () => set({ watchlist: [], watchlistOrder: {} }),
      recordWatch: (item) =>
        set((s) => {
          if (s.sourcePrefs.syncToServer) {
            // Fire-and-forget server sync — never block the UI.
            void fetch("/api/progress", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                tmdbId: Number(item.id.split("-").pop()) || 0,
                title: item.title,
                type: item.type,
                posterPath: item.posterPath,
                backdropPath: item.backdropPath,
                year: item.year,
                progress: item.progress,
                season: item.season,
                episode: item.episode,
                sourceKey: item.source,
              }),
            }).catch(() => {
              /* swallow — sync failures must not break playback */
            });
          }

          // Fire a desktop notification the first time progress crosses 90%
          // for this item, when the user has stream-ready alerts enabled.
          // We compare against the previous entry (if any) so we don't spam
          // the notification on every progress tick above 90%.
          if (s.sourcePrefs.notifyStreamReady && item.progress >= 90) {
            const prev = s.continueWatching.find((x) => x.id === item.id);
            const prevProgress = prev?.progress ?? 0;
            if (prevProgress < 90) {
              notifyAlmostFinished(item.title);
            }
          }

          // NOTE: notifyNewEpisode would fire here when we detect a new
          // episode for a series in the user's watchlist (e.g. by polling a
          // TMDB "changes" feed or a local scrape). The notification logic is
          // intentionally kept out of `recordWatch` because episode discovery
          // is an asynchronous, background concern — wire it up alongside the
          // TMDB live-mode integration planned for a later milestone.

          return {
            continueWatching: [
              item,
              ...s.continueWatching.filter((x) => x.id !== item.id),
            ].slice(0, 20),
          };
        }),
      clearHistory: () => set({ continueWatching: [] }),
      syncFromServer: async () => {
        try {
          const res = await fetch("/api/progress", { method: "GET" });
          if (!res.ok) return;
          const data = (await res.json()) as {
            history?: Array<{
              tmdbId: number;
              title: string;
              type: "movie" | "tv";
              posterPath: string | null;
              backdropPath: string | null;
              year: string | null;
              progress: number;
              season?: number;
              episode?: number;
              sourceKey?: string;
              updatedAt: string;
            }>;
          };
          if (!Array.isArray(data.history)) return;
          const remote: WatchItem[] = data.history.map((h) => ({
            id: `${h.type}-${h.tmdbId}`,
            title: h.title,
            posterPath: h.posterPath,
            backdropPath: h.backdropPath,
            type: h.type,
            year: h.year,
            progress: h.progress,
            season: h.season,
            episode: h.episode,
            source: h.sourceKey as StreamSourceKey | undefined,
            updatedAt: new Date(h.updatedAt).getTime(),
          }));
          set((s) => {
            // Merge: by id, newest entry wins; keep existing items not on server.
            const byId = new Map<string, WatchItem>();
            for (const r of remote) byId.set(r.id, r);
            for (const local of s.continueWatching) {
              const srv = byId.get(local.id);
              if (srv) {
                // Keep whichever was updated more recently.
                if (local.updatedAt > srv.updatedAt) byId.set(local.id, local);
              } else {
                byId.set(local.id, local);
              }
            }
            const merged = Array.from(byId.values()).sort(
              (a, b) => b.updatedAt - a.updatedAt
            );
            return { continueWatching: merged.slice(0, 20) };
          });
        } catch {
          /* network/offline — no-op */
        }
      },
      setSourcePref: (prefs) =>
        set((s) => ({ sourcePrefs: { ...s.sourcePrefs, ...prefs } })),
      setSourceEnabled: (key, enabled) =>
        set((s) => ({
          sourcePrefs: {
            ...s.sourcePrefs,
            enabled: { ...s.sourcePrefs.enabled, [key]: enabled },
          },
        })),
      addRecentSearch: (query) => {
        const q = query.trim();
        if (!q) return;
        set((s) => {
          const filtered = s.recentSearches.filter(
            (x) => x.toLowerCase() !== q.toLowerCase()
          );
          return { recentSearches: [q, ...filtered].slice(0, 8) };
        });
      },
      removeRecentSearch: (query) =>
        set((s) => ({
          recentSearches: s.recentSearches.filter((x) => x !== query),
        })),
      clearRecentSearches: () => set({ recentSearches: [] }),
      setBrowseSort: (s) => set({ browseSort: s }),
      setBrowseViewMode: (m) => set({ browseViewMode: m }),
      setBrowsePageSize: (n) => set({ browsePageSize: n }),
      setWatchlistSort: (s) => set({ watchlistSort: s }),
      setDisplayName: (name) =>
        set({ displayName: name.trim().slice(0, 32) || "Captain" }),
      setTitleTags: (titleId, tags) =>
        set((s) => {
          // Dedupe + filter empties. Drop the key entirely when no tags remain
          // so the persisted map doesn't grow unbounded.
          const next = Array.from(new Set(tags.map((t) => t).filter(Boolean)));
          const nextMap = { ...s.watchlistTags };
          if (next.length === 0) delete nextMap[titleId];
          else nextMap[titleId] = next;
          return { watchlistTags: nextMap };
        }),
      toggleTitleTag: (titleId, tag) =>
        set((s) => {
          const current = s.watchlistTags[titleId] ?? [];
          const next = current.includes(tag)
            ? current.filter((t) => t !== tag)
            : [...current, tag];
          const nextMap = { ...s.watchlistTags };
          if (next.length === 0) delete nextMap[titleId];
          else nextMap[titleId] = next;
          return { watchlistTags: nextMap };
        }),
      clearTitleTags: (titleId) =>
        set((s) => {
          if (!(titleId in s.watchlistTags)) return s;
          const nextMap = { ...s.watchlistTags };
          delete nextMap[titleId];
          return { watchlistTags: nextMap };
        }),
      recordServerUsage: (titleId, serverKey) =>
        set((s) => {
          const current = s.recentlyUsedServers[titleId] ?? [];
          // Move to front, dedupe, cap at 3.
          const next = [serverKey, ...current.filter((k) => k !== serverKey)].slice(0, 3);
          return {
            recentlyUsedServers: { ...s.recentlyUsedServers, [titleId]: next },
          };
        }),
    }),
    {
      name: "corsayer-app",
      storage: createJSONStorage(() => localStorage),
      version: 5,
      // Avoid SSR/CSR hydration mismatches: keep default (empty) state on the
      // first client render, then rehydrate from localStorage after mount.
      skipHydration: true,
      // Migrate older persisted shapes onto the current schema.
      // v1 → v2 added recentSearches, browse prefs, watchlistSort, displayName,
      // memberSince, watchlistOrder. v2 → v3 added sourcePrefs.syncToServer.
      // v3 → v4 added watchlistTags and recentlyUsedServers (per-title maps).
      // We keep the old fields and add safe defaults for the new ones rather
      // than dropping user data.
      migrate: (persisted: any, version: number) => {
        const next: any = { ...(persisted || {}) };
        if (version < 2) {
          if (!Array.isArray(next.recentSearches)) next.recentSearches = [];
          if (typeof next.browseSort !== "string") next.browseSort = "relevance";
          if (typeof next.browseViewMode !== "string") next.browseViewMode = "grid";
          if (typeof next.browsePageSize !== "number") next.browsePageSize = 12;
          if (typeof next.watchlistSort !== "string") next.watchlistSort = "added";
          if (typeof next.displayName !== "string") next.displayName = "Captain";
          if (typeof next.memberSince !== "string") {
            next.memberSince = new Date().toISOString().slice(0, 10);
          }
          if (!next.watchlistOrder || typeof next.watchlistOrder !== "object") {
            // If we have a watchlist already, stamp each item with a synthetic
            // timestamp so the "Date Added" sort still works (oldest first).
            const order: Record<string, number> = {};
            const now = Date.now();
            (next.watchlist || []).forEach((t: any, i: number) => {
              if (t && typeof t.id === "string") {
                order[t.id] = now - i * 1000;
              }
            });
            next.watchlistOrder = order;
          }
        }
        if (version < 3) {
          if (next.sourcePrefs && typeof next.sourcePrefs === "object") {
            if (typeof next.sourcePrefs.syncToServer !== "boolean") {
              next.sourcePrefs.syncToServer = false;
            }
          } else {
            next.sourcePrefs = {
              enabled: {},
              default: "vidlink",
              preferNative: false,
              autoPlay: true,
              defaultQuality: "auto",
              autoplayNext: true,
              subtitleLang: "off",
              skipIntro: false,
              notifyStreamReady: true,
              notifyNewEpisode: true,
              syncToServer: false,
            };
          }
        }
        if (version < 4) {
          if (!next.watchlistTags || typeof next.watchlistTags !== "object") {
            next.watchlistTags = {};
          }
          if (
            !next.recentlyUsedServers ||
            typeof next.recentlyUsedServers !== "object"
          ) {
            next.recentlyUsedServers = {};
          }
        }
        if (version < 5) {
          if (typeof next.sidebarCollapsed !== "boolean") {
            next.sidebarCollapsed = false;
          }
        }
        return next as PersistState;
      },
    }
  )
);

/** Call this once on the client to load persisted state after hydration. */
export function rehydrateApp() {
  if (typeof window !== "undefined") {
    useApp.persist.rehydrate();
  }
}
