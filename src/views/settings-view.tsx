"use client";

import * as React from "react";
import {
  Settings, Palette, Database, Trash2, Sun, Moon, Info,
  PlayCircle, Bell, Download, RotateCcw, HardDrive, User, Pencil, Check,
  CloudUpload, Loader2, BellRing, BellOff, Send,
  KeyRound, Zap, ExternalLink, Eye, EyeOff, ChevronDown,
  Search, X, Keyboard,
} from "lucide-react";
import { useTheme } from "@/components/theme-provider";
import { useApp } from "@/lib/store";
import { isLiveMode, invalidateLiveModeCache } from "@/lib/tmdb";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import {
  getNotificationPermission,
  requestNotificationPermission,
  notifyTest,
  notificationsSupported,
} from "@/lib/notifications";
import { SectionCollapsible } from "@/components/section-collapsible";
import { ShortcutsCustomizer } from "@/components/shortcuts-customizer";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";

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

// ─── Section metadata (drives the settings search filter) ────────────────
//
// Each entry lists the section id, title, and the visible setting labels +
// keywords inside it. The search bar matches against title + keywords to
// decide which sections are visible (and force-expanded) when a query is
// active.

interface SectionMeta {
  id: string;
  title: string;
  keywords: string[];
}

const SECTION_META: SectionMeta[] = [
  { id: "profile", title: "Profile", keywords: ["Display Name", "Avatar", "Captain", "Member Since", "Local profile"] },
  { id: "appearance", title: "Appearance", keywords: ["Theme", "Dark", "Light", "Cinematic", "Compact Mode", "Card Density", "Olive-gold"] },
  { id: "playback", title: "Playback", keywords: ["Default Quality", "Autoplay Next Episode", "Subtitle Language", "Skip Intro", "Resolution", "4K", "1080p"] },
  { id: "notifications", title: "Notifications", keywords: ["Browser Notifications", "Stream Ready", "New Episode", "Alerts", "Desktop"] },
  { id: "data", title: "Your Data", keywords: ["Sync to Server", "Watchlist", "Continue Watching", "Export", "Import", "Storage", "localStorage", "Clear History"] },
  { id: "tmdb", title: "TMDB Integration", keywords: ["API Key", "TMDB", "Live Mode", "Catalog", "Connection", "Test"] },
  { id: "shortcuts", title: "Keyboard Shortcuts", keywords: ["Keyboard", "Shortcuts", "Hotkeys", "Bindings", "Customize", "Navigate", "g h", "g b"] },
  { id: "about", title: "About Corsair", keywords: ["Version", "Tech Stack", "Architecture", "Embed API", "Scraper", "Debrid"] },
];

