"use client";

import * as React from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Sidebar } from "./sidebar";
import { Topbar } from "./topbar";
import { Footer } from "./footer";
import { SoundToggle } from "./sound-toggle";
import { rehydrateApp, useApp } from "@/lib/store";
import { useKeyboardShortcuts } from "@/hooks/use-keyboard-shortcuts";
import { ShortcutsHelp } from "./shortcuts-help";
import { cn } from "@/lib/utils";

export function AppShell({ children, viewKey }: { children: React.ReactNode; viewKey: string }) {
  const [menuOpen, setMenuOpen] = React.useState(false);
  const { showHelp, setShowHelp } = useKeyboardShortcuts();
  const collapsed = useApp((s) => s.sidebarCollapsed);

  // Rehydrate persisted state (watchlist/history/prefs) after mount to avoid
  // SSR/CSR hydration mismatches.
  React.useEffect(() => {
    rehydrateApp();
  }, []);

  // Register the PWA service worker for offline app-shell caching. Failures
  // are swallowed — a missing SW must never break the running app.
  React.useEffect(() => {
    if (typeof window === "undefined" || !("serviceWorker" in navigator)) return;
    const register = () => {
      navigator.serviceWorker.register("/sw.js").catch(() => {
        /* no-op: SW registration is best-effort */
      });
    };
    if (document.readyState === "complete") {
      register();
    } else {
      window.addEventListener("load", register, { once: true });
      return () => window.removeEventListener("load", register);
    }
  }, []);

  return (
    <div className="min-h-screen bg-background">
      <Sidebar open={menuOpen} onClose={() => setMenuOpen(false)} />
      <div className={cn("flex min-h-screen flex-col transition-[padding] duration-300 ease-in-out", collapsed ? "lg:pl-[76px]" : "lg:pl-72")}>
        <Topbar onMenu={() => setMenuOpen(true)} onShortcuts={() => setShowHelp(true)} />
        <main className="flex-1">
          <AnimatePresence mode="wait">
            {/* Opacity-only crossfade: a transform (e.g. y) on this wrapper would
                become the containing block for fixed/sticky descendants inside each
                view (source menus, bottom action bars, sticky sub-headers) and
                mis-anchor them — the cause of app-wide overlay "bleeding". */}
            <motion.div
              key={viewKey}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2, ease: "easeInOut" }}
            >
              {children}
            </motion.div>
          </AnimatePresence>
        </main>
        <Footer onShortcuts={() => setShowHelp(true)} />
      </div>
      <ShortcutsHelp open={showHelp} onClose={() => setShowHelp(false)} />
      <SoundToggle />
    </div>
  );
}
