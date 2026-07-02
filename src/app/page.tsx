'use client'

import { useQuery } from '@tanstack/react-query'
import { HeroBanner, HeroSkeleton, type HeroSlide } from '@/components/hero-banner'
import { CarouselRow, type CarouselItem } from '@/components/carousel'
import { TrendingUp, Film, Tv, Star, Flame, ContinueWatchingIcon } from '@/components/icons'
import { Button } from '@/components/ui/button'
import { ChevronRight } from 'lucide-react'
import { useUIStore } from '@/lib/store'

interface HomeData {
  hero: (CarouselItem & { overview: string; backdropPath: string })[]
  trending: CarouselItem[]
  trendingMovies: CarouselItem[]
  trendingTv: CarouselItem[]
  popularMovies: CarouselItem[]
  popularTv: CarouselItem[]
  topRatedMovies: CarouselItem[]
  topRatedTv: CarouselItem[]
}

export default function Home() {
  const setSettingsOpen = useUIStore(s => s.setSettingsOpen)
  const { data, isLoading, error } = useQuery<HomeData>({
    queryKey: ['home'],
    queryFn: async () => {
      const res = await fetch('/api/home')
      if (!res.ok) throw new Error('Failed to load home data')
      return res.json()
    },
    staleTime: 5 * 60_000,
  })

  if (isLoading) {
    return (
      <div className="flex-1">
        <HeroSkeleton />
        <div className="space-y-10 py-10">
          {[1, 2, 3].map(i => (
            <div key={i}>
              <div className="h-7 w-48 rounded shimmer mb-4 mx-4 sm:mx-6 lg:mx-8" />
              <div className="flex gap-4 overflow-hidden px-4 sm:px-6 lg:px-8">
                {Array.from({ length: 8 }).map((_, j) => (
                  <div key={j} className="w-40 sm:w-44 shrink-0 rounded-xl overflow-hidden bg-card border border-border/40">
                    <div className="aspect-poster shimmer" />
                    <div className="p-2.5 space-y-1.5">
                      <div className="h-3 w-3/4 rounded shimmer" />
                      <div className="h-2.5 w-1/3 rounded shimmer" />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    )
  }

  if (error || !data) {
    return (
      <div className="flex-1 flex items-center justify-center p-8">
        <div className="text-center max-w-md">
          <h2 className="text-h3 font-semibold mb-2">Couldn&apos;t load the deck</h2>
          <p className="text-muted-foreground mb-4">
            We couldn&apos;t reach TMDB. Check your network and try again.
          </p>
          <Button onClick={() => window.location.reload()} className="rounded-full">
            Reload
          </Button>
        </div>
      </div>
    )
  }

  return (
    <div className="flex-1">
      <HeroBanner slides={data.hero} />

      <div className="space-y-12 py-10">
        <CarouselRow
          title="Trending This Week"
          items={data.trending}
          icon={<TrendingUp className="size-5 text-primary" />}
          sectionId="trending"
        />

        <CarouselRow
          title="Popular Movies"
          items={data.popularMovies}
          icon={<Flame className="size-5 text-primary" />}
          sectionId="movies"
        />

        <CarouselRow
          title="Popular TV Shows"
          items={data.popularTv}
          icon={<Tv className="size-5 text-accent" />}
          sectionId="tv"
        />

        <CarouselRow
          title="Top Rated Movies"
          items={data.topRatedMovies}
          icon={<Star className="size-5 text-primary" />}
        />

        <CarouselRow
          title="Top Rated TV"
          items={data.topRatedTv}
          icon={<Star className="size-5 text-accent" />}
        />

        <CarouselRow
          title="Trending Movies"
          items={data.trendingMovies}
          icon={<Film className="size-5 text-primary" />}
        />

        <CarouselRow
          title="Trending TV"
          items={data.trendingTv}
          icon={<Tv className="size-5 text-accent" />}
        />

        {/* CTA strip */}
        <section className="px-4 sm:px-6 lg:px-8 max-w-screen-2xl mx-auto">
          <div className="rounded-3xl border border-border/60 bg-gradient-to-br from-card via-card to-accent/10 p-8 sm:p-10 relative overflow-hidden">
            <div className="absolute -top-10 -right-10 size-40 rounded-full bg-primary/10 blur-3xl" />
            <div className="absolute -bottom-10 -left-10 size-40 rounded-full bg-accent/10 blur-3xl" />
            <div className="relative max-w-2xl">
              <h2 className="text-h2 font-semibold tracking-tight mb-3">
                Bring your own <span className="text-gradient-gold">debrid</span>
              </h2>
              <p className="text-body-lg text-muted-foreground mb-6 leading-relaxed">
                Add your Real-Debrid, Premiumize, or AllDebrid API key for instant high-speed
                playback of cached torrents. Pair with a self-hosted Jackett or Prowlarr
                scraper to surface every available stream.
              </p>
              <Button
                size="lg"
                className="rounded-full shadow-gold hover:scale-105 transition-transform"
                onClick={() => setSettingsOpen(true)}
              >
                Configure sources
                <ChevronRight className="size-4 ml-1" />
              </Button>
            </div>
          </div>
        </section>
      </div>
    </div>
  )
}
