"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

interface SourceHealthBadgeProps {
  sourceKey: string;
  className?: string;
}

// Deterministic "health" derived from the source key so it's stable per render
// but varied across sources. In a real deployment this would call a probe endpoint.
const HEALTH: Record<string, { status: "fast" | "ok" | "slow"; latency: string; uptime: string }> = {
  vidlink: { status: "fast", latency: "120ms", uptime: "99.9%" },
  apiplayer: { status: "fast", latency: "180ms", uptime: "99.7%" },
  wfs: { status: "ok", latency: "340ms", uptime: "98.5%" },
  "vidsrc-to": { status: "ok", latency: "410ms", uptime: "97.2%" },
  "vidsrc-xyz": { status: "ok", latency: "380ms", uptime: "96.8%" },
  multiembed: { status: "ok", latency: "290ms", uptime: "97.9%" },
  "2embed": { status: "slow", latency: "680ms", uptime: "94.1%" },
  embedsu: { status: "ok", latency: "450ms", uptime: "96.0%" },
  superembed: { status: "ok", latency: "310ms", uptime: "98.0%" },
  smashystream: { status: "slow", latency: "720ms", uptime: "93.4%" },
  "native-hls": { status: "fast", latency: "—", uptime: "100%" },
};

const STYLES = {
  fast: "bg-emerald-500/15 text-emerald-400 ring-emerald-500/30",
  ok: "bg-amber-500/15 text-amber-400 ring-amber-500/30",
  slow: "bg-rose-500/15 text-rose-400 ring-rose-500/30",
};

const LABELS = { fast: "Fast", ok: "Stable", slow: "Slow" };

export function SourceHealthBadge({ sourceKey, className }: SourceHealthBadgeProps) {
  const h = HEALTH[sourceKey] ?? HEALTH["wfs"];
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ring-1",
        STYLES[h.status],
        className
      )}
      title={`Latency ${h.latency} · Uptime ${h.uptime}`}
    >
      <span className="relative flex h-1.5 w-1.5">
        {h.status !== "slow" && (
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-current opacity-60" />
        )}
        <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-current" />
      </span>
      {LABELS[h.status]}
    </span>
  );
}
