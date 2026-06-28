"use client";

import * as React from "react";
import {
  Search as SearchIcon, X, SlidersHorizontal, ArrowUpDown, Clock,
  TrendingUp, History, Sparkles, FilterX,
} from "lucide-react";
import { useNav, useApp } from "@/lib/store";
import { searchTitles, ALL_GENRES } from "@/lib/catalog";
import { PosterCard } from "@/components/poster-card";
import { cn } from "@/lib/utils";
import type { Title } from "@/lib/types";

type SortOption = "relevance" | "rating" | "year" | "name";

const SORT_OPTIONS: { value: SortOption; label: string }[] = [
  { value: "relevance", label: "Relevance" },
  { value: "rating", label: "Rating" },
  { value: "year", label: "Year" },
  { value: "name", label: "Name A-Z" },
];

/** Static list of trending/preset search queries. */
const TRENDING_SEARCHES: string[] = [
  "Marvel",
  "Breaking Bad",
  "Anime",
  "Sci-Fi 2024",
  "Crime",
  "Nolan",
  "Korean",
  "Superhero",
];

export function SearchView() {
  const query = useNav((s) => s.searchQuery);
  const setQuery = useNav((s) => s.setSearchQuery);
  const recentSearches = useApp((s) => s.recentSearches);
  const addRecentSearch = useApp((s) => s.addRecentSearch);
  const removeRecentSearch = useApp((s) => s.removeRecentSearch);
  const clearRecentSearches = useApp((s) => s.clearRecentSearches);

  const [local, setLocal] = React.useState(query);
  const [type, setType] = React.useState<"all" | "movie" | "tv">("all");
  const [genre, setGenre] = React.useState<string>("");
  const [sort, setSort] = React.useState<SortOption>("relevance");

  React.useEffect(() => setLocal(query), [query]);

  const results = React.useMemo(() => {
    const base = searchTitles(local, { type, genre: genre || undefined });
    return sortResults(base, sort, local);
  }, [local, type, genre, sort]);

  const hasQuery = local.trim().length > 0;

  // Run a search — updates the nav query, the local input, and records it as recent.
  const runSearch = (q: string) => {
    const term = q.trim();
    setLocal(term);
    setQuery(term);
    if (term) addRecentSearch(term);
  };

  // Clear everything (input + nav query).
  const clearSearch = () => {
    setLocal("");
    setQuery("");
  };

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-6">
        <h1 className="flex items-center gap-2 text-2xl font-extrabold tracking-tight sm:text-3xl">
          <SearchIcon className="h-6 w-6 text-primary" /> Search
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Find movies & series across the catalog.
        </p>
      </div>

      <div className="relative mb-6">
        <SearchIcon className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-muted-foreground" />
        <input
          autoFocus
          value={local}
          onChange={(e) => {
            setLocal(e.target.value);
            setQuery(e.target.value);
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter" && local.trim()) runSearch(local);
          }}
          placeholder="Search by title, overview, or genre…"
          className="h-14 w-full rounded-2xl border border-border/60 bg-card/60 pl-12 pr-12 text-base text-foreground placeholder:text-muted-foreground focus:border-primary/50 focus:bg-card focus:outline-none focus:ring-2 focus:ring-primary/20"
        />
        {local && (
          <button
            onClick={clearSearch}
            className="absolute right-4 top-1/2 -translate-y-1/2 rounded-md p-1 text-muted-foreground hover:text-foreground"
            aria-label="Clear search"
          >
            <X className="h-5 w-5" />
          </button>
        )}
      </div>

      {/* No-query state: show Recent + Trending prominently */}
      {!hasQuery && (
        <div className="space-y-8">
          {recentSearches.length > 0 && (
            <section>
              <div className="mb-3 flex items-center justify-between">
                <h2 className="flex items-center gap-2 text-sm font-bold uppercase tracking-wider text-muted-foreground">
                  <History className="h-4 w-4 text-primary" /> Recent Searches
                </h2>
                <button
                  onClick={clearRecentSearches}
                  className="text-xs font-semibold text-muted-foreground transition-colors hover:text-destructive"
                >
                  Clear all
                </button>
              </div>
              <div className="flex flex-wrap gap-2">
                {recentSearches.map((q) => (
                  <div
                    key={q}
                    className="group inline-flex items-center gap-1.5 rounded-full border border-border/60 bg-card/40 py-1.5 pl-3 pr-1.5 text-sm text-foreground transition-colors hover:border-primary/40"
                  >
                    <button
                      onClick={() => runSearch(q)}
                      className="flex items-center gap-1.5"
                    >
                      <Clock className="h-3 w-3 text-muted-foreground" />
                      <span className="font-medium">{q}</span>
                    </button>
                    <button
                      onClick={() => removeRecentSearch(q)}
                      className="ml-1 inline-flex h-5 w-5 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive"
                      aria-label={`Remove ${q}`}
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </div>
                ))}
              </div>
            </section>
          )}

          <section>
            <h2 className="mb-3 flex items-center gap-2 text-sm font-bold uppercase tracking-wider text-muted-foreground">
              <TrendingUp className="h-4 w-4 text-primary" /> Trending Searches
            </h2>
            <div className="flex flex-wrap gap-2">
              {TRENDING_SEARCHES.map((q) => (
                <button
                  key={q}
                  onClick={() => runSearch(q)}
                  className="inline-flex items-center gap-1.5 rounded-full border border-border/60 bg-gradient-to-br from-primary/5 via-card to-card px-3.5 py-1.5 text-sm font-medium text-foreground transition-all hover:scale-[1.03] hover:border-primary/40 hover:from-primary/10"
                >
                  <Sparkles className="h-3 w-3 text-primary" />
                  {q}
                </button>
              ))}
            </div>
          </section>

          <div className="rounded-2xl border border-dashed border-border/60 bg-card/30 p-6 text-center">
            <SearchIcon className="mx-auto h-8 w-8 text-muted-foreground/40" />
            <p className="mt-2 text-sm text-muted-foreground">
              Start typing or pick a recent / trending search above to find titles in your catalog.
            </p>
          </div>
        </div>
      )}

      {/* Query entered state: quick filters, filters, sort, results grid */}
      {hasQuery && (
        <>
          {/* Quick Filter genre chips */}
          <div className="mb-4 flex flex-wrap items-center gap-2">
            {ALL_GENRES.slice(0, 8).map((g) => (
              <button
                key={g}
                onClick={() => {
                  if (genre === g) {
                    setGenre("");
                  } else {
                    setGenre(g);
                    if (!local.toLowerCase().includes(g.toLowerCase())) {
                      runSearch(`${local.trim()} ${g}`);
                    }
                  }
                }}
                className={cn(
                  "inline-flex h-8 items-center rounded-full border px-3 text-xs font-semibold transition-colors",
                  genre === g
                    ? "border-primary/50 bg-primary text-primary-foreground"
                    : "border-border/60 bg-card/40 text-muted-foreground hover:border-primary/40 hover:text-foreground"
                )}
              >
                {g}
              </button>
            ))}
            {(genre || type !== "all" || sort !== "relevance") && (
              <button
                onClick={() => {
                  setType("all");
                  setGenre("");
                  setSort("relevance");
                }}
                className="inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-xs font-semibold text-muted-foreground transition-colors hover:text-foreground"
              >
                <FilterX className="h-3.5 w-3.5" /> Clear filters
              </button>
            )}
          </div>

          <div className="mb-6 flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-muted-foreground">
              <SlidersHorizontal className="h-4 w-4" /> Filters:
            </div>
            <div className="flex gap-1 rounded-lg border border-border/60 bg-card/40 p-1">
              {(["all", "movie", "tv"] as const).map((t) => (
                <button
                  key={t}
                  onClick={() => setType(t)}
                  className={cn(
                    "rounded-md px-3 py-1.5 text-xs font-semibold capitalize transition-colors",
                    type === t ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  {t === "tv" ? "Series" : t === "movie" ? "Movies" : "All"}
                </button>
              ))}
            </div>
            <select
              value={genre}
              onChange={(e) => setGenre(e.target.value)}
              className="rounded-lg border border-border/60 bg-card/40 px-3 py-1.5 text-xs font-semibold text-foreground focus:border-primary/50 focus:outline-none"
            >
              <option value="">All Genres</option>
              {ALL_GENRES.map((g) => (
                <option key={g} value={g}>{g}</option>
              ))}
            </select>

            {/* Sort dropdown */}
            <div className="flex items-center gap-1.5">
              <ArrowUpDown className="h-4 w-4 text-muted-foreground" />
              <select
                value={sort}
                onChange={(e) => setSort(e.target.value as SortOption)}
                className="rounded-lg border border-border/60 bg-card/40 px-3 py-1.5 text-xs font-semibold text-foreground focus:border-primary/50 focus:outline-none"
              >
                {SORT_OPTIONS.map((o) => (
                  <option key={o.value} value={o.value}>{o.label}</option>
                ))}
              </select>
            </div>

            <span className="ml-auto text-xs text-muted-foreground">
              {results.length} result{results.length !== 1 ? "s" : ""}
            </span>
          </div>

          {results.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-4 py-16 text-center">
              <div className="flex h-16 w-16 items-center justify-center rounded-full bg-muted/50">
                <SearchIcon className="h-8 w-8 text-muted-foreground/60" />
              </div>
              <div>
                <p className="text-lg font-bold text-foreground">No results found</p>
                <p className="mt-1 text-sm text-muted-foreground">
                  Try a different keyword or clear the filters.
                </p>
              </div>
              {/* Did you mean? — suggest 3 trending searches that aren't the current query */}
              {(() => {
                const suggestions = TRENDING_SEARCHES.filter(
                  (s) => s.toLowerCase() !== local.trim().toLowerCase()
                ).slice(0, 3);
                if (suggestions.length === 0) return null;
                return (
                  <div className="mt-2">
                    <p className="mb-2 text-sm font-semibold text-muted-foreground">
                      Did you mean?
                    </p>
                    <div className="flex flex-wrap justify-center gap-2">
                      {suggestions.map((q) => (
                        <button
                          key={q}
                          onClick={() => runSearch(q)}
                          className="inline-flex items-center gap-1.5 rounded-full border border-primary/30 bg-primary/10 px-3.5 py-1.5 text-xs font-semibold text-primary transition-colors hover:bg-primary/20"
                        >
                          <Sparkles className="h-3 w-3" /> {q}
                        </button>
                      ))}
                    </div>
                  </div>
                );
              })()}
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
              {results.map((t, i) => (
                <PosterCard key={t.id} title={t} index={i} className="w-full" />
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}

/** Sort search results based on the selected option. */
function sortResults(titles: Title[], sort: SortOption, query: string): Title[] {
  const q = query.trim().toLowerCase();

  switch (sort) {
    case "relevance": {
      // Keep current order which matches by title first, then overview
      // but boost title matches to the top
      if (!q) return titles;
      return [...titles].sort((a, b) => {
        const aTitle = a.title.toLowerCase().includes(q) ? 0 : 1;
        const bTitle = b.title.toLowerCase().includes(q) ? 0 : 1;
        return aTitle - bTitle;
      });
    }
    case "rating":
      return [...titles].sort((a, b) => b.voteAverage - a.voteAverage);
    case "year":
      return [...titles].sort((a, b) => {
        const ay = a.year ? parseInt(a.year, 10) : 0;
        const by = b.year ? parseInt(b.year, 10) : 0;
        return by - ay;
      });
    case "name":
      return [...titles].sort((a, b) => a.title.localeCompare(b.title));
    default:
      return titles;
  }
}
