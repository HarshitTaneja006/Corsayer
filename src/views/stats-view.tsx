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
  Info,
  TrendingUp,
  TrendingDown,
  Minus,
  Lightbulb,
  Target,
  Crown,
  Flame,
  CalendarDays,
  ArrowRight,
} from "lucide-react";
import { toast } from "sonner";
import { useApp, useNav } from "@/lib/store";
import { getTitle, posterUrl, CATALOG } from "@/lib/catalog";
import { SmartImage } from "@/components/smart-image";
import {
  Tooltip,
  TooltipTrigger,
  TooltipContent,
  TooltipProvider,
} from "@/components/ui/tooltip";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import {
  seedDemoStatsIfEmpty,
  getDemoWatchCounts,
} from "@/lib/stats-seed";
import type { Title } from "@/lib/types";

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

/* ──────────────────────────── Section heading helper ──────────────────────────── */

/**
 * Unified section heading: small gold dot + optional icon + uppercase
 * tracking label. Mirrors the detail-view SectionHeading pattern from
 * round 7 so the Stats view feels visually consistent with the rest of
 * the app.
 */
function SectionHeading({
  children,
  icon: Icon,
  trailing,
}: {
  children: React.ReactNode;
  icon?: React.ComponentType<{ className?: string }>;
  trailing?: React.ReactNode;
}) {
  return (
    <div className="mb-4 flex items-center justify-between gap-3 border-b border-white/5 pb-2">
      <div className="flex items-center gap-2">
        <span
          aria-hidden="true"
          className="inline-block h-1.5 w-1.5 rounded-full bg-primary shadow-[0_0_6px_oklch(0.83_0.14_95/60%)]"
        />
        {Icon && <Icon className="h-4 w-4 text-primary/80" />}
        <h2 className="text-sm font-bold uppercase tracking-[0.18em] text-primary/80">
          {children}
        </h2>
      </div>
      {trailing}
    </div>
  );
}

/* ──────────────────────────── weekly pattern helpers ──────────────────────────── */

/**
 * 7 days × 4 time-of-day buckets heat grid.
 *   Morning:   05:00-11:59
 *   Afternoon: 12:00-16:59
 *   Evening:   17:00-20:59
 *   Night:     21:00-04:59
 */
const TIME_BUCKETS = ["Morning", "Afternoon", "Evening", "Night"] as const;
const DAY_LABELS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"] as const;

function bucketHour(hour: number): number {
  if (hour >= 5 && hour < 12) return 0; // Morning
  if (hour >= 12 && hour < 17) return 1; // Afternoon
  if (hour >= 17 && hour < 21) return 2; // Evening
  return 3; // Night
}

function bucketRangeLabel(bucket: number): string {
  switch (bucket) {
    case 0:
      return "5am – 12pm";
    case 1:
      return "12pm – 5pm";
    case 2:
      return "5pm – 9pm";
    default:
      return "9pm – 5am";
  }
}

/* ──────────────────────────── main view ──────────────────────────── */

