'use client'

import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog'
import { useEffect, useState, useRef } from 'react'
import { Search, Film, Tv, Star, X, SlidersHorizontal } from 'lucide-react'
import { useQuery } from '@tanstack/react-query'
import { useUIStore } from '@/lib/store'
import { cn } from '@/lib/utils'
import { revealChildren } from '@/lib/motion'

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

const YEARS = Array.from({ length: 30 }, (_, i) => new Date().getFullYear() - i)

export function CommandPalette({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const [q, setQ] = useState('')
  const [filterType, setFilterType] = useState<'all' | 'movie' | 'tv'>('all')
  const [filterGenre, setFilterGenre] = useState<number | null>(null)
  const [filterYear, setFilterYear] = useState<number | null>(null)
  const [showAdvanced, setShowAdvanced] = useState(false)
  const [highlightedIndex, setHighlightedIndex] = useState(0)
  const inputRef = useRef<HTMLInputElement>(null)
  const resultsRef = useRef<HTMLDivElement>(null)
  const openTitleDetail = useUIStore(s => s.openTitleDetail)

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

  // Reset on open + focus input
  useEffect(() => {
    if (open) {
      setTimeout(() => {
        setQ('')
        setFilterType('all')
        setFilterGenre(null)
        setFilterYear(null)
        setShowAdvanced(false)
        setHighlightedIndex(0)
        inputRef.current?.focus()
      }, 0)
    }
  }, [open])

  useEffect(() => {
    if (resultsRef.current && open) revealChildren(resultsRef.current, { y: 12, staggerMs: 50 })
  }, [open, q, filterType, filterGenre, filterYear, showAdvanced, results.length])

  // Search query
  const { data: searchData } = useQuery<{ results: SearchHit[] }>({
    queryKey: ['search', q, filterType],
    queryFn: async () => {
      if (!q.trim()) return { results: [] }
      const typeParam = filterType === 'all' ? 'multi' : filterType
      const res = await fetch(`/api/search?q=${encodeURIComponent(q)}&type=${typeParam}`)
      if (!res.ok) return { results: [] }
      return res.json()
    },
    enabled: q.length >= 2,
    staleTime: 60_000,
  })

  // Discover query for advanced filters (genre/year without text search)
  const { data: discoverData } = useQuery<{ results: SearchHit[] }>({
    queryKey: ['discover-search', filterType === 'all' ? 'movie' : filterType, filterGenre, filterYear],
    queryFn: async () => {
      const params = new URLSearchParams({
        type: filterType === 'all' ? 'movie' : filterType,
        sort: 'popularity.desc',
      })
      if (filterGenre) params.set('genres', String(filterGenre))
      if (filterYear) params.set('year', String(filterYear))
      const res = await fetch(`/api/discover?${params}`)
      if (!res.ok) return { results: [] }
      return res.json()
    },
    enabled: !q.trim() && (filterGenre !== null || filterYear !== null),
    staleTime: 60_000,
  })

  // Combine results: if text search, use search results; if advanced only, use discover
  let results: SearchHit[] = []
  if (q.trim()) {
    results = searchData?.results ?? []
    // Filter by year client-side if set
    if (filterYear) results = results.filter(r => r.year === String(filterYear))
  } else if (filterGenre || filterYear) {
    results = discoverData?.results ?? []
  }

  const go = (action: () => void) => {
    onOpenChange(false)
    setQ('')
    action()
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

  const activeFilterCount = (filterGenre ? 1 : 0) + (filterYear ? 1 : 0) + (filterType !== 'all' ? 1 : 0)

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        showCloseButton={false}
        className="max-w-3xl w-[92vw] max-h-[85vh] p-0 gap-0 overflow-hidden glass-strong border border-border/60 rounded-3xl shadow-2xl flex flex-col"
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
            placeholder="Search movies, TV shows… (type:movie year:2024 for advanced)"
            className="flex-1 bg-transparent outline-none text-body-lg text-foreground placeholder:text-muted-foreground placeholder:text-sm focus-visible:ring-2 focus-visible:ring-ring"
          />
          {/* Advanced toggle */}
          <button
            onClick={() => setShowAdvanced(!showAdvanced)}
            className={cn(
              'size-8 rounded-full flex items-center justify-center transition-colors shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
              showAdvanced || activeFilterCount > 0
                ? 'bg-primary/10 text-primary'
                : 'text-muted-foreground hover:text-foreground hover:bg-muted/50'
            )}
            aria-label="Advanced filters"
          >
            <SlidersHorizontal className="size-4" />
          </button>
          {activeFilterCount > 0 && (
            <button
              onClick={() => { setFilterType('all'); setFilterGenre(null); setFilterYear(null) }}
              className="flex items-center gap-1 px-2 py-1 rounded-full bg-primary/10 text-primary text-xs font-medium hover:bg-primary/20 transition-colors shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              aria-label="Clear filters"
            >
              {activeFilterCount}
              <X className="size-3" />
            </button>
          )}
          <kbd className="px-2 py-0.5 rounded-md bg-muted text-[10px] font-mono text-muted-foreground border border-border shrink-0">
            ESC
          </kbd>
        </div>

        {/* Advanced filters panel (collapsible) */}
        {showAdvanced && (
          <div className="px-5 py-3 border-b border-border/40 shrink-0 space-y-3 animate-fade-in-up">
            {/* Type */}
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold text-muted-foreground w-14 shrink-0">Type</span>
              <div className="flex items-center gap-1 p-0.5 rounded-full bg-muted/50">
                {(['all', 'movie', 'tv'] as const).map(t => (
                  <button
                    key={t}
                    onClick={() => setFilterType(t)}
                    className={cn(
                      'px-3 py-1 rounded-full text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                      filterType === t ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:text-foreground'
                    )}
                  >
                    {t === 'all' ? 'All' : t === 'movie' ? 'Movies' : 'TV'}
                  </button>
                ))}
              </div>
            </div>

            {/* Year */}
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold text-muted-foreground w-14 shrink-0">Year</span>
              <div className="flex items-center gap-1 flex-wrap">
                <button
                  onClick={() => setFilterYear(null)}
                  className={cn(
                    'px-2.5 py-1 rounded-full text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                    !filterYear ? 'bg-accent text-accent-foreground' : 'bg-background border border-border text-muted-foreground hover:text-foreground'
                  )}
                >
                  Any
                </button>
                {YEARS.slice(0, 10).map(y => (
                  <button
                    key={y}
                    onClick={() => setFilterYear(filterYear === y ? null : y)}
                    className={cn(
                      'px-2.5 py-1 rounded-full text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                      filterYear === y ? 'bg-accent text-accent-foreground' : 'bg-background border border-border text-muted-foreground hover:text-foreground'
                    )}
                  >
                    {y}
                  </button>
                ))}
              </div>
            </div>

            {/* Genre */}
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold text-muted-foreground w-14 shrink-0">Genre</span>
              <div className="flex items-center gap-1 flex-wrap">
                <button
                  onClick={() => setFilterGenre(null)}
                  className={cn(
                    'px-2.5 py-1 rounded-full text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                    !filterGenre ? 'bg-accent text-accent-foreground' : 'bg-background border border-border text-muted-foreground hover:text-foreground'
                  )}
                >
                  Any
                </button>
                {GENRES.map(g => (
                  <button
                    key={g.id}
                    onClick={() => setFilterGenre(filterGenre === g.id ? null : g.id)}
                    className={cn(
                      'px-2.5 py-1 rounded-full text-xs font-medium transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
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
          </div>
        )}

        {/* Results */}
        <div className="overflow-y-auto flex-1">
          {results.length === 0 && (q.trim() || filterGenre || filterYear) ? (
            <div className="p-12 text-center text-muted-foreground">
              <Search className="size-8 mx-auto mb-2 opacity-40" />
              <p className="text-body-sm">
                {q.length < 2 ? 'Type at least 2 characters…' : 'No results found.'}
              </p>
            </div>
          ) : results.length === 0 ? (
            <div className="p-8 text-center text-muted-foreground">
              <Search className="size-6 mx-auto mb-2 opacity-40" />
              <p className="text-body-sm">Start typing or use filters to search</p>
            </div>
          ) : (
            <div ref={resultsRef} className="p-3">
              <p className="text-overline text-muted-foreground px-2 py-1.5 font-semibold">
                {results.length} result{results.length !== 1 ? 's' : ''}
              </p>
              <div className="space-y-1">
                {results.slice(0, 20).map((r, i) => (
                  <button
                    key={`${r.type}-${r.id}`}
                    onClick={() => go(() => openTitleDetail(r.type, r.id))}
                    onMouseEnter={() => setHighlightedIndex(i)}
                    className={cn(
                      'w-full flex items-center gap-3 p-2.5 rounded-xl text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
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
                        {r.year && <span className="text-[10px] text-muted-foreground">{r.year}</span>}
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
