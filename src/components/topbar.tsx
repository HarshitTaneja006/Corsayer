"use client";

import * as React from "react";
import { Menu, Search, Anchor, X, Keyboard } from "lucide-react";
import { useNav, useApp } from "@/lib/store";
import { searchTitles } from "@/lib/catalog";
import { PosterCard } from "./poster-card";
import { cn } from "@/lib/utils";

export function Topbar({ onMenu, onShortcuts }: { onMenu: () => void; onShortcuts: () => void }) {
  const setView = useNav((s) => s.setView);
  const setSearchQuery = useNav((s) => s.setSearchQuery);
  const openDetail = useNav((s) => s.openDetail);
  const watchlistCount = useApp((s) => s.watchlist.length);

  const [q, setQ] = React.useState("");
  const [focused, setFocused] = React.useState(false);
  const inputRef = React.useRef<HTMLInputElement>(null);
  const results = React.useMemo(() => (q ? searchTitles(q).slice(0, 6) : []), [q]);

  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault();
        inputRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (q.trim()) {
      setSearchQuery(q.trim());
      setView("search");
      setFocused(false);
      inputRef.current?.blur();
    }
  };

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-white/5 bg-background/70 px-4 shadow-lg shadow-black/20 backdrop-blur-2xl sm:px-6 lg:px-8">
      {/* Decorative olive-gold scan line at the very top (2px) */}
      <div
        aria-hidden="true"
        className="topbar-scan-line pointer-events-none absolute inset-x-0 top-0 h-0.5"
      />
      {/* Subtle gradient line at the bottom for depth */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-transparent via-primary/20 to-transparent" />
      <button
        onClick={onMenu}
        className="rounded-lg p-2 text-muted-foreground hover:bg-accent hover:text-foreground lg:hidden"
        aria-label="Open menu"
      >
        <Menu className="h-5 w-5" />
      </button>

      <button
        onClick={() => setView("home")}
        className="flex items-center gap-2 lg:hidden"
      >
        <div className="flex h-8 w-8 items-center justify-center rounded-md bg-primary text-primary-foreground">
          <Anchor className="h-4 w-4" />
        </div>
      </button>

      {/* Search */}
      <div className="relative mx-auto w-full max-w-xl">
        <form onSubmit={submit} className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <input
            ref={inputRef}
            value={q}
            onChange={(e) => setQ(e.target.value)}
            onFocus={() => setFocused(true)}
            onBlur={() => setTimeout(() => setFocused(false), 150)}
            placeholder="Search movies, series, genres…"
            className={cn(
              "h-10 w-full rounded-xl border border-border/60 bg-card/60 pl-10 pr-16 text-sm text-foreground placeholder:text-muted-foreground transition-all",
              "focus:border-primary/50 focus:bg-card focus:outline-none focus:ring-2 focus:ring-primary/20 focus:shadow-[0_0_20px_oklch(0.83_0.14_95/22%)]"
            )}
          />
          <kbd className="absolute right-3 top-1/2 hidden -translate-y-1/2 rounded border border-border/60 bg-muted px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground sm:block">
            ⌘K
          </kbd>
          {q && (
            <button
              type="button"
              onClick={() => setQ("")}
              className="absolute right-9 top-1/2 -translate-y-1/2 rounded p-0.5 text-muted-foreground hover:text-foreground sm:right-12"
              aria-label="Clear"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </form>

        {/* Results dropdown */}
        {focused && q && (
          <div className="absolute left-0 right-0 top-12 z-50 overflow-hidden rounded-xl border border-border/60 bg-popover shadow-2xl shadow-black/40">
            {results.length === 0 ? (
              <div className="p-6 text-center text-sm text-muted-foreground">
                No results for &ldquo;{q}&rdquo;
              </div>
            ) : (
              <div className="max-h-[60vh] overflow-y-auto p-2">
                {results.map((t) => (
                  <button
                    key={t.id}
                    onClick={() => {
                      openDetail(t.id);
                      setQ("");
                      setFocused(false);
                    }}
                    className="flex w-full items-center gap-3 rounded-lg p-2 text-left transition-colors hover:bg-accent"
                  >
                    <PosterCard title={t} size="sm" className="w-16" />
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-sm font-semibold text-foreground">
                        {t.title}
                      </div>
                      <div className="truncate text-xs text-muted-foreground">
                        {t.year} · {t.genres.slice(0, 2).join(", ")}
                      </div>
                      <div className="mt-0.5 text-[11px] text-primary">
                        ★ {t.voteAverage.toFixed(1)}
                      </div>
                    </div>
                  </button>
                ))}
                <button
                  onClick={submit}
                  className="mt-1 w-full rounded-lg bg-accent/50 px-3 py-2 text-center text-xs font-semibold text-foreground transition-colors hover:bg-accent"
                >
                  See all results for &ldquo;{q}&rdquo; →
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Right actions */}
      <div className="flex items-center gap-2">
        <button
          onClick={onShortcuts}
          className="hidden rounded-lg p-2 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground md:inline-flex"
          aria-label="Keyboard shortcuts"
          title="Keyboard shortcuts (?)"
        >
          <Keyboard className="h-5 w-5" />
        </button>
        <button
          onClick={() => setView("watchlist")}
          className="relative rounded-lg p-2 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
          aria-label="Watchlist"
        >
          <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z" />
          </svg>
          {watchlistCount > 0 && (
            <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[10px] font-bold text-primary-foreground">
              {watchlistCount}
            </span>
          )}
        </button>
        <button
          onClick={() => setView("debrid")}
          className="hidden items-center gap-2 rounded-lg border border-border/60 bg-card/60 px-3 py-1.5 text-xs font-semibold text-foreground transition-colors hover:bg-accent sm:flex"
        >
          <span className="relative flex h-2 w-2">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-primary/60" />
            <span className="relative inline-flex h-2 w-2 rounded-full bg-primary" />
          </span>
          Debrid
        </button>
      </div>
    </header>
  );
}
