'use client'

import Image from 'next/image'
import { Play, Info, Star, Calendar } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { useState, useEffect } from 'react'
import { cn } from '@/lib/utils'
import { useUIStore } from '@/lib/store'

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
}

interface HeroBannerProps {
  slides: HeroSlide[]
}

export function HeroBanner({ slides }: HeroBannerProps) {
  const [idx, setIdx] = useState(0)
  const openPlayer = useUIStore(s => s.openPlayer)
  const openTitleDetail = useUIStore(s => s.openTitleDetail)

  // Auto-advance every 8s
  useEffect(() => {
    if (slides.length <= 1) return
    const t = setInterval(() => setIdx(i => (i + 1) % slides.length), 8000)
    return () => clearInterval(t)
  }, [slides.length])

  if (slides.length === 0) {
    return <div className="h-[60vh] min-h-[400px] bg-card animate-pulse" />
  }

  const slide = slides[idx]

  return (
    <section
      id="home"
      className="relative h-[72vh] min-h-[440px] w-full overflow-hidden scroll-mt-[68px]"
    >
      {/* Backdrop — child component remounts per-idx via key, owns its loaded state */}
      <BackdropImage key={idx} src={slide.backdropPath} alt={slide.title} />

      {/* Scrim gradients for readability */}
      <div className="absolute inset-0 scrim-left pointer-events-none" />
      <div className="absolute inset-0 scrim-bottom pointer-events-none" />
      <div className="absolute inset-0 scrim-radial opacity-60 pointer-events-none" />

      {/* Content */}
      <div className="relative h-full flex items-end pb-12 sm:pb-16 lg:pb-20 px-4 sm:px-6 lg:px-12 max-w-screen-2xl mx-auto">
        <div className="max-w-2xl animate-fade-in-up">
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
          <h1 className="text-display font-bold tracking-tight text-white mb-4 drop-shadow-2xl">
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
              className="rounded-full px-6 h-12 bg-primary text-primary-foreground hover:bg-primary/90 shadow-gold hover:scale-105 active:scale-95 transition-all"
              onClick={() => openPlayer({ type: slide.type, id: slide.id })}
            >
              <Play className="size-5 fill-primary-foreground mr-2" />
              Play Now
            </Button>
            <Button
              size="lg"
              variant="secondary"
              className="rounded-full px-6 h-12 bg-black/60 backdrop-blur-md text-white border border-white/20 hover:bg-black/80 hover:scale-105 active:scale-95 transition-all"
              onClick={() => openTitleDetail(slide.type, slide.id)}
            >
              <Info className="size-5 mr-2" />
              More Info
            </Button>
          </div>

          {/* Slide indicators */}
          {slides.length > 1 && (
            <div className="flex items-center gap-1.5 mt-8">
              {slides.map((_, i) => (
                <button
                  key={i}
                  onClick={() => setIdx(i)}
                  className={cn(
                    'h-1 rounded-full transition-all',
                    i === idx ? 'w-8 bg-primary' : 'w-2 bg-white/40 hover:bg-white/60'
                  )}
                  aria-label={`Go to slide ${i + 1}`}
                />
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  )
}

export function HeroSkeleton() {
  return (
    <section className="relative h-[72vh] min-h-[440px] w-full overflow-hidden bg-card">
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

/**
 * Backdrop image with its own loaded state. Remounts when the parent passes
 * a new `key`, so the loaded state resets cleanly without setState-in-effect.
 */
function BackdropImage({ src, alt }: { src: string | null; alt: string }) {
  const [loaded, setLoaded] = useState(false)
  return (
    <div className="absolute inset-0">
      {src ? (
        <Image
          src={src}
          alt={alt}
          fill
          priority
          sizes="100vw"
          className={cn(
            'object-cover transition-opacity duration-200',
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
  )
}
