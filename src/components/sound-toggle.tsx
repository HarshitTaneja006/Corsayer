"use client";

import * as React from "react";
import { Volume2, VolumeX } from "lucide-react";
import { isSoundEnabled, setSoundEnabled, playToggle } from "@/lib/sound";
import { cn } from "@/lib/utils";

/**
 * Floating sound-effects toggle (FAB) — bottom-right corner.
 *
 * - Persists choice to localStorage via the sound lib.
 * - Plays a soft `playToggle()` chirp when enabling (so the user gets
 *   immediate audible confirmation that sound is now on).
 * - Reads the persisted flag on mount via useEffect to avoid SSR/CSR
 *   hydration mismatch (server always renders VolumeX = off).
 * - Respects the iOS safe-area inset at the bottom so it doesn't clash
 *   with the home indicator on notched devices.
 */
export function SoundToggle() {
  // Start with `false` so the first render matches SSR (no localStorage).
  // After mount we sync to the persisted value.
  const [on, setOn] = React.useState(false);
  const [mounted, setMounted] = React.useState(false);

  React.useEffect(() => {
    setMounted(true);
    setOn(isSoundEnabled());
  }, []);

  const handleClick = React.useCallback(() => {
    const next = !isSoundEnabled();
    setSoundEnabled(next);
    setOn(next);
    if (next) {
      // Audible confirmation — the toggle chirp itself.
      playToggle();
    }
  }, []);

  return (
    <button
      type="button"
      onClick={handleClick}
      aria-pressed={on}
      aria-label={
        on
          ? "Sound effects on — click to mute"
          : "Sound effects off — click to enable"
      }
      title={
        mounted
          ? on
            ? "Sound effects: On — click to toggle"
            : "Sound effects: Off — click to toggle"
          : "Toggle sound effects"
      }
      style={{
        // Respect the iOS safe-area inset (home indicator) on notched devices.
        bottom: "calc(1.5rem + env(safe-area-inset-bottom, 0px))",
        right: "calc(1.5rem + env(safe-area-inset-right, 0px))",
      }}
      className={cn(
        "fixed z-50 flex h-11 w-11 items-center justify-center rounded-full border backdrop-blur-md transition-all duration-200",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/60 focus-visible:ring-offset-2 focus-visible:ring-offset-background",
        on
          ? "border-primary/60 bg-primary/15 text-primary shadow-lg shadow-primary/20 hover:scale-105 hover:bg-primary/25"
          : "border-border/60 bg-card/60 text-muted-foreground shadow-lg shadow-black/30 hover:scale-105 hover:bg-card/80 hover:text-foreground"
      )}
    >
      {/* Subtle inner ring for a polished glassmorphism look */}
      <span
        aria-hidden
        className={cn(
          "pointer-events-none absolute inset-0 rounded-full ring-1 ring-inset transition-opacity",
          on ? "ring-primary/30 opacity-100" : "ring-white/5 opacity-60"
        )}
      />
      {on ? (
        <Volume2 className="h-5 w-5 relative" />
      ) : (
        <VolumeX className="h-5 w-5 relative" />
      )}
    </button>
  );
}
