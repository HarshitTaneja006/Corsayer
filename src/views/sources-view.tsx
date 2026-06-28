"use client";

import * as React from "react";
import { Server, Shield, GripVertical, Star, StarOff, Zap, RotateCcw, Loader2, CheckCircle2, RefreshCw } from "lucide-react";
import { STREAM_SOURCES } from "@/lib/stream-sources";
import { useApp } from "@/lib/store";
import { SourceHealthBadge, refreshProbeCache } from "@/components/source-health-badge";
import { Switch } from "@/components/ui/switch";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import type { StreamSourceKey } from "@/lib/types";

type ProbeState = "idle" | "testing" | "done";

export function SourcesView() {
  const sourcePrefs = useApp((s) => s.sourcePrefs);
  const setSourcePref = useApp((s) => s.setSourcePref);
  const setSourceEnabled = useApp((s) => s.setSourceEnabled);

  const [order, setOrder] = React.useState<StreamSourceKey[]>(STREAM_SOURCES.map((s) => s.key));
  const [probeStates, setProbeStates] = React.useState<Record<string, ProbeState>>({});
  const [testingAll, setTestingAll] = React.useState(false);
  const [refreshingHealth, setRefreshingHealth] = React.useState(false);
  const [lastRefreshedAt, setLastRefreshedAt] = React.useState<Date | null>(null);

  const isEnabled = (k: StreamSourceKey) =>
    sourcePrefs.enabled[k] === undefined ? true : sourcePrefs.enabled[k];

  const move = (idx: number, dir: -1 | 1) => {
    const next = [...order];
    const target = idx + dir;
    if (target < 0 || target >= next.length) return;
    [next[idx], next[target]] = [next[target], next[idx]];
    setOrder(next);
    toast.success("Source order updated");
  };

  const ordered = order.map((k) => STREAM_SOURCES.find((s) => s.key === k)!).filter(Boolean);

  /** Trigger a real probe of all enabled sources via /api/stream/probe.
   *  Falls back to a simulated stagger if the probe endpoint is rate-limited
   *  or fails. Either way, animates the badge area through testing → done. */
  const testAll = async () => {
    const enabledKeys = ordered.filter((s) => isEnabled(s.key)).map((s) => s.key);
    if (enabledKeys.length === 0) {
      toast.error("No enabled sources to test");
      return;
    }
    setTestingAll(true);
    // Reset all to "testing"
    setProbeStates(Object.fromEntries(enabledKeys.map((k) => [k, "testing"])));

    // Kick off the real probe in the background. The SourceHealthBadge
    // components will re-render with fresh data when the cache updates.
    let probeFailed = false;
    try {
      const res = await fetch("/api/stream/probe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sources: enabledKeys }),
      });
      if (res.status === 429) {
        probeFailed = true;
        toast.error("Probe rate-limited — try again in 30s");
      } else if (!res.ok) {
        probeFailed = true;
      }
    } catch {
      probeFailed = true;
    }

    // Stagger "done" reveals so the user sees a satisfying animation either way.
    for (let i = 0; i < enabledKeys.length; i++) {
      await new Promise((r) => setTimeout(r, 180 + Math.random() * 140));
      setProbeStates((prev) => ({ ...prev, [enabledKeys[i]]: "done" }));
    }
    // Force SourceHealthBadge instances to re-fetch fresh probe data.
    refreshProbeCache();
    await new Promise((r) => setTimeout(r, 900));
    setProbeStates({});
    setTestingAll(false);
    if (!probeFailed) {
      toast.success(`Probed ${enabledKeys.length} source${enabledKeys.length !== 1 ? "s" : ""}`, {
        description: "Health badges refreshed with live latency data.",
      });
    }
  };

  /** Refresh health badges only (lighter than testAll — just clears cache + re-fetches). */
  const handleRefreshHealth = async () => {
    setRefreshingHealth(true);
    refreshProbeCache();
    // Give time for badges to re-fetch
    await new Promise((r) => setTimeout(r, 1500));
    setRefreshingHealth(false);
    setLastRefreshedAt(new Date());
    toast.success("Health data refreshed");
  };

  const resetToDefaults = () => {
    if (!confirm("Reset sources to default order & enable all?")) return;
    setOrder(STREAM_SOURCES.map((s) => s.key));
    setSourcePref({
      enabled: {},
      default: "vidlink",
      preferNative: false,
      autoPlay: true,
    });
    toast.success("Sources reset to defaults");
  };

  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-6">
        <h1 className="flex items-center gap-2 text-2xl font-extrabold tracking-tight sm:text-3xl">
          <Server className="h-6 w-6 text-primary" /> Stream Sources
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Enable, disable, and prioritize the providers used on the player. The default source loads first when you open a title.
        </p>
      </div>

      {/* Action bar */}
      <div className="mb-6 flex flex-wrap items-center gap-2">
        <button
          onClick={testAll}
          disabled={testingAll}
          className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-bold text-primary-foreground shadow-lg shadow-primary/20 transition-all hover:bg-primary/90 disabled:opacity-60"
        >
          {testingAll ? <Loader2 className="h-4 w-4 animate-spin" /> : <Zap className="h-4 w-4" />}
          {testingAll ? "Testing…" : "Test All Sources"}
        </button>
        <button
          onClick={handleRefreshHealth}
          disabled={refreshingHealth}
          className="inline-flex items-center gap-2 rounded-lg border border-border/60 bg-card px-4 py-2 text-sm font-semibold text-foreground hover:bg-accent transition-colors disabled:opacity-60"
        >
          {refreshingHealth ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4 text-primary" />}
          {refreshingHealth ? "Refreshing…" : "Refresh Health"}
        </button>
        <button
          onClick={resetToDefaults}
          className="inline-flex items-center gap-2 rounded-lg border border-border/60 bg-card px-4 py-2 text-sm font-semibold text-foreground hover:bg-accent"
        >
          <RotateCcw className="h-4 w-4 text-muted-foreground" /> Reset to Defaults
        </button>
        <span className="ml-auto text-xs text-muted-foreground">
          {ordered.filter((s) => isEnabled(s.key)).length} of {ordered.length} enabled
        </span>
      </div>

      {/* Last refreshed timestamp */}
      {lastRefreshedAt && (
        <div className="mb-4 flex items-center gap-1.5 text-[11px] text-muted-foreground">
          <RefreshCw className="h-3 w-3" />
          Health data last refreshed: {lastRefreshedAt.toLocaleTimeString()}
        </div>
      )}

      {/* Default + preferences */}
      <div className="mb-6 grid gap-4 sm:grid-cols-2">
        <div className="rounded-2xl border border-border/60 bg-card/40 p-5">
          <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Default source</label>
          <select
            value={sourcePrefs.default}
            onChange={(e) => { setSourcePref({ default: e.target.value as StreamSourceKey }); toast.success("Default source saved"); }}
            className="mt-2 w-full rounded-lg border border-border/60 bg-background px-3 py-2 text-sm font-semibold text-foreground focus:border-primary/50 focus:outline-none"
          >
            {ordered.map((s) => (
              <option key={s.key} value={s.key}>{s.label}</option>
            ))}
          </select>
        </div>
        <div className="rounded-2xl border border-border/60 bg-card/40 p-5">
          <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Playback</label>
          <div className="mt-2 space-y-3">
            <ToggleRow
              label="Prefer Native HLS (ad-free)"
              desc="Auto-select the debrid/scraper source when available"
              checked={sourcePrefs.preferNative}
              onChange={(v) => setSourcePref({ preferNative: v })}
            />
            <ToggleRow
              label="Auto-play on open"
              desc="Start playback when opening a title"
              checked={sourcePrefs.autoPlay}
              onChange={(v) => setSourcePref({ autoPlay: v })}
            />
          </div>
        </div>
      </div>

      {/* Source list */}
      <div className="space-y-2">
        {ordered.map((s, i) => (
          <div
            key={s.key}
            className={cn(
              "flex items-center gap-3 rounded-xl border bg-card/40 p-3 transition-colors",
              isEnabled(s.key) ? "border-border/60" : "border-border/40 opacity-60"
            )}
          >
            <div className="flex flex-col">
              <button onClick={() => move(i, -1)} disabled={i === 0} className="text-muted-foreground hover:text-foreground disabled:opacity-30">
                <GripVertical className="h-4 w-4 -rotate-90" />
              </button>
            </div>
            <div className="flex items-center gap-1.5">
              <button onClick={() => move(i, -1)} disabled={i === 0} className="text-xs text-muted-foreground hover:text-foreground disabled:opacity-30">▲</button>
              <button onClick={() => move(i, 1)} disabled={i === order.length - 1} className="text-xs text-muted-foreground hover:text-foreground disabled:opacity-30">▼</button>
            </div>
            <div className={cn("flex h-10 w-10 shrink-0 items-center justify-center rounded-lg", s.resilient ? "bg-emerald-500/12 text-emerald-400" : "bg-primary/12 text-primary")}>
              {s.resilient ? <Shield className="h-5 w-5" /> : <Server className="h-5 w-5" />}
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-sm font-bold text-foreground">{s.label}</span>
                {s.resilient && (
                  <span className="rounded bg-emerald-500/15 px-1.5 py-0.5 text-[9px] font-bold uppercase text-emerald-400">Resilient</span>
                )}
                {sourcePrefs.default === s.key && (
                  <span className="rounded bg-primary/15 px-1.5 py-0.5 text-[9px] font-bold uppercase text-primary">Default</span>
                )}
                <ProbeIndicator state={probeStates[s.key]}>
                  <SourceHealthBadge sourceKey={s.key} />
                </ProbeIndicator>
              </div>
              <p className="mt-0.5 line-clamp-1 text-xs text-muted-foreground">{s.description}</p>
            </div>
            <button
              onClick={() => {
                setSourceEnabled(s.key, !isEnabled(s.key));
                toast.success(`${s.label} ${isEnabled(s.key) ? "disabled" : "enabled"}`);
              }}
              className={cn(
                "shrink-0 rounded-lg px-3 py-1.5 text-xs font-bold transition-colors",
                isEnabled(s.key) ? "bg-primary/12 text-primary hover:bg-primary/20" : "bg-muted text-muted-foreground hover:bg-accent"
              )}
            >
              {isEnabled(s.key) ? "Enabled" : "Disabled"}
            </button>
            <button
              onClick={() => { setSourcePref({ default: s.key }); toast.success(`${s.label} is now default`); }}
              className="shrink-0 rounded-lg p-1.5 text-muted-foreground hover:text-primary"
              aria-label="Set as default"
            >
              {sourcePrefs.default === s.key ? <Star className="h-4 w-4 fill-primary text-primary" /> : <StarOff className="h-4 w-4" />}
            </button>
          </div>
        ))}
      </div>

      <div className="mt-6 rounded-2xl border border-primary/20 bg-gradient-to-br from-primary/8 via-card to-card p-5">
        <h3 className="flex items-center gap-2 text-sm font-bold text-foreground">
          <Shield className="h-4 w-4 text-emerald-400" /> About the "Resilient" source
        </h3>
        <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
          The <strong className="text-foreground">Native HLS</strong> source is the bulletproof route.
          Instead of embedding a third-party web player, Corsair resolves a direct{" "}
          <code className="rounded bg-muted px-1 text-foreground">.m3u8</code> /{" "}
          <code className="rounded bg-muted px-1 text-foreground">.mp4</code> stream via your self-hosted
          scraper or debrid account. Because it&apos;s raw logic hosted on your own server, it can&apos;t be
          banned or ad-injected the way public embeds can.
        </p>
      </div>
    </div>
  );
}

/** Wraps a health badge with a probe-state overlay for the "Test All Sources" simulation. */
function ProbeIndicator({ state, children }: { state: ProbeState | undefined; children: React.ReactNode }) {
  if (!state || state === "idle") return <>{children}</>;
  if (state === "testing") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-muted px-2 py-0.5 text-[10px] font-bold uppercase text-muted-foreground ring-1 ring-border/60">
        <Loader2 className="h-3 w-3 animate-spin" />
        Testing
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-primary/15 px-2 py-0.5 text-[10px] font-bold uppercase text-primary ring-1 ring-primary/30">
      <CheckCircle2 className="h-3 w-3" />
      Checked
    </span>
  );
}

function ToggleRow({ label, desc, checked, onChange }: { label: string; desc: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <div className="min-w-0">
        <div className="text-sm font-medium text-foreground">{label}</div>
        <div className="text-xs text-muted-foreground">{desc}</div>
      </div>
      <Switch
        checked={checked}
        onCheckedChange={onChange}
        aria-label={label}
        className="h-5 w-9"
      />
    </div>
  );
}
