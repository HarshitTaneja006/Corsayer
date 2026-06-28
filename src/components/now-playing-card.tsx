"use client";

import * as React from "react";
import { motion } from "framer-motion";
import { Play, Pause, Plus, Check, Share2, SkipForward, Clock } from "lucide-react";
import type { Title } from "@/lib/types";
import { SmartImage } from "@/components/smart-image";
import { posterUrl } from "@/lib/catalog";
import { cn } from "@/lib/utils";

export interface NowPlayingEpisode {
  season: number;
  episode: number;
  name: string;
  runtime?: number;
  stillPath?: string | null;
}

export interface NowPlayingCardProps {
  title: Title;
  currentEpisode?: NowPlayingEpisode;
  nextEpisode?: { season: number; episode: number; name: string };
  isPlaying: boolean;
  watchProgress?: number; // 0-1
  isInWatchlist?: boolean;
  onPlayPause: () => void;
  onAddToWatchlist: () => void;
  onShare: () => void;
}

/**
 * NowPlayingCard — replaces the plain "Now Playing" text section in detail-view.
 *
 * Shows a small poster thumbnail (left), episode/title info (middle), and a row
 * of action buttons (right). A subtle progress bar runs along the bottom and a
 * 4px gold accent left-border highlights that this is the "current" playing
 * content. The whole card slides in from the left on mount via framer-motion.
 *
 * For TV titles, `currentEpisode` describes the selected episode and
 * `nextEpisode` (optional) drives a "Next Up" chip with skip-forward affordance.
 */
