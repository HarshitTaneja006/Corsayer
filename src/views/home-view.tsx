"use client";

import { HeroCarousel } from "@/components/hero-carousel";
import { ContentRail } from "@/components/content-rail";
import { PosterCard } from "@/components/poster-card";
import { RAILS, HERO_TITLES, ALL_GENRES, CATALOG, similarTitles } from "@/lib/catalog";
import { useApp, useNav } from "@/lib/store";
import { posterUrl } from "@/lib/catalog";
import { SmartImage } from "@/components/smart-image";
import { ChevronRight, Flame, Compass, Sparkles, Film, Star, Tv, History } from "lucide-react";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";

/** Relative time formatter for activity timeline. */
function timeAgo(ts: number): string {
  const diff = Date.now() - ts;
  const sec = Math.floor(diff / 1000);
  const min = Math.floor(sec / 60);
  const hr = Math.floor(min / 60);
  const day = Math.floor(hr / 24);
  if (sec < 60) return "just now";
  if (min < 60) return `${min}m ago`;
  if (hr < 24) return `${hr}h ago`;
  if (day === 1) return "yesterday";
  if (day < 7) return `${day}d ago`;
  return new Date(ts).toLocaleDateString();
}

export function HomeView() {
  const continueWatching = useApp((s) => s.continueWatching);
  const openDetail = useNav((s) => s.openDetail);
  const setView = useNav((s) => s.setView);
  const setBrowseType = useNav((s) => s.setBrowseType);
  const setSearchQuery = useNav((s) => s.setSearchQuery);

  const recentGenres = ALL_GENRES.slice(0, 8);
  const featuredRail = RAILS.find((r) => r.id === "trending")!;
  const topRatedRail = RAILS.find((r) => r.id === "top-rated")!;
  const railsToShow = RAILS.filter((r) => r.id !== "top-rated");

  // New Releases: year >= 2024
  const newReleases = CATALOG.filter((x) => Number(x.year) >= 2024).sort(
    (a, b) => Number(b.year) - Number(a.year)
  );

  // Stats
  const totalTitles = CATALOG.length;
  const avgRating = (CATALOG.reduce((s, x) => s + x.voteAverage, 0) / CATALOG.length).toFixed(1);

  return (
    <div className="pb-10">
      <HeroCarousel titles={HERO_TITLES} />

      <div className="relative z-10 -mt-20 space-y-10 pb-10 sm:-mt-24">
        {/* Ambient glow blobs — cinematic ambient light behind content */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-0 overflow-hidden">
          <div className="absolute -top-20 -left-40 h-[600px] w-[600px] rounded-full bg-primary/8 blur-[120px]" />
          <div className="absolute top-[40%] -right-32 h-[500px] w-[500px] rounded-full bg-chart-2/6 blur-[100px]" />
          <div className="absolute bottom-20 left-1/3 h-[400px] w-[400px] rounded-full bg-chart-4/5 blur-[80px]" />
        </div>
        {/* Quick Stats Bar */}
        <div className="px-4 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-center gap-3">
            <div className="inline-flex h-9 items-center gap-2 rounded-full border border-border/60 bg-card/40 px-3 py-1.5 text-xs font-semibold text-muted-foreground backdrop-blur">
              <Film className="h-3.5 w-3.5 text-primary" />
              <span className="text-foreground">{totalTitles}</span> titles in catalog
            </div>
            <span aria-hidden="true" className="hidden h-5 w-px bg-border/60 sm:inline-block" />
            <div className="inline-flex h-9 items-center gap-2 rounded-full border border-border/60 bg-card/40 px-3 py-1.5 text-xs font-semibold text-muted-foreground backdrop-blur">
              <Star className="h-3.5 w-3.5 fill-primary text-primary" />
              <span className="text-foreground">{avgRating}</span> avg rating
            </div>
            <span aria-hidden="true" className="hidden h-5 w-px bg-border/60 sm:inline-block" />
            <div className="inline-flex h-9 items-center gap-2 rounded-full border border-border/60 bg-card/40 px-3 py-1.5 text-xs font-semibold text-muted-foreground backdrop-blur">
              <Tv className="h-3.5 w-3.5 text-primary" />
              Movies &amp; Series
            </div>
          </div>
        </div>

        {/* Genre quick-nav chips */}
        <div className="px-4 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-center gap-2">
            <span className="mr-1 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-muted-foreground">
              <Compass className="h-3.5 w-3.5" /> Explore
            </span>
            {recentGenres.map((g, i) => (
              <motion.button
                key={g}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.03 }}
                onClick={() => {
                  setSearchQuery(g);
                  setView("search");
                }}
                className="inline-flex h-8 items-center rounded-full border border-border/60 bg-card/60 px-3 text-xs font-semibold text-muted-foreground backdrop-blur transition-colors hover:border-primary hover:bg-primary/10 hover:text-primary"
              >
                {g}
              </motion.button>
            ))}
          </div>
        </div>

        {/* Your Activity — recently watched timeline (above Continue Watching) */}
        {continueWatching.length > 0 && <ActivityTimeline />}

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

        {/* Because You Watched — recommendation rail based on last watched title */}
        {continueWatching.length > 0 && (() => {
          const lastWatched = continueWatching[0];
          const sourceTitle = CATALOG.find((x) => x.id === lastWatched.id);
          if (!sourceTitle) return null;
          const recommended = similarTitles(sourceTitle, 8);
          if (recommended.length === 0) return null;
          return (
            <ContentRail
              title={`Because You Watched ${sourceTitle.title}`}
              subtitle="Recommended based on your watch history"
            >
              {recommended.map((t, i) => (
                <PosterCard key={t.id} title={t} index={i} />
              ))}
            </ContentRail>
          );
        })()}

        {/* Featured spotlight (first trending title) */}
        <SpotlightSection />

        {/* New Releases rail (year >= 2024) */}
        {newReleases.length > 0 && (
          <ContentRail
            title="New Releases"
            subtitle="The latest additions to the catalog"
            seeAllLabel="See all"
            onSeeAll={() => setView("browse")}
          >
            {newReleases.map((title, i) => (
              <NewReleaseCard key={title.id} title={title} index={i} />
            ))}
          </ContentRail>
        )}

        {/* Rails */}
        {railsToShow.map((rail) => (
          <ContentRail
            key={rail.id}
            title={rail.title}
            seeAllLabel="See all"
            onSeeAll={() => setView("browse")}
          >
            {rail.titles.map((title, i) => (
              <PosterCard key={title.id} title={title} index={i} />
            ))}
          </ContentRail>
        ))}

        {/* CTA banner — debrid */}
        <div className="mx-4 sm:mx-6 lg:px-8">
          <DebridCTA setView={setView} />
        </div>

        {/* Top rated highlight strip */}
        <ContentRail
          title="Top Rated of All Time"
          subtitle="The highest-scored titles in the catalog"
          seeAllLabel="See all"
          onSeeAll={() => setView("browse")}
        >
          {topRatedRail.titles.map((title, i) => (
            <PosterCard key={title.id} title={title} index={i} />
          ))}
        </ContentRail>
      </div>
    </div>
  );
}

