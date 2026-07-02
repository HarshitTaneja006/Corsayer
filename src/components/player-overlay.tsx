'use client'

import { useUIStore } from '@/lib/store'
import { useQuery } from '@tanstack/react-query'
import { useState, useEffect, useRef, useCallback } from 'react'
import { X, Server, Shield, Loader2, AlertTriangle, SkipForward, ListVideo, ChevronDown, KeyRound, ExternalLink } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible'
import { toast } from 'sonner'
import { cn } from '@/lib/utils'
import { IFRAME_SANDBOX } from '@/lib/sources'

interface Source {
  key: string
  name: string
  tier: 'embed' | 'scraper' | 'debrid'
  url: string | null
  description?: string
  qualities?: string[]
  requiresResolve?: boolean
  provider?: string
  scraperType?: string
  baseUrl?: string
}

interface WatchData {
  title: string
  type: 'movie' | 'tv'
  tmdbId: number
  imdbId?: string
  season?: number
  episode?: number
  sources: Source[]
}

export function PlayerOverlay() {
  const player = useUIStore(s => s.player)
  const closePlayer = useUIStore(s => s.closePlayer)
  const [selectedSourceKey, setSelectedSourceKey] = useState<string | null>(null)
  const [showSourceList, setShowSourceList] = useState(true)
  const [season, setSeason] = useState(player?.season ?? 1)
  const [episode, setEpisode] = useState(player?.episode ?? 1)

  // Escape to close + lock body scroll while open
  useEffect(() => {
    if (!player) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        e.stopPropagation()
        closePlayer()
      }
    }
    window.addEventListener('keydown', onKey, true)
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', onKey, true)
      document.body.style.overflow = ''
    }
  }, [player, closePlayer])
  const [resolvedStream, setResolvedStream] = useState<string | null>(null)
  const [resolving, setResolving] = useState(false)
  const [resolveError, setResolveError] = useState<string | null>(null)

  // Reset when player target changes
  useEffect(() => {
    setSelectedSourceKey(null)
    setResolvedStream(null)
    setResolveError(null)
    setSeason(player?.season ?? 1)
    setEpisode(player?.episode ?? 1)
  }, [player?.type, player?.id])

  const { data, isLoading } = useQuery<WatchData>({
    queryKey: ['watch', player?.type, player?.id, season, episode],
    queryFn: async () => {
      const params = new URLSearchParams()
      if (player!.type === 'tv') {
        params.set('season', String(season))
        params.set('episode', String(episode))
      }
      const res = await fetch(`/api/watch/${player!.type}/${player!.id}?${params}`)
      if (!res.ok) throw new Error('Failed')
      return res.json()
    },
    enabled: !!player,
    staleTime: 60_000,
  })

  // Auto-select first source when data arrives
  useEffect(() => {
    if (data && data.sources.length > 0 && !selectedSourceKey) {
      // Prefer embed sources first (immediate playback)
      const firstEmbed = data.sources.find(s => s.tier === 'embed' && s.url)
      setSelectedSourceKey((firstEmbed ?? data.sources[0]).key)
    }
  }, [data, selectedSourceKey])

  const selectedSource = data?.sources.find(s => s.key === selectedSourceKey) ?? null

  // Resolve debrid/scraper source to a direct stream URL
  const resolveSource = useCallback(async (source: Source) => {
    if (source.tier === 'debrid') {
      setResolving(true)
      setResolveError(null)
      setResolvedStream(null)
      try {
        // For debrid, we need an infohash. In v1, we search via the scraper.
        // For now, show a prompt to configure scraper + search.
        const searchRes = await fetch('/api/debrid/search', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ query: data!.title }),
        })
        if (!searchRes.ok) {
          const e = await searchRes.json().catch(() => ({}))
          throw new Error(e.error || 'Search failed')
        }
        const searchData = await searchRes.json()
        if (!searchData.results?.length) {
          throw new Error('No torrents found for this title. Try a different scraper.')
        }
        // Pick the best result (highest seeders)
        const best = searchData.results.sort((a: any, b: any) => b.seeders - a.seeders)[0]

        const resolveRes = await fetch('/api/debrid/resolve', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            provider: source.provider,
            infoHash: best.infoHash,
            magnet: best.magnet,
          }),
        })
        if (!resolveRes.ok) {
          const e = await resolveRes.json().catch(() => ({}))
          throw new Error(e.error || 'Resolve failed')
        }
        const resolveData = await resolveRes.json()
        setResolvedStream(resolveData.stream.url)
        toast.success(`Streaming via ${source.provider}: ${best.title.slice(0, 40)}`)
      } catch (e: any) {
        setResolveError(e.message)
        toast.error(e.message)
      } finally {
        setResolving(false)
      }
    } else if (source.tier === 'scraper') {
      setResolveError('Scraper endpoints require manual configuration. Coming soon.')
      toast.info('Scraper integration coming soon — use embed or debrid sources for now.')
    }
  }, [data])

  // Auto-resolve when a debrid source is selected
  useEffect(() => {
    if (selectedSource?.tier === 'debrid' && !resolvedStream && !resolving && !resolveError) {
      resolveSource(selectedSource)
    }
    if (selectedSource?.tier === 'embed' && selectedSource.url) {
      setResolvedStream(null) // embeds play in iframe
    }
  }, [selectedSource, resolvedStream, resolving, resolveError, resolveSource])

  if (!player) return null

  return (
    <div className="fixed inset-0 z-[100] bg-background flex flex-col animate-fade-in-up">
      {/* Top bar */}
      <div className="h-[60px] border-b border-border/60 flex items-center justify-between px-4 sm:px-6 bg-card/40 backdrop-blur-lg shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <Button variant="ghost" size="icon" className="rounded-full hover:bg-white/5 shrink-0" onClick={closePlayer}>
            <X className="size-5" />
          </Button>
          <div className="min-w-0">
            <h1 className="text-body font-semibold truncate">{data?.title ?? 'Loading…'}</h1>
            {player.type === 'tv' && (
              <p className="text-xs text-muted-foreground">Season {season} · Episode {episode}</p>
            )}
          </div>
        </div>
        <div className="flex items-center gap-2">
          {data?.type === 'tv' && (
            <SeasonEpisodePicker
              tvId={player.id}
              currentSeason={season}
              currentEpisode={episode}
              onSeasonChange={setSeason}
              onEpisodeChange={setEpisode}
            />
          )}
          <Button
            variant="ghost"
            size="sm"
            className="rounded-full hover:bg-white/5"
            onClick={() => setShowSourceList(!showSourceList)}
          >
            <Server className="size-4 mr-2" />
            Sources
          </Button>
        </div>
      </div>

      {/* Main area: player + sources sidebar */}
      <div className="flex-1 flex flex-col lg:flex-row min-h-0">
        {/* Player */}
        <div className="flex-1 relative bg-black flex items-center justify-center min-h-[300px]">
          {isLoading ? (
            <div className="flex flex-col items-center gap-3 text-muted-foreground">
              <Loader2 className="size-8 animate-spin text-primary" />
              <p className="text-body-sm">Loading sources…</p>
            </div>
          ) : !selectedSource ? (
            <div className="text-center text-muted-foreground p-8">
              <p>No sources available for this title.</p>
            </div>
          ) : selectedSource.tier === 'embed' && selectedSource.url ? (
            <EmbedPlayer url={selectedSource.url} />
          ) : selectedSource.tier === 'debrid' ? (
            <DebridPlayer
              streamUrl={resolvedStream}
              resolving={resolving}
              error={resolveError}
              provider={selectedSource.provider}
            />
          ) : (
            <div className="text-center text-muted-foreground p-8 max-w-md">
              <AlertTriangle className="size-8 mx-auto mb-3 text-amber-500" />
              <p className="mb-2">{resolveError || 'This source type is not yet supported.'}</p>
            </div>
          )}
        </div>

        {/* Sources sidebar */}
        {showSourceList && (
          <div className="lg:w-96 border-t lg:border-t-0 lg:border-l border-border/60 bg-card/40 backdrop-blur-lg max-h-[40vh] lg:max-h-none overflow-hidden flex flex-col">
            <div className="p-4 border-b border-border/60 flex items-center justify-between">
              <h3 className="font-semibold flex items-center gap-2">
                <Server className="size-4 text-primary" />
                Streaming Sources
              </h3>
              <Badge variant="secondary" className="rounded-full">
                {data?.sources.length ?? 0}
              </Badge>
            </div>
            <ScrollArea className="flex-1">
              <div className="p-3 space-y-2">
                {data?.sources.map(source => (
                  <SourceCard
                    key={source.key}
                    source={source}
                    active={source.key === selectedSourceKey}
                    onSelect={() => {
                      setSelectedSourceKey(source.key)
                      setResolvedStream(null)
                      setResolveError(null)
                      if (source.tier === 'debrid') {
                        resolveSource(source)
                      }
                    }}
                  />
                ))}
              </div>
            </ScrollArea>
          </div>
        )}
      </div>
    </div>
  )
}

