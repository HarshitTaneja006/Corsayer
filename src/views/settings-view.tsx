"use client";

import * as React from "react";
import {
  Settings, Palette, Database, Trash2, Sun, Moon, Info,
  PlayCircle, Bell, Download, RotateCcw, HardDrive, User, Pencil, Check,
  CloudUpload, Loader2,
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
  const syncFromServer = useApp((s) => s.syncFromServer);
  const displayName = useApp((s) => s.displayName);
  const setDisplayName = useApp((s) => s.setDisplayName);
  const memberSince = useApp((s) => s.memberSince);

  // Local editing state for the display name.
  const [editingName, setEditingName] = React.useState(false);
  const [nameDraft, setNameDraft] = React.useState(displayName);
  const [syncing, setSyncing] = React.useState(false);
  React.useEffect(() => setNameDraft(displayName), [displayName]);

  // Debounced "Saved" toast for sourcePref changes — fires when the
  // serialized prefs change but not on the very first render.
  const firstRun = React.useRef(true);
  const serialized = JSON.stringify(sourcePrefs);
  React.useEffect(() => {
    if (firstRun.current) {
      firstRun.current = false;
      return;
    }
    const t = setTimeout(() => toast.success("Saved", { duration: 1500 }), 250);
    return () => clearTimeout(t);
  }, [serialized]);

  const saveName = () => {
    setDisplayName(nameDraft);
    setEditingName(false);
    toast.success("Display name updated");
  };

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
      syncToServer: false,
    });
    toast.success("Preferences reset to defaults");
  };

  // Toggle server sync. When turning ON, pull existing server-side history so the
  // user immediately sees their persisted progress.
  const toggleSyncToServer = async (next: boolean) => {
    setSourcePref({ syncToServer: next });
    if (next) {
      setSyncing(true);
      try {
        await syncFromServer();
        toast.success("Synced watch history from server");
      } catch {
        toast.error("Failed to sync from server");
      } finally {
        setSyncing(false);
      }
    } else {
      toast.info("Server sync disabled — history will stay local only");
    }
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

  // Profile avatar initials from display name.
  const initials = React.useMemo(() => {
    const parts = displayName.trim().split(/\s+/).filter(Boolean);
    if (parts.length === 0) return "C";
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }, [displayName]);

  const memberSinceLabel = React.useMemo(() => {
    try {
      return new Date(memberSince).toLocaleDateString(undefined, {
        year: "numeric", month: "long", day: "numeric",
      });
    } catch {
      return memberSince;
    }
  }, [memberSince]);

  return (
    <div className="mx-auto w-full max-w-4xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-6">
        <h1 className="flex items-center gap-2 text-2xl font-extrabold tracking-tight sm:text-3xl">
          <Settings className="h-6 w-6 text-primary" /> Settings
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">Appearance, playback, notifications, and data.</p>
      </div>

      {/* Profile */}
      <Section icon={User} title="Profile">
        <div className="flex flex-col items-center gap-4 sm:flex-row sm:items-center">
          <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-primary/80 to-primary/40 text-2xl font-extrabold text-primary-foreground shadow-lg shadow-primary/20 ring-2 ring-primary/30">
            {initials}
          </div>
          <div className="min-w-0 flex-1 text-center sm:text-left">
            {editingName ? (
              <div className="flex flex-col items-center gap-2 sm:flex-row sm:items-center">
                <input
                  value={nameDraft}
                  autoFocus
                  onChange={(e) => setNameDraft(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") saveName();
                    if (e.key === "Escape") { setEditingName(false); setNameDraft(displayName); }
                  }}
                  maxLength={32}
                  className="h-10 w-full max-w-xs rounded-lg border border-border/60 bg-background px-3 text-base font-bold text-foreground focus:border-primary/50 focus:outline-none"
                />
                <div className="flex gap-2">
                  <button onClick={saveName} className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-3 py-2 text-sm font-bold text-primary-foreground hover:bg-primary/90">
                    <Check className="h-4 w-4" /> Save
                  </button>
                  <button onClick={() => { setEditingName(false); setNameDraft(displayName); }} className="rounded-lg px-3 py-2 text-sm font-semibold text-muted-foreground hover:text-foreground">
                    Cancel
                  </button>
                </div>
              </div>
            ) : (
              <div className="flex items-center justify-center gap-2 sm:justify-start">
                <span className="text-xl font-extrabold text-foreground">{displayName}</span>
                <button
                  onClick={() => setEditingName(true)}
                  className="inline-flex h-7 w-7 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-primary"
                  aria-label="Edit display name"
                >
                  <Pencil className="h-3.5 w-3.5" />
                </button>
              </div>
            )}
            <p className="mt-1 text-xs text-muted-foreground">
              Member since <span className="font-semibold text-foreground/80">{memberSinceLabel}</span> · Local profile (no account)
            </p>
          </div>
        </div>
      </Section>

      {/* Appearance */}
      <Section icon={Palette} title="Appearance">
        <p className="text-xs text-muted-foreground">
          Choose how Corsair looks. The olive-gold accent is shared across both themes.
        </p>
        <div className="mt-4 grid grid-cols-2 gap-4">
          <ThemeCard active={theme === "dark"} onClick={() => { setTheme("dark"); toast.success("Theme updated"); }} label="Dark" desc="Cinematic console" icon={Moon} />
          <ThemeCard active={theme === "light"} onClick={() => { setTheme("light"); toast.success("Theme updated"); }} label="Light" desc="Clean daylight" icon={Sun} />
        </div>
        <div className="mt-4 rounded-lg border border-primary/20 bg-primary/5 p-3 text-xs text-muted-foreground">
          <Info className="mr-1 inline h-3 w-3 text-primary" />
          Corsair defaults to dark — the cinematic mode inspired by gmicloud.ai console.
        </div>
      </Section>

      {/* Playback */}
      <Section icon={PlayCircle} title="Playback">
        <div>
          {/* Default Quality */}
          <SettingRow label="Default Quality" desc="Preferred stream resolution">
            <select
              value={sourcePrefs.defaultQuality}
              onChange={(e) => setSourcePref({ defaultQuality: e.target.value as any })}
              className="rounded-lg border border-border/60 bg-background px-3 py-1.5 text-sm font-medium text-foreground focus:border-primary/50 focus:outline-none"
            >
              {QUALITY_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>{o.label}</option>
              ))}
            </select>
          </SettingRow>

          {/* Autoplay Next Episode */}
          <SettingRow label="Autoplay Next Episode" desc="Auto-advance to next episode for TV shows">
            <ToggleSwitch
              checked={sourcePrefs.autoplayNext}
              onChange={(v) => setSourcePref({ autoplayNext: v })}
            />
          </SettingRow>

          {/* Default Subtitle Language */}
          <SettingRow label="Default Subtitle Language" desc="Subtitle track to enable by default">
            <select
              value={sourcePrefs.subtitleLang}
              onChange={(e) => setSourcePref({ subtitleLang: e.target.value })}
              className="rounded-lg border border-border/60 bg-background px-3 py-1.5 text-sm font-medium text-foreground focus:border-primary/50 focus:outline-none"
            >
              {SUBTITLE_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>{o.label}</option>
              ))}
            </select>
          </SettingRow>

          {/* Skip Intro Automatically */}
          <SettingRow label="Skip Intro Automatically" desc="Auto-skip intro sequences when detected" last>
            <ToggleSwitch
              checked={sourcePrefs.skipIntro}
              onChange={(v) => setSourcePref({ skipIntro: v })}
            />
          </SettingRow>
        </div>
      </Section>

      {/* Notifications */}
      <Section icon={Bell} title="Notifications">
        <div>
          <SettingRow label="Stream Ready Alerts" desc="Notify when debrid stream is cached and ready">
            <ToggleSwitch
              checked={sourcePrefs.notifyStreamReady}
              onChange={(v) => setSourcePref({ notifyStreamReady: v })}
            />
          </SettingRow>
          <SettingRow label="New Episode Alerts" desc="Notify when a watched series has new episodes" last>
            <ToggleSwitch
              checked={sourcePrefs.notifyNewEpisode}
              onChange={(v) => setSourcePref({ notifyNewEpisode: v })}
            />
          </SettingRow>
        </div>
      </Section>

      {/* Data */}
      <Section icon={Database} title="Your Data">
        <div className="rounded-lg border border-border/60 bg-background/40 p-4">
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0">
              <div className="flex items-center gap-2 text-sm font-medium text-foreground">
                <CloudUpload className="h-4 w-4 text-primary" />
                Sync to Server
              </div>
              <p className="mt-1 text-xs text-muted-foreground">
                Persist watch progress server-side so it survives browser data clears and syncs across devices.
                When enabled, your existing server-side history is pulled in automatically.
              </p>
            </div>
            <div className="flex items-center gap-2">
              {syncing && <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />}
              <ToggleSwitch
                checked={!!sourcePrefs.syncToServer}
                onChange={toggleSyncToServer}
              />
            </div>
          </div>
          <div className="mt-3 rounded-md bg-primary/5 px-3 py-2 text-[11px] text-muted-foreground">
            <Info className="mr-1 inline h-3 w-3 text-primary" />
            Server-side history is stored in the local SQLite database (max 50 entries). Debrid credentials and other settings are not synced.
          </div>
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-4">
          <Stat label="Watchlist" value={watchlist.length} />
          <Stat label="Continue Watching" value={continueWatching.length} />
          <Stat label="Storage" value={sourcePrefs.syncToServer ? "Server + Local" : "Local"} />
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

/** Standardized full-width toggle row with bottom border separator. */
function SettingRow({
  label, desc, children, last,
}: { label: string; desc: string; children: React.ReactNode; last?: boolean }) {
  return (
    <div className={cn(
      "flex items-center justify-between gap-4 py-3",
      !last && "border-b border-border/40"
    )}>
      <div className="min-w-0">
        <div className="text-sm font-medium text-foreground">{label}</div>
        <div className="text-xs text-muted-foreground">{desc}</div>
      </div>
      <div className="shrink-0">{children}</div>
    </div>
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
