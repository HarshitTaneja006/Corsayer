"use client";

/**
 * ShortcutsCustomizer — a self-contained panel that lets users view and
 * customize Corsair's keyboard shortcuts.
 *
 * Renders a list of all customizable shortcuts (sourced from a stable
 * BINDINGS table that mirrors the existing `useKeyboardShortcuts` hook +
 * the spec's "Stats / Watch Party" actions). Each row shows the action
 * description + a font-mono Badge with the current key combo + a "Change"
 * button. Clicking "Change" enters a "listening" mode where the next key
 * press (or 2-key chord within 1000ms) is captured as the new binding.
 *
 * Custom bindings are persisted to `localStorage["corsair-shortcut-bindings"]`
 * as a JSON object: `{ [actionId]: "keyCombo" }`. The hook itself is NOT
 * modified — we just expose `getCustomBindings()` so a future hook upgrade
 * can read the overrides.
 *
 * The component is intentionally self-contained: no props, no store reads,
 * no parent wiring required. Drop it into any view (e.g. Settings) and it
 * "just works".
 */

import * as React from "react";
import {
  Keyboard,
  RotateCcw,
  Check,
  X,
  Home,
  Compass,
  Search,
  Bookmark,
  BarChart3,
  Users,
  Server,
  Cloud,
  ShieldCheck,
  Settings as SettingsIcon,
  HelpCircle,
  CornerDownLeft,
  ArrowLeft,
} from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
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
import { cn } from "@/lib/utils";
import { toast } from "sonner";

/* ──────────────────────────────────────────────────────────────────────────
 * Bindings table — the source of truth for what shortcuts exist.
 *
 * Each entry has:
 *   - actionId:  stable identifier (used as the localStorage key).
 *   - desc:      human-readable action name.
 *   - defaultKeys: the combo the existing `useKeyboardShortcuts` hook ships
 *                  with. Used when no custom override is present.
 *   - icon:      lucide icon for the row.
 *   - category:  "navigation" | "global" — used to group rows visually.
 *
 * The defaults match the existing hook's `SHORTCUTS_LIST` (so the panel's
 * initial state matches what users see when they press `?`). For views not
 * yet wired in the hook (stats, watchparty), we pick sensible "g <letter>"
 * combos that don't collide with existing ones.
 * ────────────────────────────────────────────────────────────────────────── */

type ShortcutCategory = "navigation" | "global";

interface ShortcutBinding {
  actionId: string;
  desc: string;
  defaultKeys: string;
  icon: React.ComponentType<{ className?: string }>;
  category: ShortcutCategory;
}

const BINDINGS: ShortcutBinding[] = [
  // Navigation (g-prefix chords in the default hook)
  { actionId: "go-home",       desc: "Go to Home",        defaultKeys: "g h", icon: Home,         category: "navigation" },
  { actionId: "go-browse",     desc: "Go to Browse",      defaultKeys: "g b", icon: Compass,      category: "navigation" },
  { actionId: "go-search",     desc: "Go to Search",      defaultKeys: "g s", icon: Search,       category: "navigation" },
  { actionId: "go-watchlist",  desc: "Go to Watchlist",   defaultKeys: "g w", icon: Bookmark,     category: "navigation" },
  { actionId: "go-stats",      desc: "Go to Stats",       defaultKeys: "g a", icon: BarChart3,    category: "navigation" },
  { actionId: "go-watchparty", desc: "Go to Watch Party", defaultKeys: "g p", icon: Users,        category: "navigation" },
  { actionId: "go-sources",    desc: "Go to Sources",     defaultKeys: "g o", icon: Server,       category: "navigation" },
  { actionId: "go-debrid",     desc: "Go to Debrid",      defaultKeys: "g d", icon: Cloud,        category: "navigation" },
  { actionId: "go-security",   desc: "Go to Security",    defaultKeys: "g x", icon: ShieldCheck,  category: "navigation" },
  { actionId: "go-settings",   desc: "Go to Settings",    defaultKeys: "g t", icon: SettingsIcon, category: "navigation" },
  // Global single-key shortcuts
  { actionId: "toggle-help",   desc: "Toggle keyboard help", defaultKeys: "?",      icon: HelpCircle,    category: "global" },
  { actionId: "go-back",       desc: "Go back / close",      defaultKeys: "Escape", icon: ArrowLeft,  category: "global" },
  { actionId: "focus-search",  desc: "Focus search",         defaultKeys: "/",      icon: CornerDownLeft, category: "global" },
];