function EmbedPlayer({ url }: { url: string }) {
  return (
    <iframe
      src={url}
      className="w-full h-full"
      sandbox={IFRAME_SANDBOX}
      allow="autoplay; fullscreen; picture-in-picture; encrypted-media"
      allowFullScreen
      referrerPolicy="no-referrer"
      title="Stream"
    />
  )
}

function DebridPlayer({
  streamUrl,
  resolving,
  error,
  provider,
}: {
  streamUrl: string | null
  resolving: boolean
  error: string | null
  provider?: string
}) {
  const videoRef = useRef<HTMLVideoElement>(null)

  useEffect(() => {
    if (!streamUrl || !videoRef.current) return
    videoRef.current.src = streamUrl
    videoRef.current.play().catch(() => {/* user gesture required */})
  }, [streamUrl])

  if (resolving) {
    return (
      <div className="flex flex-col items-center gap-4 text-muted-foreground p-8">
        <Loader2 className="size-10 animate-spin text-primary" />
        <p className="text-body">Resolving via {provider}…</p>
        <p className="text-xs text-muted-foreground max-w-sm text-center">
          Searching for cached torrents and resolving a direct stream. This usually takes 2–5 seconds.
        </p>
      </div>
    )
  }

  if (error) {
    return (
      <div className="flex flex-col items-center gap-4 text-muted-foreground p-8 max-w-md text-center">
        <AlertTriangle className="size-10 text-amber-500" />
        <p className="font-medium text-foreground">Couldn&apos;t resolve stream</p>
        <p className="text-body-sm">{error}</p>
        <p className="text-xs text-muted-foreground">
          Make sure your debrid API key is valid and a scraper endpoint is configured in Settings.
        </p>
      </div>
    )
  }

  if (!streamUrl) {
    return (
      <div className="flex flex-col items-center gap-3 text-muted-foreground p-8">
        <KeyRound className="size-8" />
        <p>Configure your debrid provider in Settings to resolve direct streams.</p>
      </div>
    )
  }

  return (
    <video
      ref={videoRef}
      controls
      autoPlay
      className="w-full h-full"
      playsInline
    />
  )
}

