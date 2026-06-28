"use client";

import * as React from "react";
import {
  Bookmark, Trash2, History, Clapperboard, Share2, ArrowUpDown, Star, Plus, Check,
} from "lucide-react";
import { useNav, useApp } from "@/lib/store";
import type { WatchlistSort } from "@/lib/store";
import { PosterCard } from "@/components/poster-card";
import { posterUrl } from "@/lib/catalog";
import { SmartImage } from "@/components/smart-image";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";

const SORT_OPTIONS: { value: WatchlistSort; label: string }[] = [
  { value: "added", label: "Date Added" },
  { value: "rating", label: "Rating" },
  { value: "year", label: "Year" },
  { value: "name", label: "Name" },
];

export function WatchlistView() {
  const watchlist = useApp((s) => s.watchlist);
  const watchlistOrder = useApp((s) => s.watchlistOrder);
  const continueWatching = useApp((s) => s.continueWatching);
  const removeWatchlist = useApp((s) => s.removeWatchlist);
  const clearWatchlist = useApp((s) => s.clearWatchlist);
  const clearHistory = useApp((s) => s.clearHistory);
  const watchlistSort = useApp((s) => s.watchlistSort);
  const setWatchlistSort = useApp((s) => s.setWatchlistSort);
  const openDetail = useNav((s) => s.openDetail);
  const setView = useNav((s) => s.setView);

  const sorted = React.useMemo(() => {
    const arr = [...watchlist];
    arr.sort((a, b) => {
      switch (watchlistSort) {
        case "rating":
          return b.voteAverage - a.voteAverage;
        case "year":
          return (b.year || "").localeCompare(a.year || "");
        case "name":
          return a.title.localeCompare(b.title);
        case "added":
        default: {
          const at = watchlistOrder[a.id] ?? 0;
          const bt = watchlistOrder[b.id] ?? 0;
          // newer first; if no timestamps (legacy), fall back to array order
          return bt - at;
        }
      }
    });
    return arr;
  }, [watchlist, watchlistOrder, watchlistSort]);

  const shareWatchlist = async () => {
    if (watchlist.length === 0) {
      toast.error("Your watchlist is empty");
      return;
    }
    const lines = watchlist.map(
      (t) => `• ${t.title} (${t.year || "—"}) ★${t.voteAverage.toFixed(1)}`
    );
    const text = `My Corsair Watchlist:\n${lines.join("\n")}`;
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
      } else {
        // Fallback for non-secure contexts.
        const ta = document.createElement("textarea");
        ta.value = text;
        ta.style.position = "fixed";
        ta.style.opacity = "0";
        document.body.appendChild(ta);
        ta.select();
        document.execCommand("copy");
        document.body.removeChild(ta);
      }
      toast.success(`Copied ${watchlist.length} title${watchlist.length !== 1 ? "s" : ""} to clipboard`);
    } catch {
      toast.error("Couldn't copy to clipboard");
    }
  };

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-extrabold tracking-tight sm:text-3xl">
            <Bookmark className="h-6 w-6 text-primary" /> My Watchlist
            {watchlist.length > 0 && (
              <span className="ml-1 inline-flex items-center rounded-full bg-primary/15 px-2.5 py-1 text-xs font-bold text-primary">
                {watchlist.length} title{watchlist.length !== 1 ? "s" : ""}
              </span>
            )}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {watchlist.length > 0
              ? "Saved titles, ready to stream. Tap any to open the player."
              : "Build your personal queue of movies and series."}
          </p>
        </div>
        {watchlist.length > 0 && (
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1.5">
              <ArrowUpDown className="h-4 w-4 text-muted-foreground" />
              <select
                value={watchlistSort}
                onChange={(e) => setWatchlistSort(e.target.value as WatchlistSort)}
                className="rounded-lg border border-border/60 bg-card/40 px-3 py-1.5 text-xs font-semibold text-foreground focus:border-primary/50 focus:outline-none"
                aria-label="Sort watchlist"
              >
                {SORT_OPTIONS.map((o) => (
                  <option key={o.value} value={o.value}>{o.label}</option>
                ))}
              </select>
            </div>
            <button
              onClick={shareWatchlist}
              className="inline-flex items-center gap-2 rounded-lg border border-border/60 bg-card px-3 py-1.5 text-xs font-semibold text-foreground transition-colors hover:bg-accent"
            >
              <Share2 className="h-3.5 w-3.5 text-primary" /> Share
            </button>

            {/* Clear All with AlertDialog confirmation */}
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <button className="inline-flex items-center gap-2 rounded-lg border border-destructive/30 bg-destructive/5 px-3 py-1.5 text-xs font-semibold text-destructive transition-colors hover:bg-destructive/10">
                  <Trash2 className="h-3.5 w-3.5" /> Clear All
                </button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Clear entire watchlist?</AlertDialogTitle>
                  <AlertDialogDescription>
                    This removes all {watchlist.length} title{watchlist.length !== 1 ? "s" : ""} from your watchlist. This action cannot be undone. Watch history is not affected.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                  <AlertDialogAction
                    onClick={() => {
                      clearWatchlist();
                      toast.success("Watchlist cleared");
                    }}
                    className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                  >
                    Clear All
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </div>
        )}
      </div>

      {watchlist.length === 0 ? (
        <EmptyWatchlist onBrowse={() => setView("browse")} />
      ) : (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
          {sorted.map((t, i) => (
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

/** Friendly empty-state with a large icon and clear call-to-action. */
function EmptyWatchlist({ onBrowse }: { onBrowse: () => void }) {
  return (
    <div className="flex flex-col items-center justify-center gap-5 rounded-2xl border border-dashed border-primary/30 bg-gradient-to-br from-primary/5 via-card to-card px-6 py-16 text-center">
      <div className="flex h-24 w-24 items-center justify-center rounded-full bg-primary/12 ring-2 ring-primary/30 shadow-lg shadow-primary/10">
        <Clapperboard className="h-12 w-12 text-primary" />
      </div>
      <div className="max-w-md">
        <p className="text-xl font-extrabold text-foreground">Your watchlist is empty</p>
        <p className="mt-2 text-sm text-muted-foreground">
          Tap the bookmark icon on any title to add it here. Build your personal queue of movies and series — saved across sessions in your browser.
        </p>
      </div>
      <div className="flex flex-wrap items-center justify-center gap-3">
        <button
          onClick={onBrowse}
          className="inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-sm font-bold text-primary-foreground shadow-lg shadow-primary/30 transition-all hover:scale-[1.03]"
        >
          <Bookmark className="h-4 w-4" /> Browse titles
        </button>
      </div>
      <div className="mt-2 flex flex-wrap items-center justify-center gap-3 text-[11px] text-muted-foreground">
        <span className="inline-flex items-center gap-1">
          <Plus className="h-3 w-3 text-primary" /> Add to watchlist
        </span>
        <span className="text-muted-foreground/40">·</span>
        <span className="inline-flex items-center gap-1">
          <Star className="h-3 w-3 text-primary" /> View ratings
        </span>
        <span className="text-muted-foreground/40">·</span>
        <span className="inline-flex items-center gap-1">
          <Check className="h-3 w-3 text-primary" /> Sync across sessions
        </span>
      </div>
    </div>
  );
}
