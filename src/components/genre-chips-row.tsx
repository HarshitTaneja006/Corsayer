'use client'

import { useUIStore } from '@/lib/store'
import { Shuffle, ChevronRight } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { prefersReducedMotion } from '@/lib/motion'
import { CompassMark } from '@/components/compass-mark'

const POPULAR_GENRES = [
  { id: 28, name: 'Action', section: 'trending' },
  { id: 12, name: 'Adventure', section: 'trending' },
  { id: 16, name: 'Animation', section: 'anime' },
  { id: 35, name: 'Comedy', section: 'trending' },
  { id: 80, name: 'Crime', section: 'trending' },
  { id: 18, name: 'Drama', section: 'trending' },
  { id: 14, name: 'Fantasy', section: 'trending' },
  { id: 27, name: 'Horror', section: 'trending' },
  { id: 9648, name: 'Mystery', section: 'trending' },
  { id: 10749, name: 'Romance', section: 'trending' },
  { id: 878, name: 'Sci-Fi', section: 'trending' },
  { id: 53, name: 'Thriller', section: 'trending' },
]

interface GenreChipsRowProps {
  onLucky: () => void
}

export function GenreChipsRow({ onLucky }: GenreChipsRowProps) {
  const scrollTo = (id: string) => {
    document.getElementById(id)?.scrollIntoView({
      behavior: prefersReducedMotion() ? 'auto' : 'smooth',
      block: 'start',
    })
  }

  return (
    <section className="px-4 sm:px-6 lg:px-8 max-w-screen-2xl mx-auto">
      <div className="rounded-2xl border border-border/60 bg-card/40 backdrop-blur-sm p-4 sm:p-5">
        <div className="flex items-center justify-between gap-3 mb-3">
          <div className="flex items-center gap-2">
            <CompassMark size={18} variant="bare" className="text-primary" />
            <h3 className="font-display text-h3 font-semibold tracking-tight">Explore</h3>
          </div>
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
        </div>
        <div className="flex flex-wrap gap-2">
          {POPULAR_GENRES.map(g => (
            <button
              key={g.id}
              onClick={() => scrollTo(g.section)}
              className={cn(
                'px-3.5 py-1.5 rounded-full text-body-sm font-medium',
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
