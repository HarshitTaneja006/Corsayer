"use client";

import * as React from "react";
import {
  Compass, Grid3x3, Film, Tv, List, Star, Plus, Check, ArrowUpDown,
} from "lucide-react";
import { useNav, useApp } from "@/lib/store";
import { CATALOG, ALL_GENRES, posterUrl } from "@/lib/catalog";
import { PosterCard } from "@/components/poster-card";
import { SmartImage } from "@/components/smart-image";
import { cn } from "@/lib/utils";
import type { Title } from "@/lib/types";

const PAGE_SIZE = 12;

const SORT_OPTIONS = [
  { value: "relevance", label: "Relevance" },
  { value: "rating", label: "Rating" },
  { value: "year", label: "Year" },
  { value: "name", label: "Name A-Z" },
] as const;

export function BrowseView() {
  const browseType = useNav((s) => s.browseType);
  const setBrowseType = useNav((s) => s.setBrowseType);
  const sort = useApp((s) => s.browseSort);
  const setSort = useApp((s) => s.setBrowseSort);
  const viewMode = useApp((s) => s.browseViewMode);
  const setViewMode = useApp((s) => s.setBrowseViewMode);

  const [genre, setGenre] = React.useState("");
  const [visible, setVisible] = React.useState(PAGE_SIZE);

  // Reset pagination when filters change.
  React.useEffect(() => { setVisible(PAGE_SIZE); }, [browseType, genre, sort]);

  const sorted = React.useMemo(() => {
    let list = CATALOG.filter((x) => (browseType === "all" ? true : x.type === browseType));
    if (genre) list = list.filter((x) => x.genres.includes(genre));
    return [...list].sort((a, b) => {
      switch (sort) {
        case "rating":
          return b.voteAverage - a.voteAverage;
        case "year":
          return (b.year || "").localeCompare(a.year || "");
        case "name":
          return a.title.localeCompare(b.title);
        case "relevance":
        default:
          return b.voteCount - a.voteCount;
      }
    });
  }, [browseType, genre, sort]);

  const shown = sorted.slice(0, visible);
  const hasMore = visible < sorted.length;

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-6">
        <h1 className="flex items-center gap-2 text-2xl font-extrabold tracking-tight sm:text-3xl">
          <Compass className="h-6 w-6 text-primary" /> Browse Catalog
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Explore {CATALOG.length} titles in the library.
        </p>
      </div>

      {/* Controls */}
      <div className="mb-6 flex flex-wrap items-center gap-3">
        {/* Type filter — button group */}
        <div className="flex gap-1 rounded-lg border border-border/60 bg-card/40 p-1">
          {([
            { k: "all", label: "All", icon: Grid3x3 },
            { k: "movie", label: "Movies", icon: Film },
            { k: "tv", label: "Series", icon: Tv },
          ] as const).map(({ k, label, icon: Icon }) => (
            <button
              key={k}
              onClick={() => setBrowseType(k)}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors",
                browseType === k ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"
              )}
            >
              <Icon className="h-3.5 w-3.5" /> {label}
            </button>
          ))}
        </div>

        {/* Genre — dropdown (too many options for a button group) */}
        <select
          value={genre}
          onChange={(e) => setGenre(e.target.value)}
          className="rounded-lg border border-border/60 bg-card/40 px-3 py-1.5 text-xs font-semibold text-foreground focus:border-primary/50 focus:outline-none"
        >
          <option value="">All Genres</option>
          {ALL_GENRES.map((g) => <option key={g} value={g}>{g}</option>)}
        </select>

        {/* Sort — dropdown */}
        <div className="flex items-center gap-1.5">
          <ArrowUpDown className="h-4 w-4 text-muted-foreground" />
          <select
            value={sort}
            onChange={(e) => setSort(e.target.value as any)}
            className="rounded-lg border border-border/60 bg-card/40 px-3 py-1.5 text-xs font-semibold text-foreground focus:border-primary/50 focus:outline-none"
          >
            {SORT_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>{o.label}</option>
            ))}
          </select>
        </div>

        {/* View mode toggle */}
        <div className="flex gap-1 rounded-lg border border-border/60 bg-card/40 p-1">
          <button
            onClick={() => setViewMode("grid")}
            className={cn(
              "inline-flex h-7 w-7 items-center justify-center rounded-md transition-colors",
              viewMode === "grid" ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"
            )}
            aria-label="Grid view"
            aria-pressed={viewMode === "grid"}
          >
            <Grid3x3 className="h-3.5 w-3.5" />
          </button>
          <button
            onClick={() => setViewMode("list")}
            className={cn(
              "inline-flex h-7 w-7 items-center justify-center rounded-md transition-colors",
              viewMode === "list" ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"
            )}
            aria-label="List view"
            aria-pressed={viewMode === "list"}
          >
            <List className="h-3.5 w-3.5" />
          </button>
        </div>

        <span className="ml-auto text-xs text-muted-foreground">
          Showing <span className="font-semibold text-foreground">{Math.min(visible, sorted.length)}</span> of <span className="font-semibold text-foreground">{sorted.length}</span> titles
        </span>
      </div>

      {sorted.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-3 py-20 text-center text-muted-foreground">
          <Grid3x3 className="h-12 w-12 opacity-40" />
          <p>No titles match these filters.</p>
        </div>
      ) : viewMode === "grid" ? (
        <>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
            {shown.map((t, i) => (
              <PosterCard key={t.id} title={t} index={i} className="w-full" />
            ))}
          </div>
          {hasMore && (
            <div className="mt-8 flex justify-center">
              <button
                onClick={() => setVisible((v) => v + PAGE_SIZE)}
                className="inline-flex items-center gap-2 rounded-xl border border-border/60 bg-card px-6 py-3 text-sm font-bold text-foreground shadow-lg transition-all hover:scale-[1.03] hover:border-primary/40"
              >
                Load More
                <span className="text-xs font-medium text-muted-foreground">
                  (+{Math.min(PAGE_SIZE, sorted.length - visible)} more)
                </span>
              </button>
            </div>
          )}
        </>
      ) : (
        <>
          <div className="space-y-2">
            {shown.map((t, i) => (
              <BrowseListRow key={t.id} title={t} index={i} />
            ))}
          </div>
          {hasMore && (
            <div className="mt-6 flex justify-center">
              <button
                onClick={() => setVisible((v) => v + PAGE_SIZE)}
                className="inline-flex items-center gap-2 rounded-xl border border-border/60 bg-card px-6 py-3 text-sm font-bold text-foreground shadow-lg transition-all hover:scale-[1.03] hover:border-primary/40"
              >
                Load More
                <span className="text-xs font-medium text-muted-foreground">
                  (+{Math.min(PAGE_SIZE, sorted.length - visible)} more)
                </span>
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}

/** Compact horizontal list-row card for browse's "list" view mode. */
function BrowseListRow({ title, index }: { title: Title; index: number }) {
  const openDetail = useNav((s) => s.openDetail);
  const toggleWatchlist = useApp((s) => s.toggleWatchlist);
  const isInWatchlist = useApp((s) => s.watchlist.some((x) => x.id === title.id));

  return (
    <button
      onClick={() => openDetail(title.id)}
      className="group flex w-full items-stretch gap-4 rounded-xl border border-border/60 bg-card/40 p-3 text-left transition-all hover:border-primary/40 hover:bg-accent/30"
      style={{ animationDelay: `${Math.min(index * 0.02, 0.2)}s` }}
    >
      {/* Poster thumbnail */}
      <div className="relative h-24 w-16 shrink-0 overflow-hidden rounded-lg border border-border/60 sm:h-28 sm:w-20">
        <SmartImage
          src={posterUrl(title.posterPath, "w200")}
          alt={title.title}
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
        />
        <span className="absolute left-1 top-1 inline-flex items-center rounded bg-black/70 px-1 py-0.5 text-[9px] font-bold uppercase text-white backdrop-blur">
          {title.type === "tv" ? "TV" : "Film"}
        </span>
      </div>

      {/* Body */}
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex items-start justify-between gap-2">
          <h3 className="line-clamp-1 text-sm font-bold text-foreground sm:text-base">{title.title}</h3>
          <span className="inline-flex shrink-0 items-center gap-1 rounded-md bg-muted px-1.5 py-0.5 text-[11px] font-bold text-primary">
            <Star className="h-3 w-3 fill-primary" />
            {title.voteAverage.toFixed(1)}
          </span>
        </div>
        <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
          <span className="font-semibold text-foreground/80">{title.year || "—"}</span>
          {title.genres.slice(0, 3).map((g) => (
            <span key={g} className="rounded bg-muted/60 px-1.5 py-0.5">{g}</span>
          ))}
        </div>
        <p className="mt-1 line-clamp-2 text-xs text-muted-foreground sm:line-clamp-2">{title.overview}</p>
      </div>

      {/* Action button (toggle watchlist) — stops propagation */}
      <div className="hidden shrink-0 items-center sm:flex">
        <span
          role="button"
          tabIndex={0}
          onClick={(e) => { e.stopPropagation(); toggleWatchlist(title); }}
          onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.stopPropagation(); toggleWatchlist(title); } }}
          className={cn(
            "inline-flex h-8 w-8 items-center justify-center rounded-lg border transition-colors",
            isInWatchlist
              ? "border-primary/40 bg-primary/12 text-primary"
              : "border-border/60 bg-background text-muted-foreground hover:border-primary/40 hover:text-primary"
          )}
          aria-label={isInWatchlist ? "Remove from watchlist" : "Add to watchlist"}
        >
          {isInWatchlist ? <Check className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
        </span>
      </div>
    </button>
  );
}
