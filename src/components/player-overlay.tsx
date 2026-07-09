'use client'

import { useUIStore } from '@/lib/store'
import { useQuery } from '@tanstack/react-query'
import { useState, useEffect, useRef, useCallback, useMemo } from 'react'
import { X, Server, Shield, Loader2, AlertTriangle, SkipForward, ListVideo, ChevronDown, KeyRound, ExternalLink, Clock, Play, Sparkles, Keyboard, RotateCcw, RotateCw } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible'
import { toast } from 'sonner'
import { cn } from '@/lib/utils'
import { getSandboxAttribute } from '@/lib/sources'
import { useProgressTracking } from '@/lib/use-progress-tracking'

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
  sandboxMode?: 'full' | 'minimal' | 'none'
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
    setTorrentResults(null)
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
  const [torrentResults, setTorrentResults] = useState<any[] | null>(null)
  const [resolvingTorrent, setResolvingTorrent] = useState<string | null>(null)

  const resolveSource = useCallback(async (source: Source) => {
    if (source.tier === 'debrid') {
      setResolving(true)
      setResolveError(null)
      setResolvedStream(null)
      setTorrentResults(null)
      try {
        // Step 1: search for torrents via the user's configured scraper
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
          throw new Error('No torrents found for this title. Try a different scraper or query.')
        }
        // Show the list for the user to pick (sorted by seeders)
        const sorted = searchData.results.sort((a: any, b: any) => b.seeders - a.seeders)
        setTorrentResults(sorted)
      } catch (e: any) {
        setResolveError(e.message)
        toast.error(e.message)
      } finally {
        setResolving(false)
      }
    } else if (source.tier === 'scraper') {
      setResolveError('Scraper endpoints require manual configuration. Coming soon.')
      toast.info('Scraper integration coming soon - use embed or debrid sources for now.')
    }
  }, [data])

  // Pick a specific torrent and resolve it via the debrid provider
  const pickTorrent = useCallback(async (torrent: any) => {
    if (!selectedSource?.provider) return
    setResolvingTorrent(torrent.infoHash)
    setResolveError(null)
    try {
      const resolveRes = await fetch('/api/debrid/resolve', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          provider: selectedSource.provider,
          infoHash: torrent.infoHash,
          magnet: torrent.magnet,
        }),
      })
      if (!resolveRes.ok) {
        const e = await resolveRes.json().catch(() => ({}))
        throw new Error(e.error || 'Resolve failed')
      }
      const resolveData = await resolveRes.json()
      setResolvedStream(resolveData.stream.url)
      setTorrentResults(null)
      toast.success(`Streaming via ${selectedSource.provider}: ${torrent.title.slice(0, 40)}`)
    } catch (e: any) {
      setResolveError(e.message)
      toast.error(e.message)
    } finally {
      setResolvingTorrent(null)
    }
  }, [selectedSource])

  // Auto-resolve when a debrid source is selected
  useEffect(() => {
    if (selectedSource?.tier === 'debrid' && !resolvedStream && !resolving && !resolveError && !torrentResults) {
      resolveSource(selectedSource)
    }
    if (selectedSource?.tier === 'embed' && selectedSource.url) {
      setResolvedStream(null) // embeds play in iframe
    }
  }, [selectedSource, resolvedStream, resolving, resolveError, torrentResults, resolveSource])

  // Progress tracking - record to watch history for "Continue Watching"
  // Use safe defaults when player is null so hook order is stable.
  const pType = player?.type ?? 'movie'
  const pId = player?.id ?? 0
  const { markStarted, registerVideo } = useProgressTracking({
    mediaType: pType,
    tmdbId: pId,
    season: pType === 'tv' ? season : undefined,
    episode: pType === 'tv' ? episode : undefined,
    sourceUsed: selectedSource?.key,
    enabled: !!player && !!selectedSource,
  })

  // "Up Next" - for TV shows, fetch season data to determine the next episode
  const [showUpNext, setShowUpNext] = useState(false)
  const { data: tvSeasonData } = useQuery<any>({
    queryKey: ['title', 'tv', pId],
    queryFn: async () => {
      const res = await fetch(`/api/title/tv/${pId}`)
      if (!res.ok) return null
      return res.json()
    },
    enabled: pType === 'tv' && !!player,
    staleTime: 5 * 60_000,
  })

  // Determine next episode
  const nextEpisode = useMemo(() => {
    if (pType !== 'tv' || !tvSeasonData?.seasons) return null
    const currentSeason = tvSeasonData.seasons.find((s: any) => s.seasonNumber === season)
    if (!currentSeason) return null
    const nextEpNum = (episode ?? 1) + 1
    // If next episode exists in current season
    if (nextEpNum <= currentSeason.episodeCount) {
      return { season, episode: nextEpNum, title: tvSeasonData.title }
    }
    // Otherwise, move to next season's episode 1
    const nextSeason = tvSeasonData.seasons.find((s: any) => s.seasonNumber === season + 1)
    if (nextSeason) {
      return { season: season + 1, episode: 1, title: tvSeasonData.title }
    }
    return null
  }, [pType, tvSeasonData, season, episode])

  const playNextEpisode = useCallback(() => {
    if (!nextEpisode) return
    setSeason(nextEpisode.season)
    setEpisode(nextEpisode.episode)
    setSelectedSourceKey(null)
    setResolvedStream(null)
    setResolveError(null)
    setTorrentResults(null)
    setShowUpNext(false)
  }, [nextEpisode, setSeason, setEpisode, setSelectedSourceKey, setResolvedStream, setResolveError])

  // Mark "started watching" once a source is selected
  useEffect(() => {
    if (selectedSource) markStarted()
  }, [selectedSource?.key, markStarted])

  if (!player) return null

  return (
    <div className="fixed inset-0 z-[100] bg-background flex flex-col">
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
          {selectedSource?.tier === 'debrid' && resolvedStream && (
            <Popover>
              <PopoverTrigger asChild>
                <Button variant="ghost" size="icon" className="rounded-full hover:bg-white/5" aria-label="Keyboard shortcuts">
                  <Keyboard className="size-4" />
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-64 p-3" align="end">
                <div className="space-y-2">
                  <p className="text-overline text-muted-foreground font-semibold">Keyboard Shortcuts</p>
                  <div className="space-y-1.5 text-xs">
                    {[
                      ['Space / K', 'Play / Pause'],
                      ['F', 'Fullscreen'],
                      ['M', 'Mute'],
                      ['← / →', 'Seek ±10s'],
                      ['↑ / ↓', 'Volume ±10%'],
                      ['0-9', 'Jump to 0% to 90%'],
                    ].map(([key, label]) => (
                      <div key={key} className="flex items-center justify-between">
                        <span className="text-muted-foreground">{label}</span>
                        <kbd className="px-1.5 py-0.5 rounded bg-muted font-mono text-[10px] border border-border">{key}</kbd>
                      </div>
                    ))}
                  </div>
                </div>
              </PopoverContent>
            </Popover>
          )}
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
            <EmbedPlayer url={selectedSource.url} sandboxMode={selectedSource.sandboxMode} />
          ) : selectedSource.tier === 'debrid' ? (
            <DebridPlayer
              streamUrl={resolvedStream}
              resolving={resolving}
              error={resolveError}
              provider={selectedSource.provider}
              registerVideo={registerVideo}
              torrentResults={torrentResults}
              resolvingTorrent={resolvingTorrent}
              onPickTorrent={pickTorrent}
              showUpNext={showUpNext}
              nextEpisode={nextEpisode}
              onPlayNext={playNextEpisode}
              onDismissUpNext={() => setShowUpNext(false)}
              onEnded={() => {
                if (nextEpisode) setShowUpNext(true)
              }}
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
            <div className="flex-1 overflow-y-auto">
              <div className="p-3 space-y-2">
                {data?.sources.map((source, idx) => (
                  <SourceCard
                    key={source.key}
                    source={source}
                    active={source.key === selectedSourceKey}
                    recommended={idx === 0 && source.tier === 'embed'}
                    onSelect={() => {
                      setSelectedSourceKey(source.key)
                      setResolvedStream(null)
                      setResolveError(null)
                      setTorrentResults(null)
                    }}
                  />
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

function EmbedPlayer({ url, sandboxMode }: { url: string; sandboxMode?: 'full' | 'minimal' | 'none' }) {
  const sandbox = getSandboxAttribute(sandboxMode)
  return (
    <iframe
      key={url}
      src={url}
      className="w-full h-full border-0"
      {...(sandbox ? { sandbox } : {})}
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
  registerVideo,
  torrentResults,
  resolvingTorrent,
  onPickTorrent,
  showUpNext,
  nextEpisode,
  onPlayNext,
  onDismissUpNext,
  onEnded,
}: {
  streamUrl: string | null
  resolving: boolean
  error: string | null
  provider?: string
  registerVideo?: (el: HTMLVideoElement | null) => void
  torrentResults: any[] | null
  resolvingTorrent: string | null
  onPickTorrent: (t: any) => void
  showUpNext: boolean
  nextEpisode: any
  onPlayNext: () => void
  onDismissUpNext: () => void
  onEnded: () => void
}) {
  const videoRef = useRef<HTMLVideoElement>(null)

  useEffect(() => {
    if (!streamUrl || !videoRef.current) return
    videoRef.current.src = streamUrl
    videoRef.current.play().catch(() => {/* user gesture required */})
  }, [streamUrl])

  // Register the video element with the progress-tracking hook
  useEffect(() => {
    if (registerVideo) registerVideo(videoRef.current)
    return () => { if (registerVideo) registerVideo(null) }
  }, [registerVideo, streamUrl])

  // Keyboard shortcuts for the debrid video player
  useEffect(() => {
    if (!streamUrl) return
    const onKey = (e: KeyboardEvent) => {
      const v = videoRef.current
      if (!v) return
      // Don't intercept if user is typing in an input
      const tag = (e.target as HTMLElement)?.tagName
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return

      switch (e.key) {
        case ' ':
        case 'k':
          e.preventDefault()
          if (v.paused) v.play().catch(() => {})
          else v.pause()
          break
        case 'f':
          e.preventDefault()
          if (document.fullscreenElement) document.exitFullscreen()
          else v.requestFullscreen?.().catch(() => {})
          break
        case 'm':
          e.preventDefault()
          v.muted = !v.muted
          break
        case 'ArrowLeft':
          e.preventDefault()
          v.currentTime = Math.max(0, v.currentTime - 10)
          break
        case 'ArrowRight':
          e.preventDefault()
          v.currentTime = Math.min(v.duration || 0, v.currentTime + 10)
          break
        case 'ArrowUp':
          e.preventDefault()
          v.volume = Math.min(1, v.volume + 0.1)
          break
        case 'ArrowDown':
          e.preventDefault()
          v.volume = Math.max(0, v.volume - 0.1)
          break
        case '0': case '1': case '2': case '3': case '4':
        case '5': case '6': case '7': case '8': case '9':
          e.preventDefault()
          if (v.duration) v.currentTime = (parseInt(e.key) / 10) * v.duration
          break
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [streamUrl])

  // State 1: searching for torrents
  if (resolving && !torrentResults) {
    return (
      <div className="flex flex-col items-center gap-4 text-muted-foreground p-8">
        <Loader2 className="size-10 animate-spin text-primary" />
        <p className="text-body">Searching torrents via {provider}…</p>
        <p className="text-xs text-muted-foreground max-w-sm text-center">
          Querying your configured scraper for cached torrents. This usually takes 2-5 seconds.
        </p>
      </div>
    )
  }

  // State 2: show torrent picker
  if (torrentResults && !streamUrl) {
    return (
      <div className="w-full h-full overflow-y-auto bg-background">
        <div className="max-w-3xl mx-auto p-6">
          <div className="flex items-center gap-3 mb-4">
            <KeyRound className="size-6 text-primary" />
            <div>
              <h3 className="text-h4 font-semibold">Pick a torrent</h3>
              <p className="text-xs text-muted-foreground">
                {torrentResults.length} results from your scraper · resolving via {provider}
              </p>
            </div>
          </div>
          <div className="space-y-2">
            {torrentResults.map((t, i) => (
              <button
                key={t.infoHash + i}
                onClick={() => onPickTorrent(t)}
                disabled={resolvingTorrent !== null}
                className={cn(
                  'w-full p-3 rounded-xl border text-left transition-all',
                  'bg-card/60 border-border/60 hover:border-primary/40 hover:bg-card',
                  'disabled:opacity-50 disabled:cursor-not-allowed'
                )}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-body-sm truncate">{t.title}</p>
                    <div className="flex items-center gap-3 mt-1 text-xs text-muted-foreground">
                      <span className="text-emerald-500 font-medium">↑ {t.seeders}</span>
                      <span>↓ {t.leechers}</span>
                      <span>{formatBytes(t.size)}</span>
                      {t.indexer && <span className="text-muted-foreground/60">· {t.indexer}</span>}
                    </div>
                  </div>
                  {resolvingTorrent === t.infoHash ? (
                    <Loader2 className="size-4 animate-spin text-primary shrink-0" />
                  ) : (
                    <Play className="size-4 text-primary shrink-0" />
                  )}
                </div>
              </button>
            ))}
          </div>
        </div>
      </div>
    )
  }

  // State 3: error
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

  // State 4: no stream yet, no torrents, no error - prompt
  if (!streamUrl) {
    return (
      <div className="flex flex-col items-center gap-3 text-muted-foreground p-8">
        <KeyRound className="size-8" />
        <p>Configure your debrid provider in Settings to resolve direct streams.</p>
      </div>
    )
  }

  // State 5: playing
  return (
    <div className="relative w-full h-full group/player">
      <video
        ref={videoRef}
        controls
        autoPlay
        className="w-full h-full"
        playsInline
        onEnded={onEnded}
        onDoubleClick={() => {
          const v = videoRef.current
          if (!v) return
          if (document.fullscreenElement) document.exitFullscreen()
          else v.requestFullscreen?.().catch(() => {})
        }}
      />
      {/* Skip Intro / Skip Credits buttons - appear on hover, bottom-right above controls */}
      <div className="absolute bottom-20 right-4 flex gap-2 opacity-0 group-hover/player:opacity-100 transition-opacity duration-150 pointer-events-none">
        <button
          onClick={() => {
            const v = videoRef.current
            if (v) v.currentTime = Math.max(0, v.currentTime - 30)
          }}
          className="px-3 py-1.5 rounded-lg bg-black/70 backdrop-blur-md text-white text-xs font-medium hover:bg-black/90 border border-white/20 transition-colors pointer-events-auto flex items-center gap-1"
          aria-label="Skip back 30s"
        >
          <RotateCcw className="size-3" />
          -30s
        </button>
        <button
          onClick={() => {
            const v = videoRef.current
            if (v) v.currentTime = Math.min(v.duration || 0, v.currentTime + 30)
          }}
          className="px-3 py-1.5 rounded-lg bg-black/70 backdrop-blur-md text-white text-xs font-medium hover:bg-black/90 border border-white/20 transition-colors pointer-events-auto flex items-center gap-1"
          aria-label="Skip forward 30s"
        >
          +30s
          <RotateCw className="size-3" />
        </button>
      </div>
      {/* Up Next overlay - shown when the current episode ends */}
      {showUpNext && nextEpisode && (
        <div className="absolute inset-0 bg-background/90 backdrop-blur-md flex items-center justify-center animate-fade-in-up">
          <div className="max-w-md w-full mx-4 p-6 rounded-2xl bg-card border border-border shadow-2xl">
            <div className="flex items-center gap-2 mb-3 text-primary">
              <SkipForward className="size-5" />
              <span className="text-overline font-semibold">Up Next</span>
            </div>
            <h3 className="text-h4 font-semibold mb-1">{nextEpisode.title}</h3>
            <p className="text-body-sm text-muted-foreground mb-5">
              Season {nextEpisode.season} · Episode {nextEpisode.episode}
            </p>
            <div className="flex items-center gap-2">
              <Button
                className="rounded-full shadow-gold hover:scale-105 transition-transform"
                onClick={onPlayNext}
              >
                <Play className="size-4 fill-primary-foreground mr-1" />
                Play Next
              </Button>
              <Button
                variant="ghost"
                className="rounded-full"
                onClick={onDismissUpNext}
              >
                Dismiss
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

function formatBytes(bytes: number): string {
  if (!bytes) return '?'
  const units = ['B', 'KB', 'MB', 'GB', 'TB']
  let i = 0
  let n = bytes
  while (n >= 1024 && i < units.length - 1) { n /= 1024; i++ }
  return `${n.toFixed(1)} ${units[i]}`
}

function SourceCard({
  source,
  active,
  onSelect,
  recommended,
}: {
  source: Source
  active: boolean
  onSelect: () => void
  recommended?: boolean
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
        'w-full p-3 rounded-xl border text-left transition-colors duration-100 group/card',
        active
          ? 'bg-primary/10 border-primary/40 shadow-gold'
          : 'bg-card/60 border-border/40 hover:border-primary/30 hover:bg-card'
      )}
    >
      <div className="flex items-center gap-2 mb-1">
        <span className={tierColor}>{tierIcon}</span>
        <span className="font-medium text-body-sm flex-1 truncate">{source.name}</span>
        {recommended && (
          <Badge className="text-[9px] py-0 h-4 px-1.5 bg-accent/20 text-accent border-accent/30" variant="outline">
            <Sparkles className="size-2.5 mr-0.5" />BEST
          </Badge>
        )}
        {active && <span className="size-2 rounded-full bg-primary animate-pulse" />}
      </div>
      <div className="flex items-center gap-1.5 flex-wrap">
        <Badge variant="outline" className="text-[10px] py-0 h-4">{tierLabel}</Badge>
        {source.qualities?.map(q => (
          <Badge key={q} variant="secondary" className="text-[10px] py-0 h-4">{q}</Badge>
        ))}
        {source.sandboxMode === 'minimal' && (
          <Badge variant="outline" className="text-[9px] py-0 h-4 text-muted-foreground/70">
            <Shield className="size-2.5 mr-0.5" />sandbox
          </Badge>
        )}
      </div>
      {source.description && (
        <p className="text-[11px] text-muted-foreground mt-1.5 line-clamp-2 group-hover/card:text-muted-foreground/80 transition-colors">{source.description}</p>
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

  // Fetch episodes for the currently selected season (separate query for reactivity)
  const { data: seasonData } = useQuery<any>({
    queryKey: ['season', tvId, currentSeason],
    queryFn: async () => {
      const res = await fetch(`/api/title/tv/${tvId}?season=${currentSeason}`)
      if (!res.ok) throw new Error()
      return res.json()
    },
    staleTime: 5 * 60_000,
  })

  const seasons = data?.seasons ?? []
  const episodes = seasonData?.episodes ?? []

  return (
    <Collapsible open={open} onOpenChange={setOpen}>
      <CollapsibleTrigger asChild>
        <Button variant="ghost" size="sm" className="rounded-full hover:bg-white/5 gap-2">
          <ListVideo className="size-4" />
          S{currentSeason}·E{currentEpisode}
          <ChevronDown className={cn('size-3 transition-transform', open && 'rotate-180')} />
        </Button>
      </CollapsibleTrigger>
      <CollapsibleContent>
        <div className="absolute top-[60px] right-4 sm:right-6 z-50 w-96 max-w-[calc(100vw-2rem)] bg-popover border border-border rounded-xl shadow-2xl overflow-hidden">
          {/* Season selector */}
          <div className="p-3 border-b border-border/60">
            <p className="text-overline text-muted-foreground mb-2">Season</p>
            <div className="flex flex-wrap gap-1 max-h-24 overflow-y-auto">
              {seasons.map((s: any) => (
                <button
                  key={s.seasonNumber}
                  className={cn(
                    'px-2.5 py-1 text-xs font-medium rounded-md transition-all',
                    currentSeason === s.seasonNumber
                      ? 'bg-primary text-primary-foreground'
                      : 'bg-background border border-border text-muted-foreground hover:text-foreground hover:border-primary/30'
                  )}
                  onClick={() => onSeasonChange(s.seasonNumber)}
                >
                  {s.seasonNumber}
                </button>
              ))}
            </div>
          </div>
          {/* Episode list with stills + titles */}
          <div className="max-h-[50vh] overflow-y-auto">
            {episodes.length === 0 ? (
              <div className="p-6 text-center text-muted-foreground text-sm">
                <Loader2 className="size-5 animate-spin mx-auto mb-2" />
                Loading episodes…
              </div>
            ) : (
              episodes.map((ep: any) => (
                <button
                  key={ep.id}
                  onClick={() => {
                    onEpisodeChange(ep.episodeNumber)
                    setOpen(false)
                  }}
                  className={cn(
                    'w-full flex items-center gap-3 p-2.5 text-left transition-colors border-b border-border/40 last:border-0',
                    currentEpisode === ep.episodeNumber
                      ? 'bg-primary/10'
                      : 'hover:bg-muted/60'
                  )}
                >
                  {/* Episode still thumbnail */}
                  <div className="relative w-20 h-12 rounded-md overflow-hidden bg-muted shrink-0">
                    {ep.stillPath ? (
                      <img
                        src={ep.stillPath}
                        alt={ep.name}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-[10px] text-muted-foreground">
                        E{ep.episodeNumber}
                      </div>
                    )}
                    {currentEpisode === ep.episodeNumber && (
                      <div className="absolute inset-0 bg-primary/20 flex items-center justify-center">
                        <Play className="size-4 text-primary fill-primary" />
                      </div>
                    )}
                  </div>
                  {/* Episode info */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-0.5">
                      <span className="text-xs font-bold text-primary shrink-0">E{ep.episodeNumber}</span>
                      <span className="text-xs font-medium truncate">{ep.name}</span>
                    </div>
                    {ep.overview && (
                      <p className="text-[10px] text-muted-foreground line-clamp-1">{ep.overview}</p>
                    )}
                    {ep.airDate && (
                      <p className="text-[9px] text-muted-foreground/60 mt-0.5">{ep.airDate}</p>
                    )}
                  </div>
                </button>
              ))
            )}
          </div>
        </div>
      </CollapsibleContent>
    </Collapsible>
  )
}
