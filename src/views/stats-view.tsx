"use client";

import * as React from "react";
import { motion } from "framer-motion";
import {
  BarChart3,
  Bookmark,
  History,
  Search,
  Star,
  PieChart,
  Activity,
  Trophy,
  ListChecks,
  Scale,
  Compass,
  Clapperboard,
  Clock,
  Film,
  Tv,
  Sparkles,
} from "lucide-react";
import { useApp, useNav } from "@/lib/store";
import { getTitle, posterUrl } from "@/lib/catalog";
import { SmartImage } from "@/components/smart-image";
import { cn } from "@/lib/utils";

/* ──────────────────────────── helpers ──────────────────────────── */

function timeAgo(ts: number): string {
  const diff = Date.now() - ts;
  const sec = Math.floor(diff / 1000);
  const min = Math.floor(sec / 60);
  const hr = Math.floor(min / 60);
  const day = Math.floor(hr / 24);
  if (sec < 60) return "just now";
  if (min < 60) return `${min}m ago`;
  if (hr < 24) return `${hr}h ago`;
  if (day === 1) return "yesterday";
  if (day < 7) return `${day}d ago`;
  return new Date(ts).toLocaleDateString();
}

interface DayBucket {
  label: string;
  date: Date;
  count: number;
}

function last7Days(): DayBucket[] {
  const days: DayBucket[] = [];
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  for (let i = 6; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(d.getDate() - i);
    days.push({
      label: d.toLocaleDateString("en", { weekday: "short" }),
      date: d,
      count: 0,
    });
  }
  return days;
}

function sameDay(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

function formatDuration(mins: number): string {
  if (mins <= 0) return "0m";
  if (mins < 60) return `${Math.round(mins)}m`;
  const h = Math.floor(mins / 60);
  const m = Math.round(mins % 60);
  if (h < 24) return m > 0 ? `${h}h ${m}m` : `${h}h`;
  const d = Math.floor(h / 24);
  const rh = h % 24;
  return rh > 0 ? `${d}d ${rh}h` : `${d}d`;
}

/** Map a value (0..max) to a CSS chart color variable name. */
const CHART_COLORS = [
  "var(--chart-1)",
  "var(--chart-2)",
  "var(--chart-3)",
  "var(--chart-4)",
  "var(--chart-5)",
];

/* ──────────────────────────── count-up ──────────────────────────── */

/**
 * useCountUp — animates a number from 0 to `target` over `duration` ms
 * using an easeOutCubic curve. Re-runs whenever `target` changes.
 */
function useCountUp(target: number, duration = 900): number {
  const [val, setVal] = React.useState(0);
  const fromRef = React.useRef(0);
  React.useEffect(() => {
    let raf = 0;
    const start = performance.now();
    const from = fromRef.current;
    const delta = target - from;
    if (delta === 0) {
      setVal(target);
      return;
    }
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      setVal(from + delta * eased);
      if (t < 1) {
        raf = requestAnimationFrame(tick);
      } else {
        fromRef.current = target;
      }
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, duration]);
  return val;
}

function CountUp({
  value,
  decimals = 0,
  suffix = "",
  prefix = "",
  duration = 900,
}: {
  value: number;
  decimals?: number;
  suffix?: string;
  prefix?: string;
  duration?: number;
}) {
  const v = useCountUp(value, duration);
  return (
    <span>
      {prefix}
      {v.toLocaleString(undefined, {
        minimumFractionDigits: decimals,
        maximumFractionDigits: decimals,
      })}
      {suffix}
    </span>
  );
}

/* ──────────────────────────── motion variants ──────────────────────────── */

const containerStagger = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: { staggerChildren: 0.08, delayChildren: 0.05 },
  },
};

const itemFade = {
  hidden: { opacity: 0, y: 18 },
  show: {
    opacity: 1,
    y: 0,
    transition: { type: "spring" as const, stiffness: 220, damping: 26 },
  },
};

/* ──────────────────────────── main view ──────────────────────────── */

