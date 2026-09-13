"use client";

import * as React from "react";
import {
  Bookmark,
  Trash2,
  History,
  Clapperboard,
  Share2,
  ArrowUpDown,
  Star,
  Plus,
  Check,
  Clock,
  Heart,
  Users,
  Tag as TagIcon,
  X,
} from "lucide-react";
import { useNav, useApp } from "@/lib/store";
import type { WatchlistSort } from "@/lib/store";
import { PosterCard } from "@/components/poster-card";
import { posterUrl } from "@/lib/catalog";
import { SmartImage } from "@/components/smart-image";

import { playClick, playToggle } from "@/lib/sound";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import type { Title } from "@/lib/types";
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

/** User-facing tag presets. Order here = order in the filter bar + dropdown. */
const TAG_PRESETS = [
  { id: "Watch Later", label: "Watch Later", icon: Clock },
  { id: "Favorites", label: "Favorites", icon: Heart },
  { id: "With Friends", label: "With Friends", icon: Users },
] as const;

type TagId = (typeof TAG_PRESETS)[number]["id"];

/** Filter bar items: "All" + presets + "Untagged". */
const FILTERS = [
  { id: "all", label: "All" },
  ...TAG_PRESETS.map((p) => ({ id: p.id as string, label: p.label })),
  { id: "untagged", label: "Untagged" },
] as const;

type FilterId = (typeof FILTERS)[number]["id"];

/** Stable empty-array reference for the Zustand selector. */
const EMPTY_TAGS: string[] = [];

/**
 * Render the icon for a tag id. Declared at module level (not inside a
 * parent component) and uses explicit conditionals so we don't trip the
 * `react-hooks/static-components` rule (which flags capitalized JSX
 * variables assigned from function calls during render).
 */
function TagPillIcon({
  tag,
  className,
}: {
  tag: string;
  className?: string;
}) {
  if (tag === "Watch Later") return <Clock className={className} />;
  if (tag === "Favorites") return <Heart className={className} />;
  if (tag === "With Friends") return <Users className={className} />;
  return <TagIcon className={className} />;
}

