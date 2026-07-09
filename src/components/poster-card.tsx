'use client'

import Image from 'next/image'
import { Play, Plus, Star, Check } from 'lucide-react'
import { useState, useCallback } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { cn } from '@/lib/utils'
import { toast } from 'sonner'
import { useUIStore } from '@/lib/store'
import { TitleHover } from '@/components/title-hover'
import { useTilt } from '@/hooks/use-tilt'

interface PosterCardProps {
  id: number
  type: 'movie' | 'tv'
  title: string
  posterPath: string | null
  year?: string
  rating?: number
  /** Show "Continue Watching" progress bar */
  progress?: number // 0-100
  /** Episode label for continue-watching (e.g. "S1·E3") */
  episodeLabel?: string
  /** Quality badge text */
  quality?: string
  /** Show "NEW" badge (titles released in last 30 days) */
  isNew?: boolean
  size?: 'sm' | 'md' | 'lg'
}

export function PosterCard({
  id,
  type,
  title,
  posterPath,
  year,
  rating,
  progress,
  episodeLabel,
  quality = 'HD',
  isNew,
  size = 'md',
}: PosterCardProps) {
  const [imgLoaded, setImgLoaded] = useState(false)
  const tiltRef = useTilt<HTMLDivElement>(6)
  const qc = useQueryClient()
  const openTitleDetail = useUIStore(s => s.openTitleDetail)
  const openPlayer = useUIStore(s => s.openPlayer)
  const watchlistIds = useUIStore(s => s.watchlistIds)
  const setWatchlistIds = useUIStore(s => s.setWatchlistIds)

  // Read from shared store (synced once by useWatchlistSync in AppShell)
  const watchlistKey = `${type}:${id}`
  const inList = watchlistIds.has(watchlistKey)

  const sizes = {
    sm: 'w-32 sm:w-36',
    md: 'w-40 sm:w-44 md:w-48',
    lg: 'w-48 sm:w-52 md:w-56',
  }

  const toggleList = useCallback(async (e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    try {
      const res = await fetch(
        inList
          ? `/api/watchlist?mediaType=${type}&tmdbId=${id}`
          : '/api/watchlist',
        {
          method: inList ? 'DELETE' : 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: inList ? undefined : JSON.stringify({ mediaType: type, tmdbId: id }),
        }
      )
      if (res.ok) {
        toast.success(inList ? 'Removed from watchlist' : 'Added to watchlist')
        // Update store immediately for instant UI feedback
        const next = new Set(watchlistIds)
        if (inList) next.delete(watchlistKey)
        else next.add(watchlistKey)
        setWatchlistIds(next)
        // Also invalidate queries for other components
        qc.invalidateQueries({ queryKey: ['watchlist'] })
        qc.invalidateQueries({ queryKey: ['home'] })
      }
    } catch {
      toast.error('Failed to update watchlist')
    }
  }, [inList, type, id, watchlistIds, watchlistKey, setWatchlistIds, qc])

  const handleCardClick = useCallback(() => {
    // If there's a progress bar (continue-watching), jump straight to player
    if (progress !== undefined && progress > 0) {
      openPlayer({ type, id })
    } else {
      openTitleDetail(type, id)
    }
  }, [progress, type, id, openPlayer, openTitleDetail])

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      handleCardClick()
    }
  }

  return (
    <div
      ref={tiltRef}
      role="button"
      tabIndex={0}
      onClick={handleCardClick}
      onKeyDown={handleKeyDown}
      aria-label={`${title}${year ? ` ${year}` : ''}${rating ? `, rating ${rating.toFixed(1)}` : ''}`}
      className={cn(
        'group relative block text-left cursor-pointer min-w-0 w-full tilt-card',
        'rounded-xl overflow-hidden bg-card border border-border/40',
        'transition-all duration-200 hover:border-primary/40 hover:shadow-gold hover:scale-[1.02]',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background',
      )}
    >
      <div className="aspect-poster relative bg-muted overflow-hidden">
        {!imgLoaded && <div className="absolute inset-0 shimmer" />}
        {posterPath ? (
          <Image
            src={posterPath}
            alt={title}
            fill
            sizes="(max-width: 640px) 50vw, (max-width: 1024px) 25vw, 200px"
            className={cn(
              'object-cover transition-transform duration-500',
              'group-hover:scale-105',
              imgLoaded ? 'opacity-100' : 'opacity-0'
            )}
            onLoad={() => setImgLoaded(true)}
            unoptimized
          />
        ) : (
          <div className="absolute inset-0 flex items-center justify-center text-muted-foreground p-4 text-center text-sm">
            {title}
          </div>
        )}

        {/* Top-left quality badge (hidden if episodeLabel or isNew) */}
        {!episodeLabel && !isNew && (
          <div className="absolute top-2 left-2 rounded-md bg-black/70 backdrop-blur-md px-2 py-0.5 text-[10px] font-semibold text-white shadow-sm uppercase tracking-wide pointer-events-none">
            {quality}
          </div>
        )}

        {/* "NEW" badge for titles released in last 30 days */}
        {isNew && !episodeLabel && (
          <div className="absolute top-2 left-2 rounded-md bg-accent/90 backdrop-blur-md px-2 py-0.5 text-[10px] font-bold text-accent-foreground shadow-sm pointer-events-none uppercase tracking-wide">
            New
          </div>
        )}

        {/* Episode label for continue-watching (top-left, replaces quality) */}
        {episodeLabel && (
          <div className="absolute top-2 left-2 rounded-md bg-primary/90 backdrop-blur-md px-2 py-0.5 text-[10px] font-semibold text-primary-foreground shadow-sm pointer-events-none">
            {episodeLabel}
          </div>
        )}

        {/* Top-right watchlist toggle (real button, not nested) */}
        <button
          type="button"
          onClick={toggleList}
          className={cn(
            'absolute top-2 right-2 size-8 rounded-full flex items-center justify-center z-10',
            'backdrop-blur-md transition-all duration-200',
            inList
              ? 'bg-primary/90 opacity-100 hover:bg-primary'
              : 'bg-black/50 opacity-0 group-hover:opacity-100 hover:bg-black/80',
            'hover:scale-110 active:scale-90',
            'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring'
          )}
          aria-label={inList ? `Remove ${title} from watchlist` : `Add ${title} to watchlist`}
        >
          <div className="relative size-4">
            <Plus className={cn(
              'size-4 absolute inset-0 transition-all duration-200',
              inList ? 'opacity-0 rotate-90 scale-0' : 'opacity-100 rotate-0 scale-100 text-white'
            )} />
            <Check className={cn(
              'size-4 absolute inset-0 transition-all duration-200',
              inList ? 'opacity-100 rotate-0 scale-100 text-primary-foreground' : 'opacity-0 -rotate-90 scale-0'
            )} />
          </div>
        </button>

        {/* Rating badge (bottom-right, always visible) - color-coded by score */}
        {rating !== undefined && rating > 0 && (
          <div className={cn(
            'absolute bottom-2 right-2 flex items-center gap-1 rounded-md backdrop-blur-md px-1.5 py-0.5 text-[10px] font-semibold text-white pointer-events-none',
            rating >= 7.5 ? 'bg-emerald-900/80' : rating >= 6 ? 'bg-amber-900/80' : 'bg-red-900/80'
          )}>
            <Star className={cn(
              'size-3',
              rating >= 7.5 ? 'fill-emerald-400 text-emerald-400' : rating >= 6 ? 'fill-amber-400 text-amber-400' : 'fill-red-400 text-red-400'
            )} />
            {rating.toFixed(1)}
          </div>
        )}

        {/* Hover scrim + play button */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none" />
        <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all duration-300 pointer-events-none">
          <span className="size-12 rounded-full bg-primary/90 backdrop-blur-md flex items-center justify-center shadow-gold scale-75 group-hover:scale-100 transition-transform duration-300">
            <Play className="size-5 text-primary-foreground fill-primary-foreground ml-0.5" />
          </span>
        </div>

        {/* Continue-watching progress bar */}
        {progress !== undefined && progress > 0 && (
          <div className="absolute bottom-0 inset-x-0 h-1 bg-black/60 pointer-events-none">
            <div
              className="h-full bg-gradient-to-r from-primary to-accent"
              style={{ width: `${Math.min(100, Math.max(0, progress))}%` }}
            />
          </div>
        )}

        {/* Lantern glint - warm light that follows the pointer */}
        <div aria-hidden className="tilt-glare rounded-xl" />
      </div>

      {/* Title strip */}
      <div className="p-2.5">
        <TitleHover text={title} className="text-body-sm font-medium leading-snug">
          <h3 className="text-body-sm font-medium truncate leading-snug">{title}</h3>
        </TitleHover>
        <div className="flex items-center gap-1.5 mt-0.5">
          {year && <p className="text-[11px] text-muted-foreground">{year}</p>}
          {year && episodeLabel && <span className="text-[11px] text-muted-foreground/60">·</span>}
          {episodeLabel && <p className="text-[11px] text-primary/80 font-medium">{episodeLabel}</p>}
        </div>
      </div>
    </div>
  )
}

export function PosterCardSkeleton({ size = 'md' }: { size?: 'sm' | 'md' | 'lg' }) {
  return (
    <div className="shrink-0 w-36 sm:w-40 md:w-44 rounded-xl overflow-hidden bg-card border border-border/40">
      <div className="aspect-poster shimmer" />
      <div className="p-2.5 space-y-1.5">
        <div className="h-3 w-3/4 rounded shimmer" />
        <div className="h-2.5 w-1/3 rounded shimmer" />
      </div>
    </div>
  )
}
