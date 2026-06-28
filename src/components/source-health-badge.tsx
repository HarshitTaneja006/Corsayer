"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

interface SourceHealthBadgeProps {
  sourceKey: string;
  className?: string;
  /** When true, fetch real probe data from /api/stream/probe. Default true. */
  live?: boolean;
}

type Status = "fast" | "ok" | "slow" | "down";

interface HealthData {
  status: Status;
  latencyMs: number | null;
  reachable: boolean;
  uptime: string;
}

// Fallback synthetic baseline used until the probe API responds (or in
// network-restricted environments where the probe itself returns synthetic data).
const FALLBACK: Record<string, HealthData> = {
  vidlink: { status: "fast", latencyMs: 120, reachable: true, uptime: "99.9%" },
  apiplayer: { status: "fast", latencyMs: 180, reachable: true, uptime: "99.7%" },
  wfs: { status: "ok", latencyMs: 340, reachable: true, uptime: "98.5%" },
  "vidsrc-to": { status: "ok", latencyMs: 410, reachable: true, uptime: "97.2%" },
  "vidsrc-xyz": { status: "ok", latencyMs: 380, reachable: true, uptime: "96.8%" },
  multiembed: { status: "ok", latencyMs: 290, reachable: true, uptime: "97.9%" },
  "2embed": { status: "slow", latencyMs: 680, reachable: true, uptime: "94.1%" },
  embedsu: { status: "ok", latencyMs: 450, reachable: true, uptime: "96.0%" },
  superembed: { status: "ok", latencyMs: 310, reachable: true, uptime: "98.0%" },
  smashystream: { status: "slow", latencyMs: 720, reachable: true, uptime: "93.4%" },
  "native-hls": { status: "fast", latencyMs: null, reachable: true, uptime: "100%" },
};

const STYLES: Record<Status, string> = {
  fast: "bg-emerald-500/15 text-emerald-400 ring-emerald-500/30",
  ok: "bg-amber-500/15 text-amber-400 ring-amber-500/30",
  slow: "bg-rose-500/15 text-rose-400 ring-rose-500/30",
  down: "bg-zinc-500/15 text-zinc-400 ring-zinc-500/30",
};

const LABELS: Record<Status, string> = {
  fast: "Fast",
  ok: "Stable",
  slow: "Slow",
  down: "Down",
};

function formatLatency(ms: number | null): string {
  if (ms === null || ms === 0) return "—";
  return ms < 1000 ? `${ms}ms` : `${(ms / 1000).toFixed(1)}s`;
}

// Module-level cache so all badge instances share one fetch + result.
let probeCache: { data: Record<string, HealthData>; at: number } | null = null;
let inFlight: Promise<Record<string, HealthData>> | null = null;
const PROBE_TTL_MS = 60_000;

/** Force the next fetchProbes() call to re-fetch from the server (bypass cache)
 *  and notify all mounted SourceHealthBadge instances to re-render + re-fetch. */
export function refreshProbeCache() {
  probeCache = null;
  bumpRefreshToken();
}

async function fetchProbes(): Promise<Record<string, HealthData>> {
  if (probeCache && Date.now() - probeCache.at < PROBE_TTL_MS) {
    return probeCache.data;
  }
  if (inFlight) return inFlight;
  inFlight = (async () => {
    try {
      const res = await fetch("/api/stream/probe", { method: "GET" });
      if (!res.ok) throw new Error(`probe ${res.status}`);
      const json = await res.json();
      const map: Record<string, HealthData> = {};
      for (const r of json.results ?? []) {
        map[r.source] = {
          status: r.status,
          latencyMs: r.latencyMs,
          reachable: r.reachable,
          uptime: r.uptime,
        };
      }
      probeCache = { data: map, at: Date.now() };
      return map;
    } catch {
      // Network/probe error — return empty so caller falls back to FALLBACK.
      return {};
    } finally {
      inFlight = null;
    }
  })();
  return inFlight;
}

/** Subscribe to probe data for a specific source. Re-fetches when `refreshToken` changes. */
function useProbeData(sourceKey: string, live: boolean, refreshToken: number): HealthData | null {
  const [data, setData] = React.useState<HealthData | null>(null);
  React.useEffect(() => {
    if (!live) return;
    let cancelled = false;
    fetchProbes().then((map) => {
      if (cancelled) return;
      setData(map[sourceKey] ?? null);
    });
    return () => { cancelled = true; };
  }, [sourceKey, live, refreshToken]);
  return data;
}

// Global refresh token — incremented by refreshProbeCache() so all subscribed
// badges re-fetch in their effect. (bumpRefreshToken is function-hoisted, so
// it's safe to call from refreshProbeCache above.)
let globalRefreshToken = 0;
const refreshSubscribers = new Set<() => void>();
function bumpRefreshToken() {
  globalRefreshToken++;
  refreshSubscribers.forEach((fn) => fn());
}

export function SourceHealthBadge({ sourceKey, className, live = true }: SourceHealthBadgeProps) {
  // Re-render when the global refresh token changes (i.e. someone called refreshProbeCache()).
  const [myRefreshToken, setMyRefreshToken] = React.useState(globalRefreshToken);
  React.useEffect(() => {
    const fn = () => setMyRefreshToken(globalRefreshToken);
    refreshSubscribers.add(fn);
    return () => { refreshSubscribers.delete(fn); };
  }, []);
  // Trigger a re-fetch on token change by passing it to useProbeData.
  void myRefreshToken; // silence unused-var lint; it's the dep that matters below
  const data = useProbeData(sourceKey, live, myRefreshToken);

  // Until live data arrives, show the fallback so the UI isn't empty.
  const h = data ?? FALLBACK[sourceKey] ?? FALLBACK["wfs"];

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ring-1",
        STYLES[h.status],
        className
      )}
      title={
        h.reachable
          ? `Latency ${formatLatency(h.latencyMs)} · Uptime ${h.uptime}`
          : "Host unreachable — using cached status"
      }
    >
      <span className="relative flex h-1.5 w-1.5">
        {h.status !== "slow" && h.status !== "down" && (
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-current opacity-60" />
        )}
        <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-current" />
      </span>
      {LABELS[h.status]}
    </span>
  );
}
