'use client'

import Image from 'next/image'
import dynamic from 'next/dynamic'
import { Play, Info, Star, Calendar, Volume2, VolumeX, Plus, Check } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { useState, useEffect, useRef } from 'react'
import { cn } from '@/lib/utils'
import { useUIStore } from '@/lib/store'
import { useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { revealChildren, crossfadeIn } from '@/lib/motion'

const GoldDust = dynamic(() => import('@/components/three/gold-dust'), { ssr: false })

export interface HeroSlide {
  id: number
  type: 'movie' | 'tv'
  title: string
  overview: string
  backdropPath: string | null
  posterPath: string | null
  year: string
  rating: number
  genres?: string[]
  trailerKey?: string | null
}

interface HeroBannerProps {
  slides: HeroSlide[]
}

export function HeroBanner({ slides }: HeroBannerProps) {
  const [idx, setIdx] = useState(0)
  const openPlayer = useUIStore(s => s.openPlayer)
  const openTitleDetail = useUIStore(s => s.openTitleDetail)
  const contentRef = useRef<HTMLDivElement>(null)

  // Auto-advance every 10s
  useEffect(() => {
    if (slides.length <= 1) return
    const t = setInterval(() => setIdx(i => (i + 1) % slides.length), 10000)
    return () => clearInterval(t)
  }, [slides.length])

  // Entrance + per-slide re-entrance choreography
  useEffect(() => {
    if (contentRef.current) revealChildren(contentRef.current, { y: 24, staggerMs: 90 })
  }, [idx])

  if (slides.length === 0) {
    return <div className="h-[60vh] min-h-[400px] bg-card animate-pulse" />
  }

  const slide = slides[idx]

  return (
    <section
      id="home"
      className="relative h-[78vh] min-h-[480px] max-h-[900px] w-full overflow-hidden scroll-mt-[68px]"
    >
      {/* Video + backdrop — child component owns video display state, remounts per slide */}
      <HeroBackdrop key={idx} slide={slide} />

      {/* Scrim gradients for readability */}
      <div className="absolute inset-0 scrim-left pointer-events-none" />
      <div className="absolute inset-0 scrim-bottom pointer-events-none" />

      {/* Signature: lantern dust drifting in the dark, behind the copy */}
      <GoldDust />

      {/* Content */}
      <div className="relative h-full flex items-end pb-12 sm:pb-16 lg:pb-20 px-4 sm:px-6 lg:px-12 max-w-screen-2xl mx-auto">
        <div ref={contentRef} key={idx} className="max-w-3xl">
          {/* Badges */}
          <div className="flex items-center gap-2 mb-4">
            <Badge className="bg-primary/90 text-primary-foreground border-0 hover:bg-primary">
              <Star className="size-3 fill-primary-foreground mr-1" />
              Featured
            </Badge>
            <Badge variant="outline" className="bg-black/50 backdrop-blur-md border-white/20 text-white">
              {slide.type === 'movie' ? 'Movie' : 'TV Series'}
            </Badge>
            {slide.rating > 0 && (
              <Badge variant="outline" className="bg-black/50 backdrop-blur-md border-white/20 text-white">
                <Star className="size-3 fill-primary text-primary mr-1" />
                {slide.rating.toFixed(1)}
              </Badge>
            )}
            {slide.year && (
              <Badge variant="outline" className="bg-black/50 backdrop-blur-md border-white/20 text-white">
                <Calendar className="size-3 mr-1" />
                {slide.year}
              </Badge>
            )}
          </div>

          {/* Title */}
          <h1 className="font-display text-display font-bold tracking-tight text-white mb-4 drop-shadow-2xl line-clamp-2 max-w-3xl">
            {slide.title}
          </h1>

          {/* Overview */}
          <p className="text-body-lg text-white/80 mb-6 line-clamp-3 max-w-xl drop-shadow-lg">
            {slide.overview}
          </p>

          {/* CTAs */}
          <div className="flex flex-wrap items-center gap-3">
            <Button
              size="lg"
              className="rounded-full px-6 h-12 bg-primary text-primary-foreground hover:bg-primary/90 shadow-gold active:scale-95 transition-transform duration-100"
              onClick={() => openPlayer({ type: slide.type, id: slide.id })}
            >
              <Play className="size-5 fill-primary-foreground mr-2" />
              Play Now
            </Button>
            <Button
              size="lg"
              variant="secondary"
              className="rounded-full px-6 h-12 bg-black/60 backdrop-blur-md text-white border border-white/20 hover:bg-black/80 active:scale-95 transition-transform duration-100"
              onClick={() => openTitleDetail(slide.type, slide.id)}
            >
              <Info className="size-5 mr-2" />
              More Info
            </Button>
            {/* Add to Watchlist */}
            <HeroWatchlistButton slide={slide} />
          </div>

          {/* Slide indicators — timed progress bars that fill over each slide's life */}
          {slides.length > 1 && (
            <div className="flex items-center gap-1.5 mt-8">
              {slides.map((_, i) => (
                <button
                  key={i}
                  onClick={() => setIdx(i)}
                  className="relative h-0.5 w-8 rounded-full bg-white/20 overflow-hidden"
                  aria-label={`Go to slide ${i + 1}`}
                >
                  {i === idx && (
                    <span key={idx} className="absolute inset-0 origin-left bg-primary animate-slide-progress" />
                  )}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  )
}

/**
 * Hero backdrop with optional video trailer. Owns its own showVideo + muted state.
 * Remounts via key when the slide changes, so state resets cleanly.
 */
function HeroBackdrop({ slide }: { slide: HeroSlide }) {
  const [loaded, setLoaded] = useState(false)
  const [showVideo, setShowVideo] = useState(false)
  const [muted, setMuted] = useState(true)
  const wrapRef = useRef<HTMLDivElement>(null)

  // Crossfade the whole backdrop in on mount (remounts per slide via key)
  useEffect(() => {
    if (wrapRef.current) crossfadeIn(wrapRef.current)
  }, [])

  // Show video after 3s if trailer is available
  useEffect(() => {
    if (!slide.trailerKey) return
    const t = setTimeout(() => setShowVideo(true), 3000)
    return () => clearTimeout(t)
  }, [slide.trailerKey])

  return (
    <div ref={wrapRef} className="absolute inset-0">
      {/* Backdrop image */}
      <div className={cn('absolute inset-0 transition-opacity duration-700', showVideo && 'opacity-0')}>
        {slide.backdropPath ? (
          <Image
            src={slide.backdropPath}
            alt={slide.title}
            fill
            priority
            sizes="100vw"
            className={cn(
              'object-cover animate-ken-burns transition-opacity duration-200',
              loaded ? 'opacity-100' : 'opacity-0'
            )}
            onLoad={() => setLoaded(true)}
            unoptimized
          />
        ) : (
          <div className="absolute inset-0 bg-gradient-to-br from-card to-muted" />
        )}
        {!loaded && <div className="absolute inset-0 shimmer" />}
      </div>

      {/* Video backdrop */}
      {showVideo && slide.trailerKey && (
        <div className="absolute inset-0 overflow-hidden">
          <iframe
            key={slide.trailerKey}
            src={`https://www.youtube.com/embed/${slide.trailerKey}?autoplay=1&mute=${muted ? 1 : 0}&controls=0&modestbranding=1&loop=1&playlist=${slide.trailerKey}&rel=0&playsinline=1&iv_load_policy=3&disablekb=1`}
            className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[177.78vh] h-[100vh] min-w-full min-h-full pointer-events-none"
            allow="autoplay; encrypted-media"
            title={slide.title}
          />
          {/* Mute toggle */}
          <button
            onClick={() => setMuted(!muted)}
            className="absolute bottom-32 right-4 sm:right-6 lg:right-12 size-10 rounded-full bg-black/60 backdrop-blur-md text-white border border-white/20 hover:bg-black/80 flex items-center justify-center transition-colors"
            aria-label={muted ? 'Unmute trailer' : 'Mute trailer'}
          >
            {muted ? <VolumeX className="size-4" /> : <Volume2 className="size-4" />}
          </button>
        </div>
      )}
    </div>
  )
}

export function HeroSkeleton() {
  return (
    <section className="relative h-[78vh] min-h-[480px] max-h-[900px] w-full overflow-hidden bg-card">
      <div className="absolute inset-0 shimmer" />
      <div className="relative h-full flex items-end pb-16 px-4 sm:px-6 lg:px-12">
        <div className="max-w-2xl w-full space-y-4">
          <div className="h-8 w-40 rounded shimmer" />
          <div className="h-16 w-3/4 rounded shimmer" />
          <div className="h-24 w-full rounded shimmer" />
          <div className="flex gap-3">
            <div className="h-12 w-36 rounded-full shimmer" />
            <div className="h-12 w-36 rounded-full shimmer" />
          </div>
        </div>
      </div>
    </section>
  )
}

/** Add-to-watchlist button for hero banner slides */
function HeroWatchlistButton({ slide }: { slide: HeroSlide }) {
  const qc = useQueryClient()
  const watchlistIds = useUIStore(s => s.watchlistIds)
  const setWatchlistIds = useUIStore(s => s.setWatchlistIds)

  const key = `${slide.type}:${slide.id}`
  const inList = watchlistIds.has(key)

  const toggle = async () => {
    const wasInList = inList
    try {
      const res = await fetch(
        wasInList
          ? `/api/watchlist?mediaType=${slide.type}&tmdbId=${slide.id}`
          : '/api/watchlist',
        {
          method: wasInList ? 'DELETE' : 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: wasInList ? undefined : JSON.stringify({ mediaType: slide.type, tmdbId: slide.id }),
        }
      )
      if (res.ok) {
        toast.success(wasInList ? 'Removed from watchlist' : 'Added to watchlist')
        const next = new Set(watchlistIds)
        if (wasInList) next.delete(key)
        else next.add(key)
        setWatchlistIds(next)
        qc.invalidateQueries({ queryKey: ['watchlist'] })
        qc.invalidateQueries({ queryKey: ['home'] })
      }
    } catch {
      toast.error('Failed to update watchlist')
    }
  }

  return (
    <Button
      size="lg"
      variant="secondary"
      className={cn(
        'rounded-full h-12 w-12 p-0 backdrop-blur-md border border-white/20 active:scale-95 transition-all duration-200',
        inList ? 'bg-primary/90 text-primary-foreground hover:bg-primary' : 'bg-black/60 text-white hover:bg-black/80'
      )}
      onClick={toggle}
      aria-label={inList ? 'Remove from watchlist' : 'Add to watchlist'}
    >
      <div className="relative size-5">
        <Plus className={cn('size-5 absolute inset-0 transition-all duration-200', inList ? 'opacity-0 rotate-90 scale-0' : 'opacity-100 rotate-0 scale-100')} />
        <Check className={cn('size-5 absolute inset-0 transition-all duration-200', inList ? 'opacity-100 rotate-0 scale-100' : 'opacity-0 -rotate-90 scale-0')} />
      </div>
    </Button>
  )
}
