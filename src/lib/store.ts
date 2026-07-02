'use client'

import { create } from 'zustand'
import { persist } from 'zustand/middleware'

interface PlayerPrefs {
  volume: number
  muted: boolean
  playbackSpeed: number
  autoNext: boolean
  defaultSource: string
  defaultQuality: string
  skipIntro: boolean
  setVolume: (v: number) => void
  setMuted: (m: boolean) => void
  setPlaybackSpeed: (s: number) => void
  setAutoNext: (a: boolean) => void
  setDefaultSource: (s: string) => void
  setDefaultQuality: (q: string) => void
  setSkipIntro: (s: boolean) => void
}

export const useParamsStore = create<PlayerPrefs>()(
  persist(
    (set) => ({
      volume: 0.8,
      muted: false,
      playbackSpeed: 1.0,
      autoNext: true,
      defaultSource: 'vidlink',
      defaultQuality: 'auto',
      skipIntro: true,
      setVolume: (v) => set({ volume: v }),
      setMuted: (m) => set({ muted: m }),
      setPlaybackSpeed: (s) => set({ playbackSpeed: s }),
      setAutoNext: (a) => set({ autoNext: a }),
      setDefaultSource: (s) => set({ defaultSource: s }),
      setDefaultQuality: (q) => set({ defaultQuality: q }),
      setSkipIntro: (s) => set({ skipIntro: s }),
    }),
    { name: 'corsayer-player' }
  )
)

interface BrowseState {
  /** Current search query (for highlighting in nav) */
  searchQuery: string
  setSearchQuery: (q: string) => void
  /** Active media type filter */
  mediaType: 'movie' | 'tv' | 'all'
  setMediaType: (t: 'movie' | 'tv' | 'all') => void
}

export const useBrowseStore = create<BrowseState>((set) => ({
  searchQuery: '',
  setSearchQuery: (q) => set({ searchQuery: q }),
  mediaType: 'all',
  setMediaType: (t) => set({ mediaType: t }),
}))

/** UI state (not persisted) */
interface UIState {
  /** Command palette open */
  cmdkOpen: boolean
  setCmdkOpen: (o: boolean) => void
  /** Mobile nav open */
  mobileNavOpen: boolean
  setMobileNavOpen: (o: boolean) => void
  /** Current page context for nav highlighting */
  activeSection: string
  setActiveSection: (s: string) => void
  /** Title detail modal */
  titleDetail: { type: 'movie' | 'tv'; id: number } | null
  openTitleDetail: (type: 'movie' | 'tv', id: number) => void
  closeTitleDetail: () => void
  /** Full-screen player overlay */
  player: { type: 'movie' | 'tv'; id: number; season?: number; episode?: number } | null
  openPlayer: (p: { type: 'movie' | 'tv'; id: number; season?: number; episode?: number }) => void
  closePlayer: () => void
  /** Settings sheet */
  settingsOpen: boolean
  setSettingsOpen: (o: boolean) => void
  settingsTab: 'sources' | 'debrid' | 'scrapers' | 'preferences' | 'history' | 'watchlist'
  setSettingsTab: (t: UIState['settingsTab']) => void
  /** Browse modal (genre/year/rating filters) */
  browseOpen: boolean
  setBrowseOpen: (o: boolean) => void
  browseFilters: { type: 'movie' | 'tv'; genre?: number; year?: number; rating?: number; sort: string }
  setBrowseFilters: (f: UIState['browseFilters']) => void
  /** Person detail modal */
  personDetail: { id: number } | null
  openPersonDetail: (id: number) => void
  closePersonDetail: () => void
  /** Keyboard shortcuts dialog */
  shortcutsOpen: boolean
  setShortcutsOpen: (o: boolean) => void
}

export const useUIStore = create<UIState>((set) => ({
  cmdkOpen: false,
  setCmdkOpen: (o) => set({ cmdkOpen: o }),
  mobileNavOpen: false,
  setMobileNavOpen: (o) => set({ mobileNavOpen: o }),
  activeSection: 'home',
  setActiveSection: (s) => set({ activeSection: s }),
  titleDetail: null,
  openTitleDetail: (type, id) => set({ titleDetail: { type, id } }),
  closeTitleDetail: () => set({ titleDetail: null }),
  player: null,
  openPlayer: (p) => set({ player: p }),
  closePlayer: () => set({ player: null }),
  settingsOpen: false,
  setSettingsOpen: (o) => set({ settingsOpen: o }),
  settingsTab: 'sources',
  setSettingsTab: (t) => set({ settingsTab: t }),
  browseOpen: false,
  setBrowseOpen: (o) => set({ browseOpen: o }),
  browseFilters: { type: 'movie', sort: 'popularity.desc' },
  setBrowseFilters: (f) => set({ browseFilters: f }),
  personDetail: null,
  openPersonDetail: (id) => set({ personDetail: { id } }),
  closePersonDetail: () => set({ personDetail: null }),
  shortcutsOpen: false,
  setShortcutsOpen: (o) => set({ shortcutsOpen: o }),
}))
