"use client";

import * as React from "react";
import { useNav } from "@/lib/store";
import type { ViewKey } from "@/lib/types";

interface Shortcut {
  key: string;
  description: string;
  action: () => void;
  global?: boolean;
}

/**
 * Global keyboard shortcuts for Corsair.
 *   g h  → Home
 *   g b  → Browse
 *   g s  → Search
 *   g w  → Watchlist
 *   g o  → Sources
 *   g d  → Debrid
 *   g x  → Security
 *   /    → Focus search
 *   Esc  → Go back / close
 *   ?    → Toggle shortcuts help
 */
export function useKeyboardShortcuts() {
  const setView = useNav((s) => s.setView);
  const [showHelp, setShowHelp] = React.useState(false);
  const lastKeyRef = React.useRef<string>("");
  const lastTimeRef = React.useRef<number>(0);

  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      const isTyping =
        target.tagName === "INPUT" ||
        target.tagName === "TEXTAREA" ||
        target.isContentEditable;

      // Escape always works
      if (e.key === "Escape") {
        if (showHelp) {
          setShowHelp(false);
          return;
        }
        if (isTyping) {
          (target as HTMLElement).blur();
          return;
        }
        setView("home");
        return;
      }

      // Help toggle
      if (e.key === "?" && !isTyping) {
        e.preventDefault();
        setShowHelp((s) => !s);
        return;
      }

      // "/" focuses search (unless already typing)
      if (e.key === "/" && !isTyping) {
        e.preventDefault();
        setView("search");
        return;
      }

      if (isTyping) return;

      // "g" prefix navigation (g h, g b, etc.)
      const now = Date.now();
      if (e.key === "g" && now - lastTimeRef.current > 1500) {
        lastKeyRef.current = "g";
        lastTimeRef.current = now;
        return;
      }
      if (lastKeyRef.current === "g" && now - lastTimeRef.current < 1500) {
        const map: Record<string, ViewKey> = {
          h: "home",
          b: "browse",
          s: "search",
          w: "watchlist",
          o: "sources",
          d: "debrid",
          x: "security",
          t: "settings",
        };
        const v = map[e.key.toLowerCase()];
        if (v) {
          e.preventDefault();
          setView(v);
        }
        lastKeyRef.current = "";
        return;
      }

      // Single-key: digit jumps to hero slide (handled in hero), arrows scroll rails
    };

    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [setView, showHelp]);

  return { showHelp, setShowHelp };
}

export const SHORTCUTS_LIST: { keys: string; desc: string }[] = [
  { keys: "g h", desc: "Go to Home" },
  { keys: "g b", desc: "Go to Browse" },
  { keys: "g s", desc: "Go to Search" },
  { keys: "g w", desc: "Go to Watchlist" },
  { keys: "g o", desc: "Stream Sources" },
  { keys: "g d", desc: "Debrid Manager" },
  { keys: "g x", desc: "Security Audit" },
  { keys: "g t", desc: "Settings" },
  { keys: "/", desc: "Focus Search" },
  { keys: "Esc", desc: "Back / Close" },
  { keys: "?", desc: "Toggle this help" },
];
