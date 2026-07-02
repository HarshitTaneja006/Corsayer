'use client'

import { useQuery } from '@tanstack/react-query'
import { useUIStore } from '@/lib/store'
import { Shuffle, Compass, ChevronRight } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

const POPULAR_GENRES = [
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

interface GenreChipsRowProps {
  onBrowse: (open: boolean) => void
  onLucky: () => void
}

export function GenreChipsRow({ onBrowse, onLucky }: GenreChipsRowProps) {
  const setBrowseFilters = useUIStore(s => s.setBrowseFilters)

  const openGenre = (genreId: number, genreName: string) => {
    setBrowseFilters({ type: 'movie', genre: genreId, sort: 'popularity.desc' })
    onBrowse(true)
  }

  return (
    <section className="px-4 sm:px-6 lg:px-8 max-w-screen-2xl mx-auto">
      <div className="rounded-2xl border border-border/60 bg-card/40 backdrop-blur-sm p-4 sm:p-5">
        <div className="flex items-center justify-between gap-3 mb-3">
          <div className="flex items-center gap-2">
            <Compass className="size-5 text-primary" />
            <h3 className="font-semibold text-body-sm">Explore by Genre</h3>
          </div>
          <div className="flex items-center gap-2">
            {/* I'm Feeling Lucky */}
            <Button
              size="sm"
              variant="outline"
              className="rounded-full gap-1.5 border-primary/30 text-primary hover:bg-primary/10"
              onClick={onLucky}
            >
              <Shuffle className="size-3.5" />
              <span className="hidden sm:inline">I&apos;m Feeling Lucky</span>
              <span className="sm:hidden">Lucky</span>
            </Button>
            {/* Full browse */}
            <Button
              size="sm"
              variant="ghost"
              className="rounded-full gap-1 text-muted-foreground hover:text-foreground"
              onClick={() => onBrowse(true)}
            >
              <span className="hidden sm:inline">All Filters</span>
              <ChevronRight className="size-3.5" />
            </Button>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          {POPULAR_GENRES.map(g => (
            <button
              key={g.id}
              onClick={() => openGenre(g.id, g.name)}
              className={cn(
                'px-3 py-1.5 rounded-full text-xs font-medium',
                'bg-background border border-border text-muted-foreground',
                'hover:text-primary hover:border-primary/40 hover:bg-primary/5',
                'transition-colors duration-100'
              )}
            >
              {g.name}
            </button>
          ))}
        </div>
      </div>
    </section>
  )
}
