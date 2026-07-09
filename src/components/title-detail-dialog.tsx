'use client'

import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog'
import { useUIStore } from '@/lib/store'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import Image from 'next/image'
import { Play, Plus, Check, Star, Clock, Calendar, X, Film, Share2, ChevronLeft, ChevronRight } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { PosterCard } from '@/components/poster-card'
import { TitleHover } from '@/components/title-hover'
import { useState, useEffect, useRef } from 'react'
import { toast } from 'sonner'
import { cn } from '@/lib/utils'
import { revealChildren } from '@/lib/motion'

interface TitleDetail {
  id: number
  type: 'movie' | 'tv'
  title: string
  originalTitle?: string
  tagline?: string
  overview: string
  posterPath: string | null
  backdropPath: string | null
  year: string
  releaseDate?: string
  runtime?: number
  voteAverage: number
  voteCount: number
  genres: { id: number; name: string }[]
  status?: string
  numberOfSeasons?: number
  numberOfEpisodes?: number
  seasons?: any[]
  episodes?: any[]
  budget?: number
  revenue?: number
  imdbId?: string
  tvdbId?: string
  cast: any[]
  recommendations: any[]
  similar: any[]
  videos: any[]
  images: { backdrops: string[]; posters: string[] }
  watchProviders: any[]
  homepage?: string
  productionCompanies: any[]
}

