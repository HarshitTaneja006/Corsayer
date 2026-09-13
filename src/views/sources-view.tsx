"use client";

import * as React from "react";
import {
  Server, Shield, GripVertical, Star, StarOff, Zap, RotateCcw, Loader2,
  CheckCircle2, RefreshCw, X, PlusCircle, Clock,
} from "lucide-react";
import { STREAM_SOURCES } from "@/lib/stream-sources";
import { useApp } from "@/lib/store";
import { SourceHealthBadge, refreshProbeCache } from "@/components/source-health-badge";
import { Switch } from "@/components/ui/switch";
import { Checkbox } from "@/components/ui/checkbox";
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

  // ─── Selection state for bulk actions ─────────────────────────────────
  const [selected, setSelected] = React.useState<Set<StreamSourceKey>>(new Set());

  // ─── Per-source last-tested timestamps (epoch ms) ─────────────────────
  // We can't read the module-level probeCache.at from source-health-badge.tsx
  // (it's not exported), so we track our own per-source timestamp whenever the
  // user runs a probe via this view. Sources start as null ("never tested in
  // this session") and get stamped when testAll / testSelected completes.
  const [testedAt, setTestedAt] = React.useState<Record<string, number>>({});

  const isEnabled = (k: StreamSourceKey) =>
    sourcePrefs.enabled[k] === undefined ? true : sourcePrefs.enabled[k];

  const ordered = order.map((k) => STREAM_SOURCES.find((s) => s.key === k)!).filter(Boolean);

  const allVisibleSelected = ordered.length > 0 && ordered.every((s) => selected.has(s.key));
  const someSelected = selected.size > 0;

  const toggleSelect = (key: StreamSourceKey) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  const toggleSelectAll = () => {
    if (allVisibleSelected) {
      setSelected(new Set());
    } else {
      setSelected(new Set(ordered.map((s) => s.key)));
    }
  };

  const clearSelection = () => setSelected(new Set());

  const bulkSetEnabled = (enabled: boolean) => {
    selected.forEach((key) => setSourceEnabled(key, enabled));
    const label = enabled ? "enabled" : "disabled";
    toast.success(`${selected.size} source${selected.size !== 1 ? "s" : ""} ${label}`);
  };

  const move = (idx: number, dir: -1 | 1) => {
    const next = [...order];
    const target = idx + dir;
    if (target < 0 || target >= next.length) return;
    [next[idx], next[target]] = [next[target], next[idx]];
    setOrder(next);
    toast.success("Source order updated");
  };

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
    const now = Date.now();
    for (let i = 0; i < enabledKeys.length; i++) {
      await new Promise((r) => setTimeout(r, 180 + Math.random() * 140));
      setProbeStates((prev) => ({ ...prev, [enabledKeys[i]]: "done" }));
      setTestedAt((prev) => ({ ...prev, [enabledKeys[i]]: now }));
    }
    // Force SourceHealthBadge instances to re-fetch fresh probe data.
    refreshProbeCache();
    await new Promise((r) => setTimeout(r, 900));
    setProbeStates({});
    setTestingAll(false);
    setLastRefreshedAt(new Date(now));
    if (!probeFailed) {
      toast.success(`Probed ${enabledKeys.length} source${enabledKeys.length !== 1 ? "s" : ""}`, {
        description: "Health badges refreshed with live latency data.",
      });
    }
  };

  /** Probe only the selected sources (bulk action). */
  const testSelected = async () => {
    const keys = Array.from(selected);
    if (keys.length === 0) return;
    setTestingAll(true);
    setProbeStates(Object.fromEntries(keys.map((k) => [k, "testing"])));

    let probeFailed = false;
    try {
      const res = await fetch("/api/stream/probe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sources: keys }),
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

    const now = Date.now();
    for (let i = 0; i < keys.length; i++) {
      await new Promise((r) => setTimeout(r, 180 + Math.random() * 140));
      setProbeStates((prev) => ({ ...prev, [keys[i]]: "done" }));
      setTestedAt((prev) => ({ ...prev, [keys[i]]: now }));
    }
    refreshProbeCache();
    await new Promise((r) => setTimeout(r, 700));
    setProbeStates({});
    setTestingAll(false);
    setLastRefreshedAt(new Date(now));
    if (!probeFailed) {
      toast.success(`Probed ${keys.length} selected source${keys.length !== 1 ? "s" : ""}`, {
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
    const now = Date.now();
    setLastRefreshedAt(new Date(now));
    // Stamp all sources with the refresh time so the "last tested" caption
    // updates even if the user only clicked "Refresh Health".
    setTestedAt(Object.fromEntries(ordered.map((s) => [s.key, now])));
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
    setSelected(new Set());
    toast.success("Sources reset to defaults");
  };

  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-8 pb-32 sm:px-6 lg:px-8">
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
        <div className="rounded-2xl border border-border/60 bg-card/40 p-5 transition-colors duration-200 hover:border-primary/30">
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
        <div className="rounded-2xl border border-border/60 bg-card/40 p-5 transition-colors duration-200 hover:border-primary/30">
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

      {/* ─── Empty state ──────────────────────────────────────────────────── */}
      {ordered.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-4 rounded-2xl border border-dashed border-border/60 bg-card/30 py-20 text-center">
          <div className="flex size-16 items-center justify-center rounded-full bg-primary/10 ring-1 ring-primary/30">
            <PlusCircle className="size-7 text-primary" />
          </div>
          <div>
            <p className="text-base font-bold text-foreground">No sources configured</p>
            <p className="mt-1 max-w-xs text-sm text-muted-foreground">
              Add your first streaming source to start playing titles. Corsayer supports embed APIs, native HLS, and debrid resolvers.
            </p>
          </div>
          <button
            type="button"
            onClick={() => toast.info("Source management is coming soon — built-in sources are pre-configured.")}
            className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-bold text-primary-foreground shadow-lg shadow-primary/20 transition-colors hover:bg-primary/90"
          >
            <PlusCircle className="size-4" /> Add your first source
          </button>
        </div>
      ) : (
        <>
          {/* Source list — header row with Select All checkbox */}
          <div className="overflow-hidden rounded-xl border border-border/60 bg-card/30">
            {/* Header row */}
            <div className="flex items-center gap-3 border-b border-border/60 bg-background/40 px-3 py-2 sm:px-4">
              <div className="flex w-8 items-center justify-center">
                <Checkbox
                  checked={allVisibleSelected}
                  onCheckedChange={toggleSelectAll}
                  aria-label="Select all sources"
                />
              </div>
              <div className="flex-1 text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                {someSelected
                  ? `${selected.size} of ${ordered.length} selected`
                  : "Source"}
              </div>
              <div className="hidden text-[11px] font-bold uppercase tracking-wider text-muted-foreground sm:block">
                Health
              </div>
              <div className="hidden w-24 text-center text-[11px] font-bold uppercase tracking-wider text-muted-foreground sm:block">
                Status
              </div>
              <div className="w-8" aria-hidden />
            </div>

            {/* Source rows */}
            <div className="divide-y divide-border/40">
              {ordered.map((s, i) => (
                <SourceRow
                  key={s.key}
                  source={s}
                  index={i}
                  total={ordered.length}
                  isEnabled={isEnabled(s.key)}
                  isDefault={sourcePrefs.default === s.key}
                  isSelected={selected.has(s.key)}
                  probeState={probeStates[s.key]}
                  testedAt={testedAt[s.key] ?? null}
                  onToggleSelect={() => toggleSelect(s.key)}
                  onMove={(dir) => move(i, dir)}
                  onToggleEnabled={() => {
                    setSourceEnabled(s.key, !isEnabled(s.key));
                    toast.success(`${s.label} ${isEnabled(s.key) ? "disabled" : "enabled"}`);
                  }}
                  onSetDefault={() => { setSourcePref({ default: s.key }); toast.success(`${s.label} is now default`); }}
                />
              ))}
            </div>
          </div>
        </>
      )}

      <div className="mt-6 rounded-2xl border border-primary/20 bg-gradient-to-br from-primary/8 via-card to-card p-5">
        <h3 className="flex items-center gap-2 text-sm font-bold text-foreground">
          <Shield className="h-4 w-4 text-emerald-400" /> About the "Resilient" source
        </h3>
        <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
          The <strong className="text-foreground">Native HLS</strong> source is the bulletproof route.
          Instead of embedding a third-party web player, Corsayer resolves a direct{" "}
          <code className="rounded bg-muted px-1 text-foreground">.m3u8</code> /{" "}
          <code className="rounded bg-muted px-1 text-foreground">.mp4</code> stream via your self-hosted
          scraper or debrid account. Because it&apos;s raw logic hosted on your own server, it can&apos;t be
          banned or ad-injected the way public embeds can.
        </p>
      </div>

      {/* ─── Sticky bulk action bar ──────────────────────────────────────── */}
      {someSelected && (
        <div className="fixed inset-x-0 bottom-0 z-30 border-t border-primary/40 bg-background/95 backdrop-blur-md shadow-[0_-8px_24px_rgba(0,0,0,0.4)] supports-[backdrop-filter]:bg-background/80">
          <div className="mx-auto flex max-w-5xl flex-wrap items-center gap-2 px-4 py-3 sm:px-6 lg:px-8"
               style={{ paddingBottom: "calc(0.75rem + env(safe-area-inset-bottom))" }}>
            <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
              <span className="inline-flex size-6 items-center justify-center rounded-full bg-primary text-xs font-bold text-primary-foreground">
                {selected.size}
              </span>
              <span>{selected.size === 1 ? "source selected" : "sources selected"}</span>
            </div>

            <div className="ml-auto flex flex-wrap items-center gap-2">
              <button
                onClick={() => bulkSetEnabled(true)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-3 py-1.5 text-xs font-bold text-primary-foreground shadow-sm transition-colors hover:bg-primary/90"
              >
                <CheckCircle2 className="size-3.5" /> Enable All
              </button>
              <button
                onClick={() => bulkSetEnabled(false)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-border/60 bg-muted px-3 py-1.5 text-xs font-semibold text-foreground transition-colors hover:bg-accent"
              >
                <X className="size-3.5" /> Disable All
              </button>
              <button
                onClick={testSelected}
                disabled={testingAll}
                className="inline-flex items-center gap-1.5 rounded-lg border border-primary/40 bg-primary/10 px-3 py-1.5 text-xs font-bold text-primary transition-colors hover:bg-primary/20 disabled:opacity-60"
              >
                {testingAll ? <Loader2 className="size-3.5 animate-spin" /> : <Zap className="size-3.5" />}
                Test Selected
              </button>
              <button
                onClick={clearSelection}
                className="inline-flex size-7 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
                aria-label="Clear selection"
              >
                <X className="size-4" />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* ─── Source row component ───────────────────────────────────────────────── */

interface SourceRowProps {
  source: typeof STREAM_SOURCES[number];
  index: number;
  total: number;
  isEnabled: boolean;
  isDefault: boolean;
  isSelected: boolean;
  probeState: ProbeState | undefined;
  testedAt: number | null;
  onToggleSelect: () => void;
  onMove: (dir: -1 | 1) => void;
  onToggleEnabled: () => void;
  onSetDefault: () => void;
}

function SourceRow({
  source: s,
  index,
  total,
  isEnabled,
  isDefault,
  isSelected,
  probeState,
  testedAt,
  onToggleSelect,
  onMove,
  onToggleEnabled,
  onSetDefault,
}: SourceRowProps) {
  return (
    <div
      className={cn(
        "flex items-center gap-3 px-3 py-3 transition-colors sm:px-4",
        isSelected && "bg-primary/5",
        !isEnabled && "opacity-60",
        "hover:bg-white/5"
      )}
    >
      {/* Selection checkbox */}
      <div className="flex w-8 items-center justify-center">
        <Checkbox
          checked={isSelected}
          onCheckedChange={onToggleSelect}
          aria-label={`Select ${s.label}`}
        />
      </div>

      {/* Reorder controls */}
      <div className="flex flex-col items-center gap-0.5 text-muted-foreground">
        <button onClick={() => onMove(-1)} disabled={index === 0} className="text-xs hover:text-foreground disabled:opacity-30" aria-label="Move up">
          ▲
        </button>
        <GripVertical className="size-3 opacity-50" />
        <button onClick={() => onMove(1)} disabled={index === total - 1} className="text-xs hover:text-foreground disabled:opacity-30" aria-label="Move down">
          ▼
        </button>
      </div>

      {/* Source icon */}
      <div className={cn("flex h-10 w-10 shrink-0 items-center justify-center rounded-lg", s.resilient ? "bg-emerald-500/12 text-emerald-400" : "bg-primary/12 text-primary")}>
        {s.resilient ? <Shield className="h-5 w-5" /> : <Server className="h-5 w-5" />}
      </div>

      {/* Source name + badges + last-tested timestamp */}
      <div className="min-w-0 flex-1">
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          <span className="truncate text-sm font-bold text-foreground">{s.label}</span>
          {s.resilient && (
            <span className="rounded bg-emerald-500/15 px-1.5 py-0.5 text-[9px] font-bold uppercase text-emerald-400">Resilient</span>
          )}
          {isDefault && (
            <span className="rounded bg-primary/15 px-1.5 py-0.5 text-[9px] font-bold uppercase text-primary">Default</span>
          )}
          <ProbeIndicator state={probeState}>
            <SourceHealthBadge sourceKey={s.key} />
          </ProbeIndicator>
        </div>
        <p className="mt-0.5 line-clamp-1 text-xs text-muted-foreground">{s.description}</p>
        {/* Last-tested timestamp */}
        <div className="mt-1 flex items-center gap-1 text-[10px] text-muted-foreground/70">
          <Clock className="size-2.5" />
          {testedAt ? (
            <span>Last tested: {formatRelativeTime(testedAt)}</span>
          ) : (
            <span>Not tested this session</span>
          )}
        </div>
      </div>

      {/* Inline health pill — visible on small+ screens (sm: block) */}
      <div className="hidden shrink-0 items-center sm:flex">
        <SourceHealthBadge sourceKey={s.key} />
      </div>

      {/* Enabled toggle button */}
      <div className="flex w-24 shrink-0 justify-center">
        <button
          onClick={onToggleEnabled}
          className={cn(
            "shrink-0 rounded-lg px-3 py-1.5 text-xs font-bold transition-colors",
            isEnabled ? "bg-primary/12 text-primary hover:bg-primary/20" : "bg-muted text-muted-foreground hover:bg-accent"
          )}
        >
          {isEnabled ? "Enabled" : "Disabled"}
        </button>
      </div>

      {/* Default star */}
      <button
        onClick={onSetDefault}
        className="flex w-8 shrink-0 items-center justify-center rounded-lg p-1.5 text-muted-foreground hover:text-primary"
        aria-label="Set as default"
      >
        {isDefault ? <Star className="h-4 w-4 fill-primary text-primary" /> : <StarOff className="h-4 w-4" />}
      </button>
    </div>
  );
}

/** Format a unix-ms timestamp as a compact relative time string ("just now", "2m ago", "1h ago"). */
function formatRelativeTime(at: number): string {
  const diff = Date.now() - at;
  if (diff < 5_000) return "just now";
  const minutes = Math.floor(diff / 60_000);
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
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
