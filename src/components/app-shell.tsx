"use client";

import * as React from "react";
import { Sidebar } from "./sidebar";
import { Topbar } from "./topbar";
import { Footer } from "./footer";
import { rehydrateApp } from "@/lib/store";
import { useKeyboardShortcuts } from "@/hooks/use-keyboard-shortcuts";
import { ShortcutsHelp } from "./shortcuts-help";

export function AppShell({ children }: { children: React.ReactNode }) {
  const [menuOpen, setMenuOpen] = React.useState(false);
  const { showHelp, setShowHelp } = useKeyboardShortcuts();

  // Rehydrate persisted state (watchlist/history/prefs) after mount to avoid
  // SSR/CSR hydration mismatches.
  React.useEffect(() => {
    rehydrateApp();
  }, []);

  return (
    <div className="min-h-screen bg-background">
      <Sidebar open={menuOpen} onClose={() => setMenuOpen(false)} />
      <div className="flex min-h-screen flex-col lg:pl-72">
        <Topbar onMenu={() => setMenuOpen(true)} onShortcuts={() => setShowHelp(true)} />
        <main className="flex-1">{children}</main>
        <Footer onShortcuts={() => setShowHelp(true)} />
      </div>
      <ShortcutsHelp open={showHelp} onClose={() => setShowHelp(false)} />
    </div>
  );
}
