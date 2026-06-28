"use client";

import * as React from "react";
import { motion } from "framer-motion";
import {
  Home,
  Compass,
  Search,
  Bookmark,
  Server,
  ShieldCheck,
  Settings,
  Anchor,
  History,
  ChevronLeft,
  Film,
} from "lucide-react";
import { useNav, useApp } from "@/lib/store";
import type { ViewKey } from "@/lib/types";
import { cn } from "@/lib/utils";
import { SmartImage } from "./smart-image";
import { posterUrl } from "@/lib/catalog";

interface NavItem {
  key: ViewKey;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: number;
}

interface NavSection {
  heading: string;
  items: NavItem[];
}

export function Sidebar({ open, onClose }: { open: boolean; onClose: () => void }) {
  const view = useNav((s) => s.view);
  const setView = useNav((s) => s.setView);
  const watchlistCount = useApp((s) => s.watchlist.length);
  const continueCount = useApp((s) => s.continueWatching.length);

  const sections: NavSection[] = [
    {
      heading: "Discover",
      items: [
        { key: "home", label: "Home", icon: Home },
        { key: "browse", label: "Browse", icon: Compass },
        { key: "search", label: "Search", icon: Search },
      ],
    },
    {
      heading: "Library",
      items: [
        { key: "watchlist", label: "Watchlist", icon: Bookmark, badge: watchlistCount },
        { key: "detail", label: "Continue Watching", icon: History, badge: continueCount },
      ],
    },
    {
      heading: "Console",
      items: [
        { key: "sources", label: "Stream Sources", icon: Server },
        { key: "debrid", label: "Debrid Manager", icon: Anchor },
        { key: "security", label: "Security Audit", icon: ShieldCheck },
        { key: "settings", label: "Settings", icon: Settings },
      ],
    },
  ];

  const go = (key: ViewKey) => {
    if (key === "detail") {
      // "Continue Watching" -> go home if nothing; the home page shows continue rail
      setView("home");
    } else {
      setView(key);
    }
    onClose();
  };

  return (
    <>
      {/* Mobile backdrop */}
      {open && (
        <div
          className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm lg:hidden"
          onClick={onClose}
        />
      )}

      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-50 flex w-72 flex-col border-r border-sidebar-border bg-sidebar text-sidebar-foreground transition-transform duration-300 lg:translate-x-0",
          open ? "translate-x-0" : "-translate-x-full"
        )}
      >
        {/* Brand */}
        <div className="flex h-16 shrink-0 items-center gap-3 border-b border-sidebar-border px-5">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-lg shadow-primary/30">
            <Anchor className="h-5 w-5" />
          </div>
          <div className="leading-none">
            <div className="text-base font-extrabold tracking-tight text-foreground">
              Corsair
            </div>
            <div className="text-[10px] font-medium uppercase tracking-[0.18em] text-muted-foreground">
              Streaming Console
            </div>
          </div>
          <button
            onClick={onClose}
            className="ml-auto rounded-md p-1.5 text-muted-foreground hover:bg-accent lg:hidden"
            aria-label="Close menu"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
        </div>

        {/* Nav */}
        <nav className="flex-1 overflow-y-auto px-3 py-4">
          {sections.map((section) => (
            <div key={section.heading} className="mb-5">
              <div className="px-3 pb-2 text-[10px] font-bold uppercase tracking-[0.16em] text-muted-foreground/70">
                {section.heading}
              </div>
              <div className="space-y-0.5">
                {section.items.map((item) => {
                  const active = view === item.key && !(item.key === "detail");
                  const Icon = item.icon;
                  return (
                    <button
                      key={item.key}
                      onClick={() => go(item.key)}
                      className={cn(
                        "group relative flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                        active
                          ? "bg-primary/12 text-primary"
                          : "text-sidebar-foreground/70 hover:bg-sidebar-accent hover:text-foreground"
                      )}
                    >
                      {active && (
                        <motion.span
                          layoutId="sidebar-active"
                          className="absolute left-0 top-1/2 h-5 w-1 -translate-y-1/2 rounded-r-full bg-primary"
                          transition={{ type: "spring", stiffness: 400, damping: 30 }}
                        />
                      )}
                      <Icon className={cn("h-[18px] w-[18px]", active && "text-primary")} />
                      <span className="flex-1 text-left">{item.label}</span>
                      {item.badge ? (
                        <span
                          className={cn(
                            "rounded-full px-1.5 py-0.5 text-[10px] font-bold",
                            active
                              ? "bg-primary text-primary-foreground"
                              : "bg-accent text-muted-foreground"
                          )}
                        >
                          {item.badge}
                        </span>
                      ) : null}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        {/* Continue watching mini card */}
        <ContinueMiniCard />

        {/* Status footer */}
        <div className="border-t border-sidebar-border px-4 py-3">
          <div className="flex items-center gap-2 text-[11px] text-muted-foreground">
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-primary/60" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-primary" />
            </span>
            <span className="font-medium">All systems operational</span>
          </div>
          <div className="mt-1 text-[10px] text-muted-foreground/60">
            v1.0 · Self-hosted · {new Date().getFullYear()}
          </div>
        </div>
      </aside>
    </>
  );
}

function ContinueMiniCard() {
  const continueWatching = useApp((s) => s.continueWatching);
  const openDetail = useNav((s) => s.openDetail);
  const latest = continueWatching[0];

  if (!latest) return null;
  return (
    <div className="mx-3 mb-3">
      <button
        onClick={() => openDetail(latest.id)}
        className="group flex w-full items-center gap-3 rounded-lg border border-sidebar-border bg-sidebar-accent/40 p-2 text-left transition-colors hover:bg-sidebar-accent"
      >
        <div className="relative h-12 w-9 shrink-0 overflow-hidden rounded">
          <SmartImage
            src={posterUrl(latest.posterPath, "w200")}
            alt={latest.title}
            className="h-full w-full object-cover"
          />
        </div>
        <div className="min-w-0 flex-1">
          <div className="truncate text-xs font-semibold text-foreground">
            {latest.title}
          </div>
          <div className="mt-1 h-1 w-full overflow-hidden rounded-full bg-sidebar-border">
            <div
              className="h-full rounded-full bg-primary"
              style={{ width: `${latest.progress}%` }}
            />
          </div>
          <div className="mt-0.5 text-[10px] text-muted-foreground">
            {Math.round(latest.progress)}% ·{" "}
            {latest.season ? `S${latest.season}E${latest.episode}` : "Resume"}
          </div>
        </div>
      </button>
    </div>
  );
}
