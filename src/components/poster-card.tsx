'use client'

import Image from 'next/image'
import { Play, Plus, Star, Check } from 'lucide-react'
import { useState } from 'react'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { toast } from 'sonner'
import { useUIStore } from '@/lib/store'

interface PosterCardProps {
  id: number
  type: 'movie' | 'tv'
  title: string
  posterPath: string | null
  year?: string
  rating?: number
  /** Show "Continue Watching" progress bar */
  progress?: number // 0-100
  /** Quality badge text */
  quality?: string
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
  quality = 'HD',
  size = 'md',
}: PosterCardProps) {
  const [imgLoaded, setImgLoaded] = useState(false)
  const [inList, setInList] = useState(false)
  const openTitleDetail = useUIStore(s => s.openTitleDetail)

  const sizes = {
    sm: 'w-32 sm:w-36',
    md: 'w-40 sm:w-44 md:w-48',
    lg: 'w-48 sm:w-52 md:w-56',
  }

  const toggleList = async (e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    try {
      const res = await fetch('/api/watchlist', {
        method: inList ? 'DELETE' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mediaType: type, tmdbId: id }),
      })
      if (res.ok) {
        setInList(!inList)
        toast.success(inList ? 'Removed from watchlist' : 'Added to watchlist')
      }
    } catch {
      toast.error('Failed to update watchlist')
    }
  }

  return (
    <button
      type="button"
      onClick={() => openTitleDetail(type, id)}
      className={cn(
        'group relative shrink-0 block text-left',
        'rounded-xl overflow-hidden bg-card border border-border/40',
        'transition-all duration-300 hover:border-primary/40 hover:shadow-gold hover:scale-[1.03]',
        sizes[size]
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
              'object-cover transition-all duration-500',
              'group-hover:scale-110',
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

        {/* Top-left quality badge */}
        <div className="absolute top-2 left-2 rounded-md bg-black/70 backdrop-blur-md px-2 py-0.5 text-[10px] font-semibold text-white shadow-sm uppercase tracking-wide">
          {quality}
        </div>

        {/* Top-right watchlist toggle */}
        <button
          onClick={toggleList}
          className={cn(
            'absolute top-2 right-2 size-8 rounded-full flex items-center justify-center',
            'bg-black/50 backdrop-blur-md hover:bg-black/80 transition-all',
            'opacity-0 group-hover:opacity-100 hover:scale-110'
          )}
          aria-label={inList ? 'Remove from watchlist' : 'Add to watchlist'}
        >
          {inList ? (
            <Check className="size-4 text-primary" />
          ) : (
            <Plus className="size-4 text-white" />
          )}
        </button>

        {/* Rating badge (bottom-right, always visible) */}
        {rating !== undefined && rating > 0 && (
          <div className="absolute bottom-2 right-2 flex items-center gap-1 rounded-md bg-black/70 backdrop-blur-md px-1.5 py-0.5 text-[10px] font-semibold text-white">
            <Star className="size-3 fill-primary text-primary" />
            {rating.toFixed(1)}
          </div>
        )}

        {/* Hover scrim + play button */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
        <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all duration-300">
          <span className="size-12 rounded-full bg-primary/90 backdrop-blur-md flex items-center justify-center shadow-gold scale-75 group-hover:scale-100 transition-transform duration-300">
            <Play className="size-5 text-primary-foreground fill-primary-foreground ml-0.5" />
          </span>
        </div>

        {/* Continue-watching progress bar */}
        {progress !== undefined && progress > 0 && (
          <div className="absolute bottom-0 inset-x-0 h-1 bg-black/60">
            <div
              className="h-full bg-gradient-to-r from-primary to-accent"
              style={{ width: `${Math.min(100, Math.max(0, progress))}%` }}
            />
          </div>
        )}
      </div>

      {/* Title strip */}
      <div className="p-2.5">
        <h3 className="text-body-sm font-medium truncate leading-tight">{title}</h3>
        {year && <p className="text-[11px] text-muted-foreground mt-0.5">{year}</p>}
      </div>
    </button>
  )
}

export function PosterCardSkeleton({ size = 'md' }: { size?: 'sm' | 'md' | 'lg' }) {
  const sizes = {
    sm: 'w-32 sm:w-36',
    md: 'w-40 sm:w-44 md:w-48',
    lg: 'w-48 sm:w-52 md:w-56',
  }
  return (
    <div className={cn('shrink-0 rounded-xl overflow-hidden bg-card border border-border/40', sizes[size])}>
      <div className="aspect-poster shimmer" />
      <div className="p-2.5 space-y-1.5">
        <div className="h-3 w-3/4 rounded shimmer" />
        <div className="h-2.5 w-1/3 rounded shimmer" />
      </div>
    </div>
  )
}