export function WatchlistView() {
  const watchlist = useApp((s) => s.watchlist);
  const watchlistOrder = useApp((s) => s.watchlistOrder);
  const watchlistTags = useApp((s) => s.watchlistTags);
  const continueWatching = useApp((s) => s.continueWatching);
  const removeWatchlist = useApp((s) => s.removeWatchlist);
  const clearWatchlist = useApp((s) => s.clearWatchlist);
  const clearHistory = useApp((s) => s.clearHistory);
  const watchlistSort = useApp((s) => s.watchlistSort);
  const setWatchlistSort = useApp((s) => s.setWatchlistSort);
  const openDetail = useNav((s) => s.openDetail);
  const setView = useNav((s) => s.setView);

  const [tagFilter, setTagFilter] = React.useState<FilterId>("all");

  // Per-filter counts (for the count badges on each filter pill).
  const counts = React.useMemo(() => {
    const c: Record<string, number> = {
      all: watchlist.length,
      untagged: 0,
    };
    for (const p of TAG_PRESETS) c[p.id] = 0;
    for (const t of watchlist) {
      const tags = watchlistTags[t.id] ?? [];
      if (tags.length === 0) c.untagged++;
      for (const tag of tags) {
        if (c[tag] !== undefined) c[tag]++;
      }
    }
    return c;
  }, [watchlist, watchlistTags]);

  // Filter the watchlist by the active tag filter.
  const filtered = React.useMemo(() => {
    if (tagFilter === "all") return watchlist;
    return watchlist.filter((t) => {
      const tags = watchlistTags[t.id] ?? [];
      if (tagFilter === "untagged") return tags.length === 0;
      return tags.includes(tagFilter);
    });
  }, [watchlist, watchlistTags, tagFilter]);

  // Sort the filtered list.
  const sorted = React.useMemo(() => {
    const arr = [...filtered];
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
          return bt - at;
        }
      }
    });
    return arr;
  }, [filtered, watchlistOrder, watchlistSort]);

  const shareWatchlist = async () => {
    if (watchlist.length === 0) {
      toast.error("Your watchlist is empty");
      return;
    }
    const lines = watchlist.map(
      (t) => `• ${t.title} (${t.year || "—"}) ★${t.voteAverage.toFixed(1)}`
    );
    const text = `My Corsayer Watchlist:\n${lines.join("\n")}`;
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
      toast.success(
        `Copied ${watchlist.length} title${watchlist.length !== 1 ? "s" : ""} to clipboard`
      );
    } catch {
      toast.error("Couldn't copy to clipboard");
    }
  };

  // Click a filter pill — play a subtle click only on actual change.
  const handleFilter = React.useCallback((f: FilterId) => {
    setTagFilter((current) => {
      if (f !== current) playClick();
      return f;
    });
  }, []);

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

      {/* Tag filter bar */}
      {watchlist.length > 0 && (
        <div className="mb-5 flex flex-wrap items-center gap-2">
          {FILTERS.map((f) => {
            const active = tagFilter === f.id;
            const count = counts[f.id] ?? 0;
            const showIcon = f.id !== "all" && f.id !== "untagged";
            return (
              <button
                key={f.id}
                type="button"
                onClick={() => handleFilter(f.id)}
                aria-pressed={active}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition-all",
                  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/60",
                  active
                    ? "bg-primary text-primary-foreground shadow-lg shadow-primary/30"
                    : "border border-border/60 bg-card/40 text-muted-foreground hover:border-primary/40 hover:text-foreground"
                )}
              >
                {showIcon && <TagPillIcon tag={f.id} className="h-3 w-3" />}
                {f.label}
                <span
                  className={cn(
                    "ml-0.5 inline-flex min-w-[1.25rem] items-center justify-center rounded-full px-1.5 py-0.5 text-[10px] font-bold leading-none",
                    active
                      ? "bg-primary-foreground/20 text-primary-foreground"
                      : "bg-muted text-muted-foreground"
                  )}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>
      )}

      {watchlist.length === 0 ? (
        <EmptyWatchlist onBrowse={() => setView("browse")} />
      ) : sorted.length === 0 ? (
        <FilterEmptyState
          filterLabel={FILTERS.find((f) => f.id === tagFilter)?.label ?? ""}
          onClear={() => handleFilter("all")}
        />
      ) : (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
          {sorted.map((t, i) => (
            <WatchlistItem
              key={t.id}
              title={t}
              index={i}
              onRemove={() => removeWatchlist(t.id)}
            />
          ))}
        </div>
      )}

      {/* Continue watching */}
      {continueWatching.length > 0 && (
        <div className="mt-12">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-lg font-bold sm:text-xl">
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
                className="group flex h-full items-center gap-3 rounded-xl border border-border/60 bg-card/40 p-3 text-left transition-colors hover:border-primary/40 hover:bg-accent"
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

/**
 * One watchlist poster card with tag pill overlay, tag-management menu,
 * and the existing remove button. Tag management is triggered by hovering
 * (reveals a small tag-icon button) or by right-clicking the card.
 */
function WatchlistItem({
  title,
  index,
  onRemove,
}: {
  title: Title;
  index: number;
  onRemove: () => void;
}) {
  // Stable selector — returns either the stored array or EMPTY_TAGS.
  const tags = useApp((s) => s.watchlistTags[title.id] ?? EMPTY_TAGS);
  const toggleTitleTag = useApp((s) => s.toggleTitleTag);
  const clearTitleTags = useApp((s) => s.clearTitleTags);

  const [menuOpen, setMenuOpen] = React.useState(false);
  const triggerRef = React.useRef<HTMLButtonElement>(null);
  const menuRef = React.useRef<HTMLDivElement>(null);

  // Close on outside-click or Escape while the menu is open.
  React.useEffect(() => {
    if (!menuOpen) return;
    const handler = (e: MouseEvent) => {
      const t = e.target as Node;
      if (menuRef.current?.contains(t) || triggerRef.current?.contains(t)) return;
      setMenuOpen(false);
    };
    const escHandler = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMenuOpen(false);
    };
    document.addEventListener("mousedown", handler);
    document.addEventListener("keydown", escHandler);
    return () => {
      document.removeEventListener("mousedown", handler);
      document.removeEventListener("keydown", escHandler);
    };
  }, [menuOpen]);

  const primaryTag = tags[0];

  const handleContextMenu = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setMenuOpen(true);
  };

  return (
    <div className="group relative" onContextMenu={handleContextMenu}>
      <PosterCard title={title} index={index} className="w-full" />

      {/* Tag pill — top-left of poster, below the existing type/New badges */}
      {primaryTag && (
        <div className="pointer-events-none absolute left-1.5 top-8 z-10 inline-flex max-w-[80%] items-center gap-1 rounded-full bg-primary px-2 py-0.5 text-[10px] font-bold text-primary-foreground shadow-lg shadow-primary/30">
          <TagPillIcon tag={primaryTag} className="h-2.5 w-2.5 shrink-0" />
          <span className="truncate">{primaryTag}</span>
          {tags.length > 1 && (
            <span className="ml-0.5 inline-flex items-center justify-center rounded-full bg-primary-foreground/25 px-1 text-[9px] font-bold leading-none">
              +{tags.length - 1}
            </span>
          )}
        </div>
      )}

      {/* Remove button — top-right, hover only */}
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          onRemove();
          playToggle();
        }}
        className="absolute right-1 top-1 z-20 rounded-md bg-black/60 p-1 text-white/80 backdrop-blur opacity-0 transition-all hover:bg-destructive hover:text-white group-hover:opacity-100 focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-destructive/60"
        aria-label="Remove from watchlist"
      >
        <Trash2 className="h-3.5 w-3.5" />
      </button>

      {/* Tag-management trigger — left of remove, hover only */}
      <button
        ref={triggerRef}
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          setMenuOpen((o) => !o);
        }}
        className={cn(
          "absolute right-8 top-1 z-20 rounded-md bg-black/60 p-1 backdrop-blur transition-all hover:bg-primary/80 hover:text-primary-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/60 focus-visible:opacity-100",
          menuOpen
            ? "bg-primary/80 text-primary-foreground opacity-100"
            : "text-white/80 opacity-0 group-hover:opacity-100"
        )}
        aria-label="Manage tags"
        aria-haspopup="menu"
        aria-expanded={menuOpen}
      >
        <TagIcon className="h-3.5 w-3.5" />
      </button>

      {/* Tag dropdown menu */}
      {menuOpen && (
        <div
          ref={menuRef}
          role="menu"
          aria-label={`Tags for ${title.title}`}
          className="absolute right-0 top-9 z-30 w-44 overflow-hidden rounded-xl border border-border/70 bg-card/95 p-1.5 shadow-2xl backdrop-blur-md"
        >
          <div className="px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
            Tags
          </div>
          {TAG_PRESETS.map((p) => {
            const active = tags.includes(p.id);
            return (
              <button
                key={p.id}
                type="button"
                role="menuitemcheckbox"
                aria-checked={active}
                onClick={(e) => {
                  e.stopPropagation();
                  toggleTitleTag(title.id, p.id);
                  playToggle();
                }}
                className={cn(
                  "flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-xs font-medium transition-colors",
                  active
                    ? "bg-primary/15 text-primary"
                    : "text-foreground hover:bg-accent"
                )}
              >
                <TagPillIcon tag={p.id} className="h-3.5 w-3.5 shrink-0" />
                <span className="flex-1 text-left">{p.label}</span>
                {active && <Check className="h-3.5 w-3.5 shrink-0" />}
              </button>
            );
          })}
          {tags.length > 0 && (
            <>
              <div className="my-1 h-px bg-border/60" />
              <button
                type="button"
                role="menuitem"
                onClick={(e) => {
                  e.stopPropagation();
                  clearTitleTags(title.id);
                  setMenuOpen(false);
                  playToggle();
                }}
                className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-xs font-medium text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive"
              >
                <X className="h-3.5 w-3.5 shrink-0" />
                Clear all tags
              </button>
            </>
          )}
        </div>
      )}
    </div>
  );
}

/** Friendly empty-state shown when the active tag filter has no matches. */
function FilterEmptyState({
  filterLabel,
  onClear,
}: {
  filterLabel: string;
  onClear: () => void;
}) {
  return (
    <div className="flex flex-col items-center justify-center gap-4 rounded-2xl border border-dashed border-border/60 bg-card/30 px-6 py-16 text-center">
      <div className="flex h-16 w-16 items-center justify-center rounded-full bg-muted/40 ring-1 ring-border/60">
        <TagIcon className="h-7 w-7 text-muted-foreground" />
      </div>
      <div>
        <p className="text-lg font-bold text-foreground">
          No titles in &ldquo;{filterLabel}&rdquo;
        </p>
        <p className="mt-1 text-sm text-muted-foreground">
          Try a different tag filter or clear the current filter to see all your saved titles.
        </p>
      </div>
      <button
        type="button"
        onClick={onClear}
        className="inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2 text-sm font-bold text-primary-foreground shadow-lg shadow-primary/20 transition-all hover:scale-[1.03]"
      >
        <X className="h-4 w-4" /> Clear filter
      </button>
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
