"use client";

import * as React from "react";
import {
  Compass, Grid3x3, Film, Tv, List, Star, Plus, Check, ArrowUpDown,
  ChevronRight, ChevronDown, Sparkles, X, Library, ArrowUp, ArrowDown,
} from "lucide-react";
import { useNav, useApp } from "@/lib/store";
import { CATALOG, ALL_GENRES, posterUrl, backdropUrl } from "@/lib/catalog";
import { PosterCard } from "@/components/poster-card";
import { SmartImage } from "@/components/smart-image";

import { playClick, playSuccess } from "@/lib/sound";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";
import type { Title } from "@/lib/types";

const PAGE_SIZE = 12;

const SORT_OPTIONS = [
  { value: "relevance", label: "Relevance" },
  { value: "rating", label: "Rating" },
  { value: "year", label: "Year" },
  { value: "name", label: "Name A-Z" },
] as const;

/** Decade filter options. Empty value = "All Decades". */
const DECADE_OPTIONS = [
  { value: "", label: "All Decades" },
  { value: "2020s", label: "2020s" },
  { value: "2010s", label: "2010s" },
  { value: "2000s", label: "2000s" },
  { value: "1990s", label: "1990s" },
  { value: "1980s", label: "1980s" },
  { value: "1970s", label: "1970s & earlier" },
] as const;

/** Returns true if a title's release year falls within the given decade. */
function yearMatchesDecade(year: string | null, decade: string): boolean {
  if (!decade) return true;
  if (!year) return false; // unknown year can't match a specific decade
  const y = parseInt(year, 10);
  if (Number.isNaN(y)) return false;
  switch (decade) {
    case "2020s": return y >= 2020 && y <= 2029;
    case "2010s": return y >= 2010 && y <= 2019;
    case "2000s": return y >= 2000 && y <= 2009;
    case "1990s": return y >= 1990 && y <= 1999;
    case "1980s": return y >= 1980 && y <= 1989;
    case "1970s": return y < 1980; // "1970s & earlier"
    default: return true;
  }
}

/** Default sort direction per sort option (the "natural" order). */
const DEFAULT_DIR: Record<string, "asc" | "desc"> = {
  relevance: "desc",
  rating: "desc",
  year: "desc",
  name: "asc",
};