/** Returns true if a section matches the active search query. */
function sectionMatchesQuery(query: string, section: SectionMeta): boolean {
  if (!query.trim()) return true;
  const q = query.trim().toLowerCase();
  if (section.title.toLowerCase().includes(q)) return true;
  return section.keywords.some((k) => k.toLowerCase().includes(q));
}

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

  // ─── Settings search state ────────────────────────────────────────────
  const [search, setSearch] = React.useState("");
  const searchActive = search.trim().length > 0;

  const visibleSections = React.useMemo(
    () => SECTION_META.filter((s) => sectionMatchesQuery(search, s)),
    [search]
  );

  const isSectionVisible = (id: string) =>
    !searchActive || visibleSections.some((s) => s.id === id);

  // ─── Per-section reset dialog state ───────────────────────────────────
  const [resetTarget, setResetTarget] = React.useState<string | null>(null);
  const resetTargetMeta = SECTION_META.find((s) => s.id === resetTarget) ?? null;

  const confirmReset = () => {
    if (!resetTarget) return;
    switch (resetTarget) {
      case "profile":
        setDisplayName("Captain");
        setNameDraft("Captain");
        toast.success("Profile reset — display name back to \"Captain\"");
        break;
      case "appearance":
        setTheme("dark");
        toast.success("Appearance reset — theme back to Dark");
        break;
      case "playback":
        setSourcePref({
          defaultQuality: "auto",
          autoplayNext: true,
          subtitleLang: "off",
          skipIntro: false,
        });
        toast.success("Playback preferences reset to defaults");
        break;
      case "notifications":
        setSourcePref({
          notifyStreamReady: true,
          notifyNewEpisode: true,
        });
        toast.success("Notification preferences reset to defaults");
        break;
      case "data":
        setSourcePref({ syncToServer: false });
        toast.success("Data sync preference reset to defaults");
        break;
      default:
        break;
    }
    setResetTarget(null);
  };

  // Browser Notifications permission state — tracked in component state so the
  // UI re-renders immediately after the user grants/blocks permission.
  const [notifPerm, setNotifPerm] = React.useState<NotificationPermission>("default");
  const [notifSupported] = React.useState<boolean>(() => notificationsSupported());
  const [requestingPerm, setRequestingPerm] = React.useState(false);

  React.useEffect(() => {
    // Initial read happens after mount (client-only API).
    setNotifPerm(getNotificationPermission());
  }, []);

  const handleEnableNotifications = async () => {
    setRequestingPerm(true);
    try {
      const result = await requestNotificationPermission();
      setNotifPerm(result);
      if (result === "granted") {
        toast.success("Notifications enabled — you'll see alerts here");
      } else if (result === "denied") {
        toast.error("Notifications were blocked. Update site permissions to enable.");
      } else {
        toast.info("No choice yet — you can enable notifications later.");
      }
    } finally {
      setRequestingPerm(false);
    }
  };

  const handleTestNotification = () => {
    const ok = notifyTest();
    if (!ok) {
      toast.error("Notifications aren't enabled. Click “Enable” first.");
    } else {
      toast.success("Test notification sent");
    }
  };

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

  // ─── "Modified" indicators (gold dot for non-default values) ──────────
  // theme default is "dark"
  const themeModified = theme !== "dark";
  // defaultQuality default is "auto"
  const qualityModified = sourcePrefs.defaultQuality !== "auto";
  // autoplayNext default is true → modified when false
  const autoplayNextModified = !sourcePrefs.autoplayNext;
  // subtitleLang default is "off"
  const subtitleModified = sourcePrefs.subtitleLang !== "off";
  // skipIntro default is false → modified when true
  const skipIntroModified = sourcePrefs.skipIntro;
  // notifyStreamReady default is true → modified when false
  const notifyStreamReadyModified = !sourcePrefs.notifyStreamReady;
  // notifyNewEpisode default is true → modified when false
  const notifyNewEpisodeModified = !sourcePrefs.notifyNewEpisode;
  // syncToServer default is false → modified when true
  const syncToServerModified = !!sourcePrefs.syncToServer;
  // displayName default is "Captain"
  const displayNameModified = displayName !== "Captain";

  // Reusable header-action reset button. Sections without resettable prefs
  // (About, TMDB) pass `disabled` to render no button.
  const renderResetButton = (sectionId: string) => {
    const meta = SECTION_META.find((s) => s.id === sectionId);
    if (!meta) return null;
    return (
      <TooltipProvider delayDuration={200}>
        <Tooltip>
          <TooltipTrigger asChild>
            <button
              type="button"
              onClick={() => setResetTarget(sectionId)}
              className="inline-flex size-7 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-primary/10 hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
              aria-label={`Reset ${meta.title} to defaults`}
            >
              <RotateCcw className="size-3.5" />
            </button>
          </TooltipTrigger>
          <TooltipContent>Reset {meta.title} to defaults</TooltipContent>
        </Tooltip>
      </TooltipProvider>
    );
  };

  return (
    <div className="mx-auto w-full max-w-4xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-6">
        <h1 className="flex items-center gap-2 text-2xl font-extrabold tracking-tight sm:text-3xl">
          <Settings className="h-6 w-6 text-primary" /> Settings
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">Appearance, playback, notifications, and data.</p>
      </div>

      {/* ─── Settings search bar ─────────────────────────────────────────── */}
      <div className="sticky top-0 z-10 -mx-4 mb-4 bg-background/85 px-4 py-3 backdrop-blur-md sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search settings… (e.g. theme, autoplay, notifications)"
            aria-label="Search settings"
            className="h-10 w-full rounded-lg border border-border/60 bg-card/60 pl-9 pr-9 text-sm font-medium text-foreground placeholder:text-muted-foreground focus:border-primary/50 focus:outline-none focus:ring-2 focus:ring-primary/30"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch("")}
              className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-1 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
              aria-label="Clear search"
            >
              <X className="size-4" />
            </button>
          )}
        </div>
        {searchActive && (
          <p className="mt-2 text-[11px] text-muted-foreground">
            {visibleSections.length > 0
              ? `Showing ${visibleSections.length} of ${SECTION_META.length} sections matching “${search.trim()}”.`
              : `No settings match “${search.trim()}”.`}
          </p>
        )}
      </div>

      {/* ─── Empty state for search ──────────────────────────────────────── */}
      {searchActive && visibleSections.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-3 py-20 text-center text-muted-foreground">
          <div className="flex size-14 items-center justify-center rounded-full bg-muted/60">
            <Search className="size-6 opacity-50" />
          </div>
          <p className="text-sm">No settings match <span className="font-semibold text-foreground">“{search.trim()}”</span>.</p>
          <button
            type="button"
            onClick={() => setSearch("")}
            className="mt-1 inline-flex items-center gap-2 rounded-lg border border-border/60 bg-card px-3 py-1.5 text-xs font-semibold text-foreground transition-colors hover:border-primary/40"
          >
            <X className="size-3.5" /> Clear search
          </button>
        </div>
      ) : (
        <>
          {/* Profile */}
          <SectionCollapsible
            id="profile"
            icon={<User className="size-5" />}
            title="Profile"
            description="Your local display name and identity"
            defaultOpen
            forceOpen={searchActive}
            visible={isSectionVisible("profile")}
            headerAction={renderResetButton("profile")}
          >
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
                    <ModifiedDot show={displayNameModified} label="Display name differs from default" />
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
          </SectionCollapsible>

          {/* Appearance */}
          <SectionCollapsible
            id="appearance"
            icon={<Palette className="size-5" />}
            title="Appearance"
            description="Theme and visual density"
            defaultOpen={false}
            forceOpen={searchActive}
            visible={isSectionVisible("appearance")}
            headerAction={renderResetButton("appearance")}
          >
            <p className="text-xs text-muted-foreground">
              Choose how Corsair looks. The olive-gold accent is shared across both themes.
            </p>
            <div className="mt-4 grid grid-cols-2 gap-4">
              <ThemeCard active={theme === "dark"} modified={themeModified} onClick={() => { setTheme("dark"); toast.success("Theme updated"); }} label="Dark" desc="Cinematic console" icon={Moon} />
              <ThemeCard active={theme === "light"} modified={themeModified} onClick={() => { setTheme("light"); toast.success("Theme updated"); }} label="Light" desc="Clean daylight" icon={Sun} />
            </div>

            {/* Compact Mode preview — visual comparison so users can see the
                difference before toggling. Purely informational (no toggle wired
                to a persisted pref yet; the preview itself is the feature). */}
            <CompactModePreview />

            <div className="mt-4 rounded-lg border border-primary/20 bg-primary/5 p-3 text-xs text-muted-foreground">
              <Info className="mr-1 inline h-3 w-3 text-primary" />
              Corsair defaults to dark — the cinematic mode inspired by gmicloud.ai console.
            </div>
          </SectionCollapsible>

          {/* Playback */}
          <SectionCollapsible
            id="playback"
            icon={<PlayCircle className="size-5" />}
            title="Playback"
            description="Quality, autoplay, subtitles, skip intro"
            defaultOpen={false}
            forceOpen={searchActive}
            visible={isSectionVisible("playback")}
            headerAction={renderResetButton("playback")}
          >
            <div>
              {/* Default Quality */}
              <SettingRow label="Default Quality" desc="Preferred stream resolution" modified={qualityModified}>
                <SelectWithChevron
                  value={sourcePrefs.defaultQuality}
                  onChange={(v) => setSourcePref({ defaultQuality: v as typeof sourcePrefs.defaultQuality })}
                  options={QUALITY_OPTIONS}
                />
              </SettingRow>

              {/* Autoplay Next Episode */}
              <SettingRow label="Autoplay Next Episode" desc="Auto-advance to next episode for TV shows" modified={autoplayNextModified}>
                <ToggleSwitch
                  checked={sourcePrefs.autoplayNext}
                  onChange={(v) => setSourcePref({ autoplayNext: v })}
                />
              </SettingRow>

              {/* Default Subtitle Language */}
              <SettingRow label="Default Subtitle Language" desc="Subtitle track to enable by default" modified={subtitleModified}>
                <SelectWithChevron
                  value={sourcePrefs.subtitleLang}
                  onChange={(v) => setSourcePref({ subtitleLang: v })}
                  options={SUBTITLE_OPTIONS}
                />
              </SettingRow>

              {/* Skip Intro Automatically */}
              <SettingRow label="Skip Intro Automatically" desc="Auto-skip intro sequences when detected" modified={skipIntroModified} last>
                <ToggleSwitch
                  checked={sourcePrefs.skipIntro}
                  onChange={(v) => setSourcePref({ skipIntro: v })}
                />
              </SettingRow>
            </div>
          </SectionCollapsible>

          {/* Notifications */}
          <SectionCollapsible
            id="notifications"
            icon={<Bell className="size-5" />}
            title="Notifications"
            description="Browser alerts and stream-ready pings"
            defaultOpen={false}
            forceOpen={searchActive}
            visible={isSectionVisible("notifications")}
            headerAction={renderResetButton("notifications")}
          >
            {/* Browser permission status + enable/test controls */}
            <div className="mb-4 rounded-lg border border-border/60 bg-background/40 p-4">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                  <div className="flex items-center gap-2 text-sm font-medium text-foreground">
                    {notifPerm === "granted" ? (
                      <BellRing className="h-4 w-4 text-emerald-500" />
                    ) : (
                      <BellOff className="h-4 w-4 text-muted-foreground" />
                    )}
                    Browser Notifications
                  </div>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {notifSupported
                      ? "Corsair can show desktop alerts when streams are ready or new episodes are available."
                      : "This browser doesn't support desktop notifications."}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <button
                    onClick={handleEnableNotifications}
                    disabled={!notifSupported || requestingPerm || notifPerm === "denied"}
                    className={cn(
                      "inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold transition-colors",
                      notifPerm === "granted"
                        ? "border border-emerald-500/40 bg-emerald-500/10 text-emerald-300"
                        : "bg-primary text-primary-foreground hover:bg-primary/90",
                      (!notifSupported || notifPerm === "denied") && "cursor-not-allowed opacity-50"
                    )}
                  >
                    {requestingPerm ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : notifPerm === "granted" ? (
                      <Check className="h-4 w-4" />
                    ) : (
                      <BellRing className="h-4 w-4" />
                    )}
                    {notifPerm === "granted"
                      ? "Enabled"
                      : notifPerm === "denied"
                        ? "Blocked"
                        : "Enable"}
                  </button>
                  <button
                    onClick={handleTestNotification}
                    disabled={!notifSupported || notifPerm !== "granted"}
                    className={cn(
                      "inline-flex items-center gap-2 rounded-lg border border-border/60 bg-card px-3 py-2 text-sm font-semibold hover:bg-accent",
                      (!notifSupported || notifPerm !== "granted") && "cursor-not-allowed opacity-50"
                    )}
                  >
                    <Send className="h-4 w-4 text-primary" /> Test
                  </button>
                </div>
              </div>
              {/* Permission status pill */}
              <div className="mt-3 flex items-center gap-2 text-[11px]">
                <span className="text-muted-foreground">Permission status:</span>
                <span
                  className={cn(
                    "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 font-bold uppercase tracking-wider",
                    notifPerm === "granted" && "border-emerald-500/40 bg-emerald-500/10 text-emerald-400",
                    notifPerm === "denied" && "border-rose-500/40 bg-rose-500/10 text-rose-400",
                    notifPerm === "default" && "border-amber-500/40 bg-amber-500/10 text-amber-400"
                  )}
                >
                  {notifPerm === "granted" && "Granted"}
                  {notifPerm === "denied" && "Blocked"}
                  {notifPerm === "default" && "Not asked yet"}
                </span>
                {!notifSupported && (
                  <span className="text-rose-400">Unsupported in this browser</span>
                )}
              </div>
            </div>

            <div>
              <SettingRow label="Stream Ready Alerts" desc="Notify when debrid stream is cached and ready" modified={notifyStreamReadyModified}>
                <ToggleSwitch
                  checked={sourcePrefs.notifyStreamReady}
                  onChange={(v) => setSourcePref({ notifyStreamReady: v })}
                />
              </SettingRow>
              <SettingRow label="New Episode Alerts" desc="Notify when a watched series has new episodes" modified={notifyNewEpisodeModified} last>
                <ToggleSwitch
                  checked={sourcePrefs.notifyNewEpisode}
                  onChange={(v) => setSourcePref({ notifyNewEpisode: v })}
                />
              </SettingRow>
            </div>
          </SectionCollapsible>

          {/* Data */}
          <SectionCollapsible
            id="data"
            icon={<Database className="size-5" />}
            title="Your Data"
            description="Sync, export, import, and clear local data"
            defaultOpen={false}
            forceOpen={searchActive}
            visible={isSectionVisible("data")}
            headerAction={renderResetButton("data")}
          >
            <div className="rounded-lg border border-border/60 bg-background/40 p-4">
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0">
                  <div className="flex items-center gap-2 text-sm font-medium text-foreground">
                    <ModifiedDot show={syncToServerModified} label="Sync preference differs from default" />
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
                <RotateCcw className="h-4 w-4 text-muted-foreground" /> Reset All to Defaults
              </button>
              <button onClick={clearAll} className="inline-flex items-center gap-2 rounded-lg border border-destructive/30 bg-destructive/5 px-4 py-2 text-sm font-semibold text-destructive hover:bg-destructive/10">
                <Trash2 className="h-4 w-4" /> Clear History
              </button>
            </div>
            <p className="mt-3 text-[11px] text-muted-foreground">
              Watchlist & history are stored locally in your browser (localStorage). Debrid credentials are stored server-side, encrypted.
            </p>
          </SectionCollapsible>

          {/* TMDB Integration */}
          {isSectionVisible("tmdb") && (
            <SectionCollapsible
              id="tmdb"
              icon={<KeyRound className="size-5" />}
              title="TMDB Integration"
              description="Live TMDB data via API key"
              defaultOpen={false}
              forceOpen={searchActive}
              visible={isSectionVisible("tmdb")}
            >
              <TMDBIntegrationBody />
            </SectionCollapsible>
          )}

          {/* Keyboard Shortcuts */}
          <SectionCollapsible
            id="shortcuts"
            icon={<Keyboard className="size-5" />}
            title="Keyboard Shortcuts"
            description="View and customize navigation hotkeys"
            defaultOpen={false}
            forceOpen={searchActive}
            visible={isSectionVisible("shortcuts")}
          >
            <ShortcutsCustomizer />
          </SectionCollapsible>

          {/* About */}
          <SectionCollapsible
            id="about"
            icon={<Info className="size-5" />}
            title="About Corsair"
            description="Version, architecture, and tech stack"
            defaultOpen={false}
            forceOpen={searchActive}
            visible={isSectionVisible("about")}
          >
            <div className="space-y-2 text-sm text-muted-foreground">
              {/* Version line */}
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-primary/30 bg-primary/10 px-2.5 py-1 font-bold text-primary">
                  <span className="relative flex h-2 w-2">
                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-primary opacity-75" />
                    <span className="relative inline-flex h-2 w-2 rounded-full bg-primary" />
                  </span>
                  Corsair v1.4.0
                </span>
                <span className="text-muted-foreground/70">— Round 7 Build</span>
              </div>

              <p>Corsair is a self-hostable, console-style streaming application implementing a 3-branch architecture:</p>
              <ul className="ml-4 space-y-1">
                <li>• <strong className="text-foreground">Embed API</strong> → iframe Player (vidlink, apiplayer, wfs, vidsrc, …)</li>
                <li>• <strong className="text-foreground">OS Scraper</strong> → Native HLS Player (self-hosted, ad-free)</li>
                <li>• <strong className="text-foreground">Debrid API</strong> → Direct Stream / Download (Real-Debrid, Premiumize, AllDebrid)</li>
              </ul>
              <p className="mt-2">Use responsibly with content you have the rights to stream.</p>

              {/* Made with — tech stack badges */}
              <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-white/5 pt-4">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground/70">
                  Made with
                </span>
                {[
                  "Next.js 16",
                  "TypeScript",
                  "Tailwind CSS 4",
                  "Prisma",
                  "shadcn/ui",
                  "Zustand",
                  "Socket.io",
                ].map((tech) => (
                  <span
                    key={tech}
                    className="inline-flex items-center rounded-md border border-border/60 bg-background/60 px-2 py-0.5 text-[10px] font-bold text-foreground/80"
                  >
                    {tech}
                  </span>
                ))}
              </div>
            </div>
          </SectionCollapsible>
        </>
      )}

      {/* ─── Per-section reset confirmation dialog ──────────────────────── */}
      <AlertDialog open={resetTarget !== null} onOpenChange={(o) => { if (!o) setResetTarget(null); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Reset {resetTargetMeta?.title ?? "section"} to defaults?</AlertDialogTitle>
            <AlertDialogDescription>
              This will restore the default values for settings in the{" "}
              <span className="font-semibold text-foreground">{resetTargetMeta?.title}</span>{" "}
              section. Your watchlist and watch history are not affected.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={confirmReset}
              className="bg-primary text-primary-foreground hover:bg-primary/90"
            >
              <RotateCcw className="mr-1.5 size-3.5" /> Reset
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

/* ─── Sub-components ─── */

/**
 * Small gold dot indicator shown next to a setting row that has a non-default
 * value. Wrapped in a Tooltip that says "Modified" on hover.
 */
function ModifiedDot({ show, label = "Modified" }: { show: boolean; label?: string }) {
  if (!show) return null;
  return (
    <TooltipProvider delayDuration={200}>
      <Tooltip>
        <TooltipTrigger asChild>
          <span
            className="relative inline-flex size-2 shrink-0 items-center justify-center"
            aria-label={label}
          >
            <span className="absolute inline-flex size-full animate-ping rounded-full bg-primary opacity-60" />
            <span className="relative inline-flex size-2 rounded-full bg-primary" />
          </span>
        </TooltipTrigger>
        <TooltipContent>{label}</TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}

function ThemeCard({ active, modified, onClick, label, desc, icon: Icon }: { active: boolean; modified?: boolean; onClick: () => void; label: string; desc: string; icon: any }) {
  return (
    <button
      onClick={onClick}
      className={cn(
        "relative flex items-center gap-3 rounded-xl border p-4 text-left transition-all",
        active ? "border-primary bg-primary/10 ring-1 ring-primary/30" : "border-border/60 bg-background hover:bg-accent"
      )}
    >
      {modified && active && (
        <span className="absolute right-2 top-2">
          <ModifiedDot show={modified} label="Theme differs from default" />
        </span>
      )}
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
  label, desc, children, last, modified,
}: { label: string; desc: string; children: React.ReactNode; last?: boolean; modified?: boolean }) {
  return (
    <div className={cn(
      "-mx-3 flex items-center justify-between gap-4 rounded-lg px-3 py-3 transition-colors hover:bg-white/5",
      !last && "border-b border-border/40"
    )}>
      <div className="min-w-0">
        <div className="flex items-center gap-1.5 text-sm font-medium text-foreground">
          <ModifiedDot show={!!modified} label={`${label} differs from default`} />
          {label}
        </div>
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
        "relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full border-2 border-transparent transition-all",
        checked
          ? "bg-primary shadow-[0_0_8px_oklch(0.83_0.14_95/40%)]"
          : "bg-muted opacity-70"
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

/**
 * Native <select> wrapped with a custom ChevronDown icon overlay.
 * Uses `appearance-none` to hide the browser's default dropdown arrow
 * so the gold-tinted chevron is always visible and on-brand.
 */
function SelectWithChevron({
  value,
  onChange,
  options,
}: {
  value: string;
  onChange: (v: string) => void;
  options: ReadonlyArray<{ value: string; label: string }>;
}) {
  return (
    <div className="relative">
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="appearance-none rounded-lg border border-border/60 bg-background py-1.5 pl-3 pr-9 text-sm font-medium text-foreground transition-colors focus:border-primary/50 focus:outline-none focus:ring-2 focus:ring-primary/30"
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>{o.label}</option>
        ))}
      </select>
      <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-primary/70" />
    </div>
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

/* ─── Compact Mode Preview ─── */

/**
 * Small visual comparison showing how "compact mode" would look compared to
 * the regular card size. Two mini poster cards side-by-side with labels —
 * purely informational so users can see the difference before any future
 * toggle is wired up.
 */
function CompactModePreview() {
  return (
    <div className="mt-4 rounded-lg border border-border/60 bg-background/40 p-4">
      <div className="mb-3 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-muted-foreground">
        <Palette className="h-3.5 w-3.5 text-primary" />
        Card Density Preview
      </div>
      <div className="grid grid-cols-2 gap-4">
        {/* Regular size */}
        <div>
          <div className="mb-1.5 text-[10px] font-bold uppercase tracking-wider text-primary/80">
            Regular
          </div>
          <div className="overflow-hidden rounded-lg border border-border/60 bg-card shadow-sm">
            <div className="aspect-[2/3] bg-gradient-to-br from-primary/30 via-card to-card" />
            <div className="space-y-1 p-2">
              <div className="h-2 w-3/4 rounded-full bg-foreground/30" />
              <div className="h-1.5 w-1/2 rounded-full bg-muted-foreground/40" />
            </div>
          </div>
        </div>
        {/* Compact size */}
        <div>
          <div className="mb-1.5 text-[10px] font-bold uppercase tracking-wider text-primary/80">
            Compact
          </div>
          <div className="overflow-hidden rounded-md border border-border/60 bg-card shadow-sm" style={{ transform: "scale(0.82)", transformOrigin: "top left", width: "122%" }}>
            <div className="aspect-[2/3] bg-gradient-to-br from-primary/30 via-card to-card" />
            <div className="space-y-0.5 p-1.5">
              <div className="h-1.5 w-3/4 rounded-full bg-foreground/30" />
              <div className="h-1 w-1/2 rounded-full bg-muted-foreground/40" />
            </div>
          </div>
        </div>
      </div>
      <p className="mt-3 text-[10px] text-muted-foreground/70">
        Compact mode shrinks poster cards by ~18% so more titles fit per row —
        great for dense catalogs. (Coming soon)
      </p>
    </div>
  );
}

/* ─── TMDB Integration ─── */

/**
 * Self-contained body that lets the user paste a TMDB API key (stored
 * AES-256-GCM encrypted in the AppSetting table), test the connection, and
 * remove the key. When a key is present, search & details use live TMDB data;
 * otherwise the built-in 38-title catalog is used.
 */
function TMDBIntegrationBody() {
  const [live, setLive] = React.useState<boolean | null>(null);
  const [masked, setMasked] = React.useState<string>("");
  const [source, setSource] = React.useState<string>("");
  const [apiKeyInput, setApiKeyInput] = React.useState("");
  const [showKey, setShowKey] = React.useState(false);
  const [saving, setSaving] = React.useState(false);
  const [testing, setTesting] = React.useState(false);
  const [removing, setRemoving] = React.useState(false);

  // Pull the current config (configured flag + masked preview) from the server.
  const refresh = React.useCallback(async () => {
    try {
      const res = await fetch("/api/tmdb/config", { method: "GET" });
      if (!res.ok) return;
      const data: unknown = await res.json();
      if (data && typeof data === "object") {
        const d = data as {
          configured?: boolean;
          masked?: string;
          source?: string;
        };
        const configured = !!d.configured;
        setLive(configured);
        setMasked(d.masked || "");
        setSource(d.source || "");
        // Bust the client-side liveness cache so the Search view picks up the
        // change on its next call.
        invalidateLiveModeCache();
      }
    } catch {
      /* network error — leave state as-is */
    }
  }, []);

  React.useEffect(() => {
    refresh();
  }, [refresh]);

  const handleSave = async () => {
    const key = apiKeyInput.trim();
    if (key.length < 10) {
      toast.error("API key looks too short (min 10 characters).");
      return;
    }
    setSaving(true);
    try {
      const res = await fetch("/api/tmdb/config", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ apiKey: key }),
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => ({}))) as { error?: string };
        toast.error(data.error || "Failed to save API key.");
        return;
      }
      setApiKeyInput("");
      setShowKey(false);
      // Refresh the configured-status pill from /api/tmdb/config (GET). This
      // reports whether a key is stored, independent of whether TMDB accepts
      // it — that's the right semantic for the "Status:" pill.
      await refresh();
      // Also force a fresh live-mode probe so the Search view picks up the
      // new key immediately (rather than serving the 5-min cached value).
      await isLiveMode(true);
      toast.success("TMDB API key saved. Click “Test Connection” to verify it works.");
    } finally {
      setSaving(false);
    }
  };

  const handleTest = async () => {
    setTesting(true);
    try {
      // Force a fresh check (bypass the 5-min client cache).
      const ok = await isLiveMode(true);
      if (ok) {
        toast.success("TMDB live mode is working. Search will use live data.");
      } else {
        toast.error("TMDB is not reachable. Check that your API key is valid.");
      }
    } finally {
      setTesting(false);
    }
  };

  const handleRemove = async () => {
    if (!confirm("Remove the stored TMDB API key? Live mode will be disabled.")) return;
    setRemoving(true);
    try {
      const res = await fetch("/api/tmdb/config", { method: "DELETE" });
      if (!res.ok) {
        toast.error("Failed to remove API key.");
        return;
      }
      await refresh();
      await isLiveMode(true);
      toast.success("TMDB API key removed. Using built-in catalog.");
    } finally {
      setRemoving(false);
    }
  };

  return (
    <>
      {/* Live mode status pill */}
      <div className="mb-4 flex items-center gap-2">
        <span className="text-xs font-semibold text-muted-foreground">Status:</span>
        <span
          className={cn(
            "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider",
            live
              ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-500"
              : live === false
                ? "border-border/60 bg-muted/40 text-muted-foreground"
                : "border-amber-500/40 bg-amber-500/10 text-amber-500"
          )}
        >
          {live && (
            <>
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-500 opacity-75" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
              </span>
              Live mode active
            </>
          )}
          {live === false && (
            <>
              <Database className="h-3 w-3" />
              Catalog mode (no key)
            </>
          )}
          {live === null && "Checking…"}
        </span>
        {live && source && (
          <span className="text-[11px] text-muted-foreground">
            via {source === "env" ? "environment variable" : "stored key"}
            {masked && ` (${masked})`}
          </span>
        )}
      </div>

      <p className="text-xs text-muted-foreground">
        When enabled, search and details use live TMDB data. Without a key, the
        built-in 38-title catalog is used. Get a free API key at{" "}
        <a
          href="https://www.themoviedb.org/settings/api"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-0.5 font-semibold text-primary hover:underline"
        >
          themoviedb.org
          <ExternalLink className="h-3 w-3" />
        </a>.
      </p>

      {/* API key input row */}
      <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <KeyRound className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <input
            type={showKey ? "text" : "password"}
            value={apiKeyInput}
            onChange={(e) => setApiKeyInput(e.target.value)}
            placeholder="Paste your TMDB API key (v3 auth)…"
            autoComplete="off"
            spellCheck={false}
            className="h-10 w-full rounded-lg border border-border/60 bg-background pl-9 pr-10 text-sm font-medium text-foreground placeholder:text-muted-foreground focus:border-primary/50 focus:outline-none"
          />
          <button
            type="button"
            onClick={() => setShowKey((v) => !v)}
            className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-1 text-muted-foreground hover:text-foreground"
            aria-label={showKey ? "Hide API key" : "Show API key"}
          >
            {showKey ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </button>
        </div>
        <button
          onClick={handleSave}
          disabled={saving || apiKeyInput.trim().length < 10}
          className={cn(
            "inline-flex items-center justify-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-sm font-bold text-primary-foreground transition-colors hover:bg-primary/90",
            (saving || apiKeyInput.trim().length < 10) && "cursor-not-allowed opacity-50"
          )}
        >
          {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}
          Save Key
        </button>
      </div>

      {/* Action buttons */}
      <div className="mt-3 flex flex-wrap gap-2">
        <button
          onClick={handleTest}
          disabled={testing || live === null}
          className={cn(
            "inline-flex items-center gap-2 rounded-lg border border-border/60 bg-card px-4 py-2 text-sm font-semibold hover:bg-accent",
            (testing || live === null) && "cursor-not-allowed opacity-50"
          )}
        >
          {testing ? <Loader2 className="h-4 w-4 animate-spin" /> : <Zap className="h-4 w-4 text-primary" />}
          Test Connection
        </button>
        <button
          onClick={handleRemove}
          disabled={removing || !live}
          className={cn(
            "inline-flex items-center gap-2 rounded-lg border border-destructive/30 bg-destructive/5 px-4 py-2 text-sm font-semibold text-destructive hover:bg-destructive/10",
            (removing || !live) && "cursor-not-allowed opacity-50"
          )}
        >
          {removing ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
          Remove Key
        </button>
      </div>

      <div className="mt-3 rounded-md bg-primary/5 px-3 py-2 text-[11px] text-muted-foreground">
        <Info className="mr-1 inline h-3 w-3 text-primary" />
        The key is stored AES-256-GCM encrypted in the local SQLite database and
        is never returned in clear text. You can also set{" "}
        <code className="rounded bg-muted/60 px-1 py-0.5 text-[10px] font-mono">CORSAIR_TMDB_KEY</code>{" "}
        in the server environment to enable live mode without pasting a key here.
      </div>
    </>
  );
}
