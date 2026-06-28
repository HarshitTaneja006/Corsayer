"use client";

import * as React from "react";
import {
  Settings, Palette, Database, Trash2, Sun, Moon, Info,
  PlayCircle, Bell, Download, RotateCcw, HardDrive,
} from "lucide-react";
import { useTheme } from "@/components/theme-provider";
import { useApp } from "@/lib/store";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

const QUALITY_OPTIONS = [
  { value: "auto", label: "Auto" },
  { value: "4k", label: "4K" },
  { value: "1080p", label: "1080p" },
  { value: "720p", label: "720p" },
  { value: "480p", label: "480p" },
] as const;

const SUBTITLE_OPTIONS = [
  { value: "off", label: "Off" },
  { value: "en", label: "English" },
  { value: "es", label: "Spanish" },
  { value: "fr", label: "French" },
  { value: "de", label: "German" },
  { value: "ja", label: "Japanese" },
  { value: "ko", label: "Korean" },
] as const;

export function SettingsView() {
  const { theme, setTheme } = useTheme();
  const watchlist = useApp((s) => s.watchlist);
  const continueWatching = useApp((s) => s.continueWatching);
  const sourcePrefs = useApp((s) => s.sourcePrefs);
  const setSourcePref = useApp((s) => s.setSourcePref);
  const clearHistory = useApp((s) => s.clearHistory);

  const clearAll = () => {
    if (!confirm("Clear watch history? Watchlist is kept.")) return;
    clearHistory();
    toast.success("History cleared");
  };

  const exportData = () => {
    const data = { watchlist, continueWatching, sourcePrefs, exportedAt: new Date().toISOString() };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = "corsair-data.json"; a.click();
    URL.revokeObjectURL(url);
    toast.success("Data exported");
  };

  const importData = () => {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = ".json";
    input.onchange = async (e) => {
      const file = (e.target as HTMLInputElement).files?.[0];
      if (!file) return;
      try {
        const text = await file.text();
        const data = JSON.parse(text);
        if (data.watchlist && Array.isArray(data.watchlist)) {
          // Import watchlist by toggling each title
          toast.info(`Importing ${data.watchlist.length} watchlist items…`);
          for (const t of data.watchlist) {
            if (!useApp.getState().isInWatchlist(t.id)) {
              useApp.getState().toggleWatchlist(t);
            }
          }
        }
        if (data.continueWatching && Array.isArray(data.continueWatching)) {
          toast.info(`Importing ${data.continueWatching.length} history items…`);
          for (const item of data.continueWatching) {
            useApp.getState().recordWatch(item);
          }
        }
        toast.success("Data imported successfully");
      } catch {
        toast.error("Invalid JSON file. Make sure it's a Corsair export.");
      }
    };
    input.click();
  };

  const resetToDefaults = () => {
    if (!confirm("Reset all preferences to defaults? Watchlist & history are kept.")) return;
    setSourcePref({
      enabled: {},
      default: "vidlink",
      preferNative: false,
      autoPlay: true,
      defaultQuality: "auto",
      autoplayNext: true,
      subtitleLang: "off",
      skipIntro: false,
      notifyStreamReady: true,
      notifyNewEpisode: true,
    });
    toast.success("Preferences reset to defaults");
  };

  // Compute localStorage usage
  const storageEstimate = React.useMemo(() => {
    if (typeof window === "undefined") return "—";
    try {
      let total = 0;
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (key) {
          total += key.length + (localStorage.getItem(key)?.length || 0);
        }
      }
      // 2 bytes per char (UTF-16)
      const bytes = total * 2;
      if (bytes < 1024) return `${bytes} B`;
      if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
      return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
    } catch {
      return "—";
    }
  }, [watchlist, continueWatching, sourcePrefs]);

  return (
    <div className="mx-auto w-full max-w-4xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-6">
        <h1 className="flex items-center gap-2 text-2xl font-extrabold tracking-tight sm:text-3xl">
          <Settings className="h-6 w-6 text-primary" /> Settings
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">Appearance, playback, notifications, and data.</p>
      </div>

      {/* Appearance */}
      <Section icon={Palette} title="Appearance">
        <div className="grid grid-cols-2 gap-3">
          <ThemeCard active={theme === "dark"} onClick={() => setTheme("dark")} label="Dark" desc="Cinematic console" icon={Moon} />
          <ThemeCard active={theme === "light"} onClick={() => setTheme("light")} label="Light" desc="Clean daylight" icon={Sun} />
        </div>
        <div className="mt-4 rounded-lg border border-primary/20 bg-primary/5 p-3 text-xs text-muted-foreground">
          <Info className="mr-1 inline h-3 w-3 text-primary" />
          Corsair defaults to dark — the cinematic mode inspired by gmicloud.ai console. The olive-gold accent is shared across both themes.
        </div>
      </Section>

      {/* Playback */}
      <Section icon={PlayCircle} title="Playback">
        <div className="space-y-4">
          {/* Default Quality */}
          <div className="flex items-center justify-between gap-4">
            <div>
              <div className="text-sm font-semibold text-foreground">Default Quality</div>
              <div className="text-xs text-muted-foreground">Preferred stream resolution</div>
            </div>
            <select
              value={sourcePrefs.defaultQuality}
              onChange={(e) => setSourcePref({ defaultQuality: e.target.value as any })}
              className="rounded-lg border border-border/60 bg-background px-3 py-1.5 text-sm font-medium text-foreground focus:border-primary/50 focus:outline-none"
            >
              {QUALITY_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>{o.label}</option>
              ))}
            </select>
          </div>

          {/* Autoplay Next Episode */}
          <div className="flex items-center justify-between gap-4">
            <div>
              <div className="text-sm font-semibold text-foreground">Autoplay Next Episode</div>
              <div className="text-xs text-muted-foreground">Auto-advance to next episode for TV shows</div>
            </div>
            <ToggleSwitch
              checked={sourcePrefs.autoplayNext}
              onChange={(v) => setSourcePref({ autoplayNext: v })}
            />
          </div>

          {/* Default Subtitle Language */}
          <div className="flex items-center justify-between gap-4">
            <div>
              <div className="text-sm font-semibold text-foreground">Default Subtitle Language</div>
              <div className="text-xs text-muted-foreground">Subtitle track to enable by default</div>
            </div>
            <select
              value={sourcePrefs.subtitleLang}
              onChange={(e) => setSourcePref({ subtitleLang: e.target.value })}
              className="rounded-lg border border-border/60 bg-background px-3 py-1.5 text-sm font-medium text-foreground focus:border-primary/50 focus:outline-none"
            >
              {SUBTITLE_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>{o.label}</option>
              ))}
            </select>
          </div>

          {/* Skip Intro Automatically */}
          <div className="flex items-center justify-between gap-4">
            <div>
              <div className="text-sm font-semibold text-foreground">Skip Intro Automatically</div>
              <div className="text-xs text-muted-foreground">Auto-skip intro sequences when detected</div>
            </div>
            <ToggleSwitch
              checked={sourcePrefs.skipIntro}
              onChange={(v) => setSourcePref({ skipIntro: v })}
            />
          </div>
        </div>
      </Section>

      {/* Notifications */}
      <Section icon={Bell} title="Notifications">
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-4">
            <div>
              <div className="text-sm font-semibold text-foreground">Stream Ready Alerts</div>
              <div className="text-xs text-muted-foreground">Notify when debrid stream is cached and ready</div>
            </div>
            <ToggleSwitch
              checked={sourcePrefs.notifyStreamReady}
              onChange={(v) => setSourcePref({ notifyStreamReady: v })}
            />
          </div>
          <div className="flex items-center justify-between gap-4">
            <div>
              <div className="text-sm font-semibold text-foreground">New Episode Alerts</div>
              <div className="text-xs text-muted-foreground">Notify when a watched series has new episodes</div>
            </div>
            <ToggleSwitch
              checked={sourcePrefs.notifyNewEpisode}
              onChange={(v) => setSourcePref({ notifyNewEpisode: v })}
            />
          </div>
        </div>
      </Section>

      {/* Data */}
      <Section icon={Database} title="Your Data">
        <div className="grid gap-3 sm:grid-cols-4">
          <Stat label="Watchlist" value={watchlist.length} />
          <Stat label="Continue Watching" value={continueWatching.length} />
          <Stat label="Storage" value="Local" />
          <Stat label="localStorage Usage" value={storageEstimate} icon={HardDrive} />
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          <button onClick={exportData} className="inline-flex items-center gap-2 rounded-lg border border-border/60 bg-card px-4 py-2 text-sm font-semibold hover:bg-accent">
            <Database className="h-4 w-4 text-primary" /> Export Data (JSON)
          </button>
          <button onClick={importData} className="inline-flex items-center gap-2 rounded-lg border border-border/60 bg-card px-4 py-2 text-sm font-semibold hover:bg-accent">
            <Download className="h-4 w-4 text-primary" /> Import Data
          </button>
          <button onClick={resetToDefaults} className="inline-flex items-center gap-2 rounded-lg border border-border/60 bg-card px-4 py-2 text-sm font-semibold hover:bg-accent">
            <RotateCcw className="h-4 w-4 text-muted-foreground" /> Reset to Defaults
          </button>
          <button onClick={clearAll} className="inline-flex items-center gap-2 rounded-lg border border-destructive/30 bg-destructive/5 px-4 py-2 text-sm font-semibold text-destructive hover:bg-destructive/10">
            <Trash2 className="h-4 w-4" /> Clear History
          </button>
        </div>
        <p className="mt-3 text-[11px] text-muted-foreground">
          Watchlist & history are stored locally in your browser (localStorage). Debrid credentials are stored server-side, encrypted.
        </p>
      </Section>

      {/* About */}
      <Section icon={Info} title="About Corsair">
        <div className="space-y-2 text-sm text-muted-foreground">
          <p>Corsair is a self-hostable, console-style streaming application implementing a 3-branch architecture:</p>
          <ul className="ml-4 space-y-1">
            <li>• <strong className="text-foreground">Embed API</strong> → iframe Player (vidlink, apiplayer, wfs, vidsrc, …)</li>
            <li>• <strong className="text-foreground">OS Scraper</strong> → Native HLS Player (self-hosted, ad-free)</li>
            <li>• <strong className="text-foreground">Debrid API</strong> → Direct Stream / Download (Real-Debrid, Premiumize, AllDebrid)</li>
          </ul>
          <p className="mt-2">Use responsibly with content you have the rights to stream.</p>
        </div>
      </Section>
    </div>
  );
}

