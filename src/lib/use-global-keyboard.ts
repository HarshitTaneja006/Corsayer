'use client'

import { useEffect, useRef } from 'react'
import { useUIStore } from '@/lib/store'

/**
 * Global keyboard navigation.
 *
 * Single-key shortcuts (work when not typing in an input):
 *   ?      → Show shortcuts dialog
 *   /      → Open command palette (search)
 *   W      → Open Watchlist
 *   H      → Open History
 *   ,      → Open Settings
 *   Esc    → Close topmost overlay (handled by individual components)
 */
export function useGlobalKeyboard() {
  const setCmdkOpen = useUIStore(s => s.setCmdkOpen)
  const setSettingsOpen = useUIStore(s => s.setSettingsOpen)
  const setShortcutsOpen = useUIStore(s => s.setShortcutsOpen)
  const setWatchlistOpen = useUIStore(s => s.setWatchlistOpen)
  const setHistoryOpen = useUIStore(s => s.setHistoryOpen)
  const player = useUIStore(s => s.player)
  const titleDetail = useUIStore(s => s.titleDetail)
  const settingsOpen = useUIStore(s => s.settingsOpen)
  const watchlistOpen = useUIStore(s => s.watchlistOpen)
  const historyOpen = useUIStore(s => s.historyOpen)
  const shortcutsOpen = useUIStore(s => s.shortcutsOpen)

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName
      const isInput = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT'
      if (isInput) return

      if (e.ctrlKey || e.altKey || e.metaKey) return

      const overlayOpen = player || titleDetail || settingsOpen || watchlistOpen || historyOpen || shortcutsOpen
      if (overlayOpen) return

      const key = e.key.toLowerCase()

      switch (key) {
        case '?':
          e.preventDefault()
          setShortcutsOpen(true)
          break
        case '/':
          e.preventDefault()
          setCmdkOpen(true)
          break
        case 'w':
          e.preventDefault()
          setWatchlistOpen(true)
          break
        case 'h':
          e.preventDefault()
          setHistoryOpen(true)
          break
        case ',':
          e.preventDefault()
          setSettingsOpen(true)
          break
      }
    }

    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [setCmdkOpen, setSettingsOpen, setShortcutsOpen, setWatchlistOpen, setHistoryOpen, player, titleDetail, settingsOpen, watchlistOpen, historyOpen, shortcutsOpen])
}
