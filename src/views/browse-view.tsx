"use client";

import * as React from "react";
import { Compass, Grid3x3, Film, Tv } from "lucide-react";
import { useNav } from "@/lib/store";
import { CATALOG, ALL_GENRES } from "@/lib/catalog";
import { PosterCard } from "@/components/poster-card";
import { cn } from "@/lib/utils";

export function BrowseView() {
  const browseType = useNav((s) => s.browseType);
  const setBrowseType = useNav((s) => s.setBrowseType);
  const [genre, setGenre] = React.useState("");
  const [sort, setSort] = React.useState<"popular" | "rating" | "newest">("popular");

  let list = CATALOG.filter((x) => (browseType === "all" ? true : x.type === browseType));
  if (genre) list = list.filter((x) => x.genres.includes(genre));
  list = [...list].sort((a, b) => {
    if (sort === "rating") return b.voteAverage - a.voteAverage;
    if (sort === "newest") return (b.year || "").localeCompare(a.year || "");
    return b.voteCount - a.voteCount;
  });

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

        <select
          value={genre}
          onChange={(e) => setGenre(e.target.value)}
          className="rounded-lg border border-border/60 bg-card/40 px-3 py-1.5 text-xs font-semibold text-foreground focus:border-primary/50 focus:outline-none"
        >
          <option value="">All Genres</option>
          {ALL_GENRES.map((g) => <option key={g} value={g}>{g}</option>)}
        </select>

        <select
          value={sort}
          onChange={(e) => setSort(e.target.value as any)}
          className="rounded-lg border border-border/60 bg-card/40 px-3 py-1.5 text-xs font-semibold text-foreground focus:border-primary/50 focus:outline-none"
        >
          <option value="popular">Most Popular</option>
          <option value="rating">Highest Rated</option>
          <option value="newest">Newest</option>
        </select>

        <span className="ml-auto text-xs text-muted-foreground">{list.length} titles</span>
      </div>

      {list.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-3 py-20 text-center text-muted-foreground">
          <Grid3x3 className="h-12 w-12 opacity-40" />
          <p>No titles match these filters.</p>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
          {list.map((t, i) => (
            <PosterCard key={t.id} title={t} index={i} className="w-full" />
          ))}
        </div>
      )}
    </div>
  );
}
