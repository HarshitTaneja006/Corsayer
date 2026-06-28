"use client";

import { HeroCarousel } from "@/components/hero-carousel";
import { ContentRail } from "@/components/content-rail";
import { PosterCard } from "@/components/poster-card";
import { RAILS, HERO_TITLES } from "@/lib/catalog";
import { useApp } from "@/lib/store";
import { posterUrl } from "@/lib/catalog";
import { SmartImage } from "@/components/smart-image";
import { useNav } from "@/lib/store";
import { ChevronRight, Flame, TrendingUp } from "lucide-react";

export function HomeView() {
  const continueWatching = useApp((s) => s.continueWatching);
  const openDetail = useNav((s) => s.openDetail);
  const setView = useNav((s) => s.setView);

  return (
    <div className="pb-10">
      <HeroCarousel titles={HERO_TITLES} />

      <div className="relative z-10 -mt-20 space-y-10 pb-10 sm:-mt-24">
        {/* Continue watching */}
        {continueWatching.length > 0 && (
          <ContentRail title="Continue Watching" subtitle="Pick up where you left off">
            {continueWatching.map((item) => (
              <button
                key={item.id}
                onClick={() => openDetail(item.id)}
                className="group relative w-72 shrink-0 overflow-hidden rounded-xl border border-border/60 bg-card text-left shadow-lg transition-all hover:border-primary/50 hover:shadow-xl"
              >
                <div className="relative aspect-video">
                  <SmartImage
                    src={posterUrl(item.posterPath, "w500")}
                    alt={item.title}
                    className="h-full w-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 to-transparent" />
                  <div className="absolute bottom-0 left-0 right-0 p-3">
                    <div className="truncate text-sm font-semibold text-white">{item.title}</div>
                    <div className="mt-1.5 h-1 w-full overflow-hidden rounded-full bg-white/20">
                      <div className="h-full rounded-full bg-primary" style={{ width: `${item.progress}%` }} />
                    </div>
                    <div className="mt-1 text-[10px] text-white/60">
                      {Math.round(item.progress)}% watched ·{" "}
                      {item.season ? `S${item.season}E${item.episode}` : "Resume"}
                    </div>
                  </div>
                </div>
              </button>
            ))}
          </ContentRail>
        )}

        {/* Rails */}
        {RAILS.map((rail) => (
          <ContentRail key={rail.id} title={rail.title}>
            {rail.titles.map((title, i) => (
              <PosterCard key={title.id} title={title} index={i} />
            ))}
          </ContentRail>
        ))}

        {/* CTA banner — debrid */}
        <div className="mx-4 sm:mx-6 lg:mx-8">
          <div className="relative overflow-hidden rounded-2xl border border-primary/20 bg-gradient-to-br from-primary/10 via-card to-card p-6 sm:p-8">
            <div className="absolute inset-0 bg-grid opacity-30" />
            <div className="relative flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
              <div className="max-w-xl">
                <div className="mb-2 inline-flex items-center gap-1.5 rounded-full bg-primary/15 px-2.5 py-1 text-xs font-bold text-primary">
                  <Flame className="h-3 w-3" /> The Bulletproof Route
                </div>
                <h3 className="text-xl font-bold text-foreground sm:text-2xl">
                  Plug in your own Debrid for ad-free, instant streams
                </h3>
                <p className="mt-2 text-sm text-muted-foreground">
                  Real-Debrid, Premiumize, or AllDebrid resolve torrents to direct
                  high-speed streams. Your keys are encrypted at rest (AES-256-GCM) and
                  never leave your server.
                </p>
              </div>
              <button
                onClick={() => setView("debrid")}
                className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-primary px-5 py-3 text-sm font-bold text-primary-foreground shadow-lg shadow-primary/30 transition-all hover:scale-[1.03]"
              >
                Configure Debrid
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Top rated highlight strip */}
        <ContentRail title="Top Rated of All Time" subtitle="The highest-scored titles in the catalog">
          {RAILS.find((r) => r.id === "top-rated")?.titles.map((title, i) => (
            <PosterCard key={title.id} title={title} index={i} />
          ))}
        </ContentRail>
      </div>
    </div>
  );
}
