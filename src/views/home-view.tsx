"use client";

import * as React from "react";
import { HeroCarousel } from "@/components/hero-carousel";
import { ContentRail } from "@/components/content-rail";
import { PosterCard } from "@/components/poster-card";
import { RailPreviewCard } from "@/components/rail-preview-card";
import { RAILS, HERO_TITLES, ALL_GENRES, CATALOG, similarTitles } from "@/lib/catalog";
import { useApp, useNav } from "@/lib/store";
import { posterUrl } from "@/lib/catalog";
import { SmartImage } from "@/components/smart-image";
import { ChevronRight, Flame, Compass, Sparkles, Film, Star, Tv, Play, X, RefreshCw, ChevronLeft } from "lucide-react";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";
import { getRecommendations, type RecommendationResult } from "@/lib/recommendations";
import { playClick } from "@/lib/sound";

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
  const watchlist = useApp((s) => s.watchlist);
  const openDetail = useNav((s) => s.openDetail);
  const setView = useNav((s) => s.setView);
  const setSearchQuery = useNav((s) => s.setSearchQuery);

  // Track whether the user has dismissed the persistent Resume Watching banner.
  // Persisted in sessionStorage so it doesn't re-appear on every route change
  // within the same browsing session, but does come back on a fresh visit.
  const [bannerDismissed, setBannerDismissed] = React.useState(false);
  React.useEffect(() => {
    try {
      if (sessionStorage.getItem("corsair-resume-banner-dismissed") === "1") {
        setBannerDismissed(true);
      }
    } catch {
      /* sessionStorage may be unavailable — no-op */
    }
  }, []);
  const dismissBanner = React.useCallback(() => {
    setBannerDismissed(true);
    try {
      sessionStorage.setItem("corsair-resume-banner-dismissed", "1");
    } catch {
      /* no-op */
    }
  }, []);

  const recentGenres = ALL_GENRES.slice(0, 8);
  const topRatedRail = RAILS.find((r) => r.id === "top-rated")!;
  const railsToShow = RAILS.filter((r) => r.id !== "top-rated");

  // New Releases: year >= 2024
  const newReleases = CATALOG.filter((x) => Number(x.year) >= 2024).sort(
    (a, b) => Number(b.year) - Number(a.year)
  );

  // ────────── Top Picks for You ──────────
  // Top 10 catalog titles by voteAverage desc, deduplicated from continue-watching.
  // When the user has continue-watching history, we boost titles whose genres
  // overlap with the genres of the shows they're already watching — a simple
  // but effective "recommended for you" signal.
  const topPicks = React.useMemo(() => {
    const watchedIds = new Set(continueWatching.map((w) => w.id));
    const watchedGenres = new Set<string>();
    for (const w of continueWatching) {
      const t = CATALOG.find((x) => x.id === w.id);
      if (t) t.genres.forEach((g) => watchedGenres.add(g));
    }
    return CATALOG
      .filter((t) => !watchedIds.has(t.id))
      .map((t) => ({
        t,
        // +0.15 per overlapping genre — small lift, never negative
        boost: t.genres.filter((g) => watchedGenres.has(g)).length * 0.15,
      }))
      .sort((a, b) => b.t.voteAverage + b.boost - (a.t.voteAverage + a.boost))
      .slice(0, 10)
      .map((x) => x.t);
  }, [continueWatching]);

  // Resume-watching banner target — the most recently updated item.
  const resumeTarget = continueWatching[0] ?? null;

  // Stats
  const totalTitles = CATALOG.length;
  const avgRating = (CATALOG.reduce((s, x) => s + x.voteAverage, 0) / CATALOG.length).toFixed(1);

  return (
    <div className="pb-10">
      {/* ────────── Resume Watching persistent banner (above hero) ────────── */}
      {resumeTarget && !bannerDismissed && (
        <ResumeBanner
          item={resumeTarget}
          onPlay={() => openDetail(resumeTarget.id)}
          onDismiss={dismissBanner}
        />
      )}

      <HeroCarousel titles={HERO_TITLES} />

      <div className="relative z-10 -mt-20 space-y-12 pb-10 sm:-mt-24 md:space-y-16">
        {/* Ambient glow blobs — cinematic ambient light behind content */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-0 overflow-hidden">
          <div className="absolute -top-20 -left-40 h-[600px] w-[600px] rounded-full bg-primary/8 blur-[120px]" />
          <div className="absolute top-[40%] -right-32 h-[500px] w-[500px] rounded-full bg-chart-2/6 blur-[100px]" />
          <div className="absolute bottom-20 left-1/3 h-[400px] w-[400px] rounded-full bg-chart-4/5 blur-[80px]" />
        </div>

        {/* ────────── Top Picks for You (immediately after hero) ────────── */}
        {topPicks.length > 0 && (
          <ContentRail
            title="Top Picks for You"
            subtitle="Highest-rated titles in the catalog, tuned to your taste"
            seeAllLabel="See all"
            onSeeAll={() => setView("browse")}
          >
            {topPicks.map((title, i) => (
              <div key={title.id} className="relative">
                {/* Recommended sparkle badge on first 3 picks */}
                {i < 3 && (
                  <span className="absolute -left-1.5 -top-1.5 z-10 inline-flex items-center gap-0.5 rounded-full bg-primary px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wide text-primary-foreground shadow-md shadow-primary/40">
                    <Sparkles className="h-2.5 w-2.5" /> Top
                  </span>
                )}
                <PosterCard title={title} index={i} />
              </div>
            ))}
          </ContentRail>
        )}

        {/* ────────── Recommended for You (personalized engine) ────────── */}
        <RecommendedForYouRail
          watchHistory={continueWatching.map((w) => ({
            id: w.id,
            progress: w.progress,
            updatedAt: w.updatedAt,
          }))}
          watchlist={watchlist.map((w) => ({ id: w.id }))}
          openDetail={openDetail}
        />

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

/* ───────────────────────── Recommended for You rail ───────────────────────── */

/**
 * RecommendedForYouRail — a self-contained content rail that renders the output
 * of the personalized recommendations engine.
 *
 * Mirrors the visual style of the shared `ContentRail` (gold-bullet title,
 * rounded header, horizontal scroll, fade gradient on the right edge, scroll
 * arrows on hover) but adds:
 *   • A Sparkles icon next to the title (gold).
 *   • A "Refresh" button (RefreshCw) in the header that bumps an internal
 *     `refreshKey` to force a re-compute. Plays `playClick` from the sound
 *     library when sound effects are enabled.
 *   • Each card is a `RailPreviewCard` with a hover-preview overlay + the
 *     recommendation reason rendered as a gold italic line.
 *   • The first 3 cards get a "For You" badge.
 *
 * Fallback: when watch history is empty, the engine still returns trending
 * catalog titles (with reason "Trending now on Corsair"). When the result set
 * is empty for any reason, the rail hides entirely (returns null).
 */
function RecommendedForYouRail({
  watchHistory,
  watchlist,
  openDetail,
}: {
  watchHistory: Array<{ id: string; progress: number; updatedAt: number }>;
  watchlist: Array<{ id: string }>;
  openDetail: (id: string) => void;
}) {
  // `refreshKey` is bumped by the Refresh button. It doesn't change the inputs,
  // but it forces `useMemo` to re-evaluate (which is fine — the engine is pure
  // and cheap). The user-visible effect is a brief re-stagger of the cards.
  const [refreshKey, setRefreshKey] = React.useState(0);
  const [refreshing, setRefreshing] = React.useState(false);

  const recommendations = React.useMemo<RecommendationResult[]>(() => {
    // Empty history → fall back to top-rated catalog titles tagged as
    // "Trending now on Corsair". The engine already does this internally,
    // but we also guard here so the rail never renders empty when the catalog
    // has content.
    const results = getRecommendations(watchHistory, watchlist, { limit: 10 });
    if (results.length > 0) return results;
    // Last-resort fallback: top-rated catalog titles.
    return CATALOG
      .slice()
      .sort((a, b) => b.voteAverage - a.voteAverage)
      .slice(0, 10)
      .map((title) => ({
        title,
        reason: "Trending now on Corsair",
        score: 45,
        source: "trending" as const,
      }));
  }, [watchHistory, watchlist, refreshKey]);

  // ─── Custom rail layout (mirrors ContentRail styling) ───
  const scrollerRef = React.useRef<HTMLDivElement>(null);
  const [canScrollLeft, setCanScrollLeft] = React.useState(false);
  const [canScrollRight, setCanScrollRight] = React.useState(true);

  const checkScroll = React.useCallback(() => {
    const el = scrollerRef.current;
    if (!el) return;
    setCanScrollLeft(el.scrollLeft > 4);
    setCanScrollRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 4);
  }, []);

  React.useEffect(() => {
    checkScroll();
    const el = scrollerRef.current;
    if (!el) return;
    el.addEventListener("scroll", checkScroll, { passive: true });
    const ro = new ResizeObserver(checkScroll);
    ro.observe(el);
    return () => {
      el.removeEventListener("scroll", checkScroll);
      ro.disconnect();
    };
  }, [checkScroll, recommendations.length]);

  const scrollBy = (dir: 1 | -1) => {
    const el = scrollerRef.current;
    if (!el) return;
    const amount = Math.min(el.clientWidth * 0.85, 900);
    el.scrollBy({ left: dir * amount, behavior: "smooth" });
  };

  const handleRefresh = React.useCallback(() => {
    playClick();
    setRefreshing(true);
    // Bump the key — the useMemo will re-run on the next render.
    setRefreshKey((k) => k + 1);
    // Brief spinner so the user sees feedback. The actual recompute is sync
    // and instant; the spinner is purely a perceived-affordance flourish.
    window.setTimeout(() => setRefreshing(false), 500);
  }, []);

  if (recommendations.length === 0) return null;

  return (
    <section className="group/rail relative">
      {/* Header row — mirrors ContentRail but with Sparkles icon + Refresh button */}
      <div className="mb-3 flex items-end justify-between gap-4 rounded-xl border border-white/5 bg-background/60 px-4 py-2 shadow-lg shadow-black/20 backdrop-blur-md -mx-4 sm:-mx-6 lg:-mx-8">
        <div className="flex items-start gap-2.5">
          <span className="mt-0.5 inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-primary/15 text-primary ring-1 ring-primary/30">
            <Sparkles className="h-4 w-4" />
          </span>
          <div>
            <h2 className="text-lg font-bold tracking-tight text-foreground sm:text-xl">
              Recommended for You
            </h2>
            <p className="mt-0.5 text-xs text-muted-foreground sm:text-sm">
              Personalized picks based on your watch history
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {/* Refresh button — bumps the memo key to recompute */}
          <button
            type="button"
            onClick={handleRefresh}
            aria-label="Refresh recommendations"
            title="Refresh recommendations"
            className="inline-flex h-9 items-center gap-1.5 rounded-full border border-border/60 bg-card/60 px-3 text-xs font-semibold text-muted-foreground backdrop-blur transition-all hover:border-primary/40 hover:bg-primary/10 hover:text-primary"
          >
            <RefreshCw
              className={cn(
                "h-3.5 w-3.5 transition-transform duration-300",
                refreshing && "animate-spin"
              )}
            />
            <span className="hidden sm:inline">Refresh</span>
          </button>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => scrollBy(-1)}
              disabled={!canScrollLeft}
              className={cn(
                "flex h-9 w-9 items-center justify-center rounded-full border border-border/60 bg-card/60 text-muted-foreground backdrop-blur transition-all",
                canScrollLeft
                  ? "opacity-60 hover:opacity-100 hover:bg-accent hover:border-primary/40 hover:text-primary"
                  : "opacity-20 cursor-default"
              )}
              aria-label="Scroll left"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => scrollBy(1)}
              disabled={!canScrollRight}
              className={cn(
                "flex h-9 w-9 items-center justify-center rounded-full border border-border/60 bg-card/60 text-muted-foreground backdrop-blur transition-all",
                canScrollRight
                  ? "opacity-60 hover:opacity-100 hover:bg-accent hover:border-primary/40 hover:text-primary"
                  : "opacity-20 cursor-default"
              )}
              aria-label="Scroll right"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Cards scroller — keys off refreshKey so the cards re-stagger on refresh */}
      <div className="relative">
        <motion.div
          key={refreshKey}
          ref={scrollerRef}
          className="no-scrollbar flex gap-3 overflow-x-auto scroll-smooth px-4 pb-4 sm:gap-4 sm:px-6 lg:px-8"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.25 }}
        >
          {recommendations.map((rec, i) => (
            <RailPreviewCard
              key={rec.title.id}
              title={rec.title}
              reason={rec.reason}
              badge={i < 3 ? "For You" : undefined}
              onClick={() => openDetail(rec.title.id)}
              index={i}
            />
          ))}
        </motion.div>
        {canScrollRight && (
          <div className="pointer-events-none absolute right-0 top-0 bottom-4 w-20 bg-gradient-to-l from-background via-background/70 to-transparent" />
        )}
      </div>
    </section>
  );
}

