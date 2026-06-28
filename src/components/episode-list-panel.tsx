"use client";

import * as React from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Play, ChevronDown, ChevronUp, Clock, Calendar, ListVideo, Check,
} from "lucide-react";
import type { Title } from "@/lib/types";
import { SmartImage } from "@/components/smart-image";
import { posterUrl, backdropUrl } from "@/lib/catalog";
import { cn } from "@/lib/utils";

export interface EpisodeListItem {
  episode: number;
  name: string;
  overview?: string;
  runtime?: number;
  airDate?: string;
  stillPath?: string | null;
}

export interface EpisodeListSeason {
  season: number;
  name: string;
  episodeCount: number;
}

export interface EpisodeListPanelProps {
  title: Title;
  currentSeason: number;
  currentEpisode: number;
  episodes: EpisodeListItem[];
  seasons?: EpisodeListSeason[];
  onSelectEpisode: (season: number, episode: number) => void;
  onSelectSeason: (season: number) => void;
}

/**
 * EpisodeListPanel — collapsible vertical list of episodes for the current
 * season. Each episode row shows a still thumbnail, episode number badge,
 * title, overview, air date + runtime, plus a play button. The currently
 * selected episode is highlighted with a gold border + subtle bg tint.
 *
 * Stagger animation: each card animates in with a 30ms delay via framer-motion.
 * Below `sm:` breakpoint the still thumbnail is hidden to save horizontal
 * space on mobile.
 */
