"use client";

import * as React from "react";
import { motion } from "framer-motion";
import {
  ArrowLeft, Play, Star, Plus, Check, Calendar, Clock, Film, Tv,
  Server, Shield, Loader2, Download, AlertCircle, ListVideo, ChevronDown,
  Share2, Globe, Users,
} from "lucide-react";
import { useNav, useApp } from "@/lib/store";
import { getTitle, similarTitles, backdropUrl, posterUrl, profileUrl } from "@/lib/catalog";
import { STREAM_SOURCES, buildEmbedUrl } from "@/lib/stream-sources";
import type { StreamSourceKey, Title, CastMember } from "@/lib/types";
import { SmartImage } from "@/components/smart-image";
import { PosterCard } from "@/components/poster-card";
import { ContentRail } from "@/components/content-rail";
import { VideoPlayer } from "@/components/video-player";
import { SourceHealthBadge } from "@/components/source-health-badge";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

export function DetailView() {
  const detailId = useNav((s) => s.detailId);
  const setView = useNav((s) => s.setView);
  const title = detailId ? getTitle(detailId) : undefined;

  const [sourceKey, setSourceKey] = React.useState<StreamSourceKey>("vidlink");
  const [season, setSeason] = React.useState(1);
  const [episode, setEpisode] = React.useState(1);
  const [showSourceMenu, setShowSourceMenu] = React.useState(false);
  const [nativeStream, setNativeStream] = React.useState<{ url: string; kind: "hls" | "mp4" } | null>(null);
  const [resolving, setResolving] = React.useState(false);
  const [iframeError, setIframeError] = React.useState(false);
  const [iframeLoaded, setIframeLoaded] = React.useState(false);
  const [iframeTimeout, setIframeTimeout] = React.useState(false);

  const toggleWatchlist = useApp((s) => s.toggleWatchlist);
  const isInWatchlist = useApp((s) => s.watchlist.some((x) => x.id === (title?.id ?? "")));
  const recordWatch = useApp((s) => s.recordWatch);

  React.useEffect(() => {
    // reset on title change
    setSourceKey("vidlink");
    setSeason(1);
    setEpisode(1);
    setNativeStream(null);
    setIframeError(false);
    setIframeLoaded(false);
    setIframeTimeout(false);
  }, [detailId]);

  // Iframe timeout fallback (15s)
  React.useEffect(() => {
    if (sourceKey === "native-hls" || iframeError || iframeLoaded) return;
    setIframeTimeout(false);
    const timer = setTimeout(() => {
      if (!iframeLoaded) setIframeTimeout(true);
    }, 15000);
    return () => clearTimeout(timer);
  }, [sourceKey, iframeError, iframeLoaded]);

  // Fetch native stream when native source selected
  React.useEffect(() => {
    if (!title || sourceKey !== "native-hls") {
      setNativeStream(null);
      return;
    }
    let cancelled = false;
    setResolving(true);
    setNativeStream(null);
    fetch("/api/stream/resolve", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ tmdbId: title.tmdbId, type: title.type, season, episode }),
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
  }, [title, sourceKey, season, episode]);

  if (!title) {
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

  const source = STREAM_SOURCES.find((s) => s.key === sourceKey)!;
  const embedUrl =
    sourceKey === "native-hls"
      ? null
      : buildEmbedUrl(sourceKey, { tmdbId: title.tmdbId, type: title.type, season, episode });
  const similar = similarTitles(title);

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

  return (
    <div className="pb-12">
      {/* Backdrop hero */}
      <div className="relative h-[42vh] min-h-[300px] w-full overflow-hidden sm:h-[52vh]">
        <SmartImage
          src={backdropUrl(title.backdropPath, "original")}
          alt={title.title}
          className="h-full w-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-background via-background/70 to-background/30" />
        <div className="absolute inset-0 bg-gradient-to-r from-background/80 to-transparent" />
        <div className="absolute left-4 top-4 sm:left-6 lg:left-8">
          <button
            onClick={() => setView("home")}
            className="inline-flex items-center gap-1.5 rounded-lg border border-border/60 bg-card/60 px-3 py-1.5 text-sm font-medium text-foreground backdrop-blur transition-colors hover:bg-accent"
          >
            <ArrowLeft className="h-4 w-4" /> Back
          </button>
        </div>
      </div>

      <div className="mx-auto -mt-40 w-full max-w-7xl px-4 sm:-mt-48 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-6 sm:flex-row sm:gap-8">
          {/* Poster */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="mx-auto w-40 shrink-0 sm:mx-0 sm:w-56"
          >
            <div className="overflow-hidden rounded-2xl border border-border/60 shadow-2xl shadow-black/50">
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
              <span className="inline-flex items-center gap-1 rounded-full bg-primary/15 px-2.5 py-1 font-bold text-primary ring-1 ring-primary/30">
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

            <h1 className="text-balance text-3xl font-extrabold tracking-tight text-foreground sm:text-4xl lg:text-5xl">
              {title.title}
            </h1>
            {title.tagline && (
              <p className="mt-2 text-sm font-medium italic text-primary/90 sm:text-base">
                {title.tagline}
              </p>
            )}

            <div className="mt-3 flex flex-wrap gap-2">
              {title.genres.map((g) => (
                <span key={g} className="rounded-md border border-border/60 bg-card/60 px-2 py-0.5 text-xs font-medium text-foreground">
                  {g}
                </span>
              ))}
            </div>

            <p className="mt-4 max-w-2xl text-sm leading-relaxed text-muted-foreground sm:text-base">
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
          <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
            <h2 className="flex items-center gap-2 text-lg font-bold">
              <Play className="h-5 w-5 text-primary" /> Now Playing
              {title.type === "tv" && (
                <span className="text-sm font-normal text-muted-foreground">
                  · S{season} E{episode}
                </span>
              )}
            </h2>

            {/* Source selector */}
            <div className="relative">
              <button
                onClick={() => setShowSourceMenu((s) => !s)}
                className="inline-flex items-center gap-2 rounded-xl border border-border/60 bg-card px-4 py-2.5 text-sm font-semibold text-foreground transition-colors hover:bg-accent"
              >
                <Server className="h-4 w-4 text-primary" />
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
                      {STREAM_SOURCES.map((s) => (
                        <button
                          key={s.key}
                          onClick={() => {
                            setSourceKey(s.key);
                            setShowSourceMenu(false);
                            setIframeError(false);
                            setIframeLoaded(false);
                            setIframeTimeout(false);
                          }}
                          className={cn(
                            "flex w-full items-start gap-3 rounded-lg p-2.5 text-left transition-colors",
                            s.key === sourceKey ? "bg-primary/12" : "hover:bg-accent"
                          )}
                        >
                          <div className={cn(
                            "mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg",
                            s.resilient ? "bg-emerald-500/15 text-emerald-400" : "bg-primary/12 text-primary"
                          )}>
                            {s.resilient ? <Shield className="h-4 w-4" /> : <Server className="h-4 w-4" />}
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="text-sm font-semibold text-foreground">{s.label}</span>
                              {s.resilient && (
                                <span className="rounded bg-emerald-500/15 px-1.5 py-0.5 text-[9px] font-bold uppercase text-emerald-400">
                                  Resilient
                                </span>
                              )}
                              <SourceHealthBadge sourceKey={s.key} />
                            </div>
                            <p className="mt-0.5 line-clamp-2 text-xs text-muted-foreground">{s.description}</p>
                          </div>
                          {s.key === sourceKey && <Check className="mt-1 h-4 w-4 shrink-0 text-primary" />}
                        </button>
                      ))}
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

          {/* Player surface */}
          <div className="overflow-hidden rounded-2xl border border-border/60 bg-black shadow-2xl shadow-black/50">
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
                    onProgress={(pct) => {
                      if (pct > 5) recordWatch({
                        id: title.id, title: title.title, posterPath: title.posterPath,
                        backdropPath: title.backdropPath, type: title.type, year: title.year,
                        progress: pct, season, episode, source: sourceKey, updatedAt: Date.now(),
                      });
                    }}
                  />
                ) : (
                  <div className="flex aspect-video w-full items-center justify-center bg-black text-sm text-white/60">
                    Preparing native stream…
                  </div>
                )}
              </div>
            ) : embedUrl ? (
              <div className="relative aspect-video w-full bg-black">
                {iframeError ? (
                  <div className="flex aspect-video w-full flex-col items-center justify-center gap-3 bg-black p-6 text-center">
                    <AlertCircle className="h-10 w-10 text-amber-400" />
                    <div className="max-w-sm text-sm text-white/90">
                      This source is having trouble loading. Try switching to another server or use the Native HLS player for a guaranteed stream.
                    </div>
                    <div className="flex flex-wrap items-center gap-3">
                      <button
                        onClick={() => {
                          setIframeError(false);
                          setIframeLoaded(false);
                          setIframeTimeout(false);
                          // Cycle to next source
                          const keys = STREAM_SOURCES.map(s => s.key).filter(k => k !== "native-hls");
                          const ci = keys.indexOf(sourceKey);
                          const nextKey = keys[(ci + 1) % keys.length] as StreamSourceKey;
                          setSourceKey(nextKey);
                        }}
                        className="mt-2 rounded-lg border border-white/20 bg-white/10 px-4 py-2 text-xs font-bold text-white transition-colors hover:bg-white/20"
                      >
                        Try Another Source
                      </button>
                      <button
                        onClick={() => { setIframeError(false); setSourceKey("native-hls"); }}
                        className="mt-2 rounded-lg bg-primary px-4 py-2 text-xs font-bold text-primary-foreground"
                      >
                        Switch to Native HLS
                      </button>
                    </div>
                  </div>
                ) : (
                  <>
                    {/* Loading overlay */}
                    {!iframeLoaded && !iframeTimeout && (
                      <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-3 bg-black/80">
                        <Loader2 className="h-8 w-8 animate-spin text-primary" />
                        <div className="text-sm text-white/70">Loading player…</div>
                      </div>
                    )}
                    {/* Timeout warning */}
                    {iframeTimeout && !iframeLoaded && (
                      <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-3 bg-black/80 p-6 text-center">
                        <AlertCircle className="h-8 w-8 text-amber-400" />
                        <div className="max-w-sm text-sm text-white/90">
                          This source is taking longer than expected to load. It may be experiencing issues.
                        </div>
                        <div className="flex flex-wrap items-center gap-3">
                          <button
                            onClick={() => {
                              setIframeTimeout(false);
                              const keys = STREAM_SOURCES.map(s => s.key).filter(k => k !== "native-hls");
                              const ci = keys.indexOf(sourceKey);
                              const nextKey = keys[(ci + 1) % keys.length] as StreamSourceKey;
                              setSourceKey(nextKey);
                              setIframeLoaded(false);
                            }}
                            className="rounded-lg border border-white/20 bg-white/10 px-4 py-2 text-xs font-bold text-white transition-colors hover:bg-white/20"
                          >
                            Try Another Source
                          </button>
                          <button
                            onClick={() => { setIframeTimeout(false); setSourceKey("native-hls"); }}
                            className="rounded-lg bg-primary px-4 py-2 text-xs font-bold text-primary-foreground"
                          >
                            Switch to Native HLS
                          </button>
                        </div>
                      </div>
                    )}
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
                      onLoad={() => setIframeLoaded(true)}
                    />
                  </>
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

        {/* Metadata grid */}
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
      </div>
    </div>
  );
}

function MetaCard({ label, value, subtitle, icon, onClick }: {
  label: string;
  value: string;
  subtitle?: string;
  icon?: React.ReactNode;
  onClick?: () => void;
}) {
  const isClickable = !!onClick;
  const Comp = isClickable ? "button" : "div";
  return (
    <Comp
      onClick={onClick}
      className={cn(
        "rounded-xl border border-border/60 bg-card/40 p-4 text-left transition-colors",
        isClickable && "cursor-pointer hover:bg-accent hover:border-primary/30"
      )}
    >
      <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-muted-foreground">
        {icon}
        {label}
      </div>
      <div className="mt-1 text-sm font-semibold text-foreground">{value}</div>
      {subtitle && (
        <div className="mt-0.5 text-xs text-muted-foreground">{subtitle}</div>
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
      className="group w-28 shrink-0 sm:w-32"
    >
      <div className="flex flex-col items-center gap-2 rounded-xl border border-border/60 bg-card/40 p-3 transition-colors group-hover:border-primary/30 group-hover:bg-card/60">
        {member.profilePath ? (
          <SmartImage
            src={profileUrl(member.profilePath)}
            alt={member.name}
            className="h-20 w-20 rounded-full object-cover"
          />
        ) : (
          <div
            className="flex h-20 w-20 items-center justify-center rounded-full text-lg font-bold text-white"
            style={{ background: `hsl(${hue}, 40%, 35%)` }}
          >
            {initials}
          </div>
        )}
        <div className="text-center">
          <div className="line-clamp-1 text-xs font-semibold text-foreground">{member.name}</div>
          <div className="line-clamp-1 text-[10px] text-muted-foreground">{member.character}</div>
        </div>
      </div>
    </motion.div>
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
