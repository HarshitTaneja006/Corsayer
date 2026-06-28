"use client";

import * as React from "react";
import { motion } from "framer-motion";
import {
  ArrowLeft, ArrowRight, Play, Star, Plus, Check, Calendar, Clock, Film, Tv,
  Server, Shield, Loader2, Download, AlertCircle, ListVideo, ChevronDown,
  Share2, Globe, Users, Zap, X, SkipForward,
} from "lucide-react";
import { useNav, useApp } from "@/lib/store";
import { getTitle, similarTitles, fansAlsoWatched, backdropUrl, posterUrl, profileUrl } from "@/lib/catalog";
import { STREAM_SOURCES, buildEmbedUrl } from "@/lib/stream-sources";
import type { StreamSourceKey, Title, CastMember, MediaType } from "@/lib/types";
import { SmartImage } from "@/components/smart-image";
import { PosterCard } from "@/components/poster-card";
import { ContentRail } from "@/components/content-rail";
import { VideoPlayer } from "@/components/video-player";
import { SourceHealthBadge } from "@/components/source-health-badge";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { getTMDBDetails, isLiveMode } from "@/lib/tmdb";

export function DetailView() {
  const detailId = useNav((s) => s.detailId);
  const setView = useNav((s) => s.setView);
  const catalogTitle = detailId ? getTitle(detailId) : undefined;
  const defaultSourceKey = useApp((s) => s.sourcePrefs.default);

  const [sourceKey, setSourceKey] = React.useState<StreamSourceKey>("vidlink");
  const [season, setSeason] = React.useState(1);
  const [episode, setEpisode] = React.useState(1);
  const [showSourceMenu, setShowSourceMenu] = React.useState(false);
  const [nativeStream, setNativeStream] = React.useState<{ url: string; kind: "hls" | "mp4" } | null>(null);
  const [resolving, setResolving] = React.useState(false);
  const [iframeError, setIframeError] = React.useState(false);
  // `iframeLoaded` = iframe document finished loading (onLoad fired). Note: in
  // sandbox envs the embed provider returns a tiny "Please Disable Sandbox"
  // error page that ALSO fires onLoad, so this alone doesn't mean the video
  // is actually playing. The 15s timeout overlay handles that case.
  const [iframeLoaded, setIframeLoaded] = React.useState(false);
  const [iframeTimeout, setIframeTimeout] = React.useState(false);
  // User dismissed the timeout overlay (clicks the small "x"). Reset on
  // source/title change.
  const [overlayDismissed, setOverlayDismissed] = React.useState(false);

  // ─── TMDB Live Mode state ───
  const [liveTitle, setLiveTitle] = React.useState<Title | null>(null);
  const [liveActive, setLiveActive] = React.useState(false);

  // Parse detailId to extract type and tmdbId (e.g. "movie-299534" → {type:"movie", tmdbId:299534})
  const parsedDetail = React.useMemo(() => {
    if (!detailId) return null;
    const dashIdx = detailId.indexOf("-");
    if (dashIdx < 0) return null;
    const type = detailId.slice(0, dashIdx) as MediaType;
    const tmdbId = parseInt(detailId.slice(dashIdx + 1), 10);
    if (isNaN(tmdbId) || tmdbId <= 0) return null;
    return { type, tmdbId };
  }, [detailId]);

  // Fetch live TMDB details when live mode is on
  React.useEffect(() => {
    if (!parsedDetail) return;
    let cancelled = false;
    setLiveTitle(null);
    setLiveActive(false);

    isLiveMode().then((live) => {
      if (cancelled || !live) return;
      getTMDBDetails(parsedDetail.tmdbId, parsedDetail.type).then((result) => {
        if (cancelled) return;
        if (result) {
          setLiveTitle(result);
          setLiveActive(true);
        }
      }).catch(() => {
        // Graceful failure — keep using catalog data
      });
    }).catch(() => {
      // Graceful failure — keep using catalog data
    });

    return () => { cancelled = true; };
  }, [parsedDetail]);

  const toggleWatchlist = useApp((s) => s.toggleWatchlist);
  const isInWatchlist = useApp((s) => s.watchlist.some((x) => x.id === (catalogTitle?.id ?? "")));
  const recordWatch = useApp((s) => s.recordWatch);
  const autoplayNext = useApp((s) => s.sourcePrefs.autoplayNext);
  const defaultQuality = useApp((s) => s.sourcePrefs.defaultQuality);
  const skipIntroPref = useApp((s) => s.sourcePrefs.skipIntro);

  React.useEffect(() => {
    // reset on title change — start from the user's configured default source
    setSourceKey(defaultSourceKey);
    setSeason(1);
    setEpisode(1);
    setNativeStream(null);
    setIframeError(false);
    setIframeLoaded(false);
    setIframeTimeout(false);
    setOverlayDismissed(false);
  }, [detailId, defaultSourceKey]);

  // Iframe timeout fallback (15s) — fires regardless of whether the iframe
  // fired onLoad, because in restricted environments the embed provider
  // returns a tiny error page that loads "successfully" but isn't real video.
  React.useEffect(() => {
    if (sourceKey === "native-hls") return;
    setIframeTimeout(false);
    setOverlayDismissed(false);
    const timer = setTimeout(() => {
      setIframeTimeout(true);
    }, 15000);
    return () => clearTimeout(timer);
  }, [sourceKey, season, episode, detailId]);

  // Fetch native stream when native source selected
  React.useEffect(() => {
    if (!catalogTitle || sourceKey !== "native-hls") {
      setNativeStream(null);
      return;
    }
    let cancelled = false;
    setResolving(true);
    setNativeStream(null);
    fetch("/api/stream/resolve", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ tmdbId: catalogTitle.tmdbId, type: catalogTitle.type, season, episode }),
    })
      .then((r) => r.json())
      .then((j) => {
        if (cancelled) return;
        if (j.stream) {
          setNativeStream({ url: j.stream.url, kind: j.stream.kind });
          if (j.fallback) toast.info("Debrid unavailable — using scraper demo stream.");
        } else {
          toast.error(j.error || "Could not resolve stream.");
        }
      })
      .catch(() => !cancelled && toast.error("Network error resolving stream."))
      .finally(() => !cancelled && setResolving(false));
    return () => { cancelled = true; };
  }, [catalogTitle, sourceKey, season, episode]);

  if (!catalogTitle) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center gap-4 px-6 text-center">
        <AlertCircle className="h-12 w-12 text-muted-foreground" />
        <h2 className="text-xl font-bold">Title not found</h2>
        <button onClick={() => setView("home")} className="text-primary hover:underline">
          ← Back to home
        </button>
      </div>
    );
  }

  // ─── Merge catalog + live TMDB data ───
  // Prefer live data for: cast, seasons, runtime, tagline, status, overview
  // Keep catalog fallback for any missing fields
  const title: Title = liveTitle
    ? {
        ...catalogTitle,
        cast: liveTitle.cast ?? catalogTitle.cast,
        seasons: liveTitle.seasons ?? catalogTitle.seasons,
        runtime: liveTitle.runtime ?? catalogTitle.runtime,
        tagline: liveTitle.tagline ?? catalogTitle.tagline,
        status: liveTitle.status ?? catalogTitle.status,
        overview: liveTitle.overview || catalogTitle.overview,
        voteAverage: liveTitle.voteAverage || catalogTitle.voteAverage,
        voteCount: liveTitle.voteCount || catalogTitle.voteCount,
        genres: liveTitle.genres.length > 0 ? liveTitle.genres : catalogTitle.genres,
        director: liveTitle.director ?? catalogTitle.director,
        posterPath: liveTitle.posterPath ?? catalogTitle.posterPath,
        backdropPath: liveTitle.backdropPath ?? catalogTitle.backdropPath,
      }
    : catalogTitle;

  const source = STREAM_SOURCES.find((s) => s.key === sourceKey)!;
  const embedUrl =
    sourceKey === "native-hls"
      ? null
      : buildEmbedUrl(sourceKey, { tmdbId: title.tmdbId, type: title.type, season, episode });
  const similar = similarTitles(title);
  const fansAlso = fansAlsoWatched(title, similar);

  const handlePlay = () => {
    recordWatch({
      id: title.id,
      title: title.title,
      posterPath: title.posterPath,
      backdropPath: title.backdropPath,
      type: title.type,
      year: title.year,
      progress: 5,
      season: title.type === "tv" ? season : undefined,
      episode: title.type === "tv" ? episode : undefined,
      source: sourceKey,
      updatedAt: Date.now(),
    });
  };

  const handleShare = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      toast.success("Link copied to clipboard!");
    } catch {
      toast.error("Failed to copy link.");
    }
  };

  // ─── Episode auto-advance toast handler ───
  const handleVideoEnded = () => {
    if (title.type !== "tv" || !canAdvanceEpisode(title, season, episode)) return;
    const next = nextEpisode(title, season, episode);
    if (!next) return;

    const advanceToNext = () => {
      setSeason(next.season);
      setEpisode(next.episode);
    };

    if (autoplayNext) {
      // Auto-advance with 5-second countdown toast
      let countdown = 5;
      const toastId = "auto-advance-countdown";

      const advance = () => {
        clearInterval(intervalRef);
        toast.dismiss(toastId);
        advanceToNext();
      };

      toast("Next Episode Available", {
        id: toastId,
        description: `S${next.season}E${next.episode} — Auto-playing in ${countdown}s`,
        icon: <SkipForward className="h-4 w-4 text-primary" />,
        duration: 10000,
        action: {
          label: "Play Next",
          onClick: advance,
        },
      });

      const intervalRef = setInterval(() => {
        countdown--;
        if (countdown <= 0) {
          clearInterval(intervalRef);
          toast.dismiss(toastId);
          advanceToNext();
        } else {
          toast("Next Episode Available", {
            id: toastId,
            description: `S${next.season}E${next.episode} — Auto-playing in ${countdown}s`,
            icon: <SkipForward className="h-4 w-4 text-primary" />,
            duration: 10000,
            action: {
              label: "Play Next",
              onClick: advance,
            },
          });
        }
      }, 1000);
    } else {
      // Just show the toast with "Play Next" action, no auto-advance
      toast("Next Episode Available", {
        description: `S${next.season}E${next.episode} — Click to continue watching`,
        icon: <SkipForward className="h-4 w-4 text-primary" />,
        duration: 10000,
        action: {
          label: "Play Next",
          onClick: advanceToNext,
        },
      });
    }
  };

  return (
    <div className="pb-12">
      {/* Backdrop hero */}
      <div className="relative h-[42vh] min-h-[300px] w-full overflow-hidden sm:h-[52vh]">
        <SmartImage
          src={backdropUrl(title.backdropPath, "original")}
          alt={title.title}
          className="h-full w-full object-cover"
        />
        {/* Cinematic gradient mesh overlay — multiple organic gradient stops */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background: [
              "radial-gradient(ellipse 120% 80% at 10% 90%, oklch(0.135 0.006 95 / 95%) 0%, transparent 60%)",
              "radial-gradient(ellipse 80% 60% at 90% 20%, oklch(0.83 0.14 95 / 8%) 0%, transparent 50%)",
              "radial-gradient(ellipse 100% 100% at 50% 120%, oklch(0.135 0.006 95 / 98%) 0%, transparent 70%)",
              "linear-gradient(to top, oklch(0.135 0.006 95 / 95%) 0%, oklch(0.135 0.006 95 / 60%) 30%, oklch(0.135 0.006 95 / 25%) 60%, transparent 100%)",
              "linear-gradient(to right, oklch(0.135 0.006 95 / 85%) 0%, oklch(0.135 0.006 95 / 40%) 40%, transparent 80%)",
            ].join(", "),
          }}
        />
        {/* Subtle dot-pattern noise overlay for texture depth */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-[0.03]"
          style={{
            backgroundImage: "radial-gradient(circle, oklch(1 0 0 / 80%) 1px, transparent 1px)",
            backgroundSize: "3px 3px",
          }}
        />
        {/* Animated gold sparkle particles */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
          <div className="detail-sparkle detail-sparkle-1 absolute h-1.5 w-1.5 rounded-full bg-primary/60 shadow-[0_0_8px_oklch(0.83_0.14_95/50%)]" />
          <div className="detail-sparkle detail-sparkle-2 absolute h-1 w-1 rounded-full bg-primary/40 shadow-[0_0_6px_oklch(0.83_0.14_95/35%)]" />
          <div className="detail-sparkle detail-sparkle-3 absolute h-1.5 w-1.5 rounded-full bg-primary/50 shadow-[0_0_10px_oklch(0.83_0.14_95/45%)]" />
        </div>
        <div className="absolute left-4 top-4 sm:left-6 lg:left-8">
          <button
            onClick={() => setView("home")}
            className="inline-flex items-center gap-1.5 rounded-lg border border-border/60 bg-card/60 px-3 py-1.5 text-sm font-medium text-foreground backdrop-blur transition-colors hover:bg-accent"
          >
            <ArrowLeft className="h-4 w-4" /> Back
          </button>
        </div>
        {/* Frosted-glass separator between hero and content below */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute bottom-0 left-0 right-0 h-16 backdrop-blur-sm"
          style={{
            background: "linear-gradient(to top, oklch(0.135 0.006 95 / 90%) 0%, transparent 100%)",
          }}
        />
      </div>

      <div className="relative mx-auto -mt-40 w-full max-w-7xl px-4 sm:-mt-48 sm:px-6 lg:px-8">
        {/* Ambient glow blobs behind content */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-0 overflow-hidden">
          <div className="absolute -left-20 top-0 h-[300px] w-[300px] rounded-full bg-primary/8 blur-[80px]" />
          <div className="absolute -right-20 top-40 h-[300px] w-[300px] rounded-full bg-chart-2/6 blur-[80px]" />
        </div>
        <div className="flex flex-col gap-6 sm:flex-row sm:gap-8">
          {/* Poster */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="mx-auto w-40 shrink-0 sm:mx-0 sm:w-56"
          >
            <div className="detail-poster-wrap overflow-hidden rounded-2xl border border-border/60 shadow-2xl shadow-black/60 ring-1 ring-black/30 transition-all duration-300 hover:shadow-[0_0_20px_oklch(0.83_0.14_95/25%),0_20px_50px_oklch(0_0_0/60%)] hover:ring-primary/40">
              <SmartImage
                src={posterUrl(title.posterPath, "w500")}
                alt={title.title}
                className="aspect-[2/3] w-full object-cover"
              />
            </div>
          </motion.div>

          {/* Info */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="flex-1 pt-2 sm:pt-32"
          >
            <div className="mb-3 flex flex-wrap items-center gap-2 text-xs">
              <span className="inline-flex items-center gap-1 rounded-full bg-primary/15 px-2.5 py-1 font-bold text-primary shadow-[0_2px_12px_oklch(0.83_0.14_95/25%)] ring-1 ring-primary/30 backdrop-blur drop-shadow-[0_2px_8px_oklch(0_0_0/40%)]">
                <Star className="h-3 w-3 fill-primary" /> {title.voteAverage.toFixed(1)}
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-card px-2.5 py-1 font-medium text-muted-foreground ring-1 ring-border/60">
                <Calendar className="h-3 w-3" /> {title.year}
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-card px-2.5 py-1 font-medium uppercase tracking-wide text-muted-foreground ring-1 ring-border/60">
                {title.type === "tv" ? <Tv className="h-3 w-3" /> : <Film className="h-3 w-3" />}
                {title.type === "tv" ? "Series" : "Movie"}
              </span>
              {title.runtime && (
                <span className="inline-flex items-center gap-1 rounded-full bg-card px-2.5 py-1 font-medium text-muted-foreground ring-1 ring-border/60">
                  <Clock className="h-3 w-3" /> {title.runtime}m
                </span>
              )}
              {title.voteCount > 0 && (
                <span className="rounded-full bg-card px-2.5 py-1 font-medium text-muted-foreground ring-1 ring-border/60">
                  {title.voteCount.toLocaleString()} votes
                </span>
              )}
            </div>

            <h1
              className="text-balance text-3xl font-extrabold tracking-tight text-foreground sm:text-4xl lg:text-5xl"
              style={{
                textShadow: [
                  "0 2px 4px oklch(0 0 0 / 80%)",
                  "0 0 30px oklch(0.83 0.14 95 / 25%)",
                ].join(", "),
              }}
            >
              {title.title}
              {/* Live badge — green pulsing dot + "TMDB" */}
              {liveActive && (
                <span className="ml-3 inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-xs font-bold text-emerald-400 ring-1 ring-emerald-500/30">
                  <span className="inline-block h-1.5 w-1.5 rounded-full bg-emerald-400 pulse-dot" />
                  TMDB
                </span>
              )}
            </h1>
            {title.tagline && (
              <p className="mt-2.5 border-l-2 border-primary/60 pl-3 text-sm italic text-primary/80 sm:text-base">
                {title.tagline}
              </p>
            )}

            {/* Quick Info pill row — runtime · year · type · rating */}
            <div className="mt-3 flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
              {title.runtime && (
                <span className="inline-flex items-center gap-1 rounded-full border border-border/60 bg-card/50 px-2.5 py-0.5 font-medium text-foreground/80 backdrop-blur">
                  <Clock className="h-3 w-3 text-primary/80" /> {title.runtime}m
                </span>
              )}
              <span aria-hidden="true" className="inline-block h-1 w-1 rounded-full bg-primary/70" />
              <span className="inline-flex items-center gap-1 rounded-full border border-border/60 bg-card/50 px-2.5 py-0.5 font-medium text-foreground/80 backdrop-blur">
                <Calendar className="h-3 w-3 text-primary/80" /> {title.year}
              </span>
              <span aria-hidden="true" className="inline-block h-1 w-1 rounded-full bg-primary/70" />
              <span className="inline-flex items-center gap-1 rounded-full border border-border/60 bg-card/50 px-2.5 py-0.5 font-medium uppercase tracking-wide text-foreground/80 backdrop-blur">
                {title.type === "tv" ? <Tv className="h-3 w-3 text-primary/80" /> : <Film className="h-3 w-3 text-primary/80" />}
                {title.type === "tv" ? "Series" : "Movie"}
              </span>
              <span aria-hidden="true" className="inline-block h-1 w-1 rounded-full bg-primary/70" />
              <span className="inline-flex items-center gap-1 rounded-full border border-primary/30 bg-primary/15 px-2.5 py-0.5 font-bold text-primary backdrop-blur drop-shadow-[0_2px_8px_oklch(0.83_0.14_95/25%)]">
                <Star className="h-3 w-3 fill-primary" /> {title.voteAverage.toFixed(1)}
              </span>
            </div>

            <div className="mt-3 flex flex-wrap gap-2">
              {title.genres.map((g) => (
                <span
                  key={g}
                  className="genre-pill rounded-md border border-border/60 bg-card/60 px-2.5 py-0.5 text-xs font-medium text-foreground shadow-[inset_0_1px_3px_oklch(0_0_0/30%)] transition-all duration-200 hover:shadow-[0_0_10px_oklch(0.83_0.14_95/20%),inset_0_1px_3px_oklch(0_0_0/30%)] hover:border-primary/30 hover:text-primary"
                >
                  {g}
                </span>
              ))}
            </div>

            <p className="mt-4 line-clamp-4 max-w-2xl text-sm leading-relaxed text-foreground/90 sm:text-base">
              {title.overview}
            </p>

            <div className="mt-5 flex flex-wrap items-center gap-3">
              <button
                onClick={() => {
                  handlePlay();
                  document.getElementById("player-section")?.scrollIntoView({ behavior: "smooth", block: "center" });
                }}
                className="inline-flex items-center gap-2 rounded-xl bg-primary px-6 py-3 text-sm font-bold text-primary-foreground shadow-lg shadow-primary/30 transition-all hover:scale-[1.03] hover:bg-primary/90"
              >
                <Play className="h-4 w-4 fill-primary-foreground" /> Play Now
              </button>
              <button
                onClick={() => toggleWatchlist(title)}
                className={cn(
                  "inline-flex items-center gap-2 rounded-xl border px-4 py-3 text-sm font-semibold transition-all",
                  isInWatchlist
                    ? "border-primary/40 bg-primary/10 text-primary"
                    : "border-border/60 bg-card/60 text-foreground hover:bg-accent"
                )}
              >
                {isInWatchlist ? <Check className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
                {isInWatchlist ? "In Watchlist" : "Watchlist"}
              </button>
              {sourceKey === "native-hls" && (
                <button
                  onClick={() => toast.info("Download initiated via debrid")}
                  className="inline-flex items-center gap-2 rounded-xl border border-border/60 bg-card/60 px-4 py-3 text-sm font-semibold text-foreground transition-all hover:bg-accent"
                >
                  <Download className="h-4 w-4" /> Download
                </button>
              )}
            </div>
          </motion.div>
        </div>

        {/* Player section */}
        <div id="player-section" className="mt-10 scroll-mt-24">
          <div className="mb-3 flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="flex items-center gap-2 text-lg font-bold">
                <Play className="h-5 w-5 text-primary" /> Now Playing
                {title.type === "tv" && (
                  <span className="text-sm font-normal text-muted-foreground">
                    · S{season} E{episode}
                  </span>
                )}
              </h2>
              {/* Meta strip: title · year · runtime/seasons · rating */}
              <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
                <span className="font-bold text-foreground">{title.title}</span>
                <span aria-hidden="true" className="text-muted-foreground/50">·</span>
                <span className="inline-flex items-center gap-1">
                  <Calendar className="h-3 w-3" /> {title.year}
                </span>
                <span aria-hidden="true" className="text-muted-foreground/50">·</span>
                <span className="inline-flex items-center gap-1">
                  {title.type === "tv" ? <Tv className="h-3 w-3" /> : <Film className="h-3 w-3" />}
                  {title.type === "tv"
                    ? `${title.seasons?.length ?? 0} season${(title.seasons?.length ?? 0) === 1 ? "" : "s"}`
                    : title.runtime
                      ? `${title.runtime}m`
                      : "—"}
                </span>
                <span aria-hidden="true" className="text-muted-foreground/50">·</span>
                <span className="inline-flex items-center gap-1 font-semibold text-primary">
                  <Star className="h-3 w-3 fill-primary" /> {title.voteAverage.toFixed(1)}
                </span>
              </div>
            </div>

            {/* Source selector */}
            <div className="relative">
              <button
                onClick={() => setShowSourceMenu((s) => !s)}
                className="inline-flex items-center gap-2 rounded-xl border border-border/60 bg-card px-4 py-2.5 text-sm font-semibold text-foreground transition-colors hover:border-primary/40 hover:bg-accent"
              >
                {source.resilient ? <Zap className="h-4 w-4 text-primary" /> : <Server className="h-4 w-4 text-primary" />}
                <span className="hidden sm:inline">Source:</span> {source.label}
                {source.resilient && <Shield className="h-3.5 w-3.5 text-emerald-400" />}
                <ChevronDown className="h-4 w-4 text-muted-foreground" />
              </button>
              {showSourceMenu && (
                <>
                  <div className="fixed inset-0 z-40" onClick={() => setShowSourceMenu(false)} />
                  <div className="absolute right-0 top-12 z-50 w-80 overflow-hidden rounded-xl border border-border/60 bg-popover shadow-2xl shadow-black/50">
                    <div className="border-b border-border/60 px-3 py-2 text-xs font-bold uppercase tracking-wider text-muted-foreground">
                      Streaming Servers
                    </div>
                    <div className="max-h-80 overflow-y-auto p-1.5">
                      {STREAM_SOURCES.map((s) => {
                        const isActive = s.key === sourceKey;
                        const isDefault = s.key === defaultSourceKey;
                        return (
                          <button
                            key={s.key}
                            onClick={() => {
                              setSourceKey(s.key);
                              setShowSourceMenu(false);
                              setIframeError(false);
                              setIframeLoaded(false);
                              setIframeTimeout(false);
                              setOverlayDismissed(false);
                            }}
                            className={cn(
                              "source-card flex w-full items-start gap-3 rounded-lg border p-2.5 text-left",
                              isActive
                                ? "border-primary/40 bg-primary/12"
                                : "border-transparent hover:border-primary/30 hover:bg-accent"
                            )}
                          >
                            <div className={cn(
                              "mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg",
                              s.resilient ? "bg-emerald-500/15 text-emerald-400" : "bg-primary/12 text-primary"
                            )}>
                              {s.resilient ? <Zap className="h-4 w-4" /> : <Server className="h-4 w-4" />}
                            </div>
                            <div className="min-w-0 flex-1">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <span className="text-sm font-semibold text-foreground">{s.label}</span>
                                {isDefault && (
                                  <span className="rounded bg-primary px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wide text-primary-foreground">
                                    Default
                                  </span>
                                )}
                                {s.resilient && (
                                  <span className="rounded bg-emerald-500/15 px-1.5 py-0.5 text-[9px] font-bold uppercase text-emerald-400">
                                    Resilient
                                  </span>
                                )}
                                <SourceHealthBadge sourceKey={s.key} />
                              </div>
                              <p className="mt-0.5 line-clamp-2 text-xs text-muted-foreground">{s.description}</p>
                            </div>
                            {isActive && <Check className="mt-1 h-4 w-4 shrink-0 text-primary" />}
                          </button>
                        );
                      })}
                    </div>
                    <div className="border-t border-border/60 px-3 py-2 text-[11px] text-muted-foreground">
                      Embed providers serve an iframe. <span className="text-emerald-400">Native HLS</span> resolves a direct stream via your debrid/scraper — no ads.
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>

          {/* Episode selector for TV */}
          {title.type === "tv" && title.seasons && (
            <EpisodeSelector
              title={title}
              season={season}
              episode={episode}
              onSeason={setSeason}
              onEpisode={setEpisode}
            />
          )}

          {/* Player surface — gradient frame (olive-gold/20) + rounded corners */}
          <div className="frame-gold overflow-hidden rounded-2xl bg-black shadow-2xl shadow-black/50">
            {sourceKey === "native-hls" ? (
              <div className="relative aspect-video w-full">
                {resolving ? (
                  <div className="flex aspect-video w-full flex-col items-center justify-center gap-3 bg-black text-white">
                    <Loader2 className="h-8 w-8 animate-spin text-primary" />
                    <div className="text-sm">Resolving direct stream via debrid / scraper…</div>
                  </div>
                ) : nativeStream ? (
                  <VideoPlayer
                    src={nativeStream.url}
                    kind={nativeStream.kind}
                    poster={backdropUrl(title.backdropPath, "w1280")}
                    autoPlay
                    hasNext={title.type === "tv" && canAdvanceEpisode(title, season, episode)}
                    nextLabel={nextEpisodeLabel(title, season, episode)}
                    quality={defaultQuality}
                    // Placeholder — no subtitle sources wired yet. The CC popover
                    // will show "Off" until VTT tracks are sourced from a provider.
                    subtitles={[]}
                    skipIntro={skipIntroPref && title.type === "tv" ? true : undefined}
                    onProgress={(pct) => {
                      if (pct > 5) recordWatch({
                        id: title.id, title: title.title, posterPath: title.posterPath,
                        backdropPath: title.backdropPath, type: title.type, year: title.year,
                        progress: pct, season, episode, source: sourceKey, updatedAt: Date.now(),
                      });
                    }}
                    onEnded={handleVideoEnded}
                  />
                ) : (
                  <div className="flex aspect-video w-full items-center justify-center bg-black text-sm text-white/60">
                    Preparing native stream…
                  </div>
                )}
              </div>
            ) : embedUrl ? (
              <div className="relative aspect-video w-full bg-black">
                {/* Iframe stays mounted underneath so it can keep loading; overlays sit on top */}
                <iframe
                  key={embedUrl}
                  src={embedUrl}
                  title={`${title.title} player`}
                  className="h-full w-full"
                  allowFullScreen
                  referrerPolicy="no-referrer"
                  sandbox="allow-scripts allow-same-origin allow-forms allow-presentation allow-popups"
                  allow="encrypted-media; autoplay"
                  onError={() => setIframeError(true)}
                  onLoad={() => {
                    // The iframe document finished loading. In sandbox envs
                    // this is just the provider's "Please Disable Sandbox"
                    // error page — but we still mark loaded so the spinner
                    // hides. The 15s timeout overlay covers the failure case.
                    setIframeLoaded(true);
                  }}
                />

                {/* Status indicator dot (top-right): green = loaded, amber = loading, red = failed */}
                <div className="pointer-events-none absolute right-3 top-3 z-30 flex items-center gap-1.5 rounded-full bg-black/60 px-2 py-1 backdrop-blur">
                  <span
                    className={cn(
                      "player-status-dot inline-block h-2 w-2 rounded-full",
                      iframeError || (iframeTimeout && !overlayDismissed)
                        ? "bg-rose-500 text-rose-500"
                        : iframeLoaded
                          ? "bg-emerald-400 text-emerald-400"
                          : "bg-amber-400 text-amber-400"
                    )}
                  />
                  <span className="text-[10px] font-semibold uppercase tracking-wide text-white/80">
                    {iframeError || (iframeTimeout && !overlayDismissed)
                      ? "Failed"
                      : iframeLoaded
                        ? "Loaded"
                        : "Loading"}
                  </span>
                </div>

                {/* Loading overlay (spinner) — only while waiting, before any error/timeout */}
                {!iframeLoaded && !iframeError && !iframeTimeout && (
                  <div className="absolute inset-0 z-20 flex flex-col items-center justify-center gap-3 bg-black/80 backdrop-blur-sm">
                    <Loader2 className="h-8 w-8 animate-spin text-primary" />
                    <div className="text-sm text-white/70">Loading player…</div>
                  </div>
                )}

                {/* Stream unavailable overlay (timeout OR error) — iframe stays underneath.
                    User can dismiss with the "x" if they can see video playing (unrestricted env). */}
                {(iframeTimeout || iframeError) && !overlayDismissed && (
                  <StreamUnavailableOverlay
                    title={title}
                    reason={
                      iframeError
                        ? "This source returned an error."
                        : "This source is having trouble loading in your browser."
                    }
                    onTryAnother={() => {
                      setIframeError(false);
                      setIframeLoaded(false);
                      setIframeTimeout(false);
                      setOverlayDismissed(false);
                      const keys = STREAM_SOURCES.map((s) => s.key).filter((k) => k !== "native-hls");
                      const ci = keys.indexOf(sourceKey);
                      const nextKey = keys[(ci + 1) % keys.length] as StreamSourceKey;
                      setSourceKey(nextKey);
                    }}
                    onSwitchToNative={() => {
                      setIframeError(false);
                      setIframeTimeout(false);
                      setIframeLoaded(false);
                      setOverlayDismissed(false);
                      setSourceKey("native-hls");
                    }}
                    onDismiss={() => setOverlayDismissed(true)}
                  />
                )}
              </div>
            ) : null}
          </div>

          {/* Source info banner */}
          <div className="mt-3 flex flex-wrap items-center gap-3 rounded-xl border border-border/60 bg-card/40 p-3 text-xs text-muted-foreground">
            <span className="inline-flex items-center gap-1.5 font-semibold text-foreground">
              <Server className="h-3.5 w-3.5 text-primary" /> {source.label}
            </span>
            <span className="text-muted-foreground/60">·</span>
            <span>{source.description}</span>
            {source.resilient && (
              <span className="ml-auto inline-flex items-center gap-1 rounded-full bg-emerald-500/12 px-2 py-0.5 font-semibold text-emerald-400">
                <Shield className="h-3 w-3" /> Self-hosted — cannot be banned
              </span>
            )}
          </div>
        </div>

        {/* Metadata grid — glassmorphism effect */}
        <div className="mt-10 grid gap-4 sm:grid-cols-3 lg:grid-cols-6">
          <MetaCard label="Status" value={title.status || "—"} />
          <MetaCard label={title.type === "tv" ? "Seasons" : "Runtime"} value={title.type === "tv" ? `${title.seasons?.length ?? 0} season(s)` : title.runtime ? `${title.runtime} min` : "—"} />
          <MetaCard label="Director / Creator" value={title.director || (title.type === "tv" ? "Various" : "—")} />
          <MetaCard label="Language" value="English" icon={<Globe className="h-3.5 w-3.5" />} />
          <MetaCard
            label="Rating"
            value={`${title.voteAverage.toFixed(1)} / 10`}
            subtitle={`${title.voteCount.toLocaleString()} votes`}
            icon={<Star className="h-3.5 w-3.5 fill-primary text-primary" />}
          />
          <MetaCard
            label="Share"
            value="Copy link"
            hint="Click to copy"
            onClick={handleShare}
            icon={<Share2 className="h-3.5 w-3.5" />}
          />
        </div>

        {/* Cast section */}
        {title.cast && title.cast.length > 0 && (
          <div className="mt-10">
            <ContentRail title="Cast" subtitle="Top billed cast">
              {title.cast.map((member, i) => (
                <CastCard key={member.name} member={member} index={i} />
              ))}
            </ContentRail>
          </div>
        )}

        {/* Similar */}
        {similar.length > 0 && (
          <div className="mt-12">
            <ContentRail title="More Like This">
              {similar.map((t, i) => (
                <PosterCard key={t.id} title={t} index={i} />
              ))}
            </ContentRail>
          </div>
        )}

        {/* Fans Also Watched */}
        {fansAlso.length >= 3 && (
          <div className="mt-8">
            <ContentRail title="Fans Also Watched" subtitle="Viewers who watched this also enjoyed">
              {fansAlso.map((t, i) => (
                <PosterCard key={t.id} title={t} index={i} />
              ))}
            </ContentRail>
          </div>
        )}
      </div>
    </div>
  );
}

function MetaCard({ label, value, subtitle, icon, hint, onClick }: {
  label: string;
  value: string;
  subtitle?: string;
  hint?: string;
  icon?: React.ReactNode;
  onClick?: () => void;
}) {
  const isClickable = !!onClick;
  const Comp = isClickable ? "button" : "div";
  return (
    <Comp
      onClick={onClick}
      className={cn(
        "group/meta relative flex flex-col overflow-hidden rounded-xl border border-white/5 bg-card/60 p-4 text-left backdrop-blur-sm transition-all duration-200",
        isClickable &&
          "cursor-pointer hover:border-primary/40 hover:bg-accent hover:shadow-[0_0_0_1px_oklch(0.83_0.14_95/40%),0_4px_16px_oklch(0.83_0.14_95/15%)]"
      )}
    >
      <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-muted-foreground">
        {icon}
        {label}
      </div>
      <div className="mt-1 flex items-center gap-1.5 text-sm font-semibold text-foreground">
        <span className="truncate">{value}</span>
        {/* Slide-in arrow on hover for clickable cards */}
        {isClickable && (
          <ArrowRight className="h-3.5 w-3.5 shrink-0 -translate-x-2 text-primary opacity-0 transition-all duration-200 group-hover/meta:translate-x-0 group-hover/meta:opacity-100" />
        )}
      </div>
      {subtitle && (
        <div className="mt-0.5 text-xs text-muted-foreground">{subtitle}</div>
      )}
      {hint && (
        <div className="mt-0.5 text-[10px] font-medium text-primary/70 opacity-0 transition-opacity duration-200 group-hover/meta:opacity-100">
          {hint}
        </div>
      )}
    </Comp>
  );
}

function CastCard({ member, index }: { member: CastMember; index: number }) {
  const initials = member.name
    .split(" ")
    .map((n) => n[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  const hue = member.name.split("").reduce((a, c) => a + c.charCodeAt(0), 0) % 360;

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-40px" }}
      transition={{ duration: 0.4, delay: Math.min(index * 0.05, 0.3) }}
      className="group w-32 shrink-0 sm:w-36"
    >
      <div className="cast-card-hover flex flex-col items-center gap-2.5 rounded-xl border border-border/60 bg-card/40 p-3.5 backdrop-blur-sm group-hover:border-primary/50 group-hover:bg-card/60">
        {member.profilePath ? (
          <SmartImage
            src={profileUrl(member.profilePath)}
            alt={member.name}
            className="h-24 w-24 rounded-full object-cover ring-2 ring-transparent transition-shadow group-hover:ring-primary/60"
          />
        ) : (
          <div
            className="flex h-24 w-24 items-center justify-center rounded-full text-xl font-bold text-white ring-2 ring-transparent transition-shadow group-hover:ring-primary/60"
            style={{ background: `hsl(${hue}, 40%, 35%)` }}
          >
            {initials}
          </div>
        )}
        <div className="text-center">
          <div className="line-clamp-1 text-xs font-bold text-foreground">{member.name}</div>
          <div className="line-clamp-1 text-[10px] italic text-muted-foreground">{member.character}</div>
        </div>
      </div>
    </motion.div>
  );
}

/**
 * StreamUnavailableOverlay — shown above the iframe when the embed provider
 * is blocked or stalls. Uses a blurred backdrop of the title as background.
 * The iframe stays mounted underneath so if it eventually loads we can fade
 * this out and reveal the player.
 */
function StreamUnavailableOverlay({
  title,
  reason,
  onTryAnother,
  onSwitchToNative,
  onDismiss,
}: {
  title: Title;
  reason: string;
  onTryAnother: () => void;
  onSwitchToNative: () => void;
  onDismiss: () => void;
}) {
  return (
    <div className="overlay-fade absolute inset-0 z-20 flex flex-col items-center justify-center gap-3 overflow-hidden p-6 text-center">
      {/* Blurred poster backdrop */}
      <div className="absolute inset-0">
        <SmartImage
          src={backdropUrl(title.backdropPath, "w780")}
          alt=""
          className="h-full w-full scale-110 object-cover blur-xl"
        />
        <div className="absolute inset-0 bg-black/75" />
      </div>

      {/* Dismiss "x" button (top-right) — for users who can see video playing */}
      <button
        onClick={onDismiss}
        aria-label="Dismiss and reveal player"
        title="Dismiss — I can see the video"
        className="absolute right-3 top-3 z-10 flex h-7 w-7 items-center justify-center rounded-full border border-white/25 bg-black/50 text-white/80 backdrop-blur transition-colors hover:bg-black/70 hover:text-white"
      >
        <X className="h-4 w-4" />
      </button>

      {/* Content */}
      <div className="relative flex max-w-md flex-col items-center gap-2.5">
        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-amber-500/20 text-amber-400 ring-1 ring-amber-500/40">
          <AlertCircle className="h-6 w-6" />
        </div>
        <h3 className="text-base font-bold text-white">Stream Unavailable</h3>
        <p className="text-xs font-semibold text-primary">{title.title}</p>
        <p className="text-sm leading-relaxed text-white/85">
          {reason} Try another server below or use the Native HLS player.
        </p>
        <div className="mt-2 flex flex-wrap items-center justify-center gap-3">
          <button
            onClick={onTryAnother}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-white/25 bg-white/10 px-4 text-xs font-bold text-white transition-colors hover:bg-white/20"
          >
            <Server className="h-3.5 w-3.5" />
            Try Another Source
          </button>
          <button
            onClick={onSwitchToNative}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-primary px-4 text-xs font-bold text-primary-foreground shadow-lg shadow-primary/30 transition-colors hover:bg-primary/90"
          >
            <Zap className="h-3.5 w-3.5" />
            Switch to Native HLS
          </button>
        </div>
      </div>
    </div>
  );
}

function EpisodeSelector({
  title, season, episode, onSeason, onEpisode,
}: {
  title: Title; season: number; episode: number;
  onSeason: (n: number) => void; onEpisode: (n: number) => void;
}) {
  const seasons = title.seasons ?? [];
  const currentSeason = seasons.find((s) => s.seasonNumber === season) ?? seasons[0];
  const epCount = currentSeason?.episodeCount ?? 10;
  return (
    <div className="mb-4 flex flex-col gap-3 rounded-xl border border-border/60 bg-card/40 p-3 sm:flex-row sm:items-center">
      <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
        <ListVideo className="h-4 w-4 text-primary" /> Episodes
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <select
          value={season}
          onChange={(e) => { onSeason(Number(e.target.value)); onEpisode(1); }}
          className="rounded-lg border border-border/60 bg-background px-3 py-1.5 text-sm text-foreground focus:border-primary/50 focus:outline-none"
        >
          {seasons.map((s) => (
            <option key={s.seasonNumber} value={s.seasonNumber}>
              {s.name} ({s.episodeCount} ep)
            </option>
          ))}
        </select>
        <div className="flex max-w-xs flex-wrap gap-1">
          {Array.from({ length: Math.min(epCount, 30) }, (_, i) => i + 1).map((ep) => (
            <button
              key={ep}
              onClick={() => onEpisode(ep)}
              className={cn(
                "h-8 w-8 rounded-md text-xs font-semibold transition-colors",
                ep === episode
                  ? "bg-primary text-primary-foreground"
                  : "bg-accent text-muted-foreground hover:bg-accent/80 hover:text-foreground"
              )}
            >
              {ep}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

/**
 * Auto-advance helpers — compute the next episode (or next season's first
 * episode) for TV titles. Used by the player's `onEnded` to support
 * "autoplay next episode" behavior.
 */
function nextEpisode(
  title: Title,
  season: number,
  episode: number
): { season: number; episode: number } | null {
  const seasons = title.seasons ?? [];
  if (seasons.length === 0) return null;
  const currentSeason = seasons.find((s) => s.seasonNumber === season) ?? seasons[0];
  if (episode < currentSeason.episodeCount) {
    return { season: currentSeason.seasonNumber, episode: episode + 1 };
  }
  // Wrap to next season's first episode.
  const idx = seasons.findIndex((s) => s.seasonNumber === currentSeason.seasonNumber);
  if (idx >= 0 && idx + 1 < seasons.length) {
    return { season: seasons[idx + 1].seasonNumber, episode: 1 };
  }
  return null;
}

function canAdvanceEpisode(title: Title, season: number, episode: number): boolean {
  return nextEpisode(title, season, episode) !== null;
}

function nextEpisodeLabel(title: Title, season: number, episode: number): string | undefined {
  const next = nextEpisode(title, season, episode);
  if (!next) return undefined;
  return `S${next.season} E${next.episode}`;
}
