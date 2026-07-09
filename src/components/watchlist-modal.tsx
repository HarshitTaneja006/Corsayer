'use client'

import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog'
import { useUIStore } from '@/lib/store'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import Image from 'next/image'
import { X, Bookmark, Trash2, Play, CheckSquare, Square } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'
import { cn } from '@/lib/utils'
import { revealChildren } from '@/lib/motion'

export function WatchlistModal() {
  const open = useUIStore(s => s.watchlistOpen)
  const setOpen = useUIStore(s => s.setWatchlistOpen)
  const openTitleDetail = useUIStore(s => s.openTitleDetail)
  const openPlayer = useUIStore(s => s.openPlayer)
  const qc = useQueryClient()
  const [selected, setSelected] = useState<Set<string>>(new Set())
  const contentRef = useRef<HTMLDivElement>(null)

  const { data, isLoading } = useQuery<{ items: any[] }>({
    queryKey: ['watchlist'],
    queryFn: async () => {
      const res = await fetch('/api/watchlist')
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

  const toggleSelect = (key: string) => {
    setSelected(prev => {
      const next = new Set(prev)
      if (next.has(key)) next.delete(key)
      else next.add(key)
      return next
    })
  }

  const removeSelected = async () => {
    for (const key of selected) {
      const [mediaType, tmdbId] = key.split(':')
      await fetch(`/api/watchlist?mediaType=${mediaType}&tmdbId=${tmdbId}`, { method: 'DELETE' })
    }
    toast.success(`Removed ${selected.size} item(s)`)
    setSelected(new Set())
    qc.invalidateQueries({ queryKey: ['watchlist'] })
    qc.invalidateQueries({ queryKey: ['home'] })
  }

  const clearAll = async () => {
    for (const item of items) {
      await fetch(`/api/watchlist?mediaType=${item.mediaType}&tmdbId=${item.tmdbId}`, { method: 'DELETE' })
    }
    toast.success('Watchlist cleared')
    setSelected(new Set())
    qc.invalidateQueries({ queryKey: ['watchlist'] })
    qc.invalidateQueries({ queryKey: ['home'] })
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent showCloseButton={false} className="max-w-4xl w-[95vw] h-[85vh] p-0 gap-0 overflow-hidden glass-strong border border-border/60 rounded-3xl flex flex-col">
        <DialogTitle className="sr-only">My Watchlist</DialogTitle>
        {/* Header */}
        <div className="px-6 py-4 border-b border-border/60 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <Bookmark className="size-5 text-primary" />
            <h2 className="text-h4 font-semibold">My Watchlist</h2>
            <Badge variant="secondary" className="rounded-full">{items.length}</Badge>
          </div>
          <div className="flex items-center gap-2">
            {selected.size > 0 && (
              <Button size="sm" variant="outline" className="rounded-full gap-1.5 text-destructive border-destructive/30 hover:bg-destructive/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring" onClick={removeSelected}>
                <Trash2 className="size-3.5" />
                Remove ({selected.size})
              </Button>
            )}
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
        <div ref={contentRef} className="flex-1 overflow-y-auto overflow-x-hidden p-6">
          {isLoading ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
              {Array.from({ length: 8 }).map((_, i) => (
                <div key={i} className="aspect-poster rounded-xl shimmer" />
              ))}
            </div>
          ) : items.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-20 text-center">
              <div className="size-16 rounded-full bg-muted/50 flex items-center justify-center mb-4">
                <Bookmark className="size-8 text-muted-foreground/60" />
              </div>
              <p className="font-medium text-body mb-1">Your watchlist is empty</p>
              <p className="text-body-sm text-muted-foreground max-w-xs">
                Click the + button on any poster to save it here for later.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
              {items.map((item: any) => {
                const key = `${item.mediaType}:${item.tmdbId}`
                const isSelected = selected.has(key)
                return (
                  <WatchlistCard
                    key={key}
                    item={item}
                    isSelected={isSelected}
                    onToggleSelect={() => toggleSelect(key)}
                    onOpen={() => { setOpen(false); openTitleDetail(item.mediaType, item.tmdbId) }}
                    onPlay={() => { setOpen(false); openPlayer({ type: item.mediaType, id: item.tmdbId }) }}
                  />
                )
              })}
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}

function WatchlistCard({ item, isSelected, onToggleSelect, onOpen, onPlay }: {
  item: any
  isSelected: boolean
  onToggleSelect: () => void
  onOpen: () => void
  onPlay: () => void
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
  const year = title?.year
  const rating = title?.voteAverage

  return (
    <div
      tabIndex={0}
      role="button"
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault()
          onOpen()
        }
      }}
      className={cn(
        'group relative rounded-xl overflow-hidden bg-card border transition-colors cursor-pointer',
        isSelected ? 'border-primary ring-2 ring-primary/30' : 'border-border/40 hover:border-primary/40',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring'
      )}
      onClick={onOpen}
    >
      <div className="aspect-poster relative bg-muted">
        {poster ? (
          <Image src={poster} alt={titleName} fill sizes="200px" className="object-cover" unoptimized />
        ) : (
          <div className="absolute inset-0 flex items-center justify-center text-muted-foreground p-2 text-center text-sm">{titleName}</div>
        )}
        {/* Select checkbox */}
        <button
          onClick={(e) => { e.stopPropagation(); onToggleSelect() }}
          className="absolute top-2 left-2 size-6 rounded-md bg-black/60 backdrop-blur-md flex items-center justify-center z-10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          aria-label="Select"
        >
          {isSelected ? <CheckSquare className="size-4 text-primary" /> : <Square className="size-4 text-white/60" />}
        </button>
        {/* Play overlay */}
        <button
          type="button"
          onClick={(e) => { e.stopPropagation(); onPlay() }}
          aria-label="Play"
          className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 flex items-center justify-center focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <span className="size-10 rounded-full bg-primary/90 flex items-center justify-center shadow-gold">
            <Play className="size-4 text-primary-foreground fill-primary-foreground ml-0.5" />
          </span>
        </button>
      </div>
      <div className="p-2">
        <p className="text-body-sm font-medium truncate">{titleName}</p>
        <div className="flex items-center gap-1.5 mt-0.5">
          {year && <p className="text-[11px] text-muted-foreground">{year}</p>}
          <Badge variant="outline" className="text-[9px] py-0 h-3.5">{item.mediaType === 'tv' ? 'TV' : 'Movie'}</Badge>
          {rating > 0 && <p className="text-[10px] text-muted-foreground">★ {rating.toFixed(1)}</p>}
        </div>
      </div>
    </div>
  )
}
