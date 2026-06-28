"use client";

import * as React from "react";
import Hls from "hls.js";
import { AlertCircle, Loader2, Maximize2, Volume2, VolumeX } from "lucide-react";
import { cn } from "@/lib/utils";

interface VideoPlayerProps {
  src: string;
  kind: "hls" | "mp4";
  poster?: string;
  autoPlay?: boolean;
  className?: string;
  onProgress?: (pct: number) => void;
}

/**
 * Native HTML5 player with HLS.js for .m3u8 streams.
 * Used by the "OS Scraper" / "Debrid" branches — no third-party web player,
 * no ads. Pure direct-stream playback.
 */
export function VideoPlayer({ src, kind, poster, autoPlay, className, onProgress }: VideoPlayerProps) {
  const videoRef = React.useRef<HTMLVideoElement>(null);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [muted, setMuted] = React.useState(false);

  React.useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    setLoading(true);
    setError(null);

    let hls: Hls | null = null;
    if (kind === "hls") {
      if (video.canPlayType("application/vnd.apple.mpegurl")) {
        // Safari native HLS
        video.src = src;
      } else if (Hls.isSupported()) {
        hls = new Hls({ enableWorker: true, lowLatencyMode: false });
        hls.loadSource(src);
        hls.attachMedia(video);
        hls.on(Hls.Events.MANIFEST_PARSED, () => setLoading(false));
        hls.on(Hls.Events.ERROR, (_e, data) => {
          if (data.fatal) {
            setError(`Playback error: ${data.details || data.type}`);
            setLoading(false);
          }
        });
      } else {
        setError("HLS not supported in this browser.");
        setLoading(false);
      }
    } else {
      video.src = src;
    }

    return () => {
      if (hls) hls.destroy();
    };
  }, [src, kind]);

  const enterFullscreen = () => {
    const video = videoRef.current;
    if (!video) return;
    if (video.requestFullscreen) video.requestFullscreen();
  };

  return (
    <div className={cn("relative aspect-video w-full overflow-hidden rounded-xl bg-black", className)}>
      <video
        ref={videoRef}
        poster={poster}
        autoPlay={autoPlay}
        muted={muted}
        playsInline
        controls
        className="h-full w-full"
        onLoadedData={() => setLoading(false)}
        onError={() => {
          setError("Failed to load stream.");
          setLoading(false);
        }}
        onTimeUpdate={(e) => {
          const v = e.currentTarget;
          if (v.duration && onProgress) {
            onProgress((v.currentTime / v.duration) * 100);
          }
        }}
      />

      {loading && !error && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/40">
          <div className="flex items-center gap-2 rounded-full bg-black/70 px-4 py-2 text-sm text-white backdrop-blur">
            <Loader2 className="h-4 w-4 animate-spin" />
            Buffering stream…
          </div>
        </div>
      )}

      {error && (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-black/80 p-6 text-center">
          <AlertCircle className="h-10 w-10 text-destructive" />
          <div className="max-w-sm text-sm text-white/90">{error}</div>
          <p className="max-w-sm text-xs text-white/50">
            Try a different source from the selector. The native resolver falls back to
            a scraper demo stream when no debrid provider resolves the title.
          </p>
        </div>
      )}

      {/* Custom controls overlay (mute + fullscreen) */}
      <div className="absolute bottom-3 right-3 flex gap-1.5">
        <button
          onClick={() => setMuted((m) => !m)}
          className="flex h-8 w-8 items-center justify-center rounded-lg bg-black/60 text-white backdrop-blur transition-colors hover:bg-black/80"
          aria-label={muted ? "Unmute" : "Mute"}
        >
          {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
        </button>
        <button
          onClick={enterFullscreen}
          className="flex h-8 w-8 items-center justify-center rounded-lg bg-black/60 text-white backdrop-blur transition-colors hover:bg-black/80"
          aria-label="Fullscreen"
        >
          <Maximize2 className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
