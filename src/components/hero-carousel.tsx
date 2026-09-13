"use client";

import * as React from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Play, Info, Star, Plus, Check, ChevronLeft, ChevronRight } from "lucide-react";
import type { Title } from "@/lib/types";
import { backdropUrl } from "@/lib/catalog";
import { useNav, useApp } from "@/lib/store";
import { SmartImage } from "./smart-image";
import { cn } from "@/lib/utils";

interface HeroCarouselProps {
  titles: Title[];
}

export function HeroCarousel({ titles }: HeroCarouselProps) {
  const [index, setIndex] = React.useState(0);
  const [paused, setPaused] = React.useState(false);
  const [progress, setProgress] = React.useState(0);
  const [parallaxY, setParallaxY] = React.useState(0);
  const rafRef = React.useRef<number>(0);
  const sectionRef = React.useRef<HTMLElement>(null);
  const openDetail = useNav((s) => s.openDetail);
  const toggleWatchlist = useApp((s) => s.toggleWatchlist);

  const ROTATION_MS = 7000;

  // Mouse-move parallax handler.
  // NOTE: We must read `e.currentTarget.getBoundingClientRect()` synchronously
  // here — React nullifies `currentTarget` after the event handler returns, so
  // accessing it inside the requestAnimationFrame callback throws
  // "Cannot read properties of null (reading 'getBoundingClientRect')".
  // We capture both the rect and the clientY now, and only defer the state set.
  const handleMouseMove = React.useCallback((e: React.MouseEvent<HTMLElement>) => {
    const target = e.currentTarget;
    const clientY = e.clientY;
    if (!target) return;
    const rect = target.getBoundingClientRect();
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    rafRef.current = requestAnimationFrame(() => {
      const centerY = rect.top + rect.height / 2;
      const offset = ((clientY - centerY) / (rect.height / 2)) * -20;
      setParallaxY(Math.max(-20, Math.min(20, offset)));
    });
  }, []);

  const handleMouseLeave = React.useCallback(() => {
    setParallaxY(0);
  }, []);

  // Auto-rotation timer with progress tracking
  React.useEffect(() => {
    if (paused || titles.length <= 1) return;
    setProgress(0);

    const startTime = Date.now();
    const progressInterval = setInterval(() => {
      const elapsed = Date.now() - startTime;
      setProgress(Math.min((elapsed / ROTATION_MS) * 100, 100));
    }, 50);

    const id = setTimeout(() => {
      setIndex((i) => (i + 1) % titles.length);
    }, ROTATION_MS);

    return () => {
      clearTimeout(id);
      clearInterval(progressInterval);
    };
  }, [paused, titles.length, index]);

  if (titles.length === 0) return null;
  const current = titles[index];

  const go = (dir: 1 | -1) =>
    setIndex((i) => (i + dir + titles.length) % titles.length);

  const inList = useApp.getState().watchlist.some((x) => x.id === current.id);

  return (
    <section
      ref={sectionRef}
      className="relative h-[68vh] min-h-[460px] w-full overflow-hidden"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => { setPaused(false); handleMouseLeave(); }}
      onMouseMove={handleMouseMove}
      aria-roledescription="carousel"
    >
      <AnimatePresence mode="wait">
        <motion.div
          key={current.id}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.8, ease: "easeOut" }}
          className="absolute inset-0 overflow-hidden"
        >
          <SmartImage
            src={backdropUrl(current.backdropPath, "original")}
            alt={current.title}
            className="ken-burns h-full w-full object-cover"
            style={{ transform: `translateY(${parallaxY}px)` }}
          />
        </motion.div>
      </AnimatePresence>

      {/* Cinematic gradients — top vignette for topbar legibility + bottom fade */}
      <div className="absolute inset-0 hero-fade-top" />
      <div className="absolute inset-0 hero-fade-left" />
      <div className="absolute inset-0 hero-fade-bottom" />

      {/* Film grain texture overlay */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 opacity-[0.035]" style={{ backgroundImage: "url(\"data:image/svg+xml,%3Csvg viewBox='0 0 256 256' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noise'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noise)'/%3E%3C/svg%3E\")" }} />

      {/* Depth-of-field vignette with blur on edges */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0" style={{ boxShadow: "inset 0 0 120px 40px rgba(0,0,0,0.6), inset 0 0 200px 80px rgba(0,0,0,0.3)" }} />

      {/* Floating bokeh particles */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        <div className="animate-float-slow absolute left-[15%] top-[20%] h-3 w-3 rounded-full bg-primary/20 blur-sm" />
        <div className="animate-float-slower absolute right-[25%] top-[35%] h-4 w-4 rounded-full bg-primary/15 blur-sm" />
        <div className="animate-float-slow absolute left-[55%] top-[60%] h-2 w-2 rounded-full bg-primary/25 blur-[2px]" style={{ animationDelay: "-3s" }} />
        <div className="animate-float-slower absolute right-[10%] bottom-[25%] h-3 w-3 rounded-full bg-chart-2/15 blur-sm" style={{ animationDelay: "-5s" }} />
      </div>

      {/* Content */}
      <div className="absolute inset-0 flex items-end pb-16 sm:items-center sm:pb-0">
        <div className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <AnimatePresence mode="wait">
              <motion.div
                key={current.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.5, delay: 0.15 }}
              >
                <div className="mb-3 flex flex-wrap items-center gap-2 text-xs">
                  <span className="inline-flex items-center gap-1 rounded-full bg-primary/15 px-2.5 py-1 font-semibold text-primary ring-1 ring-primary/30">
                    <Star className="h-3 w-3 fill-primary" />
                    {current.voteAverage.toFixed(1)}
                  </span>
                  <span className="rounded-full bg-black/50 px-2.5 py-1 font-medium text-white backdrop-blur">
                    {current.year}
                  </span>
                  <span className="rounded-full bg-black/50 px-2.5 py-1 font-medium uppercase tracking-wide text-white backdrop-blur">
                    {current.type === "tv" ? "Series" : "Film"}
                  </span>
                  {current.genres.slice(0, 2).map((g) => (
                    <span
                      key={g}
                      className="rounded-full bg-black/50 px-2.5 py-1 font-medium text-white/80 backdrop-blur"
                    >
                      {g}
                    </span>
                  ))}
                </div>

                <h1 className="text-balance text-3xl font-extrabold leading-tight tracking-tight text-white sm:text-5xl lg:text-6xl" style={{ textShadow: "0 2px 4px rgba(0,0,0,0.9), 0 0 30px rgba(0,0,0,0.6)" }}>
                  {current.title}
                </h1>

                {current.tagline && (
                  <p className="mt-2 text-sm font-normal italic leading-relaxed text-primary/85 sm:text-base">
                    {current.tagline}
                  </p>
                )}

                <p className="mt-3 line-clamp-3 max-w-xl text-sm leading-relaxed text-white/80 sm:line-clamp-4 sm:text-base">
                  {current.overview}
                </p>

                <div className="mt-6 flex flex-wrap items-center gap-3">
                  <button
                    onClick={() => openDetail(current.id)}
                    className="inline-flex h-11 items-center gap-2 rounded-xl bg-primary px-6 text-sm font-bold text-primary-foreground shadow-lg shadow-primary/30 transition-all hover:scale-[1.03] hover:bg-primary/90 active:scale-95"
                  >
                    <Play className="h-4 w-4 fill-primary-foreground" />
                    Play Now
                  </button>
                  <button
                    onClick={() => openDetail(current.id)}
                    className="inline-flex h-11 items-center gap-2 rounded-xl border border-white/20 bg-white/10 px-6 text-sm font-bold text-white backdrop-blur transition-all hover:bg-white/20"
                  >
                    <Info className="h-4 w-4" />
                    Details
                  </button>
                  <button
                    onClick={() => toggleWatchlist(current)}
                    className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-white/20 bg-white/10 text-white backdrop-blur transition-all hover:bg-white/20"
                    aria-label={inList ? "Remove from watchlist" : "Add to watchlist"}
                  >
                    {inList ? (
                      <Check className="h-5 w-5 text-primary" />
                    ) : (
                      <Plus className="h-5 w-5" />
                    )}
                  </button>
                </div>
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </div>

      {/* Controls + dots + progress bar */}
      <div className="absolute bottom-6 right-4 flex items-center gap-3 sm:right-8">
        <div className="flex items-center gap-2">
          {titles.map((_, i) => (
            <button
              key={i}
              onClick={() => setIndex(i)}
              aria-label={`Go to slide ${i + 1}`}
              className="relative flex h-3 items-center transition-all duration-300"
            >
              {i === index ? (
                <span className="relative block h-[3px] w-7 overflow-hidden rounded-full bg-white/25">
                  <span
                    className="absolute left-0 top-0 h-full rounded-full bg-primary transition-all duration-100 ease-linear"
                    style={{ width: `${progress}%` }}
                  />
                </span>
              ) : (
                <span className="block h-[3px] w-2 rounded-full bg-white/40 transition-colors hover:bg-white/70" />
              )}
            </button>
          ))}
        </div>
        <div className="flex gap-1">
          <button
            onClick={() => go(-1)}
            className="flex h-8 w-8 items-center justify-center rounded-full border border-white/20 bg-black/40 text-white backdrop-blur transition-colors hover:bg-black/60"
            aria-label="Previous"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button
            onClick={() => go(1)}
            className="flex h-8 w-8 items-center justify-center rounded-full border border-white/20 bg-black/40 text-white backdrop-blur transition-colors hover:bg-black/60"
            aria-label="Next"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Progress bar at very bottom */}
      <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-white/5">
        <div
          className="h-full bg-primary transition-all duration-100 ease-linear"
          style={{ width: `${progress}%` }}
        />
      </div>
    </section>
  );
}