export function NowPlayingCard({
  title,
  currentEpisode,
  nextEpisode,
  isPlaying,
  watchProgress = 0,
  isInWatchlist = false,
  onPlayPause,
  onAddToWatchlist,
  onShare,
}: NowPlayingCardProps) {
  const isTv = title.type === "tv" && !!currentEpisode;
  const runtimeMinutes = isTv
    ? currentEpisode!.runtime ?? title.runtime ?? 0
    : title.runtime ?? 0;

  const formattedRuntime = React.useMemo(() => {
    if (!runtimeMinutes) return "";
    const h = Math.floor(runtimeMinutes / 60);
    const m = runtimeMinutes % 60;
    if (h > 0) return m > 0 ? `${h}h ${m}m` : `${h}h`;
    return `${m}m`;
  }, [runtimeMinutes]);

  const pct = Math.max(0, Math.min(1, watchProgress)) * 100;

  return (
    <motion.div
      initial={{ opacity: 0, x: -16 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
      className={cn(
        "now-playing-card relative overflow-hidden rounded-2xl",
        "border border-white/10 bg-card/60 backdrop-blur-md",
        "shadow-[0_8px_28px_oklch(0_0_0/40%)]"
      )}
    >
      {/* Gold accent left-border (4px) */}
      <div
        aria-hidden="true"
        className="absolute inset-y-0 left-0 w-1 bg-gradient-to-b from-primary via-primary/80 to-primary/40"
      />

      <div className="flex items-stretch gap-3 p-3 pl-5 sm:gap-4 sm:p-4 sm:pl-6">
        {/* Poster thumbnail — 80x120 (2:3) with gold border */}
        <div className="hidden shrink-0 sm:block">
          <div className="relative h-[120px] w-[80px] overflow-hidden rounded-lg border border-primary/50 shadow-md shadow-black/40">
            <SmartImage
              src={posterUrl(title.posterPath, "w200")}
              alt={title.title}
              className="h-full w-full object-cover"
            />
          </div>
        </div>

        {/* Middle — episode/title info */}
        <div className="flex min-w-0 flex-1 flex-col justify-center">
          <div className="flex items-center gap-2">
            <span
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider",
                isPlaying
                  ? "bg-emerald-500/15 text-emerald-400 ring-1 ring-emerald-500/30"
                  : "bg-muted/60 text-muted-foreground ring-1 ring-border/60"
              )}
            >
              <span
                className={cn(
                  "inline-block h-1.5 w-1.5 rounded-full",
                  isPlaying ? "bg-emerald-400 animate-pulse" : "bg-muted-foreground/70"
                )}
              />
              {isPlaying ? "Now Playing" : "Paused"}
            </span>
            <span className="truncate text-[11px] font-semibold uppercase tracking-wider text-primary/80">
              {isTv ? `S${currentEpisode!.season} E${currentEpisode!.episode}` : title.type === "tv" ? "Series" : "Movie"}
            </span>
          </div>

          <h3 className="mt-1 line-clamp-1 text-base font-bold tracking-tight text-foreground sm:text-lg">
            {isTv ? currentEpisode!.name : title.title}
          </h3>

          <div className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-muted-foreground">
            <span className="inline-flex items-center gap-1 font-medium">
              <FilmGlyph /> {isTv ? title.title : title.year || ""}
            </span>
            {formattedRuntime && (
              <>
                <span aria-hidden="true" className="text-muted-foreground/40">·</span>
                <span className="inline-flex items-center gap-1 font-medium">
                  <Clock className="h-3 w-3 text-primary/70" /> {formattedRuntime}
                </span>
              </>
            )}
            {title.voteAverage > 0 && (
              <>
                <span aria-hidden="true" className="text-muted-foreground/40">·</span>
                <span className="font-semibold text-primary">
                  ★ {title.voteAverage.toFixed(1)}
                </span>
              </>
            )}
          </div>

          {/* Next Up chip (TV only) */}
          {isTv && nextEpisode && (
            <div className="mt-2 inline-flex w-fit items-center gap-1.5 rounded-full border border-primary/30 bg-primary/10 px-2.5 py-1 text-[11px] font-semibold text-primary">
              <SkipForward className="h-3 w-3" />
              <span className="opacity-80">Next:</span>
              <span className="truncate max-w-[200px]">
                S{nextEpisode.season}E{nextEpisode.episode} — {nextEpisode.name}
              </span>
            </div>
          )}
        </div>

        {/* Right — action buttons */}
        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          <button
            onClick={onPlayPause}
            aria-label={isPlaying ? "Pause" : "Play"}
            title={isPlaying ? "Pause" : "Play"}
            className={cn(
              "now-playing-action group relative inline-flex h-11 w-11 items-center justify-center rounded-full",
              "bg-primary text-primary-foreground shadow-lg shadow-primary/40 transition-all duration-200",
              "hover:scale-105 hover:shadow-[0_0_20px_oklch(0.83_0.14_95/55%)] active:scale-95"
            )}
          >
            {isPlaying ? (
              <Pause className="h-5 w-5 fill-primary-foreground" />
            ) : (
              <Play className="ml-0.5 h-5 w-5 fill-primary-foreground" />
            )}
          </button>
          <button
            onClick={onAddToWatchlist}
            aria-label={isInWatchlist ? "Remove from Watchlist" : "Add to Watchlist"}
            title={isInWatchlist ? "In Watchlist" : "Add to Watchlist"}
            className={cn(
              "now-playing-action inline-flex h-10 w-10 items-center justify-center rounded-full border backdrop-blur transition-all duration-200",
              "active:scale-95 hover:scale-105",
              isInWatchlist
                ? "border-primary/40 bg-primary/15 text-primary"
                : "border-white/15 bg-white/5 text-foreground hover:border-primary/40 hover:text-primary"
            )}
          >
            {isInWatchlist ? <Check className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
          </button>
          <button
            onClick={onShare}
            aria-label="Share"
            title="Share / Copy link"
            className={cn(
              "now-playing-action inline-flex h-10 w-10 items-center justify-center rounded-full border backdrop-blur transition-all duration-200",
              "border-white/15 bg-white/5 text-foreground",
              "active:scale-95 hover:scale-105 hover:border-primary/40 hover:text-primary"
            )}
          >
            <Share2 className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Progress bar (bottom) — shows watch progress if any */}
      <div className="relative h-1 w-full bg-black/30">
        <motion.div
          className="h-full bg-gradient-to-r from-primary/80 via-primary to-primary/80 shadow-[0_0_8px_oklch(0.83_0.14_95/60%)]"
          initial={{ width: 0 }}
          animate={{ width: `${pct}%` }}
          transition={{ duration: 0.6, ease: "easeOut" }}
        />
        {pct > 0 && (
          <span className="pointer-events-none absolute right-2 -top-4 text-[9px] font-bold uppercase tracking-wider text-primary/80">
            {Math.round(pct)}%
          </span>
        )}
      </div>
    </motion.div>
  );
}

/** Small film icon glyph (avoids an extra lucide import when paired w/ others). */
function FilmGlyph() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-3 w-3 text-primary/70"
      aria-hidden="true"
    >
      <rect width="18" height="18" x="3" y="3" rx="2" />
      <path d="M7 3v18M17 3v18M3 7.5h4M3 12h18M3 16.5h4M17 7.5h4M17 16.5h4" />
    </svg>
  );
}
