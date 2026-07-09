'use client'

import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog'
import { useUIStore } from '@/lib/store'
import { useQuery } from '@tanstack/react-query'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Slider } from '@/components/ui/slider'
import { PosterGrid } from '@/components/carousel'
import { X, Film, Tv, RotateCcw } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { cn } from '@/lib/utils'
import { revealChildren } from '@/lib/motion'
import { CompassMark } from '@/components/compass-mark'

interface DiscoverResult {
  id: number
  type: 'movie' | 'tv'
  title: string
  posterPath: string | null
  backdropPath: string | null
  year: string
  rating: number
  overview: string
}

interface DiscoverResponse {
  page: number
  totalPages: number
  totalResults: number
  results: DiscoverResult[]
}

const SORT_OPTIONS = [
  { value: 'popularity.desc', label: 'Most Popular' },
  { value: 'popularity.asc', label: 'Least Popular' },
  { value: 'vote_average.desc', label: 'Highest Rated' },
  { value: 'vote_average.asc', label: 'Lowest Rated' },
  { value: 'primary_release_date.desc', label: 'Newest' },
  { value: 'primary_release_date.asc', label: 'Oldest' },
  { value: 'revenue.desc', label: 'Highest Grossing' },
  { value: 'title.asc', label: 'A → Z' },
]

const TV_SORT_OPTIONS = [
  { value: 'popularity.desc', label: 'Most Popular' },
  { value: 'popularity.asc', label: 'Least Popular' },
  { value: 'vote_average.desc', label: 'Highest Rated' },
  { value: 'vote_average.asc', label: 'Lowest Rated' },
  { value: 'first_air_date.desc', label: 'Newest' },
  { value: 'first_air_date.asc', label: 'Oldest' },
  { value: 'name.asc', label: 'A → Z' },
]

const YEARS = Array.from({ length: 80 }, (_, i) => new Date().getFullYear() - i)

