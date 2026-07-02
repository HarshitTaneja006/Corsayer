'use client'

import { CommandDialog, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from '@/components/ui/command'
import { useEffect, useState } from 'react'
import { Search, Film, Tv, TrendingUp, Sparkles, Settings, Home, Bookmark, History } from 'lucide-react'
import { useQuery } from '@tanstack/react-query'
import { useUIStore } from '@/lib/store'

interface SearchHit {
  id: number
  title: string
  media_type: 'movie' | 'tv' | 'person'
  poster_path: string | null
  year: string
  overview: string
}

export function CommandPalette({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const [q, setQ] = useState('')
  const openTitleDetail = useUIStore(s => s.openTitleDetail)
  const setSettingsOpen = useUIStore(s => s.setSettingsOpen)
  const setWatchlistOpen = useUIStore(s => s.setWatchlistOpen)
  const setHistoryOpen = useUIStore(s => s.setHistoryOpen)

  // Cmd+K / Ctrl+K
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        onOpenChange(!open)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onOpenChange])

  const { data } = useQuery<{ results: SearchHit[] }>({
    queryKey: ['search', q],
    queryFn: async () => {
      if (!q.trim()) return { results: [] }
      const res = await fetch(`/api/search?q=${encodeURIComponent(q)}`)
      if (!res.ok) return { results: [] }
      return res.json()
    },
    enabled: q.length >= 2,
    staleTime: 60_000,
  })

  const go = (action: () => void) => {
    onOpenChange(false)
    setQ('')
    action()
  }

  const scrollTo = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' })
  }

  return (
    <CommandDialog open={open} onOpenChange={onOpenChange}>
      <CommandInput
        placeholder="Search movies, TV shows, people…"
        value={q}
        onValueChange={setQ}
      />
      <CommandList>
        <CommandEmpty>
          {q.length < 2 ? 'Type at least 2 characters…' : 'No results found.'}
        </CommandEmpty>

        {!q && (
          <CommandGroup heading="Quick Actions">
            <CommandItem onSelect={() => go(() => scrollTo('home'))}>
              <Home className="size-4" /> Go to Home
            </CommandItem>
            <CommandItem onSelect={() => go(() => scrollTo('movies'))}>
              <Film className="size-4" /> Browse Movies
            </CommandItem>
            <CommandItem onSelect={() => go(() => scrollTo('tv'))}>
              <Tv className="size-4" /> Browse TV Shows
            </CommandItem>
            <CommandItem onSelect={() => go(() => scrollTo('trending'))}>
              <TrendingUp className="size-4" /> Trending Now
            </CommandItem>
            <CommandItem onSelect={() => go(() => scrollTo('anime'))}>
              <Sparkles className="size-4" /> Anime Spotlight
            </CommandItem>
            <CommandItem onSelect={() => go(() => setWatchlistOpen(true))}>
              <Bookmark className="size-4" /> Open Watchlist
            </CommandItem>
            <CommandItem onSelect={() => go(() => setHistoryOpen(true))}>
              <History className="size-4" /> Open History
            </CommandItem>
            <CommandItem onSelect={() => go(() => setSettingsOpen(true))}>
              <Settings className="size-4" /> Open Settings
            </CommandItem>
          </CommandGroup>
        )}

        {q && data?.results && data.results.length > 0 && (
          <CommandGroup heading={`Results (${data.results.length})`}>
            {data.results.slice(0, 10).map((r) => (
              <CommandItem
                key={`${r.media_type}-${r.id}`}
                onSelect={() => go(() => openTitleDetail(r.media_type, r.id))}
                className="gap-3"
              >
                {r.media_type === 'movie' ? <Film className="size-4 text-primary" /> : <Tv className="size-4 text-accent" />}
                <div className="flex-1 min-w-0">
                  <div className="font-medium truncate">{r.title}</div>
                  <div className="text-xs text-muted-foreground truncate">{r.year} · {r.media_type}</div>
                </div>
                <Sparkles className="size-3 text-muted-foreground" />
              </CommandItem>
            ))}
          </CommandGroup>
        )}
      </CommandList>
    </CommandDialog>
  )
}