export function StatsView() {
  const watchlist = useApp((s) => s.watchlist);
  const continueWatching = useApp((s) => s.continueWatching);
  const recentSearches = useApp((s) => s.recentSearches);

  const hasData =
    watchlist.length > 0 ||
    continueWatching.length > 0 ||
    recentSearches.length > 0;

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <motion.div
        initial={{ opacity: 0, y: -8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35 }}
        className="mb-8"
      >
        <h1 className="flex items-center gap-2 text-2xl font-extrabold tracking-tight sm:text-3xl">
          <BarChart3 className="h-6 w-6 text-primary" /> Your Statistics
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Insights into your watching habits
        </p>
      </motion.div>

      {!hasData ? (
        <EmptyStats />
      ) : (
        <motion.div
          variants={containerStagger}
          initial="hidden"
          animate="show"
          className="space-y-6"
        >
          <OverviewKPIs
            watchedCount={continueWatching.length}
            watchlistCount={watchlist.length}
            searchCount={recentSearches.length}
            avgRating={
              watchlist.length > 0
                ? watchlist.reduce((s, t) => s + t.voteAverage, 0) /
                  watchlist.length
                : 0
            }
          />

          <GenreBreakdown
            watchlist={watchlist}
            continueWatching={continueWatching}
          />

          <WatchingActivity continueWatching={continueWatching} />

          <TopGenres watchlist={watchlist} continueWatching={continueWatching} />

          <RecentTimeline continueWatching={continueWatching} />

          <WatchlistVsWatched
            watchlist={watchlist}
            continueWatching={continueWatching}
          />

          <DiscoveryStats
            watchlist={watchlist}
            continueWatching={continueWatching}
            recentSearches={recentSearches}
          />
        </motion.div>
      )}
    </div>
  );
}

/* ──────────────────────────── Section 1: KPI cards ──────────────────────────── */

