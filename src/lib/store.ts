"use client";

import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import type { Title, StreamSourceKey, ViewKey } from "./types";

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

interface PersistState {
  watchlist: Title[];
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
  };
  toggleWatchlist: (t: Title) => void;
  isInWatchlist: (id: string) => boolean;
  removeWatchlist: (id: string) => void;
  recordWatch: (item: WatchItem) => void;
  clearHistory: () => void;
  setSourcePref: (prefs: Partial<PersistState["sourcePrefs"]>) => void;
  setSourceEnabled: (key: StreamSourceKey, enabled: boolean) => void;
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

export const useApp = create<PersistState>()(
  persist(
    (set, get) => ({
      watchlist: [],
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
      },
      toggleWatchlist: (t) =>
        set((s) => {
          const exists = s.watchlist.some((x) => x.id === t.id);
          return {
            watchlist: exists
              ? s.watchlist.filter((x) => x.id !== t.id)
              : [t, ...s.watchlist].slice(0, 100),
          };
        }),
      isInWatchlist: (id) => get().watchlist.some((x) => x.id === id),
      removeWatchlist: (id) =>
        set((s) => ({ watchlist: s.watchlist.filter((x) => x.id !== id) })),
      recordWatch: (item) =>
        set((s) => ({
          continueWatching: [
            item,
            ...s.continueWatching.filter((x) => x.id !== item.id),
          ].slice(0, 20),
        })),
      clearHistory: () => set({ continueWatching: [] }),
      setSourcePref: (prefs) =>
        set((s) => ({ sourcePrefs: { ...s.sourcePrefs, ...prefs } })),
      setSourceEnabled: (key, enabled) =>
        set((s) => ({
          sourcePrefs: {
            ...s.sourcePrefs,
            enabled: { ...s.sourcePrefs.enabled, [key]: enabled },
          },
        })),
    }),
    {
      name: "corsair-app",
      storage: createJSONStorage(() => localStorage),
      version: 1,
      // Avoid SSR/CSR hydration mismatches: keep default (empty) state on the
      // first client render, then rehydrate from localStorage after mount.
      skipHydration: true,
    }
  )
);

/** Call this once on the client to load persisted state after hydration. */
export function rehydrateApp() {
  if (typeof window !== "undefined") {
    useApp.persist.rehydrate();
  }
}
