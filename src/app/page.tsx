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
import { WatchPartyView } from "@/views/watchparty-view";
import { StatsView } from "@/views/stats-view";
import { useEffect } from "react";

export default function Home() {
  const view = useNav((s) => s.view);

  // Scroll to top on view change
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });
  }, [view]);

  const renderView = () => {
    switch (view) {
      case "home":
        return <HomeView />;
      case "detail":
        return <DetailView />;
      case "search":
        return <SearchView />;
      case "browse":
        return <BrowseView />;
      case "watchlist":
        return <WatchlistView />;
      case "settings":
        return <SettingsView />;
      case "sources":
        return <SourcesView />;
      case "debrid":
        return <DebridView />;
      case "security":
        return <SecurityView />;
      case "watchparty":
        return <WatchPartyView />;
      case "stats":
        return <StatsView />;
      default:
        return <HomeView />;
    }
  };

  return (
    <AppShell viewKey={view}>
      {renderView()}
    </AppShell>
  );
}
