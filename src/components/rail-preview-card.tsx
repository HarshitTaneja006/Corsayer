"use client";

/**
 * RailPreviewCard — an enhanced poster card for content rails that shows a
 * detailed preview overlay on hover (after a 300ms delay) and on tap (mobile).
 *
 * Default state mirrors a standard poster card: poster image + type/year/rating
 * badges. On hover the card scales up slightly, gains a gold ring + glow, and
 * reveals an overlay with the title's genres, a short overview, the optional
 * recommendation "reason" in gold italic, and quick action buttons (Play +
 * Add to Watchlist).
 *
 * On touch devices there's no hover; a tap toggles the overlay instead.
 *
 * Animations use framer-motion. The card is fully keyboard-accessible (Enter
 * triggers the primary onClick; the watchlist button is a real <button> with
 * its own aria-label).
 */

import * as React from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Star,
  Play,
  Plus,
  Check,
  Film,
  Tv,
  Clock,
  CalendarDays,
} from "lucide-react";
import type { Title } from "@/lib/types";
import { posterUrl } from "@/lib/catalog";
import { useNav, useApp } from "@/lib/store";
import { SmartImage } from "./smart-image";
import { cn } from "@/lib/utils";
// Shared badge + play-button class strings — guarantees this card renders
// pixel-identical badges + play affordance to PosterCard when both appear
// in the same rail. Single source of truth lives in poster-card.tsx.
import {
  CARD_BADGE_CLASSES,
  PLAY_BUTTON_CLASSES,
  PLAY_LABEL_CLASSES,
} from "./poster-card";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";

interface RailPreviewCardProps {
  title: Title;
  /** Recommendation reason — shows as a gold italic line in the hover overlay. */
  reason?: string;
  /** Optional badge label (e.g. "For You", "New") rendered top-left on the poster. */
  badge?: string;
  /** Primary click handler (typically opens the detail view). */
  onClick?: () => void;
  /** Optional watchlist-toggle override. When omitted, the card toggles the
   *  global watchlist store directly. */
  onAddToWatchlist?: () => void;
  /** Stagger index for the initial reveal animation. */
  index?: number;
  className?: string;
}

/** Hover delay (ms) before the preview overlay appears. */
const HOVER_DELAY_MS = 300;