export function BrowseModal() {
  const open = useUIStore(s => s.browseOpen)
  const setOpen = useUIStore(s => s.setBrowseOpen)
  const filters = useUIStore(s => s.browseFilters)
  const setFilters = useUIStore(s => s.setBrowseFilters)

  const [page, setPage] = useState(1)

  // Fetch genres for the current type
  const { data: genresData } = useQuery({
    queryKey: ['genres', filters.type],
    queryFn: async () => {
      const res = await fetch(`/api/genres?type=${filters.type}`)
      if (!res.ok) return { genres: [] }
      return res.json()
    },
    staleTime: 10 * 60_000,
  })

  // Fetch discover results
  const { data, isLoading, isFetching } = useQuery<DiscoverResponse>({
    queryKey: ['discover', filters, page],
    queryFn: async () => {
      const params = new URLSearchParams({
        type: filters.type,
        page: String(page),
        sort: filters.sort,
      })
      if (filters.genre) params.set('genres', String(filters.genre))
      if (filters.year) params.set('year', String(filters.year))
      if (filters.rating) params.set('rating', String(filters.rating))
      const res = await fetch(`/api/discover?${params}`)
      if (!res.ok) throw new Error('Failed')
      return res.json()
    },
    staleTime: 60_000,
  })

  const handleTypeChange = (type: 'movie' | 'tv') => {
    setFilters({ ...filters, type, genre: undefined, sort: type === 'tv' ? 'popularity.desc' : 'popularity.desc' })
    setPage(1)
  }

  const handleGenreToggle = (genreId: number) => {
    setFilters({ ...filters, genre: filters.genre === genreId ? undefined : genreId })
    setPage(1)
  }

  const handleYearChange = (year: number | undefined) => {
    setFilters({ ...filters, year })
    setPage(1)
  }

  const handleRatingChange = (rating: number) => {
    setFilters({ ...filters, rating: rating === 0 ? undefined : rating })
    setPage(1)
  }

  const handleSortChange = (sort: string) => {
    setFilters({ ...filters, sort })
    setPage(1)
  }

  const handleReset = () => {
    setFilters({ type: filters.type, sort: 'popularity.desc' })
    setPage(1)
  }

  const sortOptions = filters.type === 'tv' ? TV_SORT_OPTIONS : SORT_OPTIONS

  const activeFilterCount = [
    filters.genre,
    filters.year,
    filters.rating,
  ].filter(Boolean).length
  const contentRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (open && contentRef.current) revealChildren(contentRef.current, { y: 12, staggerMs: 50 })
  }, [open, filters.type, filters.genre, filters.year, filters.rating, page])

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent showCloseButton={false} className="max-w-7xl w-[95vw] h-[90vh] p-0 gap-0 overflow-hidden glass-strong border border-border/60 rounded-3xl flex flex-col">
        <DialogTitle className="sr-only">Browse catalog</DialogTitle>

        {/* Header */}
        <div className="px-6 py-4 border-b border-border/60 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <CompassMark size={20} variant="bare" className="text-primary" />
            <h2 className="text-h4 font-semibold">Browse Catalog</h2>
            {data && (
              <Badge variant="secondary" className="rounded-full">
                {data.totalResults.toLocaleString()} titles
              </Badge>
            )}
          </div>
          <Button variant="ghost" size="icon" className="rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring" onClick={() => setOpen(false)}>
            <X className="size-5" />
          </Button>
        </div>

        {/* Filters bar */}
        <div className="px-6 py-3 border-b border-border/60 bg-muted/30 shrink-0">
          <div className="flex flex-wrap items-center gap-3">
            {/* Type toggle */}
            <div className="flex items-center gap-1 p-1 rounded-full bg-muted">
              <Button
                size="sm"
                variant={filters.type === 'movie' ? 'default' : 'ghost'}
                className={cn('rounded-full h-8 px-4 gap-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring', filters.type === 'movie' && 'bg-primary text-primary-foreground')}
                onClick={() => handleTypeChange('movie')}
              >
                <Film className="size-3.5" /> Movies
              </Button>
              <Button
                size="sm"
                variant={filters.type === 'tv' ? 'default' : 'ghost'}
                className={cn('rounded-full h-8 px-4 gap-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring', filters.type === 'tv' && 'bg-primary text-primary-foreground')}
                onClick={() => handleTypeChange('tv')}
              >
                <Tv className="size-3.5" /> TV
              </Button>
            </div>

            {/* Year select */}
            <Select
              value={filters.year ? String(filters.year) : 'all'}
              onValueChange={(v) => handleYearChange(v === 'all' ? undefined : parseInt(v, 10))}
            >
              <SelectTrigger className="w-[120px] h-9 rounded-full focus-visible:ring-2 focus-visible:ring-ring">
                <SelectValue placeholder="Year" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Any year</SelectItem>
                {YEARS.map(y => <SelectItem key={y} value={String(y)}>{y}</SelectItem>)}
              </SelectContent>
            </Select>

            {/* Rating slider */}
            <div className="flex items-center gap-2 px-3 h-9 rounded-full bg-background border border-border">
              <span className="text-xs text-muted-foreground font-medium">★ ≥</span>
              <Slider
                value={[filters.rating ?? 0]}
                onValueChange={([v]) => handleRatingChange(v)}
                min={0}
                max={9}
                step={1}
                className="w-24"
              />
              <span className="text-xs font-mono w-4">{filters.rating ?? 0}</span>
            </div>

            {/* Sort */}
            <Select value={filters.sort} onValueChange={handleSortChange}>
              <SelectTrigger className="w-[160px] h-9 rounded-full focus-visible:ring-2 focus-visible:ring-ring">
                <SelectValue placeholder="Sort by" />
              </SelectTrigger>
              <SelectContent>
                {sortOptions.map(o => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}
              </SelectContent>
            </Select>

            {/* Reset */}
            {activeFilterCount > 0 && (
              <Button size="sm" variant="ghost" className="rounded-full h-9 gap-1.5 text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring" onClick={handleReset}>
                <RotateCcw className="size-3.5" />
                Reset ({activeFilterCount})
              </Button>
            )}
          </div>

          {/* Genre chips */}
          {genresData?.genres?.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5 mt-3">
              {genresData.genres.map((g: { id: number; name: string }) => (
                <button
                  key={g.id}
                  onClick={() => handleGenreToggle(g.id)}
                  className={cn(
                    'px-3 py-1 rounded-full text-xs font-medium transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                    filters.genre === g.id
                      ? 'bg-primary text-primary-foreground shadow-gold'
                      : 'bg-background border border-border text-muted-foreground hover:text-foreground hover:border-primary/40'
                  )}
                >
                  {g.name}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Results grid */}
        <div className="flex-1 overflow-y-auto">
          <div ref={contentRef} className="p-6">
            {isLoading ? (
              <PosterGrid items={[]} loading emptyMessage="" />
            ) : !data || data.results.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-20 text-center">
                <CompassMark size={56} variant="hero" animated className="mb-4 text-muted-foreground/40" />
                <p className="text-muted-foreground">No titles match these filters.</p>
                <Button variant="outline" className="rounded-full mt-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring" onClick={handleReset}>
                  Clear filters
                </Button>
              </div>
            ) : (
              <>
                <PosterGrid items={data.results} />
                {/* Pagination */}
                <div className="flex items-center justify-center gap-2 mt-8">
                  <Button
                    variant="outline"
                    size="sm"
                    className="rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    disabled={page === 1 || isFetching}
                    onClick={() => setPage(p => Math.max(1, p - 1))}
                  >
                    Previous
                  </Button>
                  <span className="text-body-sm text-muted-foreground px-3">
                    Page {page} of {Math.min(data.totalPages, 500)}
                  </span>
                  <Button
                    variant="outline"
                    size="sm"
                    className="rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    disabled={page >= data.totalPages || page >= 500 || isFetching}
                    onClick={() => setPage(p => p + 1)}
                  >
                    Next
                  </Button>
                </div>
              </>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
