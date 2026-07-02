'use client'

import Link from 'next/link'
import { Compass, Film, Tv, Search, Settings, Menu, X, Skull, Keyboard, Bookmark, History } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useUIStore } from '@/lib/store'
import { useState, useEffect } from 'react'
import { cn } from '@/lib/utils'

const NAV = [
  { key: 'home', label: 'Home', href: '/#home', icon: Compass },
  { key: 'movies', label: 'Movies', href: '/#movies', icon: Film },
  { key: 'tv', label: 'TV Shows', href: '/#tv', icon: Tv },
  { key: 'anime', label: 'Anime', href: '/#anime', icon: Tv },
]

export function Topbar() {
  const setCmdkOpen = useUIStore(s => s.setCmdkOpen)
  const setSettingsOpen = useUIStore(s => s.setSettingsOpen)
  const setShortcutsOpen = useUIStore(s => s.setShortcutsOpen)
  const setWatchlistOpen = useUIStore(s => s.setWatchlistOpen)
  const setHistoryOpen = useUIStore(s => s.setHistoryOpen)
  const mobileNavOpen = useUIStore(s => s.mobileNavOpen)
  const setMobileNavOpen = useUIStore(s => s.setMobileNavOpen)
  const [scrolled, setScrolled] = useState(false)

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 4)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  return (
    <header
      className={cn(
        'fixed top-0 inset-x-0 h-[60px] z-50',
        'bg-background/85 backdrop-blur-lg border-b border-border/60',
        scrolled && 'shadow-lg shadow-black/20'
      )}
    >
      <div className="h-full px-3 sm:px-4 lg:px-6 flex items-center gap-1.5 sm:gap-2 max-w-screen-2xl mx-auto">
        {/* Mobile menu toggle — only shown on mobile */}
        <Button
          variant="ghost"
          size="icon"
          className="lg:hidden rounded-full shrink-0"
          onClick={() => setMobileNavOpen(!mobileNavOpen)}
          aria-label="Toggle navigation"
        >
          {mobileNavOpen ? <X className="size-5" /> : <Menu className="size-5" />}
        </Button>

        {/* Logo */}
        <Link href="/" className="flex items-center gap-2 group shrink-0">
          <span className="relative flex size-8 items-center justify-center rounded-lg bg-gradient-to-br from-primary to-accent shadow-gold">
            <Skull className="size-5 text-primary-foreground" strokeWidth={2.2} />
          </span>
          <span className="font-display text-h4 font-semibold tracking-tight hidden sm:inline">
            <span className="text-gradient-gold">Corsayer</span>
          </span>
        </Link>

        {/* Primary nav (desktop) */}
        <nav className="hidden lg:flex items-center gap-0.5 shrink-0">
          {NAV.map((item) => (
            <Button
              key={item.key}
              variant="ghost"
              size="sm"
              asChild
              className="rounded-full px-3 text-body-sm font-medium hover:bg-white/5"
            >
              <Link href={item.href}>
                <item.icon className="size-4 mr-1.5" />
                {item.label}
              </Link>
            </Button>
          ))}
        </nav>

        {/* Search bar — takes remaining space, no extra margins */}
        <button
          onClick={() => setCmdkOpen(true)}
          className={cn(
            'flex items-center gap-2 h-9 px-3 rounded-full',
            'bg-muted/50 border border-border/60 hover:border-primary/30 hover:bg-muted',
            'text-muted-foreground hover:text-foreground',
            'flex-1 min-w-0',
          )}
          aria-label="Search titles"
        >
          <Search className="size-4 shrink-0" />
          <span className="text-body-sm flex-1 text-left truncate hidden sm:inline">Search titles, people…</span>
          <span className="text-body-sm flex-1 text-left sm:hidden">Search…</span>
          <kbd className="hidden md:inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-md bg-background text-[10px] font-mono text-muted-foreground border border-border shrink-0">
            ⌘K
          </kbd>
        </button>

        {/* Action icons — all shown on desktop, only essential ones on mobile */}
        <Button
          variant="ghost"
          size="icon"
          className="rounded-full hover:bg-white/5 shrink-0"
          aria-label="Watchlist"
          onClick={() => setWatchlistOpen(true)}
        >
          <Bookmark className="size-5" />
        </Button>

        <Button
          variant="ghost"
          size="icon"
          className="rounded-full hover:bg-white/5 shrink-0"
          aria-label="History"
          onClick={() => setHistoryOpen(true)}
        >
          <History className="size-5" />
        </Button>

        {/* Keyboard + Settings hidden on mobile (accessible via burger menu) */}
        <Button
          variant="ghost"
          size="icon"
          className="rounded-full hover:bg-white/5 shrink-0 hidden lg:flex"
          aria-label="Keyboard shortcuts"
          onClick={() => setShortcutsOpen(true)}
        >
          <Keyboard className="size-5" />
        </Button>

        <Button
          variant="ghost"
          size="icon"
          className="rounded-full hover:bg-white/5 shrink-0 hidden lg:flex"
          aria-label="Settings"
          onClick={() => setSettingsOpen(true)}
        >
          <Settings className="size-5" />
        </Button>
      </div>

      {/* Mobile nav drawer */}
      {mobileNavOpen && (
        <div className="lg:hidden absolute top-[60px] inset-x-0 bg-background/95 backdrop-blur-xl border-b border-border animate-fade-in-up">
          <nav className="p-3 flex flex-col gap-1 max-w-screen-2xl mx-auto">
            {NAV.map((item) => (
              <Button
                key={item.key}
                variant="ghost"
                size="lg"
                asChild
                className="justify-start rounded-xl px-4"
                onClick={() => setMobileNavOpen(false)}
              >
                <Link href={item.href}>
                  <item.icon className="size-5 mr-3" />
                  {item.label}
                </Link>
              </Button>
            ))}
            <div className="h-px bg-border/40 my-1" />
            <Button
              variant="ghost"
              size="lg"
              className="justify-start rounded-xl px-4"
              onClick={() => { setMobileNavOpen(false); setShortcutsOpen(true) }}
            >
              <Keyboard className="size-5 mr-3" />
              Keyboard Shortcuts
            </Button>
            <Button
              variant="ghost"
              size="lg"
              className="justify-start rounded-xl px-4"
              onClick={() => { setMobileNavOpen(false); setSettingsOpen(true) }}
            >
              <Settings className="size-5 mr-3" />
              Settings
            </Button>
          </nav>
        </div>
      )}
    </header>
  )
}