function SourceCard({
  source,
  active,
  onSelect,
}: {
  source: Source
  active: boolean
  onSelect: () => void
}) {
  const tierIcon = {
    embed: <Server className="size-4" />,
    scraper: <Shield className="size-4" />,
    debrid: <KeyRound className="size-4" />,
  }[source.tier]

  const tierColor = {
    embed: 'text-muted-foreground',
    scraper: 'text-accent',
    debrid: 'text-primary',
  }[source.tier]

  const tierLabel = {
    embed: 'Embed',
    scraper: 'Scraper',
    debrid: 'Debrid',
  }[source.tier]

  return (
    <button
      onClick={onSelect}
      className={cn(
        'w-full p-3 rounded-xl border text-left transition-all',
        active
          ? 'bg-primary/10 border-primary/40 shadow-gold'
          : 'bg-card/60 border-border/40 hover:border-border hover:bg-card'
      )}
    >
      <div className="flex items-center gap-2 mb-1">
        <span className={tierColor}>{tierIcon}</span>
        <span className="font-medium text-body-sm flex-1 truncate">{source.name}</span>
        {active && <span className="size-2 rounded-full bg-primary animate-pulse" />}
      </div>
      <div className="flex items-center gap-2">
        <Badge variant="outline" className="text-[10px] py-0 h-4">{tierLabel}</Badge>
        {source.qualities?.map(q => (
          <Badge key={q} variant="secondary" className="text-[10px] py-0 h-4">{q}</Badge>
        ))}
      </div>
      {source.description && (
        <p className="text-[11px] text-muted-foreground mt-1.5 line-clamp-2">{source.description}</p>
      )}
    </button>
  )
}

