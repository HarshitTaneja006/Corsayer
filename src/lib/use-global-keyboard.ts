'use client'

import { useEffect, useRef } from 'react'
import { useUIStore } from '@/lib/store'

/**
 * Global keyboard navigation.
 *
 * Single-key shortcuts (work when not typing in an input):
 *   ?      → Show shortcuts dialog
 *   /      → Open command palette (search)
 *   B      → Open Browse modal
 *   ,      → Open Settings
 *   Esc    → Close topmost overlay (handled by individual components)
 *
 * Two-key sequences (G prefix):
 *   G H    → Scroll to Home
 *   G M    → Scroll to Movies
 *   G T    → Scroll to TV Shows
 *   G A    → Scroll to Anime
 */
export function useGlobalKeyboard() {
  const setCmdkOpen = useUIStore(s => s.setCmdkOpen)
  const setBrowseOpen = useUIStore(s => s.setBrowseOpen)
  const setSettingsOpen = useUIStore(s => s.setSettingsOpen)
  const setShortcutsOpen = useUIStore(s => s.setShortcutsOpen)
  const player = useUIStore(s => s.player)
  const titleDetail = useUIStore(s => s.titleDetail)
  const settingsOpen = useUIStore(s => s.settingsOpen)
  const browseOpen = useUIStore(s => s.browseOpen)
  const shortcutsOpen = useUIStore(s => s.shortcutsOpen)

  const gPressed = useRef(false)
  const gTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      // Don't intercept if typing in an input/textarea/select
      const tag = (e.target as HTMLElement)?.tagName
      const isInput = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT'
      if (isInput) return

      // Don't intercept if a modifier is held (except for ⌘K which is handled elsewhere)
      if (e.ctrlKey || e.altKey || e.metaKey) return

      // Skip if player or any modal is open — those have their own shortcuts
      const overlayOpen = player || titleDetail || settingsOpen || browseOpen || shortcutsOpen
      if (overlayOpen) return

      const key = e.key.toLowerCase()

      // Two-key G prefix sequence
      if (key === 'g' && !gPressed.current) {
        gPressed.current = true
        if (gTimer.current) clearTimeout(gTimer.current)
        gTimer.current = setTimeout(() => { gPressed.current = false }, 1000)
        e.preventDefault()
        return
      }

      if (gPressed.current) {
        gPressed.current = false
        if (gTimer.current) clearTimeout(gTimer.current)
        const scrollTo = (id: string) => {
          document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
        }
        switch (key) {
          case 'h': e.preventDefault(); scrollTo('home'); break
          case 'm': e.preventDefault(); scrollTo('movies'); break
          case 't': e.preventDefault(); scrollTo('tv'); break
          case 'a': e.preventDefault(); scrollTo('anime'); break
        }
        return
      }

      // Single-key shortcuts
      switch (key) {
        case '?':
          e.preventDefault()
          setShortcutsOpen(true)
          break
        case '/':
          e.preventDefault()
          setCmdkOpen(true)
          break
        case 'b':
          e.preventDefault()
          setBrowseOpen(true)
          break
        case ',':
          e.preventDefault()
          setSettingsOpen(true)
          break
      }
    }

    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [setCmdkOpen, setBrowseOpen, setSettingsOpen, setShortcutsOpen, player, titleDetail, settingsOpen, browseOpen, shortcutsOpen])
}