export function StatsView() {
  const watchlist = useApp((s) => s.watchlist);
  const continueWatching = useApp((s) => s.continueWatching);
  const recentSearches = useApp((s) => s.recentSearches);

  // ── Demo data seeding ───────────────────────────────────────────────────
  // On first visit (no watch history AND the `corsayer-stats-seeded` flag is
  // not set in localStorage), populate the store with a realistic demo watch
  // history so the Stats view doesn't look empty. The flag makes it
  // idempotent — subsequent visits / re-renders are no-ops.
  //
  // We also gate the first "real" render behind a `mounted` flag so we don't
  // flash the EmptyStats state for one frame before the seed effect runs.
  const [mounted, setMounted] = React.useState(false);
  React.useEffect(() => {
    try {
      const wasSeeded = seedDemoStatsIfEmpty();
      if (wasSeeded) {
        toast("Demo data loaded", {
          description: "Showing sample statistics so the dashboard looks alive. Clear history in Settings to reset.",
          icon: <Sparkles className="h-4 w-4 text-primary" />,
          duration: 6000,
        });
      }
    } catch {
      // Seeding must never break the Stats view — swallow errors.
    }
    setMounted(true);
  }, []);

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

      {!mounted ? (
        <StatsLoadingSkeleton />
      ) : !hasData ? (
        <EmptyStats />
      ) : (
        <motion.div
          variants={containerStagger}
          initial="hidden"
          animate="show"
          className="space-y-12"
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

          <Insights
            watchlist={watchlist}
            continueWatching={continueWatching}
          />

          <TopTitles continueWatching={continueWatching} />

          <GenreBreakdown
            watchlist={watchlist}
            continueWatching={continueWatching}
          />

          <WatchingActivity continueWatching={continueWatching} />

          <WeeklyPattern continueWatching={continueWatching} />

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

/* ──────────────────────────── Loading skeleton (mount gate) ──────────────────────────── */

function StatsLoadingSkeleton() {
  return (
    <div className="space-y-6" aria-busy="true" aria-live="polite">
      <div className="grid grid-cols-2 gap-4 md:grid-cols-5">
        {Array.from({ length: 5 }).map((_, i) => (
          <div
            key={i}
            className="h-28 animate-pulse rounded-2xl border border-border/40 bg-card/40"
          />
        ))}
      </div>
      <div className="h-72 animate-pulse rounded-2xl border border-border/40 bg-card/40" />
      <div className="h-64 animate-pulse rounded-2xl border border-border/40 bg-card/40" />
      <span className="sr-only">Loading statistics…</span>
    </div>
  );
}

/* ──────────────────────────── Section 1: KPI cards ──────────────────────────── */

type TrendDirection = "up" | "down" | "flat";

interface KpiCard {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  value: number;
  decimals: number;
  accent: "text-primary";
  suffix?: string;
  /** Mock deterministic trend — shown top-right of each card. */
  trend: { direction: TrendDirection; pct: string };
  /** When true, value 0 is rendered muted with a "No data yet" caption. */
  mutedOnZero?: boolean;
}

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
  // Time saved by skipping intros — mock estimate: watchedCount × 90s (a typical
  // intro length). Formatted as "Xh Ym" (or "Ym" if under an hour).
  const timeSavedSeconds = watchedCount * 90;
  const timeSavedLabel = React.useMemo(() => {
    if (timeSavedSeconds <= 0) return "0m";
    const totalMin = Math.round(timeSavedSeconds / 60);
    const h = Math.floor(totalMin / 60);
    const m = totalMin % 60;
    if (h <= 0) return `${m}m`;
    return m > 0 ? `${h}h ${m}m` : `${h}h`;
  }, [timeSavedSeconds]);

  const cards: KpiCard[] = [
    {
      icon: History,
      label: "Total Watched",
      value: watchedCount,
      decimals: 0,
      accent: "text-primary",
      // Watching grows over time — positive trend.
      trend: { direction: "up", pct: "+12%" },
    },
    {
      icon: Bookmark,
      label: "Watchlist Size",
      value: watchlistCount,
      decimals: 0,
      accent: "text-primary",
      // Watchlist tends to shrink as you watch things.
      trend: { direction: "down", pct: "-3%" },
      mutedOnZero: true,
    },
    {
      icon: Search,
      label: "Total Searches",
      value: searchCount,
      decimals: 0,
      accent: "text-primary",
      trend: { direction: "flat", pct: "+0%" },
      mutedOnZero: true,
    },
    {
      icon: Star,
      label: "Avg Rating",
      value: avgRating,
      decimals: 1,
      accent: "text-primary",
      suffix: "/10",
      trend: { direction: "up", pct: "+5%" },
    },
    {
      icon: Clock,
      label: "Time Saved",
      value: 0, // not used — rendered via customLabel below
      decimals: 0,
      accent: "text-primary",
      trend: { direction: "up", pct: "+8%" },
    },
  ];

  return (
    <motion.div
      variants={itemFade}
      className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5"
    >
      {cards.map((c) => {
        const Icon = c.icon;
        const isZero = c.mutedOnZero && c.value === 0 && c.label !== "Time Saved";
        const isTimeSaved = c.label === "Time Saved";
        const TrendIcon =
          c.trend.direction === "up" ? TrendingUp : c.trend.direction === "down" ? TrendingDown : Minus;
        const trendColor =
          c.trend.direction === "up"
            ? "text-emerald-400"
            : c.trend.direction === "down"
              ? "text-rose-400"
              : "text-muted-foreground";
        return (
          <div
            key={c.label}
            className={cn(
              "relative flex h-full flex-col overflow-hidden rounded-2xl border border-border/60 bg-gradient-to-br from-primary/8 via-card to-card p-5 shadow-sm",
              "transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-[0_0_20px_oklch(0.83_0.14_95/15%)]"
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
              {/* Trend indicator badge — replaces the old "01/02/03" number */}
              <span
                className={cn(
                  "inline-flex items-center gap-0.5 rounded-full bg-background/60 px-1.5 py-0.5 text-[10px] font-bold tabular-nums ring-1 ring-border/40",
                  trendColor
                )}
                title={`Trend vs last week: ${c.trend.pct}`}
              >
                <TrendIcon className="h-3 w-3" />
                {c.trend.pct}
              </span>
            </div>
            <div
              className={cn(
                "mt-4 text-4xl font-extrabold tabular-nums text-foreground",
                isZero && "text-muted-foreground/50"
              )}
            >
              {isTimeSaved ? (
                timeSavedLabel
              ) : (
                <CountUp
                  value={c.value}
                  decimals={c.decimals}
                  suffix={c.suffix ?? ""}
                />
              )}
            </div>
            <div className="mt-1 text-sm font-medium text-muted-foreground">
              {c.label}
              {isTimeSaved && watchedCount > 0 && (
                <span className="ml-1 text-[10px] text-muted-foreground/70">
                  · skipping intros
                </span>
              )}
            </div>
            {isZero && (
              <div className="mt-1 text-[10px] font-medium text-muted-foreground/60">
                No data yet
              </div>
            )}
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
  const [hoveredGenre, setHoveredGenre] = React.useState<string | null>(null);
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
      <SectionHeading icon={PieChart}>Genre Breakdown</SectionHeading>

      {slices.length === 0 ? (
        <EmptyInline
          icon={PieChart}
          title="No genre data yet"
          desc="Add titles to your watchlist or start watching to see your genre mix."
        />
      ) : (
        <div className="flex flex-col items-center gap-8 lg:flex-row lg:items-center lg:gap-12">
          {/* Donut */}
          <TooltipProvider delayDuration={200}>
            <Tooltip>
              <TooltipTrigger asChild>
                <div
                  className={cn(
                    "relative h-[200px] w-[200px] shrink-0 rounded-full transition-all duration-300",
                    "shadow-[0_8px_28px_-6px_oklch(0.83_0.14_95/22%)] ring-1 ring-primary/30",
                    hoveredGenre !== null && "ring-2 ring-primary/50 shadow-[0_10px_36px_-4px_oklch(0.83_0.14_95/35%)]"
                  )}
                >
                  <div
                    className="h-full w-full rounded-full transition-transform duration-300"
                    style={{
                      background: gradient,
                      transform: hoveredGenre !== null ? "scale(1.02)" : "scale(1)",
                    }}
                    role="img"
                    aria-label="Genre breakdown donut chart"
                  />
                  {/* donut hole */}
                  <div className="absolute inset-0 m-auto flex h-[124px] w-[124px] flex-col items-center justify-center rounded-full bg-card text-center shadow-inner ring-1 ring-border/60">
                    <div className="text-3xl font-extrabold tabular-nums text-foreground animate-pulse-subtle">
                      <CountUp value={total} />
                    </div>
                    <div className="text-[10px] font-bold uppercase tracking-[0.16em] text-muted-foreground">
                      titles
                    </div>
                  </div>
                </div>
              </TooltipTrigger>
              <TooltipContent
                side="right"
                className="bg-popover text-popover-foreground border border-border/60 shadow-xl"
              >
                <p className="text-xs font-semibold text-foreground">Genre Mix</p>
                <p className="text-[11px] text-muted-foreground">
                  {slices.length} genres · {total} titles total
                </p>
                <p className="mt-1 text-[10px] text-muted-foreground">
                  Hover legend items for details
                </p>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>

          {/* Legend */}
          <div className="grid w-full grid-cols-1 gap-2 sm:grid-cols-2 lg:flex-1">
            {slices.map((s) => {
              const pct = total > 0 ? (s.count / total) * 100 : 0;
              const isHovered = hoveredGenre === s.genre;
              return (
                <TooltipProvider key={s.genre} delayDuration={100}>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <div
                        onMouseEnter={() => setHoveredGenre(s.genre)}
                        onMouseLeave={() => setHoveredGenre(null)}
                        className={cn(
                          "flex items-center gap-3 rounded-lg border px-3 py-2 transition-all duration-200",
                          isHovered
                            ? "border-primary/40 bg-primary/8 shadow-md shadow-primary/10 -translate-y-0.5"
                            : "border-border/40 bg-background/40"
                        )}
                      >
                        <span
                          aria-hidden="true"
                          className={cn(
                            "h-3 w-3 shrink-0 rounded-sm ring-1 ring-black/10 transition-transform duration-200",
                            isHovered && "scale-125"
                          )}
                          style={{ background: s.color }}
                        />
                        <div className="min-w-0 flex-1">
                          <div className="truncate text-sm font-semibold text-foreground">
                            {s.genre}
                          </div>
                          <div className="text-[10px] tabular-nums text-muted-foreground">
                            {s.count} title{s.count !== 1 ? "s" : ""} · {pct.toFixed(0)}%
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
                    </TooltipTrigger>
                    <TooltipContent
                      side="right"
                      className="bg-popover text-popover-foreground border border-border/60 shadow-xl"
                    >
                      <p className="text-xs font-semibold text-foreground">{s.genre}</p>
                      <p className="text-[11px] text-muted-foreground">
                        {s.count} title{s.count !== 1 ? "s" : ""} · {pct.toFixed(1)}%
                      </p>
                    </TooltipContent>
                  </Tooltip>
                </TooltipProvider>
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
  const [hoveredBar, setHoveredBar] = React.useState<number | null>(null);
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
      <SectionHeading
        icon={Activity}
        trailing={
          <span className="text-[11px] font-semibold text-muted-foreground">
            Last 7 days · {totalActivity} title{totalActivity !== 1 ? "s" : ""} watched
          </span>
        }
      >
        Watching Activity
      </SectionHeading>

      {totalActivity === 0 ? (
        <EmptyInline
          icon={Activity}
          title="No activity in the last 7 days"
          desc="Start watching something — your activity will appear here."
        />
      ) : (
        <div className="relative">
          {/* Horizontal gridlines for scale reference */}
          <div className="absolute inset-x-0 bottom-7 top-0 pointer-events-none">
            {[25, 50, 75, 100].map((pct) => (
              <div
                key={pct}
                className="absolute w-full border-t border-dashed border-border/40"
                style={{ bottom: `${pct}%` }}
              />
            ))}
          </div>

          <div className="relative flex h-56 items-end justify-between gap-2 sm:gap-4">
            {days.map((d, i) => {
              const heightPct = (d.count / maxCount) * 100;
              const isToday = i === todayIdx;
              const barHeight = Math.max(4, heightPct);
              const fullDate = d.date.toLocaleDateString("en", {
                weekday: "short",
                month: "short",
                day: "numeric",
              });
              const shortDate = d.date.toLocaleDateString("en", {
                month: "short",
                day: "numeric",
              });
              return (
                <TooltipProvider key={i} delayDuration={100}>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <div
                        className="flex flex-1 flex-col items-center gap-2"
                        onMouseEnter={() => setHoveredBar(i)}
                        onMouseLeave={() => setHoveredBar(null)}
                      >
                        {/* Count pill badge above bar */}
                        <div className="relative flex w-full flex-1 items-end justify-center">
                          {/* TODAY pill — sits above the count pill for today's bar */}
                          {isToday && (
                            <span className="absolute -top-[3.5rem] z-20 inline-flex items-center justify-center rounded-full border border-primary/40 bg-primary/20 px-1.5 py-0.5 text-[8px] font-bold uppercase tracking-[0.16em] text-primary backdrop-blur-sm">
                              Today
                            </span>
                          )}
                          {d.count > 0 && (
                            <span
                              className={cn(
                                "absolute -top-7 z-10 inline-flex items-center justify-center rounded-full px-2 py-0.5 text-[10px] font-bold tabular-nums transition-all duration-150 whitespace-nowrap",
                                isToday
                                  ? "bg-primary text-primary-foreground shadow-md shadow-primary/30"
                                  : "bg-muted text-muted-foreground"
                              )}
                            >
                              {d.count} watched
                            </span>
                          )}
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
                              "stats-bar-fill w-full max-w-[42px] rounded-md transition-all duration-150",
                              isToday
                                ? "bg-gradient-to-t from-primary/60 to-primary shadow-md shadow-primary/30"
                                : "bg-gradient-to-t from-primary/25 to-primary/70",
                              hoveredBar === i && isToday && "shadow-lg shadow-primary/50",
                              hoveredBar === i && !isToday && "from-primary/45 to-primary"
                            )}
                          />
                          {/* Glow effect for today's bar */}
                          {isToday && (
                            <div
                              className="pointer-events-none absolute inset-x-0 bottom-0 h-full max-w-[42px] mx-auto rounded-md opacity-30"
                              style={{
                                background:
                                  "radial-gradient(ellipse at bottom, var(--primary) 0%, transparent 70%)",
                              }}
                            />
                          )}
                        </div>
                        {/* Day label below bar — weekday + short date */}
                        <div className="flex flex-col items-center gap-0.5 text-center">
                          <span
                            className={cn(
                              "text-xs font-bold transition-colors",
                              isToday ? "text-primary" : "text-muted-foreground"
                            )}
                          >
                            {d.label}
                          </span>
                          <span
                            className={cn(
                              "text-[9px] tabular-nums",
                              isToday ? "text-primary/70" : "text-muted-foreground/60"
                            )}
                          >
                            {shortDate}
                          </span>
                        </div>
                        {/* Today indicator */}
                        {isToday && (
                          <span className="h-1 w-4 rounded-full bg-primary" />
                        )}
                      </div>
                    </TooltipTrigger>
                    <TooltipContent
                      side="top"
                      className="bg-popover text-popover-foreground border border-border/60 shadow-xl"
                    >
                      <p className="text-xs font-semibold text-foreground">
                        {fullDate}
                      </p>
                      <p className="text-[11px] text-muted-foreground">
                        {d.count} title{d.count !== 1 ? "s" : ""} watched
                      </p>
                    </TooltipContent>
                  </Tooltip>
                </TooltipProvider>
              );
            })}
          </div>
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
      <SectionHeading icon={Trophy}>Top Genres</SectionHeading>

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
      <SectionHeading icon={ListChecks}>Recently Watched</SectionHeading>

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
      <SectionHeading icon={Scale}>Watchlist vs Watched</SectionHeading>

      {watchlist.length === 0 ? (
        <EmptyInline
          icon={Scale}
          title="No watchlist yet"
          desc="Bookmark titles to track your progress against your queue — your watchlist is your personal screening room."
          action={<EmptyCTAButton label="Browse titles →" view="home" />}
        />
      ) : (
        <div>
          <div className="grid grid-cols-2 gap-4">
            <div className="flex h-full flex-col rounded-xl border border-border/40 bg-background/40 p-4 text-center">
              <div className="text-3xl font-extrabold tabular-nums text-foreground">
                <CountUp value={watchlist.length} />
              </div>
              <div className="mt-1 text-xs font-medium text-muted-foreground">
                In Watchlist
              </div>
            </div>
            <div className="flex h-full flex-col rounded-xl border border-primary/30 bg-primary/8 p-4 text-center">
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
      <SectionHeading icon={Compass}>Discovery Stats</SectionHeading>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        {/* Most searched queries */}
        <div className="flex h-full flex-col rounded-xl border border-border/40 bg-background/40 p-4">
          <div className="mb-3 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-muted-foreground">
            <Search className="h-3.5 w-3.5 text-primary" />
            Recent Searches
          </div>
          {recentSearches.length === 0 ? (
            <div className="flex flex-col items-center gap-3 py-3">
              <p className="text-xs text-muted-foreground">
                You haven&apos;t searched for anything yet. Try the search bar to discover new titles.
              </p>
              <EmptyCTAButton label="Search for something →" view="search" />
            </div>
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
        <div className="flex h-full flex-col rounded-xl border border-border/40 bg-background/40 p-4">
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
        <div className="flex h-full flex-col rounded-xl border border-border/40 bg-background/40 p-4">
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

/* ──────────────────────────── Section: Insights (actionable recommendations) ──────────────────────────── */

interface InsightCardData {
  id: string;
  icon: React.ComponentType<{ className?: string }>;
  iconBg: string;
  iconColor: string;
  headline: string;
  body: React.ReactNode;
  actionLabel?: string;
  onAction?: () => void;
}

function Insights({
  watchlist,
  continueWatching,
}: {
  watchlist: Title[];
  continueWatching: {
    id: string;
    title: string;
    posterPath: string | null;
    progress: number;
    updatedAt: number;
  }[];
}) {
  const setView = useNav((s) => s.setView);
  const setSearchQuery = useNav((s) => s.setSearchQuery);
  const openDetail = useNav((s) => s.openDetail);

  const insights = React.useMemo<InsightCardData[]>(() => {
    const cards: InsightCardData[] = [];

    // ── Insight 1: Top Genre ──────────────────────────────────────────────
    if (continueWatching.length >= 2) {
      const counts = computeGenreCounts(watchlist, continueWatching);
      const sortedGenres = Array.from(counts.entries()).sort(
        (a, b) => b[1] - a[1]
      );
      if (sortedGenres.length > 0) {
        const [topGenre, topCount] = sortedGenres[0];
        // Recommend up to 3 titles in this genre that the user hasn't watched.
        const watchedIds = new Set(continueWatching.map((w) => w.id));
        const recommendations = CATALOG.filter(
          (t) =>
            !watchedIds.has(t.id) &&
            t.genres.some(
              (g) => g.toLowerCase() === topGenre.toLowerCase()
            )
        )
          .sort((a, b) => b.voteCount - a.voteCount)
          .slice(0, 3);
        const recNames = recommendations.map((t) => t.title);
        const body =
          recNames.length > 0 ? (
            <>
              {topCount} of your {continueWatching.length} watched titles are{" "}
              <span className="font-bold text-primary">{topGenre}</span>. You
              might enjoy{" "}
              <span className="font-semibold text-foreground">
                {recNames.join(", ")}
              </span>
              .
            </>
          ) : (
            <>
              {topCount} of your {continueWatching.length} watched titles are{" "}
              <span className="font-bold text-primary">{topGenre}</span> —
              you&apos;ve already explored the catalog deeply in this genre.
            </>
          );
        cards.push({
          id: "top-genre",
          icon: Sparkles,
          iconBg: "bg-primary/15 ring-1 ring-primary/25",
          iconColor: "text-primary",
          headline: `You love ${topGenre}`,
          body,
          actionLabel: `Explore ${topGenre}`,
          onAction: () => {
            setSearchQuery(topGenre);
            setView("search");
          },
        });
      }
    }

    // ── Insight 2: Watching Streak ────────────────────────────────────────
    // Count consecutive days (ending today or yesterday) with at least 1 watch.
    if (continueWatching.length > 0) {
      const dayBuckets = new Set<string>();
      for (const item of continueWatching) {
        const d = new Date(item.updatedAt);
        const key = `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
        dayBuckets.add(key);
      }
      // Walk backwards from today counting consecutive days with activity.
      let streak = 0;
      const cursor = new Date();
      cursor.setHours(0, 0, 0, 0);
      // If today has no activity but yesterday does, start from yesterday so a
      // streak isn't broken just because the user hasn't watched yet today.
      const todayKey = `${cursor.getFullYear()}-${cursor.getMonth()}-${cursor.getDate()}`;
      if (!dayBuckets.has(todayKey)) {
        cursor.setDate(cursor.getDate() - 1);
      }
      // Cap at 30 days to avoid an infinite loop on bad timestamps.
      for (let i = 0; i < 30; i++) {
        const key = `${cursor.getFullYear()}-${cursor.getMonth()}-${cursor.getDate()}`;
        if (dayBuckets.has(key)) {
          streak++;
          cursor.setDate(cursor.getDate() - 1);
        } else {
          break;
        }
      }
      if (streak >= 2) {
        cards.push({
          id: "streak",
          icon: Flame,
          iconBg: "bg-orange-500/15 ring-1 ring-orange-500/25",
          iconColor: "text-orange-400",
          headline: `${streak}-day watching streak`,
          body: (
            <>
              You&apos;ve watched something every day for the last{" "}
              <span className="font-bold text-orange-400">{streak} days</span>.
              Keep the momentum going — pick your next title.
            </>
          ),
          actionLabel: "Keep watching",
          onAction: () => setView("home"),
        });
      }
    }

    // ── Insight 3: Completion Rate ────────────────────────────────────────
    if (continueWatching.length >= 2) {
      const finished = continueWatching.filter((w) => w.progress > 80).length;
      const rate = Math.round((finished / continueWatching.length) * 100);
      const inProgress = continueWatching.length - finished;
      cards.push({
        id: "completion-rate",
        icon: Target,
        iconBg: "bg-emerald-500/15 ring-1 ring-emerald-500/25",
        iconColor: "text-emerald-400",
        headline: `${rate}% completion rate`,
        body: (
          <>
            <span className="font-bold text-emerald-400">{finished}</span> of{" "}
            {continueWatching.length} titles finished (over 80% watched).
            {inProgress > 0 && (
              <>
                {" "}
                <span className="font-semibold text-foreground">
                  {inProgress}
                </span>{" "}
                still in progress — pick up where you left off.
              </>
            )}
          </>
        ),
        actionLabel: "Continue watching",
        onAction: () => setView("home"),
      });
    }

    // ── Insight 4: Binge Mode ─────────────────────────────────────────────
    // Triggered when a single title has been watched 3+ times (from the
    // synthetic demo counts map — real per-title watch counts aren't tracked
    // by the store since continueWatching dedupes by id).
    const watchCounts = getDemoWatchCounts();
    const bingeEntries = Object.entries(watchCounts)
      .filter(([, c]) => c >= 3)
      .sort((a, b) => b[1] - a[1]);
    if (bingeEntries.length > 0) {
      const [bingeId, bingeCount] = bingeEntries[0];
      const bingeTitle = getTitle(bingeId);
      if (bingeTitle) {
        cards.push({
          id: "binge",
          icon: TrendingUp,
          iconBg: "bg-rose-500/15 ring-1 ring-rose-500/25",
          iconColor: "text-rose-400",
          headline: "Binge watcher detected",
          body: (
            <>
              You watched{" "}
              <span className="font-bold text-foreground">
                {bingeTitle.title}
              </span>{" "}
              <span className="font-bold text-rose-400">
                {bingeCount} times
              </span>
              . Looks like you couldn&apos;t stop!
            </>
          ),
          actionLabel: `Open ${bingeTitle.title}`,
          onAction: () => openDetail(bingeTitle.id),
        });
      }
    }

    return cards;
  }, [watchlist, continueWatching, setView, setSearchQuery, openDetail]);

  if (insights.length === 0) {
    // No insights to show — render nothing (don't show an empty section).
    return null;
  }

  return (
    <motion.div variants={itemFade}>
      <SectionHeading icon={Lightbulb}>Insights</SectionHeading>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {insights.map((card, i) => {
          const Icon = card.icon;
          return (
            <motion.div
              key={card.id}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.05 + i * 0.07, type: "spring", stiffness: 200, damping: 24 }}
              className="stats-insight-card group relative flex h-full flex-col overflow-hidden rounded-2xl border border-border/60 bg-gradient-to-br from-card/80 via-card/60 to-background/40 p-5 transition-all duration-200 hover:border-primary/30 hover:shadow-[0_0_24px_oklch(0.83_0.14_95/10%)]"
            >
              {/* ambient gold glow on hover */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -right-8 -top-8 h-24 w-24 rounded-full bg-primary/8 blur-2xl opacity-0 transition-opacity duration-300 group-hover:opacity-100"
              />
              <div className="relative flex items-start gap-4">
                <div
                  className={cn(
                    "flex h-11 w-11 shrink-0 items-center justify-center rounded-xl",
                    card.iconBg
                  )}
                >
                  <Icon className={cn("h-5 w-5", card.iconColor)} />
                </div>
                <div className="min-w-0 flex-1">
                  <h3 className="text-base font-extrabold text-foreground">
                    {card.headline}
                  </h3>
                  <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                    {card.body}
                  </p>
                  {card.actionLabel && card.onAction && (
                    <button
                      onClick={card.onAction}
                      className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-primary/12 px-3 py-1.5 text-xs font-bold text-primary ring-1 ring-primary/20 transition-all hover:bg-primary/20 hover:shadow-md hover:shadow-primary/10"
                    >
                      {card.actionLabel}
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>
            </motion.div>
          );
        })}
      </div>
    </motion.div>
  );
}

/* ──────────────────────────── Section: Top Titles leaderboard ──────────────────────────── */

interface LeaderboardRow {
  id: string;
  title: string;
  posterPath: string | null;
  type: "movie" | "tv";
  progress: number;
  updatedAt: number;
  watchCount: number;
}

function TopTitles({
  continueWatching,
}: {
  continueWatching: {
    id: string;
    title: string;
    posterPath: string | null;
    type: "movie" | "tv";
    progress: number;
    updatedAt: number;
  }[];
}) {
  const openDetail = useNav((s) => s.openDetail);

  const rows = React.useMemo<LeaderboardRow[]>(() => {
    const counts = getDemoWatchCounts();
    const mapped = continueWatching.map((w) => ({
      ...w,
      watchCount: counts[w.id] ?? 1,
    }));
    // Sort by watch count desc, then progress desc, then recency.
    return mapped
      .sort((a, b) => {
        if (b.watchCount !== a.watchCount) return b.watchCount - a.watchCount;
        if (b.progress !== a.progress) return b.progress - a.progress;
        return b.updatedAt - a.updatedAt;
      })
      .slice(0, 5);
  }, [continueWatching]);

  return (
    <motion.div
      variants={itemFade}
      className="rounded-2xl border border-border/60 bg-card/40 p-5"
    >
      <SectionHeading
        icon={Crown}
        trailing={
          <span className="text-[11px] font-semibold text-muted-foreground">
            Most-watched titles
          </span>
        }
      >
        Top Titles
      </SectionHeading>

      {rows.length === 0 ? (
        <EmptyInline
          icon={Crown}
          title="No titles watched yet"
          desc="Your leaderboard fills in as you watch — the titles you return to most will rise to the top."
        />
      ) : (
        <ol className="space-y-2">
          {rows.map((row, i) => {
            const isTop = i === 0;
            const rankColor = isTop
              ? "bg-primary text-primary-foreground shadow-md shadow-primary/40"
              : i === 1
                ? "bg-primary/30 text-primary"
                : i === 2
                  ? "bg-primary/20 text-primary"
                  : "bg-muted text-muted-foreground";
            return (
              <motion.li
                key={row.id}
                initial={{ opacity: 0, x: -8 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.08 + i * 0.06, type: "spring", stiffness: 200, damping: 24 }}
              >
                <button
                  onClick={() => openDetail(row.id)}
                  className={cn(
                    "group flex w-full items-center gap-3 rounded-xl border border-border/40 bg-background/40 p-2.5 text-left transition-all duration-200 hover:border-primary/40 hover:bg-accent hover:shadow-md hover:shadow-primary/5"
                  )}
                >
                  {/* Rank badge */}
                  <div
                    className={cn(
                      "stats-leaderboard-rank flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm font-extrabold tabular-nums",
                      rankColor
                    )}
                    aria-label={`Rank ${i + 1}`}
                  >
                    {i + 1}
                  </div>

                  {/* Poster thumbnail */}
                  <div className="relative h-[60px] w-10 shrink-0 overflow-hidden rounded-md ring-1 ring-white/5">
                    <SmartImage
                      src={posterUrl(row.posterPath, "w200")}
                      alt={row.title}
                      className="h-full w-full object-cover"
                    />
                  </div>

                  {/* Title + meta */}
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="truncate text-sm font-bold text-foreground">
                        {row.title}
                      </span>
                      <Badge
                        variant="outline"
                        className="shrink-0 px-1.5 py-0 text-[9px] font-bold uppercase tracking-wide text-muted-foreground"
                      >
                        {row.type === "tv" ? (
                          <span className="inline-flex items-center gap-0.5">
                            <Tv className="h-2.5 w-2.5" /> TV
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-0.5">
                            <Film className="h-2.5 w-2.5" /> Movie
                          </span>
                        )}
                      </Badge>
                    </div>
                    <div className="mt-0.5 flex items-center gap-2 text-[11px] text-muted-foreground">
                      <span className="font-semibold text-primary">
                        Watched {row.watchCount}{" "}
                        {row.watchCount === 1 ? "time" : "times"}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{timeAgo(row.updatedAt)}</span>
                    </div>
                    {/* Progress bar */}
                    <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-border/60">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-primary/60 to-primary transition-[width] duration-500"
                        style={{ width: `${Math.max(2, Math.min(100, row.progress))}%` }}
                      />
                    </div>
                  </div>
                </button>
              </motion.li>
            );
          })}
        </ol>
      )}
    </motion.div>
  );
}

/* ──────────────────────────── Section: Weekly Pattern heatmap ──────────────────────────── */

function WeeklyPattern({
  continueWatching,
}: {
  continueWatching: { updatedAt: number }[];
}) {
  // 7 days × 4 time-of-day buckets. Initialize to 0.
  const grid = React.useMemo(() => {
    const g: number[][] = Array.from({ length: 7 }, () => [0, 0, 0, 0]);
    for (const item of continueWatching) {
      const d = new Date(item.updatedAt);
      const day = d.getDay();
      const bucket = bucketHour(d.getHours());
      g[day][bucket]++;
    }
    return g;
  }, [continueWatching]);

  const max = React.useMemo(() => {
    let m = 0;
    for (const row of grid) for (const v of row) if (v > m) m = v;
    return m;
  }, [grid]);

  const totalEntries = continueWatching.length;

  return (
    <motion.div
      variants={itemFade}
      className="rounded-2xl border border-border/60 bg-card/40 p-5"
    >
      <SectionHeading
        icon={CalendarDays}
        trailing={
          <span className="text-[11px] font-semibold text-muted-foreground">
            When you watch · {totalEntries} session
            {totalEntries !== 1 ? "s" : ""}
          </span>
        }
      >
        Weekly Pattern
      </SectionHeading>

      {totalEntries === 0 ? (
        <EmptyInline
          icon={CalendarDays}
          title="No pattern data yet"
          desc="Watch a few titles — this heatmap reveals when you're most active during the week."
        />
      ) : (
        <div className="space-y-3">
          <div className="overflow-x-auto">
            <div className="inline-grid min-w-full grid-cols-[auto_repeat(4,minmax(64px,1fr))] gap-1.5">
              {/* Header row: empty corner + 4 time-of-day labels */}
              <div />
              {TIME_BUCKETS.map((b) => (
                <div
                  key={b}
                  className="text-center text-[10px] font-bold uppercase tracking-wider text-muted-foreground/80"
                >
                  {b}
                </div>
              ))}

              {/* 7 day rows */}
              {DAY_LABELS.map((day, dayIdx) => (
                <React.Fragment key={day}>
                  <div className="flex items-center pr-2 text-[11px] font-bold text-muted-foreground">
                    {day}
                  </div>
                  {grid[dayIdx].map((count, bucketIdx) => {
                    const intensity = max > 0 ? count / max : 0;
                    // Opacity steps for a clean heatmap feel.
                    const opacity =
                      count === 0
                        ? 0
                        : intensity >= 0.75
                          ? 0.95
                          : intensity >= 0.5
                            ? 0.7
                            : intensity >= 0.25
                              ? 0.45
                              : 0.25;
                    return (
                      <TooltipProvider key={bucketIdx} delayDuration={120}>
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <div
                              className={cn(
                                "stats-heatmap-cell relative flex aspect-[2/1] items-center justify-center rounded-md border text-[11px] font-bold tabular-nums transition-all duration-200",
                                count === 0
                                  ? "border-white/5 bg-white/[0.02] text-transparent"
                                  : "border-primary/20 bg-primary text-primary-foreground hover:scale-[1.04] hover:shadow-md hover:shadow-primary/30"
                              )}
                              style={{
                                backgroundColor:
                                  count > 0
                                    ? `oklch(0.83 0.14 95 / ${opacity})`
                                    : undefined,
                                color: count > 0 && opacity < 0.55 ? "oklch(0.4 0.08 95)" : undefined,
                              }}
                            >
                              {count > 0 ? count : ""}
                            </div>
                          </TooltipTrigger>
                          <TooltipContent
                            side="top"
                            className="bg-popover text-popover-foreground border border-border/60 shadow-xl"
                          >
                            <p className="text-xs font-bold text-foreground">
                              {day} · {TIME_BUCKETS[bucketIdx]}
                            </p>
                            <p className="text-[11px] text-muted-foreground">
                              {bucketRangeLabel(bucketIdx)}
                            </p>
                            <p className="mt-1 text-[11px] font-semibold text-primary">
                              {count} title{count !== 1 ? "s" : ""} watched
                            </p>
                          </TooltipContent>
                        </Tooltip>
                      </TooltipProvider>
                    );
                  })}
                </React.Fragment>
              ))}
            </div>
          </div>

          {/* Legend */}
          <div className="flex items-center justify-end gap-2 text-[10px] text-muted-foreground">
            <span>Less</span>
            {[0, 0.25, 0.45, 0.7, 0.95].map((op) => (
              <div
                key={op}
                className="h-3 w-6 rounded-sm"
                style={{
                  backgroundColor:
                    op === 0 ? "oklch(1 0 0 / 2%)" : `oklch(0.83 0.14 95 / ${op})`,
                  border: op === 0 ? "1px solid oklch(1 0 0 / 5%)" : "1px solid oklch(0.83 0.14 95 / 20%)",
                }}
              />
            ))}
            <span>More</span>
          </div>
        </div>
      )}
    </motion.div>
  );
}

/* ──────────────────────────── Empty states ──────────────────────────── */

function EmptyInline({
  icon: Icon,
  title,
  desc,
  action,
}: {
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  desc: string;
  action?: React.ReactNode;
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
      {action && <div className="mt-1">{action}</div>}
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
          Your stats dashboard awaits
        </p>
        <p className="mt-2 text-sm text-muted-foreground">
          Watch a movie, bookmark a show, or search for something new — your statistics will come to life as you explore. The more you use Corsayer, the richer your insights become.
        </p>
      </div>
      <div className="flex flex-wrap items-center justify-center gap-3">
        <button
          onClick={() => setView("home")}
          className="inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-sm font-bold text-primary-foreground shadow-lg shadow-primary/30 transition-all hover:scale-[1.03]"
        >
          <Compass className="h-4 w-4" /> Browse Catalog
        </button>
        <button
          onClick={() => setView("search")}
          className="inline-flex items-center gap-2 rounded-xl border border-border/60 bg-card px-5 py-2.5 text-sm font-bold text-foreground transition-colors hover:bg-accent"
        >
          <Search className="h-4 w-4 text-primary" /> Search Titles
        </button>
      </div>
    </motion.div>
  );
}

/** Small CTA button used inside EmptyInline sections */
function EmptyCTAButton({ label, view }: { label: string; view: "home" | "search" }) {
  const setView = useNav((s) => s.setView);
  return (
    <button
      onClick={() => setView(view)}
      className="inline-flex items-center gap-1.5 rounded-lg bg-primary/12 px-3 py-1.5 text-xs font-bold text-primary ring-1 ring-primary/20 transition-all hover:bg-primary/20 hover:shadow-md hover:shadow-primary/10"
    >
      {label}
    </button>
  );
}
