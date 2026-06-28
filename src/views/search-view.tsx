"use client";

import * as React from "react";
import { Search as SearchIcon, X, SlidersHorizontal } from "lucide-react";
import { useNav } from "@/lib/store";
import { searchTitles, ALL_GENRES } from "@/lib/catalog";
import { PosterCard } from "@/components/poster-card";
import { cn } from "@/lib/utils";

export function SearchView() {
  const query = useNav((s) => s.searchQuery);
  const setQuery = useNav((s) => s.setSearchQuery);
  const [local, setLocal] = React.useState(query);
  const [type, setType] = React.useState<"all" | "movie" | "tv">("all");
  const [genre, setGenre] = React.useState<string>("");

  React.useEffect(() => setLocal(query), [query]);

  const results = React.useMemo(
    () => searchTitles(local, { type, genre: genre || undefined }),
    [local, type, genre]
  );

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
          onChange={(e) => setLocal(e.target.value)}
          placeholder="Search by title, overview, or genre…"
          className="h-14 w-full rounded-2xl border border-border/60 bg-card/60 pl-12 pr-12 text-base text-foreground placeholder:text-muted-foreground focus:border-primary/50 focus:bg-card focus:outline-none focus:ring-2 focus:ring-primary/20"
        />
        {local && (
          <button
            onClick={() => { setLocal(""); setQuery(""); }}
            className="absolute right-4 top-1/2 -translate-y-1/2 rounded-md p-1 text-muted-foreground hover:text-foreground"
          >
            <X className="h-5 w-5" />
          </button>
        )}
      </div>

      {/* Filters */}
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
        <span className="ml-auto text-xs text-muted-foreground">
          {results.length} result{results.length !== 1 ? "s" : ""}
        </span>
      </div>

      {/* Results grid */}
      {results.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-3 py-20 text-center">
          <SearchIcon className="h-12 w-12 text-muted-foreground/40" />
          <p className="text-lg font-semibold">No results found</p>
          <p className="text-sm text-muted-foreground">Try a different keyword or clear the filters.</p>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
          {results.map((t, i) => (
            <PosterCard key={t.id} title={t} index={i} className="w-full" />
          ))}
        </div>
      )}
    </div>
  );
}
