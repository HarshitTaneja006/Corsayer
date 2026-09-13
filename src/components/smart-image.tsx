"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

interface SmartImageProps extends React.ImgHTMLAttributes<HTMLImageElement> {
  src: string | null | undefined;
  alt: string;
  fallback?: string;
  fallbackClassName?: string;
  /** When true, disables blur-up transition (useful for tiny icons/avatars). */
  noBlurUp?: boolean;
}

/**
 * Image with graceful fallback. If the source fails to load (e.g. a TMDB path
 * is stale), it swaps to a branded gradient placeholder (Corsayer film glyph).
 *
 * Loads with a subtle blur-up transition: starts as opacity-0 + blur(8px) +
 * scale(1.04), then transitions to opacity-1 + blur(0) + scale(1) over 320ms
 * when the underlying <img> fires `onLoad`.
 */
export function SmartImage({
  src,
  alt,
  className,
  fallbackClassName,
  noBlurUp = false,
  ...rest
}: SmartImageProps) {
  const [errored, setErrored] = React.useState(false);
  const [loaded, setLoaded] = React.useState(false);

  React.useEffect(() => {
    setErrored(false);
    setLoaded(false);
  }, [src]);

  if (!src || errored) {
    return (
      <div
        className={cn(
          "relative flex items-center justify-center overflow-hidden bg-gradient-to-br from-primary/15 via-card to-card text-primary/40",
          fallbackClassName,
          className
        )}
        aria-label={alt}
        role="img"
      >
        {/* Branded Corsayer film glyph (anchor + film) */}
        <div className="flex flex-col items-center gap-1.5 opacity-50">
          <svg
            viewBox="0 0 24 24"
            className="h-1/4 w-1/4 max-h-10 max-w-10"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <rect x="2.5" y="6" width="19" height="12" rx="2" />
            <path d="M2.5 10h19M7 6v4M17 6v4M7 14v4M17 14v4" />
            <circle cx="4.5" cy="8" r="0.6" fill="currentColor" />
          </svg>
          <span className="text-[9px] font-bold uppercase tracking-[0.18em] text-primary/50">
            Corsayer
          </span>
        </div>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      loading="lazy"
      onLoad={() => setLoaded(true)}
      onError={() => setErrored(true)}
      className={cn(
        className,
        !loaded && !noBlurUp && "img-blur-up",
        loaded && !noBlurUp && "img-blur-up is-loaded",
        !loaded && noBlurUp && "animate-pulse bg-muted/40"
      )}
      {...rest}
    />
  );
}