/* ─── Sub-components ─── */

function Section({ icon: Icon, title, children }: { icon: any; title: string; children: React.ReactNode }) {
  return (
    <div className="mb-6 rounded-2xl border border-border/60 bg-card/40 p-5">
      <h2 className="mb-4 flex items-center gap-2 text-sm font-bold uppercase tracking-wider text-muted-foreground">
        <Icon className="h-4 w-4 text-primary" /> {title}
      </h2>
      {children}
    </div>
  );
}

function ThemeCard({ active, onClick, label, desc, icon: Icon }: { active: boolean; onClick: () => void; label: string; desc: string; icon: any }) {
  return (
    <button
      onClick={onClick}
      className={cn(
        "flex items-center gap-3 rounded-xl border p-4 text-left transition-all",
        active ? "border-primary bg-primary/10 ring-1 ring-primary/30" : "border-border/60 bg-background hover:bg-accent"
      )}
    >
      <div className={cn("flex h-10 w-10 items-center justify-center rounded-lg", active ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground")}>
        <Icon className="h-5 w-5" />
      </div>
      <div>
        <div className={cn("text-sm font-bold", active ? "text-primary" : "text-foreground")}>{label}</div>
        <div className="text-xs text-muted-foreground">{desc}</div>
      </div>
    </button>
  );
}

function ToggleSwitch({ checked, onChange }: { checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <button
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className={cn(
        "relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full border-2 border-transparent transition-colors",
        checked ? "bg-primary" : "bg-muted"
      )}
    >
      <span
        className={cn(
          "pointer-events-none inline-block h-4 w-4 rounded-full bg-white shadow-lg ring-0 transition-transform",
          checked ? "translate-x-5" : "translate-x-0.5"
        )}
      />
    </button>
  );
}

function Stat({ label, value, icon: Icon }: { label: string; value: any; icon?: any }) {
  return (
    <div className="rounded-xl border border-border/60 bg-background p-4">
      <div className="flex items-center gap-1.5">
        <span className="text-2xl font-extrabold text-foreground">{value}</span>
        {Icon && <Icon className="h-4 w-4 text-muted-foreground" />}
      </div>
      <div className="text-xs text-muted-foreground">{label}</div>
    </div>
  );
}
