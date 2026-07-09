'use client'

import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog'
import { useUIStore } from '@/lib/store'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import Image from 'next/image'
import { X, History, Trash2, Play, CheckCircle2, Clock, RotateCcw } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { toast } from 'sonner'
import { cn } from '@/lib/utils'
import { useEffect, useRef } from 'react'
import { revealChildren } from '@/lib/motion'

export function HistoryModal() {
  const open = useUIStore(s => s.historyOpen)
  const setOpen = useUIStore(s => s.setHistoryOpen)
  const openPlayer = useUIStore(s => s.openPlayer)
  const qc = useQueryClient()
  const contentRef = useRef<HTMLDivElement>(null)

  const { data, isLoading } = useQuery<{ items: any[] }>({
    queryKey: ['history'],
    queryFn: async () => {
      const res = await fetch('/api/history')
      if (!res.ok) return { items: [] }
      return res.json()
    },
    enabled: open,
    staleTime: 10_000,
  })

  const items = data?.items ?? []

  useEffect(() => {
    if (open && contentRef.current) revealChildren(contentRef.current, { y: 12, staggerMs: 50 })
  }, [open, items.length])

  const clearAll = async () => {
    await fetch('/api/history', { method: 'DELETE' })
    toast.success('History cleared')
    qc.invalidateQueries({ queryKey: ['history'] })
    qc.invalidateQueries({ queryKey: ['home'] })
  }

  const removeItem = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation()
    await fetch(`/api/history?id=${id}`, { method: 'DELETE' })
    toast.success('Removed from history')
    qc.invalidateQueries({ queryKey: ['history'] })
    qc.invalidateQueries({ queryKey: ['home'] })
  }

  const markWatched = async (item: any, e: React.MouseEvent) => {
    e.stopPropagation()
    await fetch('/api/history', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        mediaType: item.mediaType,
        tmdbId: item.tmdbId,
        season: item.season,
        episode: item.episode,
        position: item.duration || 1,
        duration: item.duration || 1,
        finished: true,
      }),
    })
    toast.success('Marked as watched')
    qc.invalidateQueries({ queryKey: ['history'] })
    qc.invalidateQueries({ queryKey: ['home'] })
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent showCloseButton={false} className="max-w-3xl w-[95vw] h-[85vh] p-0 gap-0 overflow-hidden glass-strong border border-border/60 rounded-3xl flex flex-col">
        <DialogTitle className="sr-only">Watch History</DialogTitle>
        {/* Header */}
        <div className="px-6 py-4 border-b border-border/60 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <History className="size-5 text-primary" />
            <h2 className="text-h4 font-semibold">Watch History</h2>
            <Badge variant="secondary" className="rounded-full">{items.length}</Badge>
          </div>
          <div className="flex items-center gap-2">
            {items.length > 0 && (
              <Button size="sm" variant="ghost" className="rounded-full text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring" onClick={clearAll}>
                Clear All
              </Button>
            )}
            <Button variant="ghost" size="icon" className="rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring" onClick={() => setOpen(false)}>
              <X className="size-5" />
            </Button>
          </div>
        </div>
        {/* Content */}
        <div ref={contentRef} className="flex-1 overflow-y-auto overflow-x-hidden p-4">
          {isLoading ? (
            <div className="space-y-2">
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="h-20 rounded-xl shimmer" />
              ))}
            </div>
          ) : items.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-20 text-center">
              <div className="size-16 rounded-full bg-muted/50 flex items-center justify-center mb-4">
                <History className="size-8 text-muted-foreground/60" />
              </div>
              <p className="font-medium text-body mb-1">No watch history yet</p>
              <p className="text-body-sm text-muted-foreground max-w-xs">
                Start watching something and it&apos;ll show up here.
              </p>
            </div>
          ) : (
            <div className="space-y-2">
              {items.map((item: any) => (
                <HistoryCard
                  key={item.id}
                  item={item}
                  onPlay={() => { setOpen(false); openPlayer({ type: item.mediaType, id: item.tmdbId, season: item.season ?? undefined, episode: item.episode ?? undefined }) }}
                  onRemove={(e) => removeItem(item.id, e)}
                  onMarkWatched={(e) => markWatched(item, e)}
                />
              ))}
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}