export function TitleDetailDialog() {
  const titleDetail = useUIStore(s => s.titleDetail)
  const closeTitleDetail = useUIStore(s => s.closeTitleDetail)
  const openPlayer = useUIStore(s => s.openPlayer)
  const openTitleDetail = useUIStore(s => s.openTitleDetail)
  const openPersonDetail = useUIStore(s => s.openPersonDetail)
  const qc = useQueryClient()
  const [selectedSeason, setSelectedSeason] = useState(1)
  const [showTrailer, setShowTrailer] = useState(false)
  const [galleryIndex, setGalleryIndex] = useState<number | null>(null)

  const { data, isLoading, error } = useQuery<TitleDetail>({
    queryKey: ['title', titleDetail?.type, titleDetail?.id],
    queryFn: async () => {
      const res = await fetch(`/api/title/${titleDetail!.type}/${titleDetail!.id}`)
      if (!res.ok) throw new Error('Failed to load')
      return res.json()
    },
    enabled: !!titleDetail,
    staleTime: 10 * 60_000,
  })

  // Use Zustand store for instant watchlist sync (same as PosterCards)
  const watchlistIds = useUIStore(s => s.watchlistIds)
  const setWatchlistIds = useUIStore(s => s.setWatchlistIds)

  const inList = !!(data && watchlistIds.has(`${data.type}:${data.id}`))

  const toggleList = async () => {
    if (!data) return
    const key = `${data.type}:${data.id}`
    const wasInList = inList
    try {
      const res = await fetch(
        wasInList
          ? `/api/watchlist?mediaType=${data.type}&tmdbId=${data.id}`
          : '/api/watchlist',
        {
          method: wasInList ? 'DELETE' : 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: wasInList ? undefined : JSON.stringify({ mediaType: data.type, tmdbId: data.id }),
        }
      )
      if (res.ok) {
        toast.success(wasInList ? 'Removed from watchlist' : 'Added to watchlist')
        // Update store immediately for instant UI across all components
        const next = new Set(watchlistIds)
        if (wasInList) next.delete(key)
        else next.add(key)
        setWatchlistIds(next)
        // Also invalidate queries for server-side components
        qc.invalidateQueries({ queryKey: ['watchlist'] })
        qc.invalidateQueries({ queryKey: ['home'] })
      }
    } catch {
      toast.error('Failed')
    }
  }

  const handleOpenChange = (open: boolean) => {
    if (!open) closeTitleDetail()
  }

  // Entrance choreography — staggered reveal of the body sections once data lands
  const bodyRef = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (data && bodyRef.current) revealChildren(bodyRef.current, { y: 12, staggerMs: 50 })
  }, [data])

  // Keyboard navigation for gallery lightbox
  useEffect(() => {
    if (galleryIndex === null) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { e.preventDefault(); setGalleryIndex(null) }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); setGalleryIndex(i => Math.max(0, (i ?? 0) - 1)) }
      else if (e.key === 'ArrowRight') { e.preventDefault(); setGalleryIndex(i => Math.min((data?.images.backdrops.length ?? 1) - 1, (i ?? 0) + 1)) }
    }
    window.addEventListener('keydown', onKey, true)
    return () => window.removeEventListener('keydown', onKey, true)
  }, [galleryIndex, data?.images.backdrops.length])

  return (
    <Dialog open={!!titleDetail} onOpenChange={handleOpenChange}>
      <DialogContent showCloseButton={false} className="max-w-5xl w-[95vw] h-[90vh] p-0 gap-0 overflow-hidden glass-strong border border-border/60 rounded-3xl">
        <DialogTitle className="sr-only">
          {data?.title ?? 'Title details'}
        </DialogTitle>
                {/* Close button — sticky at top of scrollable content */}
                <Button
                  variant="ghost"
                  size="icon"
                  className="absolute top-4 right-4 z-30 rounded-full bg-black/50 backdrop-blur-md hover:bg-black/80 text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  onClick={closeTitleDetail}
                >
                  <X className="size-5" />
                </Button>
        <div className="h-full overflow-y-auto overflow-x-hidden">
          {isLoading && <DetailSkeleton />}
          {error && (
            <div className="p-12 text-center">
              <p className="text-muted-foreground">Failed to load title details.</p>
            </div>
          )}
          {data && (
            <div className="relative min-w-0 max-w-full">
              {/* Backdrop hero */}
              <div className="relative h-[40vh] min-h-[280px] w-full overflow-hidden">
                {data.backdropPath ? (
                  <Image
                    src={data.backdropPath}
                    alt={data.title}
                    fill
                    priority
                    sizes="100vw"
                    className="object-cover"
                    unoptimized
                  />
                ) : (
                  <div className="absolute inset-0 bg-gradient-to-br from-card to-muted" />
                )}
                <div className="absolute inset-0 scrim-bottom pointer-events-none" />
                <div className="absolute inset-0 bg-gradient-to-r from-card/80 via-transparent to-transparent" />

                {/* Title + poster overlap */}
                <div className="absolute bottom-0 left-0 right-0 p-6 sm:p-8 flex items-end gap-6">
                  {data.posterPath && (
                    <div className="hidden sm:block w-32 md:w-40 shrink-0 rounded-xl overflow-hidden shadow-2xl border-2 border-card">
                      <div className="aspect-poster relative">
                        <Image
                          src={data.posterPath}
                          alt={data.title}
                          fill
                          sizes="160px"
                          className="object-cover"
                          unoptimized
                        />
                      </div>
                    </div>
                  )}
                  <div className="flex-1 min-w-0 pb-2">
                    <div className="flex flex-wrap items-center gap-2 mb-2">
                      <Badge className="bg-primary/90 text-primary-foreground border-0">
                        {data.type === 'movie' ? 'Movie' : 'TV Series'}
                      </Badge>
                      {data.voteAverage > 0 && (
                        <Badge variant="outline" className="bg-black/50 backdrop-blur-md border-white/20 text-white">
                          <Star className="size-3 fill-primary text-primary mr-1" />
                          {data.voteAverage.toFixed(1)}
                        </Badge>
                      )}
                      {data.year && (
                        <Badge variant="outline" className="bg-black/50 backdrop-blur-md border-white/20 text-white">
                          <Calendar className="size-3 mr-1" />
                          {data.year}
                        </Badge>
                      )}
                      {data.runtime && (
                        <Badge variant="outline" className="bg-black/50 backdrop-blur-md border-white/20 text-white">
                          <Clock className="size-3 mr-1" />
                          {data.runtime}m
                        </Badge>
                      )}
                      {data.numberOfSeasons && (
                        <Badge variant="outline" className="bg-black/50 backdrop-blur-md border-white/20 text-white">
                          {data.numberOfSeasons} season{data.numberOfSeasons > 1 ? 's' : ''}
                        </Badge>
                      )}
                    </div>
                    <h1 className="font-display text-h1 font-semibold tracking-tight text-white drop-shadow-2xl mb-2 line-clamp-2">
                      {data.title}
                    </h1>
                    {data.tagline && (
                      <p className="text-body-sm text-white/70 italic line-clamp-1">{data.tagline}</p>
                    )}
                  </div>
                </div>
              </div>

              {/* Body */}
              <div ref={bodyRef} className="p-6 sm:p-8 space-y-10 min-w-0">
                {/* Action bar */}
                <div className="flex flex-wrap items-center gap-3">
                  <Button
                    size="lg"
                    className="rounded-full px-8 h-12 bg-primary text-primary-foreground hover:bg-primary/90 shadow-gold active:scale-95 transition-transform duration-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    onClick={() => {
                      closeTitleDetail()
                      if (data.type === 'tv' && data.seasons?.length) {
                        openPlayer({ type: 'tv', id: data.id, season: 1, episode: 1 })
                      } else {
                        openPlayer({ type: data.type, id: data.id })
                      }
                    }}
                  >
                    <Play className="size-5 fill-primary-foreground mr-2" />
                    Play Now
                  </Button>
                  {data.videos && data.videos.length > 0 && (
                    <Button
                      size="lg"
                      variant="secondary"
                      className="rounded-full h-12 px-6 bg-secondary hover:bg-secondary/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      onClick={() => setShowTrailer(!showTrailer)}
                    >
                      <Film className="size-5 mr-2" />
                      {showTrailer ? 'Hide Trailer' : 'Watch Trailer'}
                    </Button>
                  )}
                  <Button
                    size="lg"
                    variant="secondary"
                    className={cn(
                      'rounded-full h-12 px-6 transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                      inList ? 'bg-primary/15 border border-primary/30 text-primary hover:bg-primary/20' : 'bg-secondary hover:bg-secondary/80'
                    )}
                    onClick={toggleList}
                  >
                    <div className="relative size-5 mr-2">
                      <Plus className={cn('size-5 absolute inset-0 transition-all duration-200', inList ? 'opacity-0 rotate-90 scale-0' : 'opacity-100 rotate-0 scale-100')} />
                      <Check className={cn('size-5 absolute inset-0 transition-all duration-200', inList ? 'opacity-100 rotate-0 scale-100' : 'opacity-0 -rotate-90 scale-0')} />
                    </div>
                    {inList ? 'In Watchlist' : 'Add to List'}
                  </Button>
                  {data.imdbId && (
                    <Button
                      size="lg"
                      variant="ghost"
                      asChild
                      className="rounded-full h-12 px-6 hover:bg-white/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      <a href={`https://www.imdb.com/title/${data.imdbId}`} target="_blank" rel="noopener noreferrer">
                        IMDB
                      </a>
                    </Button>
                  )}
                  {/* Share button */}
                  <Button
                    size="lg"
                    variant="ghost"
                    className="rounded-full h-12 px-6 hover:bg-white/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    onClick={() => {
                      const url = `${window.location.origin}/?title=${data.type}:${data.id}`
                      navigator.clipboard?.writeText(url).then(() => {
                        toast.success('Link copied to clipboard')
                      }).catch(() => {
                        toast.error('Failed to copy link')
                      })
                    }}
                    aria-label="Share"
                  >
                    <Share2 className="size-5 mr-2" />
                    Share
                  </Button>
                </div>

                {/* Trailer player */}
                {showTrailer && data.videos && data.videos.length > 0 && (
                  <div className="relative aspect-video rounded-xl overflow-hidden bg-black animate-fade-in-up">
                    <iframe
                      src={`https://www.youtube.com/embed/${data.videos[0].key}?autoplay=1&rel=0&modestbranding=1`}
                      title={data.videos[0].name}
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                      allowFullScreen
                      className="w-full h-full"
                    />
                  </div>
                )}

                {/* Genres */}
                {data.genres.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {data.genres.map(g => (
                      <Badge key={g.id} variant="secondary" className="rounded-full">
                        {g.name}
                      </Badge>
                    ))}
                  </div>
                )}

                {/* Overview */}
                {data.overview && (
                  <div>
                    <h3 className="text-h4 font-semibold mb-2">Overview</h3>
                    <p className="text-body text-muted-foreground leading-relaxed">{data.overview}</p>
                  </div>
                )}

                {/* Rating + Facts grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {/* Rating card */}
                  {data.voteAverage > 0 && (
                    <div className="p-4 rounded-xl border border-border/60 bg-card/60">
                      <div className="flex items-center gap-4">
                        {/* Circular rating */}
                        <div className="relative size-16 shrink-0">
                          <svg className="size-16 -rotate-90" viewBox="0 0 36 36">
                            <circle cx="18" cy="18" r="15.5" fill="none" stroke="var(--muted)" strokeWidth="3" />
                            <circle
                              cx="18" cy="18" r="15.5" fill="none"
                              stroke="var(--primary)" strokeWidth="3"
                              strokeDasharray={`${(data.voteAverage / 10) * 97.4} 97.4`}
                              strokeLinecap="round"
                              className="transition-all duration-700"
                            />
                          </svg>
                          <div className="absolute inset-0 flex items-center justify-center">
                            <span className="text-lg font-bold text-primary">{data.voteAverage.toFixed(1)}</span>
                          </div>
                        </div>
                        <div className="min-w-0">
                          <p className="text-overline text-muted-foreground mb-0.5">TMDB Rating</p>
                          <p className="text-body-sm font-medium">
                            {data.voteCount.toLocaleString()} votes
                          </p>
                          <div className="flex items-center gap-0.5 mt-1">
                            {Array.from({ length: 10 }).map((_, i) => (
                              <div
                                key={i}
                                className={cn(
                                  'h-1.5 w-2 rounded-full',
                                  i < Math.round(data.voteAverage) ? 'bg-primary' : 'bg-muted'
                                )}
                              />
                            ))}
                          </div>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Facts card */}
                  <div className="p-4 rounded-xl border border-border/60 bg-card/60 space-y-2">
                    <p className="text-overline text-muted-foreground mb-1">Facts</p>
                    {data.status && (
                      <div className="flex items-center justify-between text-body-sm">
                        <span className="text-muted-foreground">Status</span>
                        <span className="font-medium">{data.status}</span>
                      </div>
                    )}
                    {data.releaseDate && (
                      <div className="flex items-center justify-between text-body-sm">
                        <span className="text-muted-foreground">Released</span>
                        <span className="font-medium">{new Date(data.releaseDate).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' })}</span>
                      </div>
                    )}
                    {data.runtime && (
                      <div className="flex items-center justify-between text-body-sm">
                        <span className="text-muted-foreground">Runtime</span>
                        <span className="font-medium">{Math.floor(data.runtime / 60)}h {data.runtime % 60}m</span>
                      </div>
                    )}
                    {data.budget !== undefined && data.budget > 0 && (
                      <div className="flex items-center justify-between text-body-sm">
                        <span className="text-muted-foreground">Budget</span>
                        <span className="font-medium">${(data.budget / 1_000_000).toFixed(1)}M</span>
                      </div>
                    )}
                    {data.revenue !== undefined && data.revenue > 0 && (
                      <div className="flex items-center justify-between text-body-sm">
                        <span className="text-muted-foreground">Revenue</span>
                        <span className="font-medium text-emerald-500">${(data.revenue / 1_000_000).toFixed(1)}M</span>
                      </div>
                    )}
                    {data.originalTitle && data.originalTitle !== data.title && (
                      <div className="flex items-center justify-between text-body-sm gap-2">
                        <span className="text-muted-foreground shrink-0">Original</span>
                        <span className="font-medium truncate">{data.originalTitle}</span>
                      </div>
                    )}
                    {data.imdbId && (
                      <div className="flex items-center justify-between text-body-sm">
                        <span className="text-muted-foreground">IMDB</span>
                        <span className="font-mono text-xs">{data.imdbId}</span>
                      </div>
                    )}
                  </div>
                </div>

                {/* TV: Seasons + Episodes */}
                {data.type === 'tv' && data.seasons && data.seasons.length > 0 && (
                  <SeasonEpisodes
                    seasons={data.seasons}
                    episodes={data.episodes || []}
                    selectedSeason={selectedSeason}
                    onSelectSeason={setSelectedSeason}
                    onPlay={(s, e) => { closeTitleDetail(); openPlayer({ type: 'tv', id: data.id, season: s, episode: e }) }}
                    tvId={data.id}
                  />
                )}

                {/* Cast */}
                {data.cast.length > 0 && (
                  <div>
                    <h3 className="text-h4 font-semibold mb-4">Cast</h3>
                    <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-4">
                      {data.cast.slice(0, 12).map(c => (
                        <button
                          key={c.id}
                          onClick={() => openPersonDetail(c.id)}
                          className="text-center group cursor-pointer rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        >
                          <div className="w-full aspect-square rounded-full overflow-hidden bg-muted mb-2 ring-2 ring-transparent group-hover:ring-primary/40 transition-all">
                            {c.profilePath ? (
                              <Image
                                src={c.profilePath}
                                alt={c.name}
                                width={120}
                                height={120}
                                className="w-full h-full object-cover"
                                unoptimized
                              />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center text-muted-foreground text-xs">
                                {c.name.charAt(0)}
                              </div>
                            )}
                          </div>
                          <TitleHover text={c.name} className="text-body-sm font-medium">
                            <p className="text-body-sm font-medium truncate group-hover:text-primary transition-colors">{c.name}</p>
                          </TitleHover>
                          <p className="text-[11px] text-muted-foreground truncate">{c.character}</p>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Recommendations */}
                {data.recommendations.length > 0 && (
                  <div>
                    <h3 className="text-h4 font-semibold mb-4">More Like This</h3>
                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
                      {data.recommendations.slice(0, 10).map(r => (
                        <PosterCard
                          key={`${r.type}-${r.id}`}
                          id={r.id}
                          type={r.type}
                          title={r.title}
                          posterPath={r.posterPath}
                          year={r.year}
                          rating={r.rating}
                          size="sm"
                        />
                      ))}
                    </div>
                  </div>
                )}

                {/* Backdrop image gallery */}
                {data.images.backdrops.length > 0 && (
                  <div>
                    <h3 className="text-h4 font-semibold mb-4">Gallery</h3>
                    <div className="flex gap-2 overflow-x-auto scrollbar-hide pb-1">
                      {data.images.backdrops.map((img, i) => (
                        <button
                          key={i}
                          onClick={() => setGalleryIndex(i)}
                          className="relative w-48 h-28 rounded-xl overflow-hidden shrink-0 border border-border/40 hover:border-primary/40 transition-colors group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        >
                          <Image
                            src={img}
                            alt={`${data.title} backdrop ${i + 1}`}
                            fill
                            sizes="192px"
                            className="object-cover group-hover:scale-105 transition-transform duration-150"
                            unoptimized
                          />
                          <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-colors" />
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Fullscreen gallery lightbox */}
                {galleryIndex !== null && data.images.backdrops[galleryIndex] && (
                  <div
                    className="fixed inset-0 z-[200] bg-black/90 backdrop-blur-md flex items-center justify-center animate-fade-in-up"
                    onClick={() => setGalleryIndex(null)}
                  >
                    <button
                      className="absolute top-4 right-4 size-10 rounded-full bg-white/10 backdrop-blur-md text-white hover:bg-white/20 flex items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      onClick={(e) => { e.stopPropagation(); setGalleryIndex(null) }}
                      aria-label="Close gallery"
                    >
                      <X className="size-5" />
                    </button>
                    <button
                      className="absolute left-4 size-12 rounded-full bg-white/10 backdrop-blur-md text-white hover:bg-white/20 flex items-center justify-center disabled:opacity-30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      onClick={(e) => { e.stopPropagation(); setGalleryIndex(Math.max(0, galleryIndex - 1)) }}
                      disabled={galleryIndex === 0}
                      aria-label="Previous image"
                    >
                      <ChevronLeft className="size-6" />
                    </button>
                    <div className="relative w-[90vw] h-[80vh]" onClick={(e) => e.stopPropagation()}>
                      <Image
                        src={data.images.backdrops[galleryIndex]}
                        alt={`${data.title} backdrop ${galleryIndex + 1}`}
                        fill
                        sizes="90vw"
                        className="object-contain"
                        unoptimized
                      />
                    </div>
                    <button
                      className="absolute right-4 size-12 rounded-full bg-white/10 backdrop-blur-md text-white hover:bg-white/20 flex items-center justify-center disabled:opacity-30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      onClick={(e) => { e.stopPropagation(); setGalleryIndex(Math.min(data.images.backdrops.length - 1, galleryIndex + 1)) }}
                      disabled={galleryIndex === data.images.backdrops.length - 1}
                      aria-label="Next image"
                    >
                      <ChevronRight className="size-6" />
                    </button>
                    <p className="absolute bottom-4 left-1/2 -translate-x-1/2 text-white/70 text-sm">
                      {galleryIndex + 1} / {data.images.backdrops.length}
                    </p>
                  </div>
                )}

                {/* Where to Watch — streaming providers */}
                {data.watchProviders && data.watchProviders.length > 0 && (
                  <div>
                    <h3 className="text-h4 font-semibold mb-4">Where to Watch (Official)</h3>
                    <div className="flex flex-wrap items-center gap-3">
                      {data.watchProviders.slice(0, 8).map((p: any) => (
                        <div key={p.provider_id} className="flex items-center gap-2 px-3 py-2 rounded-xl bg-muted/40 border border-border/40">
                          {p.logo_path && (
                            <Image
                              src={`https://image.tmdb.org/t/p/w92${p.logo_path}`}
                              alt={p.provider_name}
                              width={24}
                              height={24}
                              className="size-6 rounded object-contain"
                              unoptimized
                            />
                          )}
                          <span className="text-body-sm font-medium">{p.provider_name}</span>
                        </div>
                      ))}
                    </div>
                    <p className="text-xs text-muted-foreground mt-2">
                      Or watch through your configured streaming sources in Corsayer.
                    </p>
                  </div>
                )}

                {/* Production companies */}
                {data.productionCompanies.length > 0 && (
                  <div>
                    <h3 className="text-h4 font-semibold mb-4">Studios</h3>
                    <div className="flex flex-wrap items-center gap-4">
                      {data.productionCompanies.map(c => (
                        <div key={c.id} className="flex items-center gap-2 text-body-sm text-muted-foreground">
                          {c.logoPath && (
                            <Image src={c.logoPath} alt={c.name} width={32} height={32} className="size-8 object-contain" unoptimized />
                          )}
                          <span>{c.name}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}

function DetailSkeleton() {
  return (
    <div className="p-8 space-y-6">
      <div className="h-[40vh] rounded-3xl shimmer" />
      <div className="space-y-3">
        <div className="h-10 w-2/3 rounded shimmer" />
        <div className="h-6 w-1/3 rounded shimmer" />
        <div className="h-24 w-full rounded shimmer" />
      </div>
    </div>
  )
}

function SeasonEpisodes({
  seasons,
  episodes,
  selectedSeason,
  onSelectSeason,
  onPlay,
  tvId,
}: {
  seasons: any[]
  episodes: any[]
  selectedSeason: number
  onSelectSeason: (s: number) => void
  onPlay: (season: number, episode: number) => void
  tvId: number
}) {
  // Fetch episodes when season changes
  const { data: seasonData, isLoading } = useQuery({
    queryKey: ['season', tvId, selectedSeason],
    queryFn: async () => {
      const res = await fetch(`/api/title/tv/${tvId}?season=${selectedSeason}`)
      if (!res.ok) throw new Error('Failed')
      return res.json()
    },
    enabled: seasons.length > 0,
  })

  const eps = seasonData?.episodes ?? episodes ?? []

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-h4 font-semibold">Episodes</h3>
        <div className="flex gap-1 flex-wrap">
          {seasons.map(s => (
            <Button
              key={s.seasonNumber}
              size="sm"
              variant={selectedSeason === s.seasonNumber ? 'default' : 'outline'}
              className={cn(
                'rounded-full px-3 h-8 text-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                selectedSeason === s.seasonNumber && 'bg-primary text-primary-foreground'
              )}
              onClick={() => onSelectSeason(s.seasonNumber)}
            >
              S{s.seasonNumber}
            </Button>
          ))}
        </div>
      </div>

      {isLoading ? (
        <div className="space-y-2">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-20 rounded-xl shimmer" />
          ))}
        </div>
      ) : (
        <div className="space-y-2 max-h-[400px] overflow-y-auto pr-2">
          {eps.map((e: any) => (
            <button
              key={e.id}
              onClick={() => onPlay(e.seasonNumber, e.episodeNumber)}
              className="group w-full flex items-center gap-4 p-3 rounded-xl hover:bg-muted/60 transition-colors text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <div className="relative w-32 sm:w-40 aspect-video rounded-lg overflow-hidden bg-muted shrink-0">
                {e.stillPath ? (
                  <Image
                    src={e.stillPath}
                    alt={e.name}
                    fill
                    sizes="160px"
                    className="object-cover group-hover:scale-110 transition-transform"
                    unoptimized
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-muted-foreground text-xs">
                    S{e.seasonNumber} E{e.episodeNumber}
                  </div>
                )}
                <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                  <Play className="size-8 text-white fill-white" />
                </div>
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1">
                  <span className="text-body-sm font-semibold">E{e.episodeNumber}</span>
                  <span className="text-body-sm truncate">{e.name}</span>
                </div>
                <p className="text-xs text-muted-foreground line-clamp-2">{e.overview}</p>
                {e.airDate && (
                  <p className="text-[11px] text-muted-foreground mt-1">{e.airDate}</p>
                )}
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