export function EpisodeListPanel({
  title,
  currentSeason,
  currentEpisode,
  episodes,
  seasons,
  onSelectEpisode,
  onSelectSeason,
}: EpisodeListPanelProps) {
  const [collapsed, setCollapsed] = React.useState(false);
  const hasMultipleSeasons = (seasons?.length ?? 0) > 1;

  // Format air date as "Oct 5, 2024" — gracefully degrades on bad input.
  const fmtDate = (d?: string) => {
    if (!d) return null;
    const date = new Date(d);
    if (isNaN(date.getTime())) return null;
    return date.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
  };

  const fmtRuntime = (m?: number) => {
    if (!m) return null;
    const h = Math.floor(m / 60);
    const rem = m % 60;
    if (h > 0) return rem > 0 ? `${h}h ${rem}m` : `${h}h`;
    return `${m}m`;
  };

  return (
    <motion.section
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
      className={cn(
        "mt-6 overflow-hidden rounded-2xl border border-white/10",
        "bg-card/60 backdrop-blur-md shadow-[0_8px_28px_oklch(0_0_0/40%)]"
      )}
    >
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/5 px-4 py-3 sm:px-5 sm:py-4">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/12 text-primary ring-1 ring-primary/25">
            <ListVideo className="h-4 w-4" />
          </div>
          <div>
            <h3 className="text-base font-bold tracking-tight text-foreground">
              Episodes
            </h3>
            <p className="text-[11px] font-medium text-muted-foreground">
              {episodes.length} episode{episodes.length === 1 ? "" : "s"} ·{" "}
              {seasons?.find((s) => s.season === currentSeason)?.name ?? `Season ${currentSeason}`}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {/* Season selector — only shown when more than one season */}
          {hasMultipleSeasons && (
            <div className="relative">
              <select
                value={currentSeason}
                onChange={(e) => onSelectSeason(Number(e.target.value))}
                className={cn(
                  "appearance-none rounded-lg border border-border/60 bg-background px-3 py-1.5 pr-8 text-xs font-semibold text-foreground",
                  "transition-colors focus:border-primary/50 focus:outline-none focus:ring-1 focus:ring-primary/40"
                )}
                aria-label="Select season"
              >
                {seasons!.map((s) => (
                  <option key={s.season} value={s.season}>
                    {s.name} ({s.episodeCount} ep)
                  </option>
                ))}
              </select>
              <ChevronDown className="pointer-events-none absolute right-2 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
            </div>
          )}

          {/* Collapse toggle */}
          <button
            onClick={() => setCollapsed((c) => !c)}
            aria-label={collapsed ? "Expand episodes" : "Collapse episodes"}
            aria-expanded={!collapsed}
            className={cn(
              "inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border/60 bg-card/60",
              "text-muted-foreground transition-colors hover:border-primary/40 hover:text-primary"
            )}
          >
            {collapsed ? <ChevronDown className="h-4 w-4" /> : <ChevronUp className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* Episode list — scrollable */}
      <AnimatePresence initial={false}>
        {!collapsed && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.3, ease: "easeInOut" }}
            className="overflow-hidden"
          >
            <div className="max-h-[480px] overflow-y-auto p-2 no-scrollbar sm:p-3">
              {episodes.length === 0 ? (
                <div className="flex flex-col items-center justify-center gap-2 py-12 text-center text-sm text-muted-foreground">
                  <ListVideo className="h-8 w-8 text-muted-foreground/50" />
                  <div>No episode data available for this season.</div>
                </div>
              ) : (
                <motion.div
                  initial="hidden"
                  animate="visible"
                  variants={{
                    hidden: {},
                    visible: { transition: { staggerChildren: 0.03 } },
                  }}
                >
                  {episodes.map((ep) => {
                    const isCurrent = ep.episode === currentEpisode;
                    const dateStr = fmtDate(ep.airDate);
                    const runtimeStr = fmtRuntime(ep.runtime);
                    return (
                      <motion.button
                        key={ep.episode}
                        variants={{
                          hidden: { opacity: 0, x: -8 },
                          visible: { opacity: 1, x: 0 },
                        }}
                        transition={{ duration: 0.3, ease: "easeOut" }}
                        onClick={() => onSelectEpisode(currentSeason, ep.episode)}
                        className={cn(
                          "group/ep relative mb-1.5 flex w-full items-stretch gap-3 rounded-xl border p-2.5 text-left transition-all duration-200",
                          "sm:gap-4 sm:p-3",
                          isCurrent
                            ? "border-primary/50 bg-primary/8 shadow-[0_0_18px_oklch(0.83_0.14_95/12%)]"
                            : "border-white/5 bg-card/40 hover:border-primary/40 hover:bg-card/70 hover:shadow-[0_0_20px_oklch(0.83_0.14_95/15%)] hover:translate-x-1"
                        )}
                      >
                        {/* Episode still thumbnail — hidden below sm: */}
                        <div className="hidden shrink-0 sm:block">
                          <div
                            className={cn(
                              "relative h-[68px] w-[120px] overflow-hidden rounded-lg border bg-black/40",
                              isCurrent ? "border-primary/50" : "border-white/10"
                            )}
                          >
                            <SmartImage
                              src={
                                ep.stillPath
                                  ? backdropUrl(ep.stillPath, "w300")
                                  : posterUrl(title.posterPath, "w185")
                              }
                              alt={ep.name}
                              className="h-full w-full object-cover"
                            />
                            {/* Episode number badge overlaid on thumbnail */}
                            <span className="absolute left-1 top-1 rounded bg-black/80 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-primary">
                              S{currentSeason}E{ep.episode}
                            </span>
                          </div>
                        </div>

                        {/* Middle — title + overview + meta */}
                        <div className="flex min-w-0 flex-1 flex-col justify-center">
                          <div className="flex items-center gap-2">
                            {/* Mobile-only episode badge */}
                            <span className="sm:hidden rounded bg-primary/15 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-primary">
                              E{ep.episode}
                            </span>
                            <h4
                              className={cn(
                                "line-clamp-1 text-sm font-bold tracking-tight",
                                isCurrent ? "text-primary" : "text-foreground"
                              )}
                            >
                              {ep.name}
                            </h4>
                            {isCurrent && (
                              <span className="ml-auto inline-flex shrink-0 items-center gap-1 rounded-full bg-primary/20 px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider text-primary">
                                <Check className="h-2.5 w-2.5" /> Now
                              </span>
                            )}
                          </div>
                          {ep.overview && (
                            <p className="mt-0.5 line-clamp-1 text-xs text-muted-foreground">
                              {ep.overview}
                            </p>
                          )}
                          <div className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[10px] font-medium text-muted-foreground">
                            {dateStr && (
                              <span className="inline-flex items-center gap-1">
                                <Calendar className="h-2.5 w-2.5 text-primary/60" />
                                {dateStr}
                              </span>
                            )}
                            {runtimeStr && (
                              <>
                                <span aria-hidden="true" className="text-muted-foreground/30">·</span>
                                <span className="inline-flex items-center gap-1">
                                  <Clock className="h-2.5 w-2.5 text-primary/60" />
                                  {runtimeStr}
                                </span>
                              </>
                            )}
                          </div>
                        </div>

                        {/* Right — play button + duration badge */}
                        <div className="flex shrink-0 flex-col items-center justify-center gap-1.5 pr-1">
                          <span
                            className={cn(
                              "inline-flex h-9 w-9 items-center justify-center rounded-full transition-all duration-200",
                              isCurrent
                                ? "bg-primary text-primary-foreground shadow-md shadow-primary/30"
                                : "bg-white/5 text-foreground group-hover/ep:bg-primary group-hover/ep:text-primary-foreground"
                            )}
                            aria-hidden="true"
                          >
                            <Play className="ml-0.5 h-4 w-4 fill-current" />
                          </span>
                          <span className="hidden text-[9px] font-bold uppercase tracking-wider text-muted-foreground sm:block">
                            {runtimeStr ?? "—"}
                          </span>
                        </div>
                      </motion.button>
                    );
                  })}
                </motion.div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.section>
  );
}