function HistoryCard({ item, onPlay, onRemove, onMarkWatched }: {
  item: any
  onPlay: () => void
  onRemove: (e: React.MouseEvent) => void
  onMarkWatched: (e: React.MouseEvent) => void
}) {
  const { data: title } = useQuery<any>({
    queryKey: ['title', item.mediaType, item.tmdbId],
    queryFn: async () => {
      const res = await fetch(`/api/title/${item.mediaType}/${item.tmdbId}`)
      if (!res.ok) return null
      return res.json()
    },
    staleTime: 10 * 60_000,
  })

  const titleName = title?.title || `TMDB #${item.tmdbId}`
  const poster = title?.posterPath
  const progress = item.duration > 0 ? Math.min(100, Math.round((item.position / item.duration) * 100)) : 0

  return (
    <div
      tabIndex={0}
      role="button"
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault()
          onPlay()
        }
      }}
      onClick={onPlay}
      className={cn(
        'group w-full p-3 rounded-xl border bg-card/60 hover:bg-card cursor-pointer flex items-center gap-3 transition-colors',
        item.finished
          ? 'border-emerald-500/30 opacity-75 hover:opacity-100'
          : 'border-border/60 hover:border-primary/40',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring'
      )}
    >
      {poster ? (
        <div className="w-10 h-14 rounded-md overflow-hidden bg-muted shrink-0 relative">
          <img src={poster} alt={titleName} className="w-full h-full object-cover" />
          {item.finished && (
            <div className="absolute inset-0 bg-emerald-500/20 flex items-center justify-center">
              <CheckCircle2 className="size-4 text-emerald-400" />
            </div>
          )}
        </div>
      ) : (
        <div className="w-10 h-14 rounded-md bg-muted flex items-center justify-center shrink-0">
          <History className="size-4 text-muted-foreground/60" />
        </div>
      )}
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2">
          <p className="font-medium text-body-sm truncate" title={titleName}>{titleName}</p>
          {item.finished && (
            <Badge className="bg-emerald-500/20 text-emerald-400 border-emerald-500/30 text-[9px] py-0 h-4 shrink-0">
              <CheckCircle2 className="size-2.5 mr-0.5" />Watched
            </Badge>
          )}
        </div>
        <div className="flex items-center gap-2 mt-0.5">
          {item.mediaType === 'tv' && (
            <Badge variant="secondary" className="text-[10px] py-0 h-4">S{item.season} E{item.episode}</Badge>
          )}
          <p className="text-xs text-muted-foreground">{new Date(item.watchedAt).toLocaleDateString()}</p>
        </div>
        {!item.finished && item.duration > 0 && (
          <div className="mt-1.5 h-1 bg-muted rounded-full overflow-hidden">
            <div className="h-full bg-gradient-to-r from-primary to-accent" style={{ width: `${progress}%` }} />
          </div>
        )}
        {!item.finished && item.duration === 0 && (
          <p className="text-[10px] text-muted-foreground mt-1">Just started</p>
        )}
        {item.finished && (
          <p className="text-[10px] text-emerald-500/70 mt-1">Completed</p>
        )}
      </div>
      <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity shrink-0">
        {!item.finished ? (
          <button
            onClick={onMarkWatched}
            className="size-8 rounded-full hover:bg-emerald-500/10 flex items-center justify-center text-muted-foreground hover:text-emerald-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            aria-label="Mark as watched"
            title="Mark as watched"
          >
            <CheckCircle2 className="size-4" />
          </button>
        ) : (
          <button
            onClick={(e) => { e.stopPropagation(); onPlay() }}
            className="size-8 rounded-full hover:bg-primary/10 flex items-center justify-center text-muted-foreground hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            aria-label="Rewatch"
            title="Rewatch"
          >
            <RotateCcw className="size-4" />
          </button>
        )}
        <button
          onClick={onRemove}
          className="size-8 rounded-full hover:bg-destructive/10 flex items-center justify-center text-muted-foreground hover:text-destructive focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          aria-label="Remove"
          title="Remove from history"
        >
          <Trash2 className="size-4" />
        </button>
      </div>
      {!item.finished && <Play className="size-4 text-muted-foreground group-hover:text-primary transition-colors shrink-0" />}
    </div>
  )
}