function SeasonEpisodePicker({
  tvId,
  currentSeason,
  currentEpisode,
  onSeasonChange,
  onEpisodeChange,
}: {
  tvId: number
  currentSeason: number
  currentEpisode: number
  onSeasonChange: (s: number) => void
  onEpisodeChange: (e: number) => void
}) {
  const [open, setOpen] = useState(false)
  const { data } = useQuery<any>({
    queryKey: ['title', 'tv', tvId],
    queryFn: async () => {
      const res = await fetch(`/api/title/tv/${tvId}`)
      if (!res.ok) throw new Error()
      return res.json()
    },
    staleTime: 5 * 60_000,
  })

  const seasons = data?.seasons ?? []
  const episodes = data?.episodes ?? []

  return (
    <Collapsible open={open} onOpenChange={setOpen}>
      <CollapsibleTrigger asChild>
        <Button variant="ghost" size="sm" className="rounded-full hover:bg-white/5 gap-2">
          <ListVideo className="size-4" />
          S{currentSeason}·E{currentEpisode}
          <ChevronDown className="size-3" />
        </Button>
      </CollapsibleTrigger>
      <CollapsibleContent>
        <div className="absolute top-[60px] right-4 sm:right-6 z-50 w-80 max-w-[calc(100vw-2rem)] bg-popover border border-border rounded-xl shadow-2xl p-3 max-h-[60vh] overflow-y-auto">
          <div className="mb-3">
            <p className="text-overline text-muted-foreground mb-2">Season</p>
            <div className="flex flex-wrap gap-1">
              {seasons.map((s: any) => (
                <Button
                  key={s.seasonNumber}
                  size="sm"
                  variant={currentSeason === s.seasonNumber ? 'default' : 'outline'}
                  className={cn('h-7 px-2 text-xs rounded-md', currentSeason === s.seasonNumber && 'bg-primary text-primary-foreground')}
                  onClick={() => onSeasonChange(s.seasonNumber)}
                >
                  {s.seasonNumber}
                </Button>
              ))}
            </div>
          </div>
          <div>
            <p className="text-overline text-muted-foreground mb-2">Episode</p>
            <div className="grid grid-cols-5 gap-1">
              {Array.from({ length: Math.max(episodes.length, 20) }).map((_, i) => {
                const ep = i + 1
                return (
                  <Button
                    key={ep}
                    size="sm"
                    variant={currentEpisode === ep ? 'default' : 'outline'}
                    className={cn('h-8 text-xs rounded-md', currentEpisode === ep && 'bg-primary text-primary-foreground')}
                    onClick={() => {
                      onEpisodeChange(ep)
                      setOpen(false)
                    }}
                  >
                    {ep}
                  </Button>
                )
              })}
            </div>
          </div>
        </div>
      </CollapsibleContent>
    </Collapsible>
  )
}