export function BrowseView() {
  const browseType = useNav((s) => s.browseType);
  const setBrowseType = useNav((s) => s.setBrowseType);
  const sort = useApp((s) => s.browseSort);
  const setSort = useApp((s) => s.setBrowseSort);
  const viewMode = useApp((s) => s.browseViewMode);
  const setViewMode = useApp((s) => s.setBrowseViewMode);

  const [genre, setGenre] = React.useState("");
  const [decade, setDecade] = React.useState<string>("");
  const [visible, setVisible] = React.useState(PAGE_SIZE);
  // Sort direction toggle — starts at the default for each sort option.
  const [sortDir, setSortDir] = React.useState<"asc" | "desc">(DEFAULT_DIR[sort] ?? "desc");

  // Reset pagination when filters change.
  React.useEffect(() => { setVisible(PAGE_SIZE); }, [browseType, genre, decade, sort, sortDir]);

  // When the sort option changes, reset the direction to the new option's default.
  React.useEffect(() => {
    setSortDir(DEFAULT_DIR[sort] ?? "desc");
  }, [sort]);

  const sorted = React.useMemo(() => {
    let list = CATALOG.filter((x) => (browseType === "all" ? true : x.type === browseType));
    if (genre) list = list.filter((x) => x.genres.includes(genre));
    if (decade) list = list.filter((x) => yearMatchesDecade(x.year, decade));
    const dir = sortDir === "asc" ? 1 : -1;
    return [...list].sort((a, b) => {
      switch (sort) {
        case "rating":
          return (a.voteAverage - b.voteAverage) * dir;
        case "year":
          return ((a.year || "").localeCompare(b.year || "")) * dir;
        case "name":
          return a.title.localeCompare(b.title) * dir;
        case "relevance":
        default:
          return (a.voteCount - b.voteCount) * dir;
      }
    });
  }, [browseType, genre, decade, sort, sortDir]);

  const shown = sorted.slice(0, visible);
  const hasMore = visible < sorted.length;

  // Total vs filtered counts (for the prominent count badge).
  const totalCount = CATALOG.length;
  const isFiltered = sorted.length !== totalCount;

  // Featured Pick: stable per day based on day-of-year seed from filtered catalog
  const featuredPick = React.useMemo(() => {
    const highRated = sorted.filter((x) => x.voteAverage >= 7.5 && x.backdropPath);
    if (highRated.length === 0) return null;
    const dayOfYear = Math.floor(
      (Date.now() - new Date(new Date().getFullYear(), 0, 0).getTime()) / 86400000
    );
    return highRated[dayOfYear % highRated.length];
  }, [sorted]);

  // Sound-wired filter setters.
  const handleTypeChange = (k: "movie" | "tv" | "all") => {
    if (k !== browseType) {
      setBrowseType(k);
      playClick();
    }
  };
  const handleGenreChange = (v: string) => {
    if (v !== genre) {
      setGenre(v);
      playClick();
    }
  };
  const handleDecadeChange = (v: string) => {
    if (v !== decade) {
      setDecade(v);
      playClick();
    }
  };
  const handleSortChange = (v: typeof sort) => {
    if (v !== sort) {
      setSort(v);
      playClick();
    }
  };
  const handleViewModeChange = (m: "grid" | "list") => {
    if (m !== viewMode) {
      setViewMode(m);
      playClick();
    }
  };
  const handleToggleSortDir = () => {
    setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    playClick();
  };

  const activeDecadeLabel = DECADE_OPTIONS.find((o) => o.value === decade)?.label;
  const activeSortLabel = SORT_OPTIONS.find((o) => o.value === sort)?.label;
  const activeTypeLabel = browseType === "movie" ? "Movies" : browseType === "tv" ? "Series" : "All titles";

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 lg:px-8">

      {/* Header with prominent total-count badge */}
      <div className="mb-6 flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="flex items-center gap-2 text-2xl font-extrabold tracking-tight sm:text-3xl">
            <Compass className="h-6 w-6 text-primary" /> Browse Catalog
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Explore the library — hand-curated titles across movies & series.
          </p>
        </div>
        {/* Prominent count badge — gold pill with Library icon. */}
        <div
          className="inline-flex items-center gap-2 rounded-full border border-primary/40 bg-primary/10 px-4 py-2 text-sm font-bold text-primary shadow-[0_0_16px_oklch(0.83_0.14_95/18%)]"
          role="status"
          aria-label={`${isFiltered ? `${sorted.length} of ${totalCount} titles` : `${totalCount} titles`} in catalog`}
        >
          <Library className="size-4" />
          {isFiltered ? (
            <span>
              <span className="tabular-nums">{sorted.length}</span>
              <span className="mx-1 text-primary/50">of</span>
              <span className="tabular-nums">{totalCount}</span>
              <span className="ml-1 text-primary/70">titles</span>
            </span>
          ) : (
            <span>
              <span className="tabular-nums">{totalCount}</span>
              <span className="ml-1 text-primary/70">titles</span>
            </span>
          )}
        </div>
      </div>

      {/* Featured Pick hero card */}
      {featuredPick && <FeaturedPickCard title={featuredPick} />}

      {/* Controls */}
      <div className="mb-3 flex flex-wrap items-center gap-3">
        {/* Type filter — button group with prominent active state */}
        <div className="flex gap-1 rounded-lg border border-border/60 bg-card/40 p-1">
          {([
            { k: "all", label: "All", icon: Grid3x3 },
            { k: "movie", label: "Movies", icon: Film },
            { k: "tv", label: "Series", icon: Tv },
          ] as const).map(({ k, label, icon: Icon }) => {
            const active = browseType === k;
            return (
              <button
                key={k}
                onClick={() => handleTypeChange(k)}
                aria-pressed={active}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-all",
                  active
                    ? "bg-primary text-primary-foreground shadow-[0_0_12px_oklch(0.83_0.14_95/30%)]"
                    : "border border-transparent text-muted-foreground hover:border-primary/40 hover:text-foreground"
                )}
              >
                <Icon className="h-3.5 w-3.5" /> {label}
              </button>
            );
          })}
        </div>

        {/* Genre — dropdown with chevron overlay */}
        <SelectWithChevron
          value={genre}
          onChange={handleGenreChange}
          ariaLabel="Filter by genre"
        >
          <option value="">All Genres</option>
          {ALL_GENRES.map((g) => <option key={g} value={g}>{g}</option>)}
        </SelectWithChevron>

        {/* Decade — dropdown with chevron overlay */}
        <SelectWithChevron
          value={decade}
          onChange={handleDecadeChange}
          ariaLabel="Filter by decade"
        >
          {DECADE_OPTIONS.map((o) => (
            <option key={o.value} value={o.value}>{o.label}</option>
          ))}
        </SelectWithChevron>

        {/* Sort — dropdown with chevron overlay + direction toggle */}
        <div className="flex items-center gap-1.5">
          <ArrowUpDown className="h-4 w-4 text-muted-foreground" />
          <SelectWithChevron
            value={sort}
            onChange={(v) => handleSortChange(v as typeof sort)}
            ariaLabel="Sort by"
          >
            {SORT_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>{o.label}</option>
            ))}
          </SelectWithChevron>
          {/* Direction toggle button */}
          <button
            type="button"
            onClick={handleToggleSortDir}
            aria-label={`Sort ${sortDir === "asc" ? "ascending" : "descending"}. Click to toggle.`}
            title={`Sorted ${sortDir === "asc" ? "ascending" : "descending"} — click to flip`}
            className="inline-flex size-7 items-center justify-center rounded-md border border-border/60 bg-card/40 text-primary transition-all hover:border-primary/50 hover:bg-primary/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
          >
            {sortDir === "asc" ? <ArrowUp className="size-3.5" /> : <ArrowDown className="size-3.5" />}
          </button>
        </div>

        {/* View mode toggle */}
        <div className="flex gap-1 rounded-lg border border-border/60 bg-card/40 p-1">
          <button
            onClick={() => handleViewModeChange("grid")}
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
            onClick={() => handleViewModeChange("list")}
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

      {/* Active filter chip row (decade + genre, when set) */}
      {(decade || genre) && (
        <div className="mb-5 flex flex-wrap items-center gap-2">
          <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
            Active filters:
          </span>
          {decade && (
            <FilterChip
              label={activeDecadeLabel ?? decade}
              onRemove={() => handleDecadeChange("")}
            />
          )}
          {genre && (
            <FilterChip label={genre} onRemove={() => handleGenreChange("")} />
          )}
        </div>
      )}

      {/* Live results summary line — hidden when no results */}
      {sorted.length > 0 && (
        <div className="mb-4 text-xs text-muted-foreground">
          Showing{" "}
          <span className="font-semibold text-foreground">{sorted.length}</span>{" "}
          {sorted.length === 1 ? "title" : "titles"} ·{" "}
          <span className="text-foreground/80">{activeTypeLabel}</span>
          {" · sorted by "}
          <span className="font-semibold text-foreground">{activeSortLabel}</span>
          {" ("}
          <span className="text-foreground/80">{sortDir === "asc" ? "ascending" : "descending"}</span>
          {")"}
          {decade && (
            <>
              {" · in "}
              <span className="font-semibold text-foreground">{activeDecadeLabel}</span>
            </>
          )}
          {genre && (
            <>
              {" · "}
              <span className="font-semibold text-foreground">{genre}</span>
            </>
          )}
        </div>
      )}

      {sorted.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-3 py-20 text-center text-muted-foreground">
          <Grid3x3 className="h-12 w-12 opacity-40" />
          <p>No titles match these filters.</p>
          {(decade || genre || browseType !== "all") && (
            <button
              type="button"
              onClick={() => {
                handleDecadeChange("");
                handleGenreChange("");
                handleTypeChange("all");
              }}
              className="mt-2 inline-flex items-center gap-2 rounded-lg border border-border/60 bg-card px-3 py-1.5 text-xs font-semibold text-foreground transition-colors hover:border-primary/40"
            >
              <X className="h-3.5 w-3.5" /> Clear all filters
            </button>
          )}
        </div>
      ) : viewMode === "grid" ? (
        <>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
            {shown.map((t, i) => (
              // `fill` makes the card track its grid-cell width at every
              // breakpoint (w-full h-full, no shrink-0, no fixed dims) so
              // cards never overflow or leave gaps on the right at sm+.
              <PosterCard key={t.id} title={t} index={i} fill />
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

/**
 * Styled `<select>` with `appearance-none` and a gold ChevronDown icon overlay.
 * Reusable across the filter bar so decade / genre / sort all look identical.
 */
function SelectWithChevron({
  value,
  onChange,
  children,
  ariaLabel,
}: {
  value: string;
  onChange: (v: string) => void;
  children: React.ReactNode;
  ariaLabel: string;
}) {
  return (
    <div className="relative inline-flex items-center">
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        aria-label={ariaLabel}
        className="appearance-none rounded-lg border border-border/60 bg-card/40 py-1.5 pl-3 pr-9 text-xs font-semibold text-foreground transition-colors hover:border-primary/40 focus:border-primary/50 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/30"
      >
        {children}
      </select>
      <ChevronDown
        aria-hidden
        className="pointer-events-none absolute right-2 top-1/2 h-4 w-4 -translate-y-1/2 text-primary/70"
      />
    </div>
  );
}

/** Small removable gold-bordered chip shown for each active filter. */
function FilterChip({ label, onRemove }: { label: string; onRemove: () => void }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-primary/40 bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">
      {label}
      <button
        type="button"
        onClick={onRemove}
        aria-label={`Remove ${label} filter`}
        className="inline-flex h-4 w-4 items-center justify-center rounded-full bg-primary/15 text-primary transition-colors hover:bg-primary hover:text-primary-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/60"
      >
        <X className="h-3 w-3" />
      </button>
    </span>
  );
}

/** Compact horizontal list-row card for browse's "list" view mode. */
function BrowseListRow({ title, index }: { title: Title; index: number }) {
  const openDetail = useNav((s) => s.openDetail);
  const toggleWatchlist = useApp((s) => s.toggleWatchlist);
  const isInWatchlist = useApp((s) => s.watchlist.some((x) => x.id === title.id));

  const handleToggleWatchlist = (e: React.MouseEvent | React.KeyboardEvent) => {
    e.stopPropagation();
    // Audible confirmation only when *adding* — removal is the "lower-key" action.
    if (!isInWatchlist) playSuccess();
    toggleWatchlist(title);
  };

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
          onClick={handleToggleWatchlist}
          onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") handleToggleWatchlist(e); }}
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

/** Featured Pick hero card — wide banner with backdrop, gradient, metadata. */
function FeaturedPickCard({ title }: { title: Title }) {
  const openDetail = useNav((s) => s.openDetail);

  return (
    <motion.button
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
      onClick={() => openDetail(title.id)}
      className="group relative mb-6 block w-full overflow-hidden rounded-2xl border border-border/60 text-left shadow-xl"
    >
      <div className="relative aspect-[21/9] w-full sm:aspect-[21/7]">
        <SmartImage
          src={backdropUrl(title.backdropPath, "w1280")}
          alt={title.title}
          className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-background via-background/70 to-transparent" />
        <div className="absolute inset-0 bg-gradient-to-t from-background/90 to-transparent" />
      </div>
      <div className="absolute inset-0 flex flex-col justify-center p-6 sm:p-10">
        <div className="mb-2 inline-flex w-fit items-center gap-1.5 rounded-full bg-primary/20 px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide text-primary ring-1 ring-primary/30">
          <Sparkles className="h-3 w-3" /> Featured Pick
        </div>
        <div className="flex items-start gap-4">
          {/* Poster thumbnail */}
          <div className="hidden overflow-hidden rounded-lg border border-border/60 shadow-lg sm:block">
            <SmartImage
              src={posterUrl(title.posterPath, "w200")}
              alt={title.title}
              className="h-28 w-[5.25rem] object-cover"
            />
          </div>
          <div className="min-w-0">
            <h2 className="text-balance text-xl font-extrabold tracking-tight text-foreground sm:text-3xl">
              {title.title}
            </h2>
            <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
              <span className="inline-flex items-center gap-1 rounded-full bg-card/80 px-2 py-0.5 font-semibold text-foreground ring-1 ring-border/60">
                <Star className="h-3 w-3 fill-primary text-primary" /> {title.voteAverage.toFixed(1)}
              </span>
              <span className="rounded-full bg-card/80 px-2 py-0.5 font-semibold text-foreground ring-1 ring-border/60">
                {title.year}
              </span>
              {title.genres.slice(0, 2).map((g) => (
                <span key={g} className="rounded-full bg-card/80 px-2 py-0.5 font-semibold text-foreground ring-1 ring-border/60">
                  {g}
                </span>
              ))}
            </div>
            <p className="mt-2 line-clamp-2 max-w-md text-xs text-muted-foreground sm:line-clamp-3 sm:text-sm">
              {title.overview}
            </p>
            {/* Prominent View Details CTA — gold gradient + pulse animation */}
            <span
              className={cn(
                "play-pulse mt-4 inline-flex h-12 items-center gap-2 rounded-xl bg-gradient-to-r from-primary to-primary/80 px-6 text-sm font-bold text-primary-foreground shadow-lg shadow-primary/30 ring-1 ring-primary/40 transition-transform group-hover:scale-[1.04]"
              )}
            >
              View Details
              <ChevronRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
            </span>
          </div>
        </div>
      </div>
    </motion.button>
  );
}
