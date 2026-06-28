"use client";

import { AppShell } from "@/components/app-shell";
import { useNav } from "@/lib/store";
import { HomeView } from "@/views/home-view";
import { DetailView } from "@/views/detail-view";
import { SearchView } from "@/views/search-view";
import { BrowseView } from "@/views/browse-view";
import { WatchlistView } from "@/views/watchlist-view";
import { SettingsView } from "@/views/settings-view";
import { SourcesView } from "@/views/sources-view";
import { DebridView } from "@/views/debrid-view";
import { SecurityView } from "@/views/security-view";
import { useEffect } from "react";

export default function Home() {
  const view = useNav((s) => s.view);

  // Scroll to top on view change
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });
  }, [view]);

  return (
    <AppShell>
      {view === "home" && <HomeView />}
      {view === "detail" && <DetailView />}
      {view === "search" && <SearchView />}
      {view === "browse" && <BrowseView />}
      {view === "watchlist" && <WatchlistView />}
      {view === "settings" && <SettingsView />}
      {view === "sources" && <SourcesView />}
      {view === "debrid" && <DebridView />}
      {view === "security" && <SecurityView />}
    </AppShell>
  );
}
