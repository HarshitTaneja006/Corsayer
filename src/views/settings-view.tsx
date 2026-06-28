"use client";

import * as React from "react";
import { Settings, Palette, Database, Trash2, Sun, Moon, Info } from "lucide-react";
import { useTheme } from "@/components/theme-provider";
import { useApp } from "@/lib/store";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

export function SettingsView() {
  const { theme, setTheme } = useTheme();
  const watchlist = useApp((s) => s.watchlist);
  const continueWatching = useApp((s) => s.continueWatching);
  const clearHistory = useApp((s) => s.clearHistory);

  const clearAll = () => {
    if (!confirm("Clear watch history? Watchlist is kept.")) return;
    clearHistory();
    toast.success("History cleared");
  };

  const exportData = () => {
    const data = { watchlist, continueWatching, exportedAt: new Date().toISOString() };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = "corsair-data.json"; a.click();
    URL.revokeObjectURL(url);
    toast.success("Data exported");
  };

  return (
    <div className="mx-auto w-full max-w-4xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-6">
        <h1 className="flex items-center gap-2 text-2xl font-extrabold tracking-tight sm:text-3xl">
          <Settings className="h-6 w-6 text-primary" /> Settings
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">Appearance, data, and preferences.</p>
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

      {/* Data */}
      <Section icon={Database} title="Your Data">
        <div className="grid gap-3 sm:grid-cols-3">
          <Stat label="Watchlist" value={watchlist.length} />
          <Stat label="Continue Watching" value={continueWatching.length} />
          <Stat label="Storage" value="Local" />
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          <button onClick={exportData} className="inline-flex items-center gap-2 rounded-lg border border-border/60 bg-card px-4 py-2 text-sm font-semibold hover:bg-accent">
            <Database className="h-4 w-4 text-primary" /> Export Data (JSON)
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

function Stat({ label, value }: { label: string; value: any }) {
  return (
    <div className="rounded-xl border border-border/60 bg-background p-4">
      <div className="text-2xl font-extrabold text-foreground">{value}</div>
      <div className="text-xs text-muted-foreground">{label}</div>
    </div>
  );
}
