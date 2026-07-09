'use client'

import { ArrowUp } from 'lucide-react'
import { FooterLinks } from '@/components/footer-links'
import { useEffect, useState } from 'react'
import { useReveal } from '@/hooks/use-reveal'
import { prefersReducedMotion } from '@/lib/motion'
import { useUIStore } from '@/lib/store'
import { cn } from '@/lib/utils'
import { CompassMark } from '@/components/compass-mark'

export function Footer() {
  const revealRef = useReveal<HTMLElement>({ y: 16, staggerMs: 60 })
  const setShortcutsOpen = useUIStore(s => s.setShortcutsOpen)

  return (
    <footer ref={revealRef} className="mt-auto bg-card">
      <div className="mx-auto max-w-screen-2xl px-4 py-10 sm:px-6 lg:px-8 lg:py-12">
        <div className="grid gap-10 lg:grid-cols-[minmax(0,0.95fr)_minmax(0,1.35fr)] lg:items-start">
          <div className="max-w-sm space-y-4">
            <div className="flex items-center gap-3">
              <span className="flex size-9 items-center justify-center rounded-md border border-primary/20 bg-primary/10 text-primary">
                <CompassMark size={28} variant="badge" />
              </span>
              <span className="font-display text-lg font-semibold text-foreground">Corsayer</span>
            </div>
            <p className="text-body-sm leading-relaxed text-muted-foreground">
              An open-source, self-hosted media center for discovering, tracking, and watching movies and TV shows.
            </p>
          </div>

          <div className="grid gap-8 sm:grid-cols-2">
            <div>
              <h4 className="mb-3 text-overline text-muted-foreground">Browse</h4>
              <ul className="space-y-2 text-body-sm">
                <FooterLinks section="home" label="Home" />
                <FooterLinks section="movies" label="Movies" />
                <FooterLinks section="tv" label="TV Shows" />
                <FooterLinks section="anime" label="Anime" />
                <FooterLinks section="trending" label="Trending" />
              </ul>
            </div>

            <div>
              <h4 className="mb-3 text-overline text-muted-foreground">Sources</h4>
              <ul className="space-y-2 text-body-sm">
                <FooterLinks settings label="Streaming Sources" />
                <FooterLinks settings label="Cloud Storage" />
                <FooterLinks settings label="Scraper Endpoints" />
              </ul>
            </div>
          </div>
        </div>

        <div className="mt-8 border-t border-border/40 pt-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-caption text-muted-foreground">
            © {new Date().getFullYear()} Corsayer. Open-source under the MIT License.
          </p>
          <button
            type="button"
            onClick={() => setShortcutsOpen(true)}
            className="text-caption text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-card"
          >
            Press ? for shortcuts
          </button>
        </div>
      </div>

      <BackToTop />
    </footer>
  )
}

function BackToTop() {
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    const sentinel = document.createElement('div')
    sentinel.setAttribute('aria-hidden', 'true')
    sentinel.style.position = 'absolute'
    sentinel.style.top = '0'
    sentinel.style.left = '0'
    sentinel.style.width = '1px'
    sentinel.style.height = '1px'
    sentinel.style.pointerEvents = 'none'
    sentinel.style.opacity = '0'
    document.body.appendChild(sentinel)

    const observer = new IntersectionObserver(([entry]) => {
      setVisible(!entry.isIntersecting)
    })
    observer.observe(sentinel)

    return () => {
      observer.disconnect()
      sentinel.remove()
    }
  }, [])

  if (!visible) return null

  return (
    <button
      onClick={() =>
        window.scrollTo({
          top: 0,
          behavior: prefersReducedMotion() ? 'auto' : 'smooth',
        })
      }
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
