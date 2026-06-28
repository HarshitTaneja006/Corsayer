"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

interface SmartImageProps extends React.ImgHTMLAttributes<HTMLImageElement> {
  src: string | null | undefined;
  alt: string;
  fallback?: string;
  fallbackClassName?: string;
}

/**
 * Image with graceful fallback. If the source fails to load (e.g. a TMDB path
 * is stale), it swaps to a branded gradient placeholder.
 */
export function SmartImage({
  src,
  alt,
  className,
  fallbackClassName,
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
          "relative flex items-center justify-center bg-gradient-to-br from-primary/15 via-card to-card text-primary/40",
          fallbackClassName,
          className
        )}
        aria-label={alt}
        role="img"
      >
        <svg
          viewBox="0 0 24 24"
          className="h-1/4 w-1/4 opacity-40"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
        >
          <rect x="3" y="3" width="18" height="18" rx="2" />
          <circle cx="8.5" cy="8.5" r="1.5" />
          <path d="m21 15-5-5L5 21" />
        </svg>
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
        !loaded && "animate-pulse bg-muted/40"
      )}
      {...rest}
    />
  );
}