const STORAGE_KEY = "corsair-shortcut-bindings";
/** Window (ms) during which a second key press is captured as part of a chord. */
const CHORD_WINDOW_MS = 1000;

/* ──────────────────────────────────────────────────────────────────────────
 * Public helper — `getCustomBindings()`.
 *
 * Reads the persisted custom bindings from localStorage. Returns a plain
 * `{ [actionId]: keyCombo }` object (empty when nothing is stored). The
 * existing `useKeyboardShortcuts` hook can read this at startup to overlay
 * custom bindings on top of its defaults — that wiring is intentionally
 * left to a future hook upgrade (per the task spec, we do NOT modify the
 * hook here).
 * ────────────────────────────────────────────────────────────────────────── */
export function getCustomBindings(): Record<string, string> {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
      // Sanitize: keep only string→string entries.
      const out: Record<string, string> = {};
      for (const [k, v] of Object.entries(parsed as Record<string, unknown>)) {
        if (typeof v === "string" && v.length > 0) out[k] = v;
      }
      return out;
    }
  } catch {
    /* localStorage unavailable or JSON corrupt — return empty */
  }
  return {};
}

/** Persist custom bindings to localStorage. No-op on the server. */
function saveCustomBindings(bindings: Record<string, string>): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(bindings));
  } catch {
    /* storage may be unavailable (private mode / quota) — swallow */
  }
}

/**
 * Normalize a pressed key into a stable, display-friendly string.
 *  - Letters → lowercase (so "H" becomes "h")
 *  - "Escape" → "Escape"
 *  - Special: " ", "ArrowUp", etc. → humanized
 */
function normalizeKey(raw: string): string {
  if (raw === " ") return "Space";
  if (raw === "Escape") return "Escape";
  if (raw === "?") return "?";
  if (raw === "/") return "/";
  if (raw.length === 1) return raw.toLowerCase();
  // Multi-char names like "ArrowUp", "Enter", "Backspace" — keep as-is.
  return raw;
}

/** Pretty-print a key combo for display in a Badge. */
function formatCombo(combo: string): string {
  return combo
    .split(" ")
    .map(normalizeKey)
    .join(" ");
}

/* ──────────────────────────────────────────────────────────────────────────
 * ShortcutsCustomizer component
 * ────────────────────────────────────────────────────────────────────────── */

