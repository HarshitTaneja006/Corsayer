"use client";

import { cn } from "@/lib/utils";

interface SkeletonProps {
  className?: string;
}

export function Skeleton({ className }: SkeletonProps) {
  return (
    <div className={cn("animate-pulse rounded-md bg-muted/50", className)} />
  );
}

/** Skeleton grid for poster cards (used while a view loads). */
export function PosterGridSkeleton({ count = 12 }: { count?: number }) {
  return (
    <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="space-y-2">
          <Skeleton className="aspect-[2/3] w-full rounded-xl" />
          <Skeleton className="h-3 w-3/4" />
          <Skeleton className="h-2 w-1/3" />
        </div>
      ))}
    </div>
  );
}

/** Skeleton for a single content rail (horizontal). */
export function RailSkeleton() {
  return (
    <section className="px-4 sm:px-6 lg:px-8">
      <Skeleton className="mb-3 h-6 w-48" />
      <div className="no-scrollbar flex gap-3 overflow-hidden sm:gap-4">
        {Array.from({ length: 7 }).map((_, i) => (
          <div key={i} className="w-36 shrink-0 space-y-2 sm:w-40">
            <Skeleton className="aspect-[2/3] w-full rounded-xl" />
            <Skeleton className="h-3 w-3/4" />
            <Skeleton className="h-2 w-1/3" />
          </div>
        ))}
      </div>
    </section>
  );
}

/** Skeleton for the hero carousel. */
export function HeroSkeleton() {
  return (
    <div className="relative h-[68vh] min-h-[460px] w-full overflow-hidden">
      <Skeleton className="h-full w-full" />
      <div className="absolute bottom-16 left-4 right-4 sm:left-6 lg:left-8">
        <Skeleton className="mb-3 h-6 w-64" />
        <Skeleton className="mb-2 h-12 w-96 max-w-full" />
        <Skeleton className="mb-4 h-4 w-80 max-w-full" />
        <div className="flex gap-3">
          <Skeleton className="h-12 w-32 rounded-xl" />
          <Skeleton className="h-12 w-24 rounded-xl" />
        </div>
      </div>
    </div>
  );
}
