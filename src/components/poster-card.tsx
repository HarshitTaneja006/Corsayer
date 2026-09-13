"use client";

import * as React from "react";
import { motion } from "framer-motion";
import { Star, Play, Plus, Check, Film, Tv } from "lucide-react";
import type { Title } from "@/lib/types";
import { posterUrl } from "@/lib/catalog";
import { useNav, useApp } from "@/lib/store";
import { SmartImage } from "./smart-image";
import { cn } from "@/lib/utils";

/**
 * Shared class strings — used by BOTH PosterCard and RailPreviewCard so the
 * two card variants render pixel-identical badges + play affordance when
 * placed in the same rail. Any visual change here propagates to both.
 *
 * Badge normalization (VLM fix #1/#4):
 *  - All three badges use the same height (h-5), the same horizontal padding
 *    (px-1.5), the same font-size (text-[10px]), the same radius (rounded-md),
 *    and the same internal spacing (gap-1 between icon/dot and label).
 *  - Vertical padding is implicit from h-5 + items-center so every badge
 *    lines up on the same baseline.
 *  - Font-weight is the only intentional variable: type badge is semibold
 *    (subtle), gold-tinted badges (New / Rating) are bold (emphasized).
 */
export const CARD_BADGE_CLASSES = {
  type: "inline-flex h-5 items-center gap-1 rounded-md bg-black/70 px-1.5 text-[10px] font-semibold uppercase tracking-wide text-white backdrop-blur",
  accent:
    "inline-flex h-5 items-center gap-1 rounded-md bg-primary px-1.5 text-[10px] font-bold uppercase tracking-wide text-primary-foreground shadow",
  rating:
    "inline-flex h-5 items-center gap-1 rounded-md bg-black/70 px-1.5 text-[10px] font-bold text-primary backdrop-blur",
} as const;

/** Play button overlay — identical on every card (VLM fix #2). */
export const PLAY_BUTTON_CLASSES =
  "play-pulse inline-flex h-9 w-9 scale-75 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-lg transition-transform duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)] group-hover:scale-100";
export const PLAY_LABEL_CLASSES = "text-xs font-semibold text-white";

interface PosterCardProps {
  title: Title;
  index?: number;
  className?: string;
  size?: "sm" | "md" | "lg";
  /** Watch progress 0-100. When provided, shows a thin progress bar at the bottom of the poster. */
  progress?: number;
  /**
   * When true, the card fills its parent grid cell (w-full h-full, no
   * shrink-0, no fixed dims). Use in responsive grids so cards track the
   * column width at every breakpoint. Defaults false (rail layout — fixed
   * width per `size`).
   */
  fill?: boolean;
}

