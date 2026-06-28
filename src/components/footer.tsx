"use client";

import { Anchor, Github, ShieldCheck, Server, Heart, Keyboard } from "lucide-react";
import { useNav } from "@/lib/store";

export function Footer({ onShortcuts }: { onShortcuts?: () => void }) {
  const setView = useNav((s) => s.setView);
  return (
    <footer className="mt-auto border-t border-border/60 bg-card/40">
      <div className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
          <div className="sm:col-span-2 lg:col-span-1">
            <div className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
                <Anchor className="h-4 w-4" />
              </div>
              <span className="text-base font-extrabold tracking-tight">Corsair</span>
            </div>
            <p className="mt-3 max-w-xs text-xs leading-relaxed text-muted-foreground">
              A self-hostable, console-style streaming application. Aggregate embed
              providers, open-source scrapers, and your own debrid accounts — no
              middlemen, no ads in the native player.
            </p>
          </div>

          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
              Discover
            </h4>
            <ul className="mt-3 space-y-2 text-sm">
              <li>
                <button onClick={() => setView("home")} className="text-muted-foreground transition-colors hover:text-primary">
                  Home
                </button>
              </li>
              <li>
                <button onClick={() => setView("browse")} className="text-muted-foreground transition-colors hover:text-primary">
                  Browse Catalog
                </button>
              </li>
              <li>
                <button onClick={() => setView("search")} className="text-muted-foreground transition-colors hover:text-primary">
                  Search
                </button>
              </li>
              <li>
                <button onClick={() => setView("watchlist")} className="text-muted-foreground transition-colors hover:text-primary">
                  My Watchlist
                </button>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
              Console
            </h4>
            <ul className="mt-3 space-y-2 text-sm">
              <li>
                <button onClick={() => setView("sources")} className="flex items-center gap-1.5 text-muted-foreground transition-colors hover:text-primary">
                  <Server className="h-3.5 w-3.5" /> Stream Sources
                </button>
              </li>
              <li>
                <button onClick={() => setView("debrid")} className="flex items-center gap-1.5 text-muted-foreground transition-colors hover:text-primary">
                  <Anchor className="h-3.5 w-3.5" /> Debrid Manager
                </button>
              </li>
              <li>
                <button onClick={() => setView("security")} className="flex items-center gap-1.5 text-muted-foreground transition-colors hover:text-primary">
                  <ShieldCheck className="h-3.5 w-3.5" /> Security Audit
                </button>
              </li>
              <li>
                <button onClick={() => setView("settings")} className="text-muted-foreground transition-colors hover:text-primary">
                  Settings
                </button>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
              Architecture
            </h4>
            <ul className="mt-3 space-y-2 text-xs text-muted-foreground">
              <li className="flex items-start gap-1.5">
                <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-primary" />
                Embed API → iframe Player
              </li>
              <li className="flex items-start gap-1.5">
                <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-primary" />
                OS Scraper → Native HLS Player
              </li>
              <li className="flex items-start gap-1.5">
                <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-primary" />
                Debrid API → Direct Stream / Download
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-8 flex flex-col items-center justify-between gap-3 border-t border-border/60 pt-6 sm:flex-row">
          <p className="text-xs text-muted-foreground">
            © {new Date().getFullYear()} Corsair · For educational use only. Use with
            content you have the rights to stream.
          </p>
          <div className="flex items-center gap-4 text-xs text-muted-foreground">
            <span className="flex items-center gap-1.5">
              <ShieldCheck className="h-3.5 w-3.5 text-primary" /> AES-256-GCM at rest
            </span>
            {onShortcuts && (
              <button
                onClick={onShortcuts}
                className="flex items-center gap-1.5 transition-colors hover:text-primary"
              >
                <Keyboard className="h-3.5 w-3.5" /> Shortcuts
                <kbd className="rounded border border-border/60 bg-muted px-1 py-0.5 font-mono text-[9px]">?</kbd>
              </button>
            )}
            <a
              href="https://github.com"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1.5 transition-colors hover:text-primary"
            >
              <Github className="h-3.5 w-3.5" /> Open Source
            </a>
            <span className="flex items-center gap-1">
              Built with <Heart className="h-3 w-3 fill-primary text-primary" /> on Next.js
            </span>
          </div>
        </div>
      </div>
    </footer>
  );
}
