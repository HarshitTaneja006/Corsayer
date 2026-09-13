"use client";

import * as React from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

interface ContentRailProps {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  className?: string;
  /** Optional "See all" link label, shown on the right of the heading (olive-gold, appears on rail hover). */
  seeAllLabel?: string;
  /** Click handler for the "See all" link. If omitted, the link is hidden even if seeAllLabel is set. */
  onSeeAll?: () => void;
}

export function ContentRail({ title, subtitle, children, className, seeAllLabel, onSeeAll }: ContentRailProps) {
  const scrollerRef = React.useRef<HTMLDivElement>(null);
  const [canScrollLeft, setCanScrollLeft] = React.useState(false);
  const [canScrollRight, setCanScrollRight] = React.useState(true);

  const checkScroll = React.useCallback(() => {
    const el = scrollerRef.current;
    if (!el) return;
    setCanScrollLeft(el.scrollLeft > 4);
    setCanScrollRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 4);
  }, []);

  React.useEffect(() => {
    checkScroll();
    const el = scrollerRef.current;
    if (!el) return;
    el.addEventListener("scroll", checkScroll, { passive: true });
    const ro = new ResizeObserver(checkScroll);
    ro.observe(el);
    return () => {
      el.removeEventListener("scroll", checkScroll);
      ro.disconnect();
    };
  }, [checkScroll]);

  const scrollBy = (dir: 1 | -1) => {
    const el = scrollerRef.current;
    if (!el) return;
    const amount = Math.min(el.clientWidth * 0.85, 900);
    el.scrollBy({ left: dir * amount, behavior: "smooth" });
  };

  return (
    <section className={cn("group/rail relative", className)}>
      <div className="mb-3 flex items-end justify-between gap-4 rounded-xl border border-white/5 bg-background/60 px-4 py-2 shadow-lg shadow-black/20 backdrop-blur-md">
        <div className="min-w-0">
          <h2 className="truncate text-lg font-bold tracking-tight text-foreground sm:text-xl">
            {title}
          </h2>
          {subtitle && (
            <p className="mt-0.5 truncate text-xs text-muted-foreground sm:text-sm">{subtitle}</p>
          )}
        </div>
        <div className="flex shrink-0 items-center gap-2">
          {seeAllLabel && onSeeAll && (
            <button
              onClick={onSeeAll}
              className="translate-x-1 inline-flex items-center gap-0.5 text-xs font-semibold text-primary opacity-0 transition-all duration-200 hover:text-primary group-hover/rail:translate-x-0 group-hover/rail:opacity-100"
            >
              {seeAllLabel}
              <ChevronRight className="h-3 w-3" />
            </button>
          )}
          <div className="flex items-center gap-1">
            <button
              onClick={() => scrollBy(-1)}
              disabled={!canScrollLeft}
              className={cn(
                "flex h-9 w-9 items-center justify-center rounded-full border border-border/60 bg-card/60 text-muted-foreground backdrop-blur transition-all",
                canScrollLeft ? "opacity-60 hover:opacity-100 hover:bg-accent hover:border-primary/40 hover:text-primary" : "cursor-default opacity-20"
              )}
              aria-label="Scroll left"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              onClick={() => scrollBy(1)}
              disabled={!canScrollRight}
              className={cn(
                "flex h-9 w-9 items-center justify-center rounded-full border border-border/60 bg-card/60 text-muted-foreground backdrop-blur transition-all",
                canScrollRight ? "opacity-60 hover:opacity-100 hover:bg-accent hover:border-primary/40 hover:text-primary" : "cursor-default opacity-20"
              )}
              aria-label="Scroll right"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
      <div className="relative">
        <div
          ref={scrollerRef}
          className="no-scrollbar flex gap-3 overflow-x-auto scroll-smooth px-1 pb-4 sm:gap-4"
        >
          {children}
        </div>
        {/* Fade gradient on right edge to indicate more content (80px, gradual) */}
        {canScrollRight && (
          <div className="pointer-events-none absolute right-0 top-0 bottom-4 w-20 bg-gradient-to-l from-background via-background/70 to-transparent" />
        )}
      </div>
    </section>
  );
}