export function PosterCard({
  title,
  index = 0,
  className,
  size = "md",
  progress,
  fill = false,
}: PosterCardProps) {
  const openDetail = useNav((s) => s.openDetail);
  const toggleWatchlist = useApp((s) => s.toggleWatchlist);
  const isInWatchlist = useApp((s) => s.watchlist.some((x) => x.id === title.id));
  // Look up this title's watch progress from continue-watching history.
  // Falls back to the explicit `progress` prop if provided.
  const cwItem = useApp((s) => s.continueWatching.find((x) => x.id === title.id));
  const progressValue = progress ?? cwItem?.progress;

  const dims = fill
    ? "w-full h-full"
    : size === "sm"
      ? "w-32 sm:w-36"
      : size === "lg"
        ? "w-44 sm:w-48"
        : "w-36 sm:w-40";

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-40px" }}
      transition={{ duration: 0.4, delay: Math.min(index * 0.03, 0.3) }}
      className={cn(
        "group relative transition-transform duration-300 group-hover:scale-[1.03]",
        fill ? "" : "shrink-0",
        dims,
        className,
      )}
    >
      <button
        onClick={() => openDetail(title.id)}
        className="block w-full text-left focus-visible:outline-none"
        aria-label={`View ${title.title}`}
      >
        <div className="relative aspect-[2/3] overflow-hidden rounded-xl border border-border/60 border-b border-b-primary/40 bg-card shadow-xl shadow-black/60 transition-all duration-300 group-hover:-translate-y-0.5 group-hover:border-b-2 group-hover:border-b-primary group-hover:border-primary/50 group-hover:shadow-2xl group-hover:shadow-primary/10 group-hover:shadow-[inset_0_0_20px_oklch(0.83_0.14_95/12%)]">
          <SmartImage
            src={posterUrl(title.posterPath)}
            alt={title.title}
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
          {/* Gold tint overlay on hover */}
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-primary/10 via-primary/5 to-primary/8 opacity-0 transition-opacity duration-300 group-hover:opacity-100" />
          {/* Inner highlight on top edge for depth */}
          <div className="pointer-events-none absolute inset-x-0 top-0 h-8 rounded-t-xl bg-gradient-to-b from-white/5 to-transparent" />
          {/* Top-left badges: type + "New" (2024+) in the same row, aligned */}
          <div className="absolute left-2 top-2 flex gap-1.5">
            <span className={CARD_BADGE_CLASSES.type}>
              {title.type === "tv" ? (
                <Tv className="h-3 w-3" />
              ) : (
                <Film className="h-3 w-3" />
              )}
              {title.type === "tv" ? "Series" : "Film"}
            </span>
            {Number(title.year) >= 2024 && (
              <span className={CARD_BADGE_CLASSES.accent}>
                <span className="pulse-dot inline-block h-1 w-1 rounded-full bg-primary-foreground" />
                New
              </span>
            )}
          </div>
          {/* Top-right rating badge — same height/padding/font as the type badge */}
          <div className={cn(CARD_BADGE_CLASSES.rating, "absolute right-2 top-2 transition-transform duration-300 group-hover:scale-110")}>
            <Star className="h-3 w-3 fill-primary" />
            {title.voteAverage.toFixed(1)}
          </div>

          {/* Hover overlay — play affordance renders identically on every card */}
          <div className="absolute inset-0 flex flex-col justify-end bg-gradient-to-t from-black/90 via-black/30 to-transparent p-3 opacity-0 transition-opacity duration-300 group-hover:opacity-100">
            <div className="mb-2 flex translate-y-2 items-center gap-2 transition-all duration-300 group-hover:translate-y-0">
              <span className={PLAY_BUTTON_CLASSES}>
                <Play className="h-4 w-4 translate-x-0.5 fill-primary-foreground" />
              </span>
              <span className={PLAY_LABEL_CLASSES}>Play</span>
            </div>
          </div>

          {/* Optional watch progress bar at the bottom edge of the poster.
              Shows progress from continue-watching history (if any) or the
              explicit `progress` prop. */}
          {typeof progressValue === "number" && progressValue > 0 && (
            <div className="absolute bottom-0 left-0 right-0 z-20 h-1 overflow-hidden bg-black/50">
              <div
                className="h-full bg-primary transition-[width] duration-500 ease-out"
                style={{ width: `${Math.min(Math.max(progressValue, 0), 100)}%` }}
              />
            </div>
          )}
        </div>
      </button>

      <div className="mt-2 px-0.5 transition-transform duration-300 group-hover:-translate-y-0.5">
        {/* items-center keeps the watchlist "+" vertically aligned with the
            single-line title (VLM fix #3). */}
        <div className="flex items-center justify-between gap-1">
          <h3 className="line-clamp-1 text-sm font-semibold text-foreground transition-all duration-300 group-hover:font-bold">{title.title}</h3>
          <button
            onClick={(e) => {
              e.stopPropagation();
              toggleWatchlist(title);
            }}
            className="shrink-0 rounded-md p-1 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
            aria-label={isInWatchlist ? "Remove from watchlist" : "Add to watchlist"}
          >
            {isInWatchlist ? (
              <Check className="h-3.5 w-3.5 text-primary" />
            ) : (
              <Plus className="h-3.5 w-3.5" />
            )}
          </button>
        </div>
        <p className="mt-1 text-xs text-muted-foreground">{title.year}</p>
      </div>
    </motion.div>
  );
}
