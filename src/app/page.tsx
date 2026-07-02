'use client'

import { useQuery } from '@tanstack/react-query'
import { HeroBanner, HeroSkeleton } from '@/components/hero-banner'
import { CarouselRow, type CarouselItem } from '@/components/carousel'
import { PeopleRow, type PeopleItem } from '@/components/people-row'
import { TrendingUp, Film, Tv, Star, Flame, ContinueWatchingIcon, Bookmark, Sparkles, Compass } from '@/components/icons'
import { Button } from '@/components/ui/button'
import { ChevronRight, Swords, Calendar } from 'lucide-react'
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
  anime: CarouselItem[]
  continueWatching: (CarouselItem & { progress: number; episodeLabel?: string; season?: number; episode?: number })[]
  myList: CarouselItem[]
  trendingPeople: PeopleItem[]
  whatsNew: CarouselItem[]
  comingSoon: CarouselItem[]
}

export default function Home() {
  const setSettingsOpen = useUIStore(s => s.setSettingsOpen)
  const setBrowseOpen = useUIStore(s => s.setBrowseOpen)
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
        {/* Continue Watching — only show if user has history */}
        {data.continueWatching && data.continueWatching.length > 0 && (
          <CarouselRow
            title="Continue Watching"
            items={data.continueWatching}
            icon={<ContinueWatchingIcon className="size-5 text-primary" />}
            variant="progress"
            sectionId="continue-watching"
          />
        )}

        {/* My List — only show if user has watchlist */}
        {data.myList && data.myList.length > 0 && (
          <CarouselRow
            title="My List"
            items={data.myList}
            icon={<Bookmark className="size-5 text-primary" />}
            sectionId="my-list"
          />
        )}

        <CarouselRow
          title="Trending This Week"
          items={data.trending}
          icon={<TrendingUp className="size-5 text-primary" />}
          sectionId="trending"
        />

        {/* Browse by genre CTA */}
        <section className="px-4 sm:px-6 lg:px-8 max-w-screen-2xl mx-auto">
          <button
            onClick={() => setBrowseOpen(true)}
            className="group w-full flex items-center justify-between gap-4 p-4 sm:p-5 rounded-2xl border border-border/60 bg-card/60 hover:bg-card hover:border-primary/40 transition-all"
          >
            <div className="flex items-center gap-3">
              <span className="size-10 rounded-xl bg-gradient-to-br from-primary/20 to-accent/20 flex items-center justify-center">
                <Compass className="size-5 text-primary" />
              </span>
              <div className="text-left">
                <p className="font-semibold">Browse by genre, year, or rating</p>
                <p className="text-xs text-muted-foreground">Filter the full TMDB catalog — discover hidden gems</p>
              </div>
            </div>
            <ChevronRight className="size-5 text-muted-foreground group-hover:text-primary group-hover:translate-x-1 transition-all" />
          </button>
        </section>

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

        {/* What's New */}
        {data.whatsNew && data.whatsNew.length > 0 && (
          <CarouselRow
            title="What's New"
            items={data.whatsNew}
            icon={<Flame className="size-5 text-primary" />}
            sectionId="whats-new"
          />
        )}

        {/* Anime section */}
        {data.anime && data.anime.length > 0 && (
          <CarouselRow
            title="Anime Spotlight"
            items={data.anime}
            icon={<Sparkles className="size-5 text-primary" />}
            sectionId="anime"
          />
        )}

        {/* Trending People */}
        {data.trendingPeople && data.trendingPeople.length > 0 && (
          <PeopleRow items={data.trendingPeople} />
        )}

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

        {/* Coming Soon */}
        {data.comingSoon && data.comingSoon.length > 0 && (
          <CarouselRow
            title="Coming Soon"
            items={data.comingSoon}
            icon={<Calendar className="size-5 text-accent" />}
            sectionId="coming-soon"
          />
        )}

        {/* CTA strip */}
        <section className="px-4 sm:px-6 lg:px-8 max-w-screen-2xl mx-auto">
          <div className="rounded-3xl border border-border/60 bg-gradient-to-br from-card via-card to-accent/10 p-8 sm:p-10 relative overflow-hidden">
            <div className="absolute -top-10 -right-10 size-40 rounded-full bg-primary/10 blur-3xl" />
            <div className="absolute -bottom-10 -left-10 size-40 rounded-full bg-accent/10 blur-3xl" />
            <div className="relative max-w-2xl">
              <div className="inline-flex items-center gap-2 mb-3 px-3 py-1 rounded-full bg-primary/10 border border-primary/20">
                <Swords className="size-3.5 text-primary" />
                <span className="text-caption text-primary font-semibold">PRIVATEER&apos;S ARMORY</span>
              </div>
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