/** New Release card — same as PosterCard but with a "2024" badge */
function NewReleaseCard({ title, index }: { title: import("@/lib/types").Title; index: number }) {
  const openDetail = useNav((s) => s.openDetail);
  return (
    <div className="shrink-0 w-36 sm:w-40">
      <PosterCard title={title} index={index} />
    </div>
  );
}

/**
 * ActivityTimeline — a horizontal scrollable strip of "recently watched"
 * activity cards. Each card shows a small poster thumbnail, the title (with
 * an episode/season or "Movie" subtitle), a relative timestamp, and a
 * progress bar. Clicking opens the detail page.
 */
function ActivityTimeline() {
  const continueWatching = useApp((s) => s.continueWatching);
  const openDetail = useNav((s) => s.openDetail);
  const items = continueWatching.slice(0, 8);
  if (items.length === 0) return null;

  return (
    <div className="px-4 sm:px-6 lg:px-8">
      <div className="mb-3 flex items-end justify-between gap-3">
        <div>
          <h2 className="flex items-center gap-2 text-lg font-bold text-foreground sm:text-xl">
            <History className="h-5 w-5 text-primary" />
            Your Activity
          </h2>
          <p className="mt-0.5 text-xs text-muted-foreground sm:text-sm">
            Pick up where you left off
          </p>
        </div>
      </div>

      <div className="no-scrollbar -mx-1 flex gap-3 overflow-x-auto px-1 pb-2">
        {items.map((item, i) => (
          <motion.button
            key={item.id}
            initial={{ opacity: 0, x: 12 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: Math.min(i * 0.05, 0.4), duration: 0.35 }}
            onClick={() => openDetail(item.id)}
            className="group flex w-64 shrink-0 items-center gap-3 rounded-xl border border-border/60 bg-card/50 p-3 text-left backdrop-blur transition-all hover:border-primary/50 hover:bg-card hover:shadow-[0_0_0_1px_oklch(0.83_0.14_95/40%),0_4px_16px_oklch(0.83_0.14_95/15%)]"
          >
            {/* Small poster thumbnail (32x48) */}
            <div className="relative h-12 w-8 shrink-0 overflow-hidden rounded-md bg-sidebar-border">
              <SmartImage
                src={posterUrl(item.posterPath, "w200")}
                alt={item.title}
                className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-110"
              />
            </div>

            {/* Title + subtitle + progress */}
            <div className="min-w-0 flex-1">
              <div className="truncate text-sm font-bold text-foreground">
                {item.title}
              </div>
              <div className="mt-0.5 text-[11px] text-muted-foreground">
                {item.type === "tv" && item.season
                  ? `S${item.season}E${item.episode}`
                  : "Movie"}
                <span className="mx-1 text-muted-foreground/40">·</span>
                <span className="text-primary/80">{timeAgo(item.updatedAt)}</span>
              </div>
              <div className="mt-1.5 h-1 w-full overflow-hidden rounded-full bg-sidebar-border">
                <div
                  className="h-full rounded-full bg-primary transition-all"
                  style={{ width: `${item.progress}%` }}
                />
              </div>
            </div>

            {/* Slide-in arrow on hover */}
            <ChevronRight className="h-4 w-4 shrink-0 -translate-x-2 text-primary opacity-0 transition-all duration-200 group-hover:translate-x-0 group-hover:opacity-100" />
          </motion.button>
        ))}
      </div>
    </div>
  );
}

