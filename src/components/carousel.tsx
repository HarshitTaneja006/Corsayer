'use client'

import { useCallback, useRef } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { PosterCard, PosterCardSkeleton } from '@/components/poster-card'
import { useReveal } from '@/hooks/use-reveal'

export interface CarouselItem {
  id: number
  type: 'movie' | 'tv'
  title: string
  posterPath: string | null
  year?: string
  rating?: number
  progress?: number
  quality?: string
  episodeLabel?: string
  season?: number
  episode?: number
}

interface CarouselRowProps {
  title: string
  items: CarouselItem[]
  loading?: boolean
  icon?: React.ReactNode
  /** 'Continue Watching' etc - shows progress bar + episode label */
  variant?: 'default' | 'progress'
  /** anchor id for in-page navigation */
  sectionId?: string
}

export function CarouselRow({ title, items, loading, icon, variant = 'default', sectionId }: CarouselRowProps) {
  const scrollRef = useRef<HTMLDivElement>(null)
  const trackRef = useReveal<HTMLDivElement>({ y: 16, staggerMs: 40 })
  const setTrackRef = useCallback(
    (node: HTMLDivElement | null) => {
      scrollRef.current = node
      trackRef.current = node
    },
    [trackRef],
  )

  const scrollBy = (dir: -1 | 1) => {
    if (!scrollRef.current) return
    const w = scrollRef.current.clientWidth * 0.8
    scrollRef.current.scrollBy({
      left: dir * w,
      behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
    })
  }

  return (
    <section id={sectionId} className="group/row relative scroll-mt-[88px]">
      <div className="flex items-center justify-between mb-3 px-4 sm:px-6 lg:px-8 max-w-screen-2xl mx-auto">
        <div className="flex items-baseline gap-2.5">
          {icon}
          <h2 className="font-display text-h3 font-semibold tracking-tight">{title}</h2>
          <span className="text-caption text-muted-foreground font-mono">{items.length}</span>
        </div>
        <div className="flex items-center gap-1 opacity-0 group-hover/row:opacity-100 focus-within:opacity-100 transition-opacity duration-200">
          <Button
            variant="ghost"
            size="icon"
            className="size-8 rounded-full hover:bg-white/5"
            onClick={() => scrollBy(-1)}
            aria-label="Scroll left"
          >
            <ChevronLeft className="size-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="size-8 rounded-full hover:bg-white/5"
            onClick={() => scrollBy(1)}
            aria-label="Scroll right"
          >
            <ChevronRight className="size-4" />
          </Button>
        </div>
      </div>

      <div
        ref={loading ? undefined : setTrackRef}
        className="fade-x flex gap-3 sm:gap-4 overflow-x-auto scrollbar-hide px-4 sm:px-6 lg:px-8 max-w-screen-2xl mx-auto pb-2"
        style={{ scrollSnapType: 'x proximity' }}
      >
        {loading
          ? Array.from({ length: 8 }).map((_, i) => <PosterCardSkeleton key={i} />)
          : items.map((it) => (
              <div key={`${it.type}-${it.id}${it.season ? `-s${it.season}e${it.episode}` : ''}`} className="shrink-0 w-36 sm:w-40 md:w-44 snap-start">
                <PosterCard
                  id={it.id}
                  type={it.type}
                  title={it.title}
                  posterPath={it.posterPath}
                  year={it.year}
                  rating={it.rating}
                  progress={variant === 'progress' ? it.progress : undefined}
                  episodeLabel={variant === 'progress' ? it.episodeLabel : undefined}
                  quality={it.quality}
                  isNew={isNewRelease(it.year)}
                />
              </div>
            ))}
      </div>
    </section>
  )
}

export function PosterGrid({
  items,
  loading,
  emptyMessage = 'No results found.',
  className,
}: {
  items: CarouselItem[]
  loading?: boolean
  emptyMessage?: string
  className?: string
}) {
  if (!loading && items.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-center">
        <p className="text-muted-foreground">{emptyMessage}</p>
      </div>
    )
  }
  return (
    <div className={cn(
      'grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 xl:grid-cols-7 gap-3 sm:gap-4',
      className
    )}>
      {loading
        ? Array.from({ length: 20 }).map((_, i) => <PosterCardSkeleton key={i} size="sm" />)
        : items.map((it) => (
            <PosterCard
              key={`${it.type}-${it.id}`}
              id={it.id}
              type={it.type}
              title={it.title}
              posterPath={it.posterPath}
              year={it.year}
              rating={it.rating}
              quality={it.quality}
              size="sm"
              isNew={isNewRelease(it.year)}
            />
          ))}
    </div>
  )
}

/** Returns true if the year string indicates a release within the last 30 days */
function isNewRelease(year?: string): boolean {
  if (!year) return false
  // Year is a 4-digit string; we can't check exact date from this alone,
  // so we check if the year matches the current year
  const currentYear = new Date().getFullYear()
  return parseInt(year, 10) === currentYear
}
