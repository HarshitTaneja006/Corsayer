"use client";

import * as React from "react";
import { Server, Shield, GripVertical, Star, StarOff } from "lucide-react";
import { STREAM_SOURCES } from "@/lib/stream-sources";
import { useApp } from "@/lib/store";
import { SourceHealthBadge } from "@/components/source-health-badge";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import type { StreamSourceKey } from "@/lib/types";

export function SourcesView() {
  const sourcePrefs = useApp((s) => s.sourcePrefs);
  const setSourcePref = useApp((s) => s.setSourcePref);
  const setSourceEnabled = useApp((s) => s.setSourceEnabled);

  const [order, setOrder] = React.useState<StreamSourceKey[]>(STREAM_SOURCES.map((s) => s.key));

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
                <SourceHealthBadge sourceKey={s.key} />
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

function ToggleRow({ label, desc, checked, onChange }: { label: string; desc: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="flex cursor-pointer items-center justify-between gap-3">
      <div>
        <div className="text-sm font-semibold text-foreground">{label}</div>
        <div className="text-xs text-muted-foreground">{desc}</div>
      </div>
      <button
        onClick={() => onChange(!checked)}
        className={cn("relative h-6 w-11 shrink-0 rounded-full transition-colors", checked ? "bg-primary" : "bg-muted")}
        role="switch"
        aria-checked={checked}
      >
        <span className={cn("absolute top-0.5 h-5 w-5 rounded-full bg-white transition-transform", checked ? "translate-x-5" : "translate-x-0.5")} />
      </button>
    </label>
  );
}
