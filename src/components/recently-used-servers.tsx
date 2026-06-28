"use client";

import * as React from "react";
import { History } from "lucide-react";
import { useApp } from "@/lib/store";
import { getSource } from "@/lib/stream-sources";
import type { StreamSourceKey } from "@/lib/types";
import { cn } from "@/lib/utils";

/**
 * Stable empty-array reference so the Zustand selector returns the SAME
 * reference for missing keys — avoiding spurious re-renders when other
 * store slices change.
 */
const EMPTY: string[] = [];

interface RecentlyUsedServersProps {
  /** The title id (e.g. "tv-1399") whose recently-used servers to show. */
  titleId: string;
  /** Called when the user clicks a server pill. */
  onSelect: (serverKey: string) => void;
  /** The currently-active server key, highlighted in the row (optional). */
  currentServerKey?: string;
}

/**
 * Horizontal row of "Recently Used" server badges for a single title.
 *
 * Reads `recentlyUsedServers[titleId]` from the global store (max 3 entries,
 * most-recent-first). Renders nothing when the list is empty — safe to drop
 * into any detail/source-selector layout.
 *
 * Designed for the detail view: the parent owns the source-selector state and
 * calls `onSelect` when a recent pill is clicked; the parent is also expected
 * to call `recordServerUsage(titleId, serverKey)` whenever the user actually
 * starts playback on a server so the list stays up to date.
 */
export function RecentlyUsedServers({
  titleId,
  onSelect,
  currentServerKey,
}: RecentlyUsedServersProps) {
  // Stable selector — returns either the stored array (stable per state
  // change) or the shared EMPTY constant (stable across all renders).
  const recent = useApp((s) => s.recentlyUsedServers[titleId] ?? EMPTY);

  if (recent.length === 0) return null;

  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
        <History className="h-3 w-3 text-primary/70" />
        Recently Used:
      </span>
      <div className="flex flex-wrap gap-2">
        {recent.map((key) => {
          const src = getSource(key as StreamSourceKey);
          const label = src?.label ?? key;
          const active = key === currentServerKey;
          return (
            <button
              key={key}
              type="button"
              onClick={() => onSelect(key)}
              aria-pressed={active}
              title={
                active
                  ? `${label} — currently active`
                  : `Switch to ${label}`
              }
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold transition-all",
                "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/60",
                active
                  ? "border-primary bg-primary/15 text-primary shadow-sm shadow-primary/20"
                  : "border-primary/40 bg-card/40 text-foreground hover:border-primary hover:bg-primary/10 hover:text-primary"
              )}
            >
              {active && (
                <span
                  aria-hidden
                  className="h-1.5 w-1.5 rounded-full bg-primary"
                />
              )}
              {label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
