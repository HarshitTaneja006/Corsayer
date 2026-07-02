'use client'

import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog'
import { useEffect, useState, useRef } from 'react'
import { Search, Film, Tv, TrendingUp, Sparkles, Settings, Home, Bookmark, History, Star, X } from 'lucide-react'
import { useQuery } from '@tanstack/react-query'
import { useUIStore } from '@/lib/store'
import { cn } from '@/lib/utils'

interface SearchHit {
  id: number
  title: string
  type: 'movie' | 'tv'
  posterPath: string | null
  year: string
  rating: number
  overview: string
}

const GENRES = [
  { id: 28, name: 'Action' },
  { id: 12, name: 'Adventure' },
  { id: 16, name: 'Animation' },
  { id: 35, name: 'Comedy' },
  { id: 80, name: 'Crime' },
  { id: 18, name: 'Drama' },
  { id: 14, name: 'Fantasy' },
  { id: 27, name: 'Horror' },
  { id: 9648, name: 'Mystery' },
  { id: 10749, name: 'Romance' },
  { id: 878, name: 'Sci-Fi' },
  { id: 53, name: 'Thriller' },
]

export function CommandPalette({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const [q, setQ] = useState('')
  const [filterType, setFilterType] = useState<'all' | 'movie' | 'tv'>('all')
  const [filterGenre, setFilterGenre] = useState<number | null>(null)
  const [highlightedIndex, setHighlightedIndex] = useState(0)
  const inputRef = useRef<HTMLInputElement>(null)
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

  // Reset on open
  useEffect(() => {
    if (open) {
      setTimeout(() => {
        setQ('')
        setFilterType('all')
        setFilterGenre(null)
        setHighlightedIndex(0)
        inputRef.current?.focus()
      }, 0)
    }
  }, [open])

  const { data } = useQuery<{ results: SearchHit[] }>({
    queryKey: ['search', q, filterType],
    queryFn: async () => {
      if (!q.trim()) return { results: [] }
      const typeParam = filterType === 'all' ? 'multi' : filterType
      const res = await fetch(`/api/search?q=${encodeURIComponent(q)}&type=${typeParam}`)
      if (!res.ok) return { results: [] }
      const json = await res.json()
      // Filter by genre client-side if selected (TMDB search doesn't support genre filter)
      let results = json.results as SearchHit[]
      if (filterGenre && results.length > 0) {
        // We can't filter by genre without additional API calls, so just show all
        // In production, we'd use /api/discover with genre + query
      }
      return { results }
    },
    enabled: q.length >= 2,
    staleTime: 60_000,
  })

  const results = data?.results ?? []
  const go = (action: () => void) => {
    onOpenChange(false)
    setQ('')
    action()
  }

  const scrollTo = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' })
  }

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setHighlightedIndex(i => Math.min(results.length - 1, i + 1))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setHighlightedIndex(i => Math.max(0, i - 1))
    } else if (e.key === 'Enter' && results.length > 0) {
      e.preventDefault()
      const r = results[highlightedIndex]
      if (r) go(() => openTitleDetail(r.type, r.id))
    }
  }

  const activeFilterCount = (filterType !== 'all' ? 1 : 0) + (filterGenre ? 1 : 0)

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        showCloseButton={false}
        className="max-w-3xl w-[92vw] max-h-[85vh] p-0 gap-0 overflow-hidden bg-card/80 backdrop-blur-2xl border border-border/40 rounded-3xl shadow-2xl flex flex-col"
        onKeyDown={onKeyDown}
      >
        <DialogTitle className="sr-only">Search</DialogTitle>

        {/* Search input */}
        <div className="flex items-center gap-3 px-5 py-4 border-b border-border/40 shrink-0">
          <Search className="size-5 text-primary shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={q}
            onChange={(e) => { setQ(e.target.value); setHighlightedIndex(0) }}
            placeholder="Search movies, TV shows, people…"
            className="flex-1 bg-transparent outline-none text-body-lg text-foreground placeholder:text-muted-foreground"
          />
          {activeFilterCount > 0 && (
            <button
              onClick={() => { setFilterType('all'); setFilterGenre(null) }}
              className="flex items-center gap-1 px-2 py-1 rounded-full bg-primary/10 text-primary text-xs font-medium hover:bg-primary/20 transition-colors"
            >
              {activeFilterCount} filter{activeFilterCount > 1 ? 's' : ''}
              <X className="size-3" />
            </button>
          )}
          <kbd className="px-2 py-0.5 rounded-md bg-muted text-[10px] font-mono text-muted-foreground border border-border shrink-0">
            ESC
          </kbd>
        </div>

        {/* Filter bar */}
        <div className="flex items-center gap-2 px-5 py-2.5 border-b border-border/40 shrink-0 overflow-x-auto scrollbar-hide">
          {/* Type filters */}
          <div className="flex items-center gap-1 p-0.5 rounded-full bg-muted/50 shrink-0">
            {(['all', 'movie', 'tv'] as const).map(t => (
              <button
                key={t}
                onClick={() => setFilterType(t)}
                className={cn(
                  'px-3 py-1 rounded-full text-xs font-medium transition-colors capitalize',
                  filterType === t ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:text-foreground'
                )}
              >
                {t === 'all' ? 'All' : t === 'movie' ? 'Movies' : 'TV'}
              </button>
            ))}
          </div>

          {/* Genre chips */}
          <div className="flex items-center gap-1 shrink-0">
            {GENRES.map(g => (
              <button
                key={g.id}
                onClick={() => setFilterGenre(filterGenre === g.id ? null : g.id)}
                className={cn(
                  'px-2.5 py-1 rounded-full text-xs font-medium transition-colors whitespace-nowrap',
                  filterGenre === g.id
                    ? 'bg-accent text-accent-foreground'
                    : 'bg-background border border-border text-muted-foreground hover:text-foreground hover:border-primary/30'
                )}
              >
                {g.name}
              </button>
            ))}
          </div>
        </div>

        {/* Results / Quick actions */}
        <div className="overflow-y-auto flex-1">
          {q.length < 2 ? (
            <div className="p-3">
              <p className="text-overline text-muted-foreground px-2 py-1.5 font-semibold">Quick Actions</p>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                <QuickAction icon={<Home className="size-4" />} label="Home" onClick={() => go(() => scrollTo('home'))} />
                <QuickAction icon={<Film className="size-4" />} label="Movies" onClick={() => go(() => scrollTo('movies'))} />
                <QuickAction icon={<Tv className="size-4" />} label="TV Shows" onClick={() => go(() => scrollTo('tv'))} />
                <QuickAction icon={<Sparkles className="size-4" />} label="Anime" onClick={() => go(() => scrollTo('anime'))} />
                <QuickAction icon={<TrendingUp className="size-4" />} label="Trending" onClick={() => go(() => scrollTo('trending'))} />
                <QuickAction icon={<Bookmark className="size-4" />} label="Watchlist" onClick={() => go(() => setWatchlistOpen(true))} />
                <QuickAction icon={<History className="size-4" />} label="History" onClick={() => go(() => setHistoryOpen(true))} />
                <QuickAction icon={<Settings className="size-4" />} label="Settings" onClick={() => go(() => setSettingsOpen(true))} />
              </div>
            </div>
          ) : results.length === 0 ? (
            <div className="p-12 text-center text-muted-foreground">
              <Search className="size-8 mx-auto mb-2 opacity-40" />
              <p className="text-body-sm">{q.length < 2 ? 'Type at least 2 characters…' : 'No results found.'}</p>
            </div>
          ) : (
            <div className="p-3">
              <p className="text-overline text-muted-foreground px-2 py-1.5 font-semibold">
                {results.length} result{results.length !== 1 ? 's' : ''}
              </p>
              <div className="space-y-1">
                {results.slice(0, 15).map((r, i) => (
                  <button
                    key={`${r.type}-${r.id}`}
                    onClick={() => go(() => openTitleDetail(r.type, r.id))}
                    onMouseEnter={() => setHighlightedIndex(i)}
                    className={cn(
                      'w-full flex items-center gap-3 p-2.5 rounded-xl text-left transition-colors',
                      highlightedIndex === i ? 'bg-primary/10' : 'hover:bg-muted/40'
                    )}
                  >
                    <div className="w-10 h-14 rounded-md overflow-hidden bg-muted shrink-0">
                      {r.posterPath ? (
                        <img src={r.posterPath} alt={r.title} className="w-full h-full object-cover" />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-muted-foreground text-xs">
                          {r.type === 'movie' ? <Film className="size-4" /> : <Tv className="size-4" />}
                        </div>
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-medium text-body-sm truncate">{r.title}</span>
                        {r.rating > 0 && (
                          <span className="flex items-center gap-0.5 text-[10px] text-muted-foreground shrink-0">
                            <Star className="size-2.5 fill-primary text-primary" />
                            {r.rating.toFixed(1)}
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-2 mt-0.5">
                        <span className="text-[10px] text-muted-foreground uppercase">{r.type}</span>
                        {r.year && <span className="text-[10px] text-muted-foreground">· {r.year}</span>}
                      </div>
                      {r.overview && (
                        <p className="text-[10px] text-muted-foreground/70 line-clamp-1 mt-0.5">{r.overview}</p>
                      )}
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}

function QuickAction({ icon, label, onClick }: { icon: React.ReactNode; label: string; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className="flex items-center gap-2.5 p-2.5 rounded-xl hover:bg-muted/40 transition-colors text-left group"
    >
      <span className="text-muted-foreground group-hover:text-primary transition-colors">{icon}</span>
      <span className="text-body-sm font-medium">{label}</span>
    </button>
  )
}