function OverviewKPIs({
  watchedCount,
  watchlistCount,
  searchCount,
  avgRating,
}: {
  watchedCount: number;
  watchlistCount: number;
  searchCount: number;
  avgRating: number;
}) {
  const cards = [
    {
      icon: History,
      label: "Total Watched",
      value: watchedCount,
      decimals: 0,
      accent: "text-primary",
    },
    {
      icon: Bookmark,
      label: "Watchlist Size",
      value: watchlistCount,
      decimals: 0,
      accent: "text-primary",
    },
    {
      icon: Search,
      label: "Total Searches",
      value: searchCount,
      decimals: 0,
      accent: "text-primary",
    },
    {
      icon: Star,
      label: "Avg Rating",
      value: avgRating,
      decimals: 1,
      accent: "text-primary",
      suffix: "/10",
    },
  ];

  return (
    <motion.div
      variants={itemFade}
      className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4"
    >
      {cards.map((c, i) => {
        const Icon = c.icon;
        return (
          <div
            key={c.label}
            className={cn(
              "relative overflow-hidden rounded-2xl border border-border/60 bg-gradient-to-br from-primary/8 via-card to-card p-5 shadow-sm",
              "transition-transform hover:-translate-y-0.5"
            )}
          >
            {/* subtle gold corner accent */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -right-6 -top-6 h-20 w-20 rounded-full bg-primary/10 blur-2xl"
            />
            <div className="flex items-center justify-between">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/15 text-primary ring-1 ring-primary/20">
                <Icon className="h-5 w-5" />
              </div>
              <span className="text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground/70">
                {String(i + 1).padStart(2, "0")}
              </span>
            </div>
            <div className="mt-4 text-4xl font-extrabold tabular-nums text-foreground">
              <CountUp
                value={c.value}
                decimals={c.decimals}
                suffix={c.suffix ?? ""}
              />
            </div>
            <div className="mt-1 text-sm font-medium text-muted-foreground">
              {c.label}
            </div>
          </div>
        );
      })}
    </motion.div>
  );
}

/* ──────────────────────────── Section 2: Genre donut ──────────────────────────── */

interface GenreSlice {
  genre: string;
  count: number;
  color: string;
}

function computeGenreCounts(
  watchlist: { genres: string[] }[],
  continueWatching: { id: string }[]
): Map<string, number> {
  const counts = new Map<string, number>();
  for (const t of watchlist) {
    for (const g of t.genres) {
      counts.set(g, (counts.get(g) || 0) + 1);
    }
  }
  for (const item of continueWatching) {
    const title = getTitle(item.id);
    if (title) {
      for (const g of title.genres) {
        counts.set(g, (counts.get(g) || 0) + 1);
      }
    }
  }
  return counts;
}

function buildSlices(counts: Map<string, number>): {
  slices: GenreSlice[];
  total: number;
} {
  const entries = Array.from(counts.entries()).sort((a, b) => b[1] - a[1]);
  const total = entries.reduce((s, [, n]) => s + n, 0);
  if (total === 0) return { slices: [], total: 0 };

  const top = entries.slice(0, 5);
  const restCount = entries.slice(5).reduce((s, [, n]) => s + n, 0);

  const slices: GenreSlice[] = top.map((e, i) => ({
    genre: e[0],
    count: e[1],
    color: CHART_COLORS[i % CHART_COLORS.length],
  }));
  if (restCount > 0) {
    slices.push({
      genre: "Other",
      count: restCount,
      color: "var(--muted-foreground)",
    });
  }
  return { slices, total };
}

function buildConicGradient(slices: GenreSlice[], total: number): string {
  if (slices.length === 0 || total === 0) return "var(--muted)";
  let cumulative = 0;
  const stops = slices.map((s) => {
    const start = (cumulative / total) * 100;
    cumulative += s.count;
    const end = (cumulative / total) * 100;
    return `${s.color} ${start}% ${end}%`;
  });
  return `conic-gradient(${stops.join(", ")})`;
}

function GenreBreakdown({
  watchlist,
  continueWatching,
}: {
  watchlist: { genres: string[] }[];
  continueWatching: { id: string }[];
}) {
  const { slices, total } = React.useMemo(
    () => buildSlices(computeGenreCounts(watchlist, continueWatching)),
    [watchlist, continueWatching]
  );
  const gradient = React.useMemo(
    () => buildConicGradient(slices, total),
    [slices, total]
  );

  return (
    <motion.div
      variants={itemFade}
      className="rounded-2xl border border-border/60 bg-card/40 p-5"
    >
      <div className="mb-4 flex items-center gap-2">
        <PieChart className="h-4 w-4 text-primary" />
        <h2 className="text-sm font-bold uppercase tracking-wider text-muted-foreground">
          Genre Breakdown
        </h2>
      </div>

      {slices.length === 0 ? (
        <EmptyInline
          icon={PieChart}
          title="No genre data yet"
          desc="Add titles to your watchlist or start watching to see your genre mix."
        />
      ) : (
        <div className="flex flex-col items-center gap-8 lg:flex-row lg:items-center lg:gap-12">
          {/* Donut */}
          <div className="relative h-[200px] w-[200px] shrink-0">
            <div
              className="h-full w-full rounded-full"
              style={{ background: gradient }}
              role="img"
              aria-label="Genre breakdown donut chart"
            />
            {/* donut hole */}
            <div className="absolute inset-0 m-auto flex h-[124px] w-[124px] flex-col items-center justify-center rounded-full bg-card text-center shadow-inner ring-1 ring-border/60">
              <div className="text-3xl font-extrabold tabular-nums text-foreground">
                <CountUp value={total} />
              </div>
              <div className="text-[10px] font-bold uppercase tracking-[0.16em] text-muted-foreground">
                titles
              </div>
            </div>
          </div>

          {/* Legend */}
          <div className="grid w-full grid-cols-1 gap-2 sm:grid-cols-2 lg:flex-1">
            {slices.map((s) => {
              const pct = total > 0 ? (s.count / total) * 100 : 0;
              return (
                <div
                  key={s.genre}
                  className="flex items-center gap-3 rounded-lg border border-border/40 bg-background/40 px-3 py-2"
                >
                  <span
                    aria-hidden="true"
                    className="h-3 w-3 shrink-0 rounded-sm ring-1 ring-black/10"
                    style={{ background: s.color }}
                  />
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm font-semibold text-foreground">
                      {s.genre}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-sm font-bold tabular-nums text-foreground">
                      {s.count}
                    </div>
                    <div className="text-[10px] tabular-nums text-muted-foreground">
                      {pct.toFixed(0)}%
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </motion.div>
  );
}

/* ──────────────────────────── Section 3: Watching activity (last 7 days) ──────────────────────────── */

function WatchingActivity({
  continueWatching,
}: {
  continueWatching: { id: string; updatedAt: number }[];
}) {
  const days = React.useMemo(() => {
    const buckets = last7Days();
    for (const item of continueWatching) {
      const d = new Date(item.updatedAt);
      for (const b of buckets) {
        if (sameDay(d, b.date)) {
          b.count++;
          break;
        }
      }
    }
    return buckets;
  }, [continueWatching]);

  const maxCount = Math.max(1, ...days.map((d) => d.count));
  const totalActivity = days.reduce((s, d) => s + d.count, 0);
  const todayIdx = days.length - 1;

  return (
    <motion.div
      variants={itemFade}
      className="rounded-2xl border border-border/60 bg-card/40 p-5"
    >
      <div className="mb-4 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Activity className="h-4 w-4 text-primary" />
          <h2 className="text-sm font-bold uppercase tracking-wider text-muted-foreground">
            Watching Activity
          </h2>
        </div>
        <span className="text-[11px] font-semibold text-muted-foreground">
          Last 7 days · {totalActivity} title{totalActivity !== 1 ? "s" : ""} watched
        </span>
      </div>

      {totalActivity === 0 ? (
        <EmptyInline
          icon={Activity}
          title="No activity in the last 7 days"
          desc="Start watching something — your activity will appear here."
        />
      ) : (
        <div className="flex h-44 items-end justify-between gap-2 sm:gap-4">
          {days.map((d, i) => {
            const heightPct = (d.count / maxCount) * 100;
            const isToday = i === todayIdx;
            const barHeight = Math.max(4, heightPct);
            return (
              <div
                key={i}
                className="flex flex-1 flex-col items-center gap-2"
              >
                <div className="relative flex w-full flex-1 items-end justify-center">
                  <motion.div
                    initial={{ height: 0 }}
                    animate={{ height: `${barHeight}%` }}
                    transition={{
                      delay: 0.1 + i * 0.06,
                      type: "spring",
                      stiffness: 180,
                      damping: 22,
                    }}
                    className={cn(
                      "w-full max-w-[42px] rounded-md",
                      isToday
                        ? "bg-primary shadow-md shadow-primary/30"
                        : "bg-primary/25"
                    )}
                    title={`${d.count} title${d.count !== 1 ? "s" : ""} on ${d.label}`}
                  />
                  {d.count > 0 && (
                    <span
                      className={cn(
                        "absolute -top-5 text-[11px] font-bold tabular-nums",
                        isToday ? "text-primary" : "text-muted-foreground"
                      )}
                    >
                      {d.count}
                    </span>
                  )}
                </div>
                <span
                  className={cn(
                    "text-[11px] font-semibold",
                    isToday ? "text-primary" : "text-muted-foreground"
                  )}
                >
                  {d.label}
                </span>
              </div>
            );
          })}
        </div>
      )}
    </motion.div>
  );
}

/* ──────────────────────────── Section 4: Top genres (horizontal bars) ──────────────────────────── */

function TopGenres({
  watchlist,
  continueWatching,
}: {
  watchlist: { genres: string[] }[];
  continueWatching: { id: string }[];
}) {
  const top = React.useMemo(() => {
    const counts = computeGenreCounts(watchlist, continueWatching);
    return Array.from(counts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([genre, count], i) => ({
        genre,
        count,
        color: CHART_COLORS[i % CHART_COLORS.length],
      }));
  }, [watchlist, continueWatching]);

  const max = Math.max(1, ...top.map((t) => t.count));

  return (
    <motion.div
      variants={itemFade}
      className="rounded-2xl border border-border/60 bg-card/40 p-5"
    >
      <div className="mb-4 flex items-center gap-2">
        <Trophy className="h-4 w-4 text-primary" />
        <h2 className="text-sm font-bold uppercase tracking-wider text-muted-foreground">
          Top Genres
        </h2>
      </div>

      {top.length === 0 ? (
        <EmptyInline
          icon={Trophy}
          title="No top genres yet"
          desc="Add or watch titles to see which genres you gravitate toward."
        />
      ) : (
        <div className="space-y-3">
          {top.map((g, i) => (
            <div key={g.genre} className="flex items-center gap-3">
              <div className="w-24 shrink-0 truncate text-sm font-semibold text-foreground sm:w-32">
                <span className="mr-1.5 text-[10px] font-bold tabular-nums text-muted-foreground">
                  #{i + 1}
                </span>
                {g.genre}
              </div>
              <div className="relative h-3 flex-1 overflow-hidden rounded-full bg-border/60">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${(g.count / max) * 100}%` }}
                  transition={{
                    delay: 0.15 + i * 0.08,
                    type: "spring",
                    stiffness: 180,
                    damping: 24,
                  }}
                  className="h-full rounded-full"
                  style={{ background: g.color }}
                />
              </div>
              <div className="w-8 shrink-0 text-right text-sm font-bold tabular-nums text-foreground">
                {g.count}
              </div>
            </div>
          ))}
        </div>
      )}
    </motion.div>
  );
}

/* ──────────────────────────── Section 5: Recently watched timeline ──────────────────────────── */

function RecentTimeline({
  continueWatching,
}: {
  continueWatching: {
    id: string;
    title: string;
    posterPath: string | null;
    progress: number;
    season?: number;
    episode?: number;
    updatedAt: number;
  }[];
}) {
  const items = React.useMemo(
    () =>
      [...continueWatching]
        .sort((a, b) => b.updatedAt - a.updatedAt)
        .slice(0, 8),
    [continueWatching]
  );

  const openDetail = useNav((s) => s.openDetail);

  return (
    <motion.div
      variants={itemFade}
      className="rounded-2xl border border-border/60 bg-card/40 p-5"
    >
      <div className="mb-4 flex items-center gap-2">
        <ListChecks className="h-4 w-4 text-primary" />
        <h2 className="text-sm font-bold uppercase tracking-wider text-muted-foreground">
          Recently Watched
        </h2>
      </div>

      {items.length === 0 ? (
        <EmptyInline
          icon={ListChecks}
          title="No watch history yet"
          desc="Pick something to watch — your timeline will fill in as you go."
        />
      ) : (
        <ol className="relative ml-2 border-l border-primary/30 pl-6">
          {items.map((item, i) => (
            <motion.li
              key={item.id}
              initial={{ opacity: 0, x: -8 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.1 + i * 0.05 }}
              className="relative mb-4 last:mb-0"
            >
              {/* gold dot */}
              <span
                aria-hidden="true"
                className="absolute -left-[31px] top-3 flex h-3 w-3 items-center justify-center rounded-full bg-primary ring-2 ring-card"
              />
              <button
                onClick={() => openDetail(item.id)}
                className="group flex w-full items-center gap-3 rounded-xl border border-border/40 bg-background/40 p-2.5 text-left transition-colors hover:border-primary/40 hover:bg-accent"
              >
                <div className="relative h-16 w-11 shrink-0 overflow-hidden rounded">
                  <SmartImage
                    src={posterUrl(item.posterPath, "w200")}
                    alt={item.title}
                    className="h-full w-full object-cover"
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm font-semibold text-foreground">
                    {item.title}
                  </div>
                  <div className="mt-1 text-[11px] text-muted-foreground">
                    watched {Math.round(item.progress)}% · {timeAgo(item.updatedAt)}
                    {item.season ? ` · S${item.season}E${item.episode ?? 1}` : ""}
                  </div>
                  <div className="mt-1.5 h-1 w-full overflow-hidden rounded-full bg-border">
                    <div
                      className="h-full rounded-full bg-primary transition-[width] duration-500"
                      style={{ width: `${item.progress}%` }}
                    />
                  </div>
                </div>
              </button>
            </motion.li>
          ))}
        </ol>
      )}
    </motion.div>
  );
}

/* ──────────────────────────── Section 6: Watchlist vs Watched ──────────────────────────── */

function WatchlistVsWatched({
  watchlist,
  continueWatching,
}: {
  watchlist: { id: string }[];
  continueWatching: { id: string }[];
}) {
  const { watchedFromList, ratio, message } = React.useMemo(() => {
    const watchlistIds = new Set(watchlist.map((t) => t.id));
    const watchedIds = new Set(continueWatching.map((w) => w.id));
    const watched = Array.from(watchlistIds).filter((id) =>
      watchedIds.has(id)
    ).length;
    const r =
      watchlistIds.size === 0 ? 0 : (watched / watchlistIds.size) * 100;
    let msg = "Just getting started!";
    if (r >= 75) msg = "Almost caught up!";
    else if (r >= 50) msg = "Halfway there!";
    else if (r >= 25) msg = "Making progress!";
    return { watchedFromList: watched, ratio: r, message: msg };
  }, [watchlist, continueWatching]);

  return (
    <motion.div
      variants={itemFade}
      className="rounded-2xl border border-border/60 bg-card/40 p-5"
    >
      <div className="mb-4 flex items-center gap-2">
        <Scale className="h-4 w-4 text-primary" />
        <h2 className="text-sm font-bold uppercase tracking-wider text-muted-foreground">
          Watchlist vs Watched
        </h2>
      </div>

      {watchlist.length === 0 ? (
        <EmptyInline
          icon={Scale}
          title="No watchlist yet"
          desc="Bookmark titles to track your progress against your queue."
        />
      ) : (
        <div>
          <div className="grid grid-cols-2 gap-4">
            <div className="rounded-xl border border-border/40 bg-background/40 p-4 text-center">
              <div className="text-3xl font-extrabold tabular-nums text-foreground">
                <CountUp value={watchlist.length} />
              </div>
              <div className="mt-1 text-xs font-medium text-muted-foreground">
                In Watchlist
              </div>
            </div>
            <div className="rounded-xl border border-primary/30 bg-primary/8 p-4 text-center">
              <div className="text-3xl font-extrabold tabular-nums text-primary">
                <CountUp value={watchedFromList} />
              </div>
              <div className="mt-1 text-xs font-medium text-muted-foreground">
                Actually Watched
              </div>
            </div>
          </div>

          <div className="mt-5">
            <div className="mb-2 flex items-center justify-between text-xs">
              <span className="font-semibold text-muted-foreground">
                You&apos;ve watched{" "}
                <span className="font-extrabold text-primary">
                  {ratio.toFixed(0)}%
                </span>{" "}
                of your watchlist
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-primary/12 px-2 py-0.5 font-bold text-primary">
                <Sparkles className="h-3 w-3" />
                {message}
              </span>
            </div>
            <div className="h-3 w-full overflow-hidden rounded-full bg-border">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${ratio}%` }}
                transition={{
                  delay: 0.2,
                  type: "spring",
                  stiffness: 180,
                  damping: 24,
                }}
                className="h-full rounded-full bg-gradient-to-r from-primary/70 to-primary shadow-md shadow-primary/20"
              />
            </div>
          </div>
        </div>
      )}
    </motion.div>
  );
}

/* ──────────────────────────── Section 7: Discovery stats ──────────────────────────── */

function DiscoveryStats({
  watchlist,
  continueWatching,
  recentSearches,
}: {
  watchlist: { id: string; type: "movie" | "tv"; genres: string[] }[];
  continueWatching: {
    id: string;
    type: "movie" | "tv";
    progress: number;
  }[];
  recentSearches: string[];
}) {
  const { favType, favTypeCount, otherCount, totalMinutes } = React.useMemo(() => {
    // Combine unique ids from watchlist + continueWatching
    const seen = new Map<string, "movie" | "tv">();
    for (const t of watchlist) seen.set(t.id, t.type);
    for (const c of continueWatching) {
      if (!seen.has(c.id)) seen.set(c.id, c.type);
    }
    let movies = 0;
    let tv = 0;
    seen.forEach((ty) => {
      if (ty === "movie") movies++;
      else tv++;
    });
    const fav: "movie" | "tv" | "tie" =
      movies === tv
        ? "tie"
        : movies > tv
        ? "movie"
        : "tv";

    // Total time invested (minutes)
    // - Movies: runtime × (progress/100) — actual time spent on this movie
    // - TV: 45 × episodeCount × 0.25 — assume ~25% of available episodes watched
    //   per series in history (full-series estimate would wildly over-count)
    let mins = 0;
    const countedTv = new Set<string>();
    for (const item of continueWatching) {
      const title = getTitle(item.id);
      if (!title) continue;
      if (title.type === "movie") {
        const runtime = title.runtime ?? 0;
        mins += runtime * (Math.min(100, Math.max(0, item.progress)) / 100);
      } else if (!countedTv.has(title.id)) {
        countedTv.add(title.id);
        const epCount = (title.seasons || []).reduce(
          (s, ss) => s + (ss.episodeCount || 0),
          0
        );
        mins += 45 * epCount * 0.25;
      }
    }
    return {
      favType: fav,
      favTypeCount: Math.max(movies, tv),
      otherCount: Math.min(movies, tv),
      totalMinutes: mins,
    };
  }, [watchlist, continueWatching]);

  const favTypeLabel =
    favType === "movie" ? "Movies" : favType === "tv" ? "TV Series" : "Tied";
  const FavIcon = favType === "tv" ? Tv : Film;

  return (
    <motion.div
      variants={itemFade}
      className="rounded-2xl border border-border/60 bg-card/40 p-5"
    >
      <div className="mb-4 flex items-center gap-2">
        <Compass className="h-4 w-4 text-primary" />
        <h2 className="text-sm font-bold uppercase tracking-wider text-muted-foreground">
          Discovery Stats
        </h2>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        {/* Most searched queries */}
        <div className="rounded-xl border border-border/40 bg-background/40 p-4">
          <div className="mb-3 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-muted-foreground">
            <Search className="h-3.5 w-3.5 text-primary" />
            Recent Searches
          </div>
          {recentSearches.length === 0 ? (
            <p className="text-xs text-muted-foreground">
              You haven&apos;t searched for anything yet. Try the search bar to discover new titles.
            </p>
          ) : (
            <div className="flex flex-wrap gap-2">
              {recentSearches.map((q, i) => (
                <span
                  key={q}
                  className="inline-flex items-center gap-1.5 rounded-full border border-border/60 bg-card px-3 py-1 text-xs font-medium text-foreground"
                  title={i === 0 ? "Most recent search" : `${i + 1} searches ago`}
                >
                  {i === 0 && (
                    <span className="h-1.5 w-1.5 rounded-full bg-primary" />
                  )}
                  {q}
                </span>
              ))}
            </div>
          )}
          <p className="mt-3 text-[10px] text-muted-foreground/70">
            Shown newest first · frequency tracking coming soon
          </p>
        </div>

        {/* Favorite type */}
        <div className="rounded-xl border border-border/40 bg-background/40 p-4">
          <div className="mb-3 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-muted-foreground">
            <FavIcon className="h-3.5 w-3.5 text-primary" />
            Favorite Type
          </div>
          <div className="flex items-center gap-3">
            <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-primary/15 text-primary ring-1 ring-primary/20">
              <FavIcon className="h-7 w-7" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-2xl font-extrabold text-foreground">
                {favTypeLabel}
              </div>
              <div className="mt-0.5 text-xs text-muted-foreground">
                {favType === "tie"
                  ? `Even split: ${favTypeCount} each`
                  : `${favTypeCount} vs ${otherCount} ${favType === "movie" ? "TV" : "movies"}`}
              </div>
            </div>
          </div>
          <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-border">
            <div
              className="h-full rounded-full bg-primary"
              style={{
                width: `${
                  favType === "tie"
                    ? 50
                    : (favTypeCount / Math.max(1, favTypeCount + otherCount)) *
                      100
                }%`,
              }}
            />
          </div>
        </div>

        {/* Total time invested */}
        <div className="rounded-xl border border-border/40 bg-background/40 p-4">
          <div className="mb-3 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-muted-foreground">
            <Clock className="h-3.5 w-3.5 text-primary" />
            Total Time Invested
          </div>
          <div className="flex items-end gap-2">
            <div className="text-3xl font-extrabold tabular-nums text-foreground">
              {formatDuration(totalMinutes)}
            </div>
          </div>
          <p className="mt-2 text-xs text-muted-foreground">
            Estimated watch time across {continueWatching.length} title
            {continueWatching.length !== 1 ? "s" : ""} in your history.
          </p>
          <p className="mt-1 text-[10px] text-muted-foreground/70">
            Estimate: movie runtime × progress · 45min × TV episodes
          </p>
        </div>
      </div>
    </motion.div>
  );
}

/* ──────────────────────────── Empty states ──────────────────────────── */

function EmptyInline({
  icon: Icon,
  title,
  desc,
}: {
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  desc: string;
}) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 rounded-xl border border-dashed border-primary/25 bg-gradient-to-br from-primary/5 via-card/40 to-card/40 px-6 py-10 text-center">
      <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary/12 text-primary ring-1 ring-primary/20">
        <Icon className="h-6 w-6" />
      </div>
      <div>
        <div className="text-sm font-bold text-foreground">{title}</div>
        <p className="mt-1 max-w-sm text-xs text-muted-foreground">{desc}</p>
      </div>
    </div>
  );
}

function EmptyStats() {
  const setView = useNav((s) => s.setView);
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      className="flex flex-col items-center justify-center gap-5 rounded-2xl border border-dashed border-primary/30 bg-gradient-to-br from-primary/5 via-card to-card px-6 py-20 text-center"
    >
      <div className="flex h-24 w-24 items-center justify-center rounded-full bg-primary/12 ring-2 ring-primary/30 shadow-lg shadow-primary/10">
        <Clapperboard className="h-12 w-12 text-primary" />
      </div>
      <div className="max-w-md">
        <p className="text-xl font-extrabold text-foreground">
          No statistics yet
        </p>
        <p className="mt-2 text-sm text-muted-foreground">
          Your statistics dashboard lights up as you browse, search, bookmark, and watch. Start exploring to see your watching habits come to life.
        </p>
      </div>
      <div className="flex flex-wrap items-center justify-center gap-3">
        <button
          onClick={() => setView("home")}
          className="inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-sm font-bold text-primary-foreground shadow-lg shadow-primary/30 transition-all hover:scale-[1.03]"
        >
          <BarChart3 className="h-4 w-4" /> Browse titles
        </button>
        <button
          onClick={() => setView("search")}
          className="inline-flex items-center gap-2 rounded-xl border border-border/60 bg-card px-5 py-2.5 text-sm font-bold text-foreground transition-colors hover:bg-accent"
        >
          <Search className="h-4 w-4 text-primary" /> Search something
        </button>
      </div>
    </motion.div>
  );
}