export function ShortcutsCustomizer() {
  // Mounted guard so we don't read localStorage during SSR.
  const [mounted, setMounted] = React.useState(false);
  React.useEffect(() => setMounted(true), []);

  // Custom bindings overlay (actionId → keyCombo string).
  const [custom, setCustom] = React.useState<Record<string, string>>({});

  // The actionId currently in "listening" mode (null = not listening).
  const [listeningId, setListeningId] = React.useState<string | null>(null);
  // First key of a chord, captured while waiting for the second.
  const firstKeyRef = React.useRef<string | null>(null);
  const chordTimerRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);

  // Reset-confirm dialog state.
  const [resetOpen, setResetOpen] = React.useState(false);

  // Load persisted custom bindings on mount.
  React.useEffect(() => {
    setCustom(getCustomBindings());
  }, []);

  /** Commit a new binding for `actionId`, checking for conflicts. */
  const commitBinding = React.useCallback(
    (actionId: string, combo: string) => {
      setCustom((prev) => {
        // Conflict check: another action already uses this combo.
        const conflict = BINDINGS.find((b) => {
          if (b.actionId === actionId) return false;
          const otherKeys = prev[b.actionId] ?? b.defaultKeys;
          return otherKeys === combo;
        });
        if (conflict) {
          toast.error(`"${formatCombo(combo)}" is already used by "${conflict.desc}".`, {
            description: "Pick a different key combo.",
          });
          return prev; // no change
        }
        const next = { ...prev, [actionId]: combo };
        saveCustomBindings(next);
        toast.success(`Shortcut updated`, {
          description: `${BINDINGS.find((b) => b.actionId === actionId)?.desc} → ${formatCombo(combo)}`,
        });
        return next;
      });
    },
    []
  );

  // ─── Listening-mode key capture ──────────────────────────────────────
  React.useEffect(() => {
    if (!listeningId) return;

    const clearChord = () => {
      if (chordTimerRef.current) {
        clearTimeout(chordTimerRef.current);
        chordTimerRef.current = null;
      }
      firstKeyRef.current = null;
    };

    const onKey = (e: KeyboardEvent) => {
      // Always prevent default while listening — we're capturing raw keys.
      e.preventDefault();
      e.stopPropagation();

      // Escape cancels listening mode without changing the binding.
      if (e.key === "Escape") {
        clearChord();
        setListeningId(null);
        return;
      }

      const key = normalizeKey(e.key);

      // If we already have a first key and this is a second press within the
      // chord window, finalize a 2-key combo.
      if (firstKeyRef.current && chordTimerRef.current) {
        const combo = `${firstKeyRef.current} ${key}`;
        clearChord();
        commitBinding(listeningId, combo);
        setListeningId(null);
        return;
      }

      // First key of a potential chord. If it's a single-letter key (length 1),
      // start the chord window and wait for a possible second key. Otherwise
      // (multi-char keys like "Enter", "ArrowUp", or symbols like "?", "/"),
      // commit immediately as a single-key shortcut.
      if (key.length === 1 && /[a-z0-9]/i.test(key)) {
        firstKeyRef.current = key;
        chordTimerRef.current = setTimeout(() => {
          // Timeout: commit the single key as the binding.
          if (firstKeyRef.current) {
            commitBinding(listeningId, firstKeyRef.current);
            firstKeyRef.current = null;
          }
          setListeningId(null);
        }, CHORD_WINDOW_MS);
      } else {
        // Symbol / multi-char key — single-key shortcut.
        clearChord();
        commitBinding(listeningId, key);
        setListeningId(null);
      }
    };

    window.addEventListener("keydown", onKey, { capture: true });
    return () => {
      window.removeEventListener("keydown", onKey, { capture: true });
      clearChord();
    };
  }, [listeningId, commitBinding]);

  /** Reset a single shortcut to its default. */
  const resetOne = React.useCallback((actionId: string) => {
    setCustom((prev) => {
      if (!(actionId in prev)) return prev;
      const next = { ...prev };
      delete next[actionId];
      saveCustomBindings(next);
      return next;
    });
    toast.success("Shortcut reset to default.");
  }, []);

  /** Reset all shortcuts to defaults. */
  const resetAll = React.useCallback(() => {
    setCustom({});
    saveCustomBindings({});
    setResetOpen(false);
    toast.success("All shortcuts reset to defaults.");
  }, []);

  // Group shortcuts by category for visual sectioning.
  const navBindings = BINDINGS.filter((b) => b.category === "navigation");
  const globalBindings = BINDINGS.filter((b) => b.category === "global");

  const renderRow = (b: ShortcutBinding) => {
    const currentKeys = custom[b.actionId] ?? b.defaultKeys;
    const isCustom = b.actionId in custom;
    const isListening = listeningId === b.actionId;
    const Icon = b.icon;

    return (
      <div
        key={b.actionId}
        className={cn(
          "flex items-center justify-between gap-3 rounded-lg border border-border/50 bg-card/40 px-3 py-2.5 transition-colors",
          isListening && "border-primary/60 bg-primary/5 ring-1 ring-primary/30"
        )}
      >
        <div className="flex min-w-0 items-center gap-3">
          <span
            className={cn(
              "inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md ring-1 transition-colors",
              isListening
                ? "bg-primary/20 text-primary ring-primary/40"
                : "bg-muted/40 text-muted-foreground ring-border/60"
            )}
          >
            <Icon className="h-4 w-4" />
          </span>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="truncate text-sm font-semibold text-foreground">
                {b.desc}
              </span>
              {isCustom && (
                <TooltipProvider delayDuration={200}>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <span className="inline-flex h-1.5 w-1.5 rounded-full bg-primary" aria-label="Customized" />
                    </TooltipTrigger>
                    <TooltipContent side="top">Customized</TooltipContent>
                  </Tooltip>
                </TooltipProvider>
              )}
            </div>
            <div className="mt-0.5 text-[11px] text-muted-foreground">
              Default: <span className="font-mono">{formatCombo(b.defaultKeys)}</span>
            </div>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          {isListening ? (
            <>
              {/* Listening pulse + "Press a key…" overlay */}
              <span className="inline-flex items-center gap-1.5 rounded-md border border-primary/40 bg-primary/10 px-2.5 py-1 text-xs font-semibold text-primary">
                <span className="relative flex h-2 w-2">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-primary opacity-75" />
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-primary" />
                </span>
                Press a key…
              </span>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setListeningId(null)}
                aria-label="Cancel"
              >
                <X className="h-3.5 w-3.5" />
              </Button>
            </>
          ) : (
            <>
              <Badge variant="outline" className="font-mono text-xs">
                {formatCombo(currentKeys).split(" ").map((k, i, arr) => (
                  <span key={i} className="flex items-center gap-1">
                    {i > 0 && <span className="text-muted-foreground">+</span>}
                    <span>{k}</span>
                    {i === arr.length - 1 && isCustom && (
                      <Check className="ml-0.5 h-2.5 w-2.5 text-primary" />
                    )}
                  </span>
                ))}
              </Badge>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  setListeningId(b.actionId);
                }}
                className="h-7 px-2 text-xs"
              >
                Change
              </Button>
              {isCustom && (
                <TooltipProvider delayDuration={200}>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => resetOne(b.actionId)}
                        className="h-7 w-7 p-0"
                        aria-label={`Reset ${b.desc} to default`}
                      >
                        <RotateCcw className="h-3 w-3" />
                      </Button>
                    </TooltipTrigger>
                    <TooltipContent side="top">Reset to default</TooltipContent>
                  </Tooltip>
                </TooltipProvider>
              )}
            </>
          )}
        </div>
      </div>
    );
  };

  // SSR-safe placeholder — the panel reads localStorage on mount, so we render
  // a minimal skeleton during SSR to avoid hydration mismatches.
  if (!mounted) {
    return (
      <Card className="border-border/60">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Keyboard className="h-4 w-4 text-primary" /> Keyboard Shortcuts
          </CardTitle>
          <CardDescription>Customize your keyboard shortcuts.</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            {BINDINGS.slice(0, 4).map((b) => (
              <div
                key={b.actionId}
                className="h-12 animate-pulse rounded-lg bg-muted/30"
              />
            ))}
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="border-border/60">
      <CardHeader>
        <div className="flex items-start justify-between gap-3">
          <div>
            <CardTitle className="flex items-center gap-2 text-base">
              <Keyboard className="h-4 w-4 text-primary" /> Keyboard Shortcuts
            </CardTitle>
            <CardDescription>
              Customize your keyboard shortcuts. Click <span className="font-semibold text-foreground">Change</span> then
              press the keys you want to use. Press <kbd className="rounded border border-border/60 bg-muted px-1.5 py-0.5 font-mono text-[10px]">Esc</kbd> to cancel.
            </CardDescription>
          </div>
          <TooltipProvider delayDuration={200}>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setResetOpen(true)}
                  disabled={Object.keys(custom).length === 0}
                  className="shrink-0"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Reset all</span>
                </Button>
              </TooltipTrigger>
              <TooltipContent side="top">
                {Object.keys(custom).length === 0
                  ? "No custom shortcuts to reset"
                  : `Reset ${Object.keys(custom).length} custom shortcut${Object.keys(custom).length === 1 ? "" : "s"}`}
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
        </div>
      </CardHeader>

      <CardContent className="space-y-5">
        {/* Navigation section */}
        <section>
          <h3 className="mb-2 text-[11px] font-bold uppercase tracking-[0.18em] text-muted-foreground">
            Navigation
          </h3>
          <div className="space-y-1.5">
            {navBindings.map(renderRow)}
          </div>
        </section>

        {/* Global section */}
        <section>
          <h3 className="mb-2 text-[11px] font-bold uppercase tracking-[0.18em] text-muted-foreground">
            Global
          </h3>
          <div className="space-y-1.5">
            {globalBindings.map(renderRow)}
          </div>
        </section>

        {/* Footer hint */}
        <p className="border-t border-border/60 pt-3 text-xs text-muted-foreground">
          Custom bindings are saved to your browser and persist across sessions.
          They will take effect the next time the keyboard shortcuts hook is
          upgraded to read them.
        </p>
      </CardContent>

      {/* Reset-all confirmation dialog */}
      <AlertDialog open={resetOpen} onOpenChange={setResetOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Reset all shortcuts to defaults?</AlertDialogTitle>
            <AlertDialogDescription>
              This will clear all {Object.keys(custom).length} custom shortcut
              {Object.keys(custom).length === 1 ? "" : "s"} you&apos;ve set and
              restore the original Corsair key bindings. This cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={resetAll}
              className="bg-primary text-primary-foreground hover:bg-primary/90"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset all
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Card>
  );
}

export default ShortcutsCustomizer;
