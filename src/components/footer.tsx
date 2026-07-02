'use client'

import { Skull, Github, Shield, Heart, ArrowUp, Bookmark, History, Sparkles } from 'lucide-react'
import { FooterLinks } from '@/components/footer-links'
import { useQuery } from '@tanstack/react-query'
import { useState, useEffect } from 'react'
import { cn } from '@/lib/utils'

export function Footer() {
  // Fetch watchlist + history counts for the stats display
  const { data: watchlistData } = useQuery<{ items: any[] }>({
    queryKey: ['watchlist'],
    queryFn: async () => {
      const res = await fetch('/api/watchlist')
      if (!res.ok) return { items: [] }
      return res.json()
    },
    staleTime: 60_000,
  })
  const { data: historyData } = useQuery<{ items: any[] }>({
    queryKey: ['history'],
    queryFn: async () => {
      const res = await fetch('/api/history')
      if (!res.ok) return { items: [] }
      return res.json()
    },
    staleTime: 60_000,
  })

  const watchlistCount = watchlistData?.items?.length ?? 0
  const historyCount = historyData?.items?.length ?? 0

  return (
    <footer className="mt-auto border-t border-border/60 bg-card/40 backdrop-blur-sm">
      <div className="max-w-screen-2xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
          <div className="col-span-2 md:col-span-1">
            <div className="flex items-center gap-2 mb-3">
              <span className="flex size-7 items-center justify-center rounded-md bg-gradient-to-br from-primary to-accent">
                <Skull className="size-4 text-primary-foreground" />
              </span>
              <span className="font-display font-semibold text-gradient-gold">Corsayer</span>
            </div>
            <p className="text-body-sm text-muted-foreground leading-relaxed mb-3">
              Pirate streaming, liberated. Multi-server playback, debrid integration, and immortal self-hosted scrapers.
            </p>
            {/* Quick stats */}
            <div className="flex items-center gap-3 text-xs">
              <span className="flex items-center gap-1 text-muted-foreground">
                <Bookmark className="size-3 text-primary" />
                {watchlistCount} saved
              </span>
              <span className="flex items-center gap-1 text-muted-foreground">
                <History className="size-3 text-accent" />
                {historyCount} watched
              </span>
            </div>
          </div>

          <div>
            <h4 className="text-overline text-muted-foreground mb-3">Browse</h4>
            <ul className="space-y-2 text-body-sm">
              <FooterLinks section="home" label="Home" />
              <FooterLinks section="movies" label="Movies" />
              <FooterLinks section="tv" label="TV Shows" />
              <FooterLinks section="anime" label="Anime" />
              <FooterLinks section="trending" label="Trending" />
            </ul>
          </div>

          <div>
            <h4 className="text-overline text-muted-foreground mb-3">Sources</h4>
            <ul className="space-y-2 text-body-sm">
              <FooterLinks settings label="VidLink.pro" />
              <FooterLinks settings label="ApiPlayer.ru" />
              <FooterLinks settings label="WFS.lol" />
              <FooterLinks settings label="Debrid Providers" />
              <FooterLinks settings label="Scraper Endpoints" />
            </ul>
          </div>

          <div>
            <h4 className="text-overline text-muted-foreground mb-3">Legal</h4>
            <ul className="space-y-2 text-body-sm">
              <li className="flex items-start gap-2 text-muted-foreground">
                <Shield className="size-3.5 mt-0.5 shrink-0 text-accent" />
                <span>Corsayer does not host content. It aggregates publicly-available embeds and user-configured debrid endpoints.</span>
              </li>
              <li className="flex items-center gap-2 text-muted-foreground">
                <Github className="size-3.5" />
                <span>Open-source under MIT</span>
              </li>
              <li className="flex items-center gap-2 text-muted-foreground">
                <Sparkles className="size-3.5 text-primary" />
                <span>Powered by TMDB</span>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-8 pt-6 border-t border-border/40 flex flex-col sm:flex-row items-center justify-between gap-3">
          <p className="text-caption text-muted-foreground">
            © {new Date().getFullYear()} Corsayer. For educational use only.
          </p>
          <p className="text-caption text-muted-foreground flex items-center gap-1.5">
            Built with <Heart className="size-3 text-destructive fill-destructive" /> by privateers
          </p>
        </div>
      </div>

      {/* Back to top button */}
      <BackToTop />
    </footer>
  )
}

/** Floating "back to top" button that appears when scrolled down */
function BackToTop() {
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    const onScroll = () => setVisible(window.scrollY > 600)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  if (!visible) return null

  return (
    <button
      onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
      className={cn(
        'fixed bottom-6 right-6 z-40 size-11 rounded-full',
        'bg-primary text-primary-foreground shadow-gold',
        'flex items-center justify-center',
        'hover:bg-primary/90 hover:scale-105 active:scale-95',
        'transition-all duration-150',
        'animate-fade-in-scale'
      )}
      aria-label="Back to top"
    >
      <ArrowUp className="size-5" />
    </button>
  )
}