/** Spotlight section: a wider feature card highlighting a curated title. */
function SpotlightSection() {
  const spotlight = CATALOG.find((x) => x.tmdbId === 496243) ?? CATALOG[0];
  const openDetail = useNav((s) => s.openDetail);

  return (
    <div className="px-4 sm:px-6 lg:px-8">
      <motion.button
        initial={{ opacity: 0, y: 16 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: "-60px" }}
        transition={{ duration: 0.5 }}
        onClick={() => openDetail(spotlight.id)}
        className="group relative block w-full overflow-hidden rounded-2xl border border-border/60 text-left shadow-xl"
      >
        <div className="relative aspect-[21/9] w-full sm:aspect-[21/7]">
          <SmartImage
            src={`https://image.tmdb.org/t/p/original${spotlight.backdropPath}`}
            alt={spotlight.title}
            className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-background via-background/70 to-transparent" />
          <div className="absolute inset-0 bg-gradient-to-t from-background/90 to-transparent" />
        </div>
        <div className="absolute inset-0 flex flex-col justify-center p-6 sm:p-10">
          <div className="mb-2 inline-flex w-fit items-center gap-1.5 rounded-full bg-primary/20 px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide text-primary ring-1 ring-primary/30">
            <Sparkles className="h-3 w-3" /> Editor&apos;s Spotlight
          </div>
          <h2 className="max-w-lg text-balance text-2xl font-extrabold tracking-tight text-foreground sm:text-4xl">
            {spotlight.title}
          </h2>
          {spotlight.tagline && (
            <p className="mt-1 text-sm font-medium italic text-primary/90 sm:text-base">
              {spotlight.tagline}
            </p>
          )}
          <p className="mt-2 line-clamp-2 max-w-md text-xs text-muted-foreground sm:line-clamp-3 sm:text-sm">
            {spotlight.overview}
          </p>
          <div className="mt-4 flex items-center gap-2 text-xs text-muted-foreground">
            <span className="rounded-full bg-card/80 px-2 py-0.5 font-semibold text-foreground ring-1 ring-border/60">
              ★ {spotlight.voteAverage.toFixed(1)}
            </span>
            <span className="rounded-full bg-card/80 px-2 py-0.5 font-semibold text-foreground ring-1 ring-border/60">
              {spotlight.year}
            </span>
            <span className="inline-flex items-center gap-1 font-semibold text-primary transition-transform group-hover:translate-x-1">
              Watch now <ChevronRight className="h-3.5 w-3.5" />
            </span>
          </div>
        </div>
      </motion.button>
    </div>
  );
}

/** Enhanced Debrid CTA with animated gradient border */
function DebridCTA({ setView }: { setView: (v: string) => void }) {
  return (
    <div className="relative overflow-hidden rounded-2xl p-[1px]">
      {/* Animated gradient border */}
      <div
        className="absolute inset-0 animate-gradient-rotate"
        style={{
          background: "conic-gradient(from 0deg, oklch(0.83 0.14 95 / 60%), oklch(0.83 0.14 95 / 0%), oklch(0.83 0.14 95 / 30%), oklch(0.83 0.14 95 / 0%), oklch(0.83 0.14 95 / 60%))",
        }}
      />
      <div className="relative overflow-hidden rounded-2xl border border-primary/20 bg-gradient-to-br from-primary/10 via-card to-card p-6 sm:p-8">
        <div className="absolute inset-0 bg-grid opacity-30" />
        <div className="absolute -right-16 -top-16 h-48 w-48 rounded-full bg-primary/10 blur-3xl" />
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
            <button
              onClick={() => setView("debrid")}
              className="mt-2 text-sm font-medium text-primary/80 underline decoration-primary/40 underline-offset-4 transition-colors hover:text-primary"
            >
              Learn more about debrid →
            </button>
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
  );
}