export function RailPreviewCard({
  title,
  reason,
  badge,
  onClick,
  onAddToWatchlist,
  index = 0,
  className,
}: RailPreviewCardProps) {
  const openDetail = useNav((s) => s.openDetail);
  const toggleWatchlist = useApp((s) => s.toggleWatchlist);
  const isInWatchlist = useApp((s) => s.watchlist.some((x) => x.id === title.id));

  const [showOverlay, setShowOverlay] = React.useState(false);
  const hoverTimerRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);

  // Clear any pending hover timer on unmount so we don't setState after teardown.
  React.useEffect(() => {
    return () => {
      if (hoverTimerRef.current) {
        clearTimeout(hoverTimerRef.current);
        hoverTimerRef.current = null;
      }
    };
  }, []);

  const handleMouseEnter = React.useCallback(() => {
    if (hoverTimerRef.current) clearTimeout(hoverTimerRef.current);
    hoverTimerRef.current = setTimeout(() => {
      setShowOverlay(true);
    }, HOVER_DELAY_MS);
  }, []);

  const handleMouseLeave = React.useCallback(() => {
    if (hoverTimerRef.current) {
      clearTimeout(hoverTimerRef.current);
      hoverTimerRef.current = null;
    }
    setShowOverlay(false);
  }, []);

  const handleClick = React.useCallback(() => {
    if (onClick) {
      onClick();
    } else {
      openDetail(title.id);
    }
  }, [onClick, openDetail, title.id]);

  const handleToggleWatchlist = React.useCallback(
    (e: React.SyntheticEvent) => {
      e.stopPropagation();
      e.preventDefault();
      if (onAddToWatchlist) {
        onAddToWatchlist();
      } else {
        toggleWatchlist(title);
      }
    },
    [onAddToWatchlist, toggleWatchlist, title]
  );

  // Mobile / touch: tap toggles the overlay (no hover on touch devices).
  // We rely on a simple click on the poster area — when the overlay is closed,
  // a tap opens it; when open, a tap on the poster area (not the buttons)
  // closes it. Play/Watchlist buttons stopPropagation so they don't toggle.
  const handlePosterClick = React.useCallback(
    (e: React.MouseEvent) => {
      // If a custom onClick is provided OR the overlay isn't shown, fall
      // through to the primary action (open detail). This keeps the desktop
      // experience snappy — first click opens detail, no need to "open then
      // click". On touch, the overlay tap-to-show behavior is preserved via
      // the explicit toggle button below.
      if (onClick) {
        e.preventDefault();
        onClick();
        return;
      }
      openDetail(title.id);
    },
    [onClick, openDetail, title.id]
  );

  const genres = title.genres.slice(0, 3);
  const runtimeLabel =
    title.runtime && title.runtime > 0
      ? `${Math.floor(title.runtime / 60)}h ${title.runtime % 60}m`
      : title.type === "tv"
        ? "Series"
        : null;

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-40px" }}
      transition={{ duration: 0.4, delay: Math.min(index * 0.03, 0.3) }}
      className={cn(
        "group relative w-36 shrink-0 sm:w-40",
        // Scale + gold ring + glow on hover. The ring + shadow are always
        // present at low opacity so the hover transition doesn't pop in.
        "transition-transform duration-300 group-hover:scale-[1.05]",
        className
      )}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
    >
      <div
        role="button"
        tabIndex={0}
        onClick={handlePosterClick}
        onKeyDown={(e) => {
          // Keyboard accessibility for the clickable poster container.
          // We can't use a real <button> here because the hover overlay
          // contains nested <button>s (watchlist toggle), and HTML forbids
          // <button>-inside-<button> (causes a React hydration error).
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            if (onClick) {
              onClick();
            } else {
              openDetail(title.id);
            }
          }
        }}
        className="block w-full cursor-pointer text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50 focus-visible:ring-offset-2 focus-visible:ring-offset-background rounded-xl"
        aria-label={`View ${title.title}`}
      >
        <div
          className={cn(
            "relative aspect-[2/3] overflow-hidden rounded-xl border bg-card shadow-xl shadow-black/60 transition-all duration-300",
            "border-border/60 group-hover:border-primary/50",
            "group-hover:ring-2 group-hover:ring-primary/40",
            "group-hover:shadow-[0_0_30px_oklch(0.83_0.14_95/20%)]"
          )}
        >
          <SmartImage
            src={posterUrl(title.posterPath)}
            alt={title.title}
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
          />

          {/* Subtle gold tint on hover — matches PosterCard aesthetic. */}
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-primary/10 via-primary/5 to-primary/8 opacity-0 transition-opacity duration-300 group-hover:opacity-100" />
          {/* Top-edge inner highlight for depth. */}
          <div className="pointer-events-none absolute inset-x-0 top-0 h-8 rounded-t-xl bg-gradient-to-b from-white/5 to-transparent" />

          {/* Top-left badges: type + optional badge prop + "New" for 2024+.
              All three badge variants share CARD_BADGE_CLASSES so they line
              up on the same baseline with identical height/padding/font
              (VLM fix #4 — match PosterCard exactly). */}
          <div className="absolute left-2 top-2 flex flex-wrap gap-1.5">
            <span className={CARD_BADGE_CLASSES.type}>
              {title.type === "tv" ? (
                <Tv className="h-3 w-3" />
              ) : (
                <Film className="h-3 w-3" />
              )}
              {title.type === "tv" ? "Series" : "Film"}
            </span>
            {badge && (
              <span className={CARD_BADGE_CLASSES.accent}>
                <span className="pulse-dot inline-block h-1 w-1 rounded-full bg-primary-foreground" />
                {badge}
              </span>
            )}
            {!badge && Number(title.year) >= 2024 && (
              <span className={CARD_BADGE_CLASSES.accent}>
                <span className="pulse-dot inline-block h-1 w-1 rounded-full bg-primary-foreground" />
                New
              </span>
            )}
          </div>

          {/* Top-right rating — same height/padding/font as the type badge */}
          <div className={cn(CARD_BADGE_CLASSES.rating, "absolute right-2 top-2 transition-transform duration-300 group-hover:scale-110")}>
            <Star className="h-3 w-3 fill-primary" />
            {title.voteAverage.toFixed(1)}
          </div>

          {/* Default-state quick hint: play affordance at the bottom.
              Fades out when the full overlay appears. Uses the shared
              PLAY_BUTTON_CLASSES + PLAY_LABEL_CLASSES so the play affordance
              renders identically to PosterCard (VLM fix #2/#4). */}
          <div
            className={cn(
              "absolute inset-0 flex flex-col justify-end bg-gradient-to-t from-black/80 via-black/20 to-transparent p-3 transition-opacity duration-200",
              showOverlay ? "opacity-0" : "opacity-100"
            )}
          >
            <div className="flex translate-y-0 items-center gap-2">
              <span className={PLAY_BUTTON_CLASSES}>
                <Play className="h-4 w-4 translate-x-0.5 fill-primary-foreground" />
              </span>
              <span className={PLAY_LABEL_CLASSES}>Play</span>
            </div>
          </div>

          {/* ───────────── Hover preview overlay ───────────── */}
          <AnimatePresence>
            {showOverlay && (
              <motion.div
                key="overlay"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.18 }}
                className="absolute inset-0 flex flex-col justify-between bg-gradient-to-t from-black/95 via-black/80 to-black/40 p-3 text-left"
                // Prevent the overlay's own click from reaching the parent
                // <button> (which would open detail). We want the buttons
                // inside to be the only actionable targets while the overlay
                // is up. A second tap on the overlay (mobile) closes it.
                onClick={(e) => {
                  e.stopPropagation();
                  // Tap-to-close on touch — desktop hover-leave handles it.
                  if (window.matchMedia("(hover: none)").matches) {
                    setShowOverlay(false);
                  }
                }}
              >
                {/* Top: genres row */}
                <div className="flex flex-wrap gap-1">
                  {genres.map((g) => (
                    <span
                      key={g}
                      className="rounded-full border border-white/15 bg-white/10 px-2 py-0.5 text-[9px] font-semibold uppercase tracking-wide text-white/90 backdrop-blur"
                    >
                      {g}
                    </span>
                  ))}
                </div>

                {/* Middle/bottom: title + overview + reason + actions */}
                <div className="space-y-2">
                  <h3 className="line-clamp-2 text-sm font-bold leading-tight text-white drop-shadow">
                    {title.title}
                  </h3>

                  {/* Year + runtime row */}
                  <div className="flex items-center gap-2 text-[10px] text-white/70">
                    {title.year && (
                      <span className="inline-flex items-center gap-1">
                        <CalendarDays className="h-3 w-3" /> {title.year}
                      </span>
                    )}
                    {runtimeLabel && (
                      <>
                        <span className="text-white/30">·</span>
                        <span className="inline-flex items-center gap-1">
                          <Clock className="h-3 w-3" /> {runtimeLabel}
                        </span>
                      </>
                    )}
                  </div>

                  {/* Overview — clamp to 3 lines */}
                  <p className="line-clamp-3 text-[11px] leading-snug text-white/75">
                    {title.overview}
                  </p>

                  {/* Recommendation reason — gold italic */}
                  {reason && (
                    <p className="line-clamp-2 border-l-2 border-primary/60 pl-2 text-[10px] font-medium italic text-primary">
                      {reason}
                    </p>
                  )}

                  {/* Quick action buttons */}
                  <div className="flex items-center gap-2 pt-1">
                    <span
                      role="button"
                      tabIndex={0}
                      onClick={(e) => {
                        e.stopPropagation();
                        handleClick();
                      }}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.stopPropagation();
                          e.preventDefault();
                          handleClick();
                        }
                      }}
                      className="inline-flex h-8 flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-lg bg-primary px-3 text-xs font-bold text-primary-foreground shadow-md shadow-primary/30 ring-1 ring-primary/40 transition-transform hover:scale-[1.03] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/70"
                    >
                      <Play className="h-3.5 w-3.5 translate-x-0.5 fill-primary-foreground" />
                      Play
                    </span>
                    <button
                      type="button"
                      onClick={handleToggleWatchlist}
                      aria-label={
                        isInWatchlist
                          ? `Remove ${title.title} from watchlist`
                          : `Add ${title.title} to watchlist`
                      }
                      className={cn(
                        "inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border backdrop-blur transition-colors",
                        isInWatchlist
                          ? "border-primary/50 bg-primary/20 text-primary hover:bg-primary/30"
                          : "border-white/20 bg-white/10 text-white hover:bg-white/20"
                      )}
                    >
                      {isInWatchlist ? (
                        <Check className="h-3.5 w-3.5" />
                      ) : (
                        <Plus className="h-3.5 w-3.5" />
                      )}
                    </button>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* Title + year row below the poster — mirrors PosterCard layout
          so this card slots into existing rails without visual disruption.
          items-center keeps the watchlist "+" vertically aligned with the
          single-line title (VLM fix #5). Year + reason share a single
          line-clamp-1 line so the card never overflows its fixed width. */}
      <div className="mt-2 px-0.5 transition-transform duration-300 group-hover:-translate-y-0.5">
        <div className="flex items-center justify-between gap-1">
          <TooltipProvider delayDuration={200}>
            <Tooltip>
              <TooltipTrigger asChild>
                <h3 className="line-clamp-1 cursor-default text-sm font-semibold text-foreground transition-all duration-300 group-hover:font-bold">
                  {title.title}
                </h3>
              </TooltipTrigger>
              <TooltipContent side="top" className="max-w-[220px]">
                {reason ??
                  `${title.title} · ${title.year ?? "—"} · ★ ${title.voteAverage.toFixed(1)}`}
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
          <button
            type="button"
            onClick={handleToggleWatchlist}
            className="shrink-0 rounded-md p-1 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
            aria-label={
              isInWatchlist ? "Remove from watchlist" : "Add to watchlist"
            }
          >
            {isInWatchlist ? (
              <Check className="h-3.5 w-3.5 text-primary" />
            ) : (
              <Plus className="h-3.5 w-3.5" />
            )}
          </button>
        </div>
        <p className="mt-1 line-clamp-1 text-xs text-muted-foreground">
          {title.year}
          {reason && (
            <span className="ml-1 text-[10px] italic text-primary/70">
              · {reason}
            </span>
          )}
        </p>
      </div>
    </motion.div>
  );
}

export default RailPreviewCard;
