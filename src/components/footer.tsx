"use client";

import { Anchor, Github, ShieldCheck, Server, Heart, Keyboard, Twitter, MessageCircle, Tag } from "lucide-react";
import { useNav } from "@/lib/store";

const APP_VERSION = "v2.0 · console";

const SOCIALS = [
  { label: "GitHub", icon: Github, href: "#" },
  { label: "X / Twitter", icon: Twitter, href: "#" },
  { label: "Discord", icon: MessageCircle, href: "#" },
];

export function Footer({ onShortcuts }: { onShortcuts?: () => void }) {
  const setView = useNav((s) => s.setView);
  return (
    <footer className="mt-auto border-t border-primary/20 bg-card/40">
      <div className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          <div className="sm:col-span-2 lg:col-span-1">
            <div className="flex items-center gap-2">
              <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-primary text-primary-foreground">
                <Anchor className="h-3.5 w-3.5" />
              </div>
              <span className="text-sm font-extrabold tracking-tight">Corsair</span>
              <span className="ml-1 inline-flex items-center gap-1 rounded-full border border-primary/30 bg-primary/10 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-primary">
                <Tag className="h-2.5 w-2.5" />
                {APP_VERSION}
              </span>
            </div>
            <p className="mt-2 max-w-xs text-[11px] leading-relaxed text-muted-foreground">
              A self-hostable, console-style streaming application. Aggregate embed
              providers, open-source scrapers, and your own debrid accounts — no
              middlemen, no ads in the native player.
            </p>
          </div>

          <div>
            <h4 className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
              Discover
            </h4>
            <ul className="mt-2 space-y-1.5 text-xs">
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
            <h4 className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
              Console
            </h4>
            <ul className="mt-2 space-y-1.5 text-xs">
              <li>
                <button onClick={() => setView("sources")} className="flex items-center gap-1.5 text-muted-foreground transition-colors hover:text-primary">
                  <Server className="h-3 w-3" /> Stream Sources
                </button>
              </li>
              <li>
                <button onClick={() => setView("debrid")} className="flex items-center gap-1.5 text-muted-foreground transition-colors hover:text-primary">
                  <Anchor className="h-3 w-3" /> Debrid Manager
                </button>
              </li>
              <li>
                <button onClick={() => setView("security")} className="flex items-center gap-1.5 text-muted-foreground transition-colors hover:text-primary">
                  <ShieldCheck className="h-3 w-3" /> Security Audit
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
            <h4 className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
              Architecture
            </h4>
            <ul className="mt-2 space-y-1.5 text-[11px] text-muted-foreground">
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

        <div className="mt-6 flex flex-col items-center justify-between gap-3 border-t border-border/60 pt-4 sm:flex-row">
          <p className="text-[11px] text-muted-foreground">
            © {new Date().getFullYear()} Corsair · For educational use only. Use with
            content you have the rights to stream.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-4 text-[11px] text-muted-foreground">
            <span className="flex items-center gap-1.5">
              <ShieldCheck className="h-3 w-3 text-primary" /> AES-256-GCM at rest
            </span>
            {onShortcuts && (
              <button
                onClick={onShortcuts}
                className="flex items-center gap-1.5 transition-colors hover:text-primary"
              >
                <Keyboard className="h-3 w-3" /> Shortcuts
                <kbd className="rounded border border-border/60 bg-muted px-1 py-0.5 font-mono text-[8px]">?</kbd>
              </button>
            )}
            <span className="hidden h-3 w-px bg-border/60 sm:inline-block" />
            {/* Social / quick-action icons */}
            <div className="flex items-center gap-1">
              {SOCIALS.map(({ label, icon: Icon, href }) => (
                <a
                  key={label}
                  href={href}
                  aria-label={label}
                  title={label}
                  className="flex h-7 w-7 items-center justify-center rounded-md border border-border/60 bg-card/40 text-muted-foreground transition-all hover:-translate-y-0.5 hover:border-primary/40 hover:bg-primary/10 hover:text-primary"
                >
                  <Icon className="h-3.5 w-3.5" />
                </a>
              ))}
            </div>
            <span className="flex items-center gap-1">
              Built with <Heart className="h-2.5 w-2.5 fill-primary text-primary" /> on Next.js
            </span>
          </div>
        </div>
      </div>
    </footer>
  );
}