/* ───────────────────────── Resume Watching banner ───────────────────────── */

/**
 * Persistent banner at the very top of the home view (above the hero) that
 * reminds the user they have something in progress. Click to resume, dismiss
 * with the X. Self-hides via sessionStorage so it doesn't nag.
 */
function ResumeBanner({
  item,
  onPlay,
  onDismiss,
}: {
  item: {
    id: string;
    title: string;
    posterPath: string | null;
    progress: number;
    season?: number;
    episode?: number;
    type: "movie" | "tv";
  };
  onPlay: () => void;
  onDismiss: () => void;
}) {
  const episodeLabel =
    item.type === "tv" && item.season
      ? `S${item.season}E${item.episode ?? 1}`
      : "Movie";
  return (
    <motion.div
      initial={{ opacity: 0, y: -8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className="relative mx-4 mt-4 overflow-hidden rounded-xl border border-primary/30 bg-gradient-to-r from-primary/20 via-primary/10 to-transparent shadow-lg shadow-primary/10 sm:mx-6 lg:mx-8"
    >
      <button
        onClick={onPlay}
        className="flex w-full items-center gap-3 px-4 py-3 text-left sm:gap-4 sm:px-5"
        aria-label={`Continue watching ${item.title}`}
      >
        {/* Left: gold play circle */}
        <span className="relative inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-md shadow-primary/40 ring-2 ring-primary/30 transition-transform group-hover:scale-105">
          <Play className="h-5 w-5 translate-x-0.5 fill-primary-foreground" />
        </span>

        {/* Middle: label + title + episode + progress percent */}
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.18em] text-primary">
            <span className="relative flex h-1.5 w-1.5">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-primary opacity-75" />
              <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-primary" />
            </span>
            Continue Watching
          </div>
          <div className="mt-0.5 truncate text-sm font-bold text-foreground sm:text-base">
            {item.title}
          </div>
          <div className="mt-0.5 text-[11px] text-muted-foreground">
            {episodeLabel} · {Math.round(item.progress)}% complete
          </div>
        </div>

        {/* Right: gold play button (visible on sm+) */}
        <span className="hidden shrink-0 items-center gap-1.5 rounded-lg bg-primary/90 px-3.5 py-2 text-xs font-bold text-primary-foreground shadow-md shadow-primary/30 ring-1 ring-primary/40 transition-colors hover:bg-primary sm:inline-flex">
          Resume
          <ChevronRight className="h-3.5 w-3.5" />
        </span>
      </button>

      {/* Progress bar at bottom (gold fill) */}
      <div className="h-0.5 w-full overflow-hidden bg-primary/15">
        <motion.div
          initial={{ width: 0 }}
          animate={{ width: `${item.progress}%` }}
          transition={{ duration: 0.6, ease: "easeOut" }}
          className="h-full bg-gradient-to-r from-primary/80 to-primary"
        />
      </div>

      {/* Dismiss X — separate from the play button */}
      <button
        onClick={onDismiss}
        aria-label="Dismiss resume banner"
        className="absolute right-2 top-2 inline-flex h-6 w-6 items-center justify-center rounded-full bg-background/60 text-muted-foreground backdrop-blur transition-colors hover:bg-background hover:text-foreground"
      >
        <X className="h-3.5 w-3.5" />
      </button>
    </motion.div>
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
          <h2 className="flex items-center gap-2.5 text-xl font-bold text-foreground md:text-2xl">
            <span aria-hidden="true" className="inline-block h-2.5 w-2.5 rounded-full bg-primary shadow-[0_0_8px_oklch(0.83_0.14_95/60%)]" />
            Your Activity
          </h2>
          <p className="mt-1 text-sm text-muted-foreground/80">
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
