"use client";

import { Bookmark, Trash2, History } from "lucide-react";
import { useNav, useApp } from "@/lib/store";
import { PosterCard } from "@/components/poster-card";
import { posterUrl } from "@/lib/catalog";
import { SmartImage } from "@/components/smart-image";

export function WatchlistView() {
  const watchlist = useApp((s) => s.watchlist);
  const continueWatching = useApp((s) => s.continueWatching);
  const removeWatchlist = useApp((s) => s.removeWatchlist);
  const clearHistory = useApp((s) => s.clearHistory);
  const openDetail = useNav((s) => s.openDetail);
  const setView = useNav((s) => s.setView);

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-extrabold tracking-tight sm:text-3xl">
            <Bookmark className="h-6 w-6 text-primary" /> My Watchlist
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {watchlist.length} saved title{watchlist.length !== 1 ? "s" : ""}.
          </p>
        </div>
      </div>

      {watchlist.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-4 rounded-2xl border border-dashed border-border/60 bg-card/30 py-20 text-center">
          <Bookmark className="h-12 w-12 text-muted-foreground/40" />
          <div>
            <p className="text-lg font-semibold">Your watchlist is empty</p>
            <p className="mt-1 text-sm text-muted-foreground">Tap the bookmark on any title to save it here.</p>
          </div>
          <button
            onClick={() => setView("home")}
            className="rounded-xl bg-primary px-5 py-2.5 text-sm font-bold text-primary-foreground shadow-lg shadow-primary/30 transition-all hover:scale-[1.03]"
          >
            Browse Catalog
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
          {watchlist.map((t, i) => (
            <div key={t.id} className="relative">
              <PosterCard title={t} index={i} className="w-full" />
              <button
                onClick={() => removeWatchlist(t.id)}
                className="absolute right-1 top-1 z-10 rounded-md bg-black/60 p-1 text-white/80 backdrop-blur transition-colors hover:bg-destructive hover:text-white"
                aria-label="Remove"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Continue watching */}
      {continueWatching.length > 0 && (
        <div className="mt-12">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-xl font-bold">
              <History className="h-5 w-5 text-primary" /> Continue Watching
            </h2>
            <button
              onClick={clearHistory}
              className="text-xs font-semibold text-muted-foreground transition-colors hover:text-destructive"
            >
              Clear history
            </button>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {continueWatching.map((item) => (
              <button
                key={item.id}
                onClick={() => openDetail(item.id)}
                className="group flex items-center gap-3 rounded-xl border border-border/60 bg-card/40 p-3 text-left transition-colors hover:border-primary/40 hover:bg-accent"
              >
                <div className="relative h-16 w-12 shrink-0 overflow-hidden rounded">
                  <SmartImage src={posterUrl(item.posterPath, "w200")} alt={item.title} className="h-full w-full object-cover" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm font-semibold text-foreground">{item.title}</div>
                  <div className="mt-1.5 h-1 w-full overflow-hidden rounded-full bg-border">
                    <div className="h-full rounded-full bg-primary" style={{ width: `${item.progress}%` }} />
                  </div>
                  <div className="mt-1 text-[11px] text-muted-foreground">
                    {Math.round(item.progress)}% · {item.season ? `S${item.season}E${item.episode}` : "Resume"}
                  </div>
                </div>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
