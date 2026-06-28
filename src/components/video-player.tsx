"use client";

import * as React from "react";
import Hls from "hls.js";
import { motion, AnimatePresence } from "framer-motion";
import {
  AlertCircle, Loader2, Maximize2, Minimize2, Volume2, VolumeX,
  Play, Pause, SkipForward, Rewind, FastForward,
  Captions, Gauge, Settings2,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface SubtitleTrack {
  url: string;
  label: string;
  lang: string;
  default?: boolean;
}

export type VideoQuality = "auto" | "4k" | "1080p" | "720p" | "480p";

interface SkipIntroWindow {
  start: number;
  end: number;
}

interface VideoPlayerProps {
  src: string;
  kind: "hls" | "mp4";
  poster?: string;
  autoPlay?: boolean;
  className?: string;
  /** Called with playback percentage (0-100) on time update. */
  onProgress?: (pct: number) => void;
  /** Called when the media ends (e.g. to auto-advance to the next episode). */
  onEnded?: () => void;
  /** Whether there's a next episode available (controls the "Next" button visibility). */
  hasNext?: boolean;
  /** Optional label for the next-episode action (e.g. "S1 E2"). */
  nextLabel?: string;
  /** VTT subtitle tracks. When omitted/empty, the CC popover shows only "Off". */
  subtitles?: SubtitleTrack[];
  /** Initial quality preference for HLS streams. Auto by default. */
  quality?: VideoQuality;
  /** Show a "Skip Intro" button during this time window. `true` defaults to {start:0,end:30}. */
  skipIntro?: SkipIntroWindow | boolean;
}

const SPEEDS = [0.5, 0.75, 1, 1.25, 1.5, 2] as const;

const QUALITY_HEIGHTS: Record<Exclude<VideoQuality, "auto">, number> = {
  "4k": 2160,
  "1080p": 1080,
  "720p": 720,
  "480p": 480,
};

const QUALITY_ORDER: Exclude<VideoQuality, "auto">[] = ["4k", "1080p", "720p", "480p"];

const QUALITY_LABELS: Record<VideoQuality, string> = {
  auto: "Auto",
  "4k": "4K",
  "1080p": "1080p",
  "720p": "720p",
  "480p": "480p",
};

function heightToLabel(h: number): string {
  if (h >= 2160) return "4K";
  if (h >= 1080) return "1080p";
  if (h >= 720) return "720p";
  if (h >= 480) return "480p";
  return `${h}p`;
}

type PopoverKind = "subtitles" | "speed" | "quality" | null;

/**
 * Native HTML5 player with HLS.js for .m3u8 streams.
 * Used by the "OS Scraper" / "Debrid" branches — no third-party web player,
 * no ads. Pure direct-stream playback.
 *
 * Keyboard shortcuts (when player is focus/hovered):
 *   Space / K  — play / pause
 *   ← / →       — seek ±5s
 *   J / L       — seek ±10s
 *   F           — toggle fullscreen
 *   M           — mute / unmute
 *   N           — next episode (if `onNext` provided)
 *   < / >       — decrease / increase playback speed
 *   Esc         — close any open popover
 */
export function VideoPlayer({
  src,
  kind,
  poster,
  autoPlay,
  className,
  onProgress,
  onEnded,
  hasNext,
  nextLabel,
  subtitles,
  quality,
  skipIntro,
}: VideoPlayerProps) {
  const containerRef = React.useRef<HTMLDivElement>(null);
  const videoRef = React.useRef<HTMLVideoElement>(null);
  const hlsRef = React.useRef<Hls | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [muted, setMuted] = React.useState(false);
  const [playing, setPlaying] = React.useState(false);
  const [isFs, setIsFs] = React.useState(false);
  const [ended, setEnded] = React.useState(false);

  // Track whether the user has hovered/focused the player — keyboard shortcuts
  // only fire when the player region is "active" to avoid hijacking global keys.
  const [playerActive, setPlayerActive] = React.useState(false);

  // --- Subtitles ---
  const [subtitleIdx, setSubtitleIdx] = React.useState(-1);
  // HLS-embedded subtitle tracks auto-detected from the stream.
  const [hlsSubtitles, setHlsSubtitles] = React.useState<SubtitleTrack[]>([]);

  // --- Playback speed ---
  const [playbackRate, setPlaybackRate] = React.useState(1);

  // --- Quality (HLS) ---
  const [selectedQuality, setSelectedQuality] = React.useState<VideoQuality>(quality ?? "auto");
  const [levels, setLevels] = React.useState<{ height: number; index: number }[]>([]);
  const [effectiveHeight, setEffectiveHeight] = React.useState<number | null>(null);

  // --- Popover state (only one open at a time) ---
  const [openPopover, setOpenPopover] = React.useState<PopoverKind>(null);
  const popoverRefs = React.useRef<Array<HTMLDivElement | null>>([]);

  // --- Skip intro ---
  const introWindow: SkipIntroWindow | null = React.useMemo(() => {
    if (skipIntro === true) return { start: 0, end: 30 };
    if (skipIntro === false || skipIntro == null) return null;
    return skipIntro;
  }, [skipIntro]);
  const [inIntro, setInIntro] = React.useState(false);

  // Apply a quality selection to the underlying hls.js instance.
  const applyQuality = React.useCallback(
    (q: VideoQuality, lvls?: { height: number; index: number }[]) => {
      const hls = hlsRef.current;
      if (!hls) return;
      const useLevels = lvls ?? levels;
      if (q === "auto") {
        hls.currentLevel = -1;
        return;
      }
      const targetHeight = QUALITY_HEIGHTS[q];
      // Prefer an exact height match.
      const exact = useLevels.find((l) => l.height === targetHeight);
      if (exact) {
        hls.currentLevel = exact.index;
        return;
      }
      // Otherwise fall back to the closest available lower level, then lowest.
      const sortedDesc = [...useLevels].sort((a, b) => b.height - a.height);
      const lower = sortedDesc.find((l) => l.height <= targetHeight);
      const pick = lower ?? sortedDesc[sortedDesc.length - 1];
      if (pick) hls.currentLevel = pick.index;
    },
    [levels],
  );

  React.useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    setLoading(true);
    setError(null);
    setEnded(false);
    setLevels([]);
    setEffectiveHeight(null);
    setHlsSubtitles([]);

    let hls: Hls | null = null;
    if (kind === "hls") {
      if (video.canPlayType("application/vnd.apple.mpegurl")) {
        // Safari native HLS — no hls.js levels API available.
        video.src = src;
        setLoading(false);
      } else if (Hls.isSupported()) {
        hls = new Hls({ enableWorker: true, lowLatencyMode: false });
        hlsRef.current = hls;
        hls.loadSource(src);
        hls.attachMedia(video);
        hls.on(Hls.Events.MANIFEST_PARSED, () => {
          setLoading(false);
          if (hls) {
            const lvls = hls.levels
              .map((l, i) => ({ height: l.height, index: i }))
              .filter((l) => l.height > 0);
            setLevels(lvls);
            applyQuality(selectedQuality, lvls);
          }
        });
        hls.on(Hls.Events.LEVEL_SWITCHED, (_e, data) => {
          if (hls) {
            const lvl = hls.levels[data.level];
            if (lvl) setEffectiveHeight(lvl.height);
          }
        });
        // Auto-detect HLS-embedded subtitle tracks
        hls.on(Hls.Events.SUBTITLE_TRACKS_LOADED, () => {
          if (hls) {
            const tracks = hls.subtitleTracks.map((t) => ({
              url: t.url,
              label: t.name || t.lang || `Track ${t.id + 1}`,
              lang: t.lang || "und",
              default: t.default ?? false,
            }));
            setHlsSubtitles(tracks);
          }
        });
        // Also check if subtitle tracks are already available (for manifests that load quickly)
        if (hls.subtitleTracks && hls.subtitleTracks.length > 0) {
          const tracks = hls.subtitleTracks.map((t) => ({
            url: t.url,
            label: t.name || t.lang || `Track ${t.id + 1}`,
            lang: t.lang || "und",
            default: t.default ?? false,
          }));
          setHlsSubtitles(tracks);
        }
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
      hlsRef.current = null;
    };
    // Intentionally only re-init on src/kind change — re-running on quality
    // changes would restart playback. Quality is applied via applyQuality()
    // inside the MANIFEST_PARSED handler and the selectQuality() callback.
  }, [src, kind]);

  // Resolved subtitles: merge prop-provided tracks with HLS-embedded tracks.
  // HLS-embedded tracks are detected automatically via the SUBTITLE_TRACKS_LOADED event.
  const resolvedSubtitles = React.useMemo(() => {
    if (subtitles && subtitles.length > 0) return subtitles;
    return hlsSubtitles;
  }, [subtitles, hlsSubtitles]);

  // Initialise subtitle selection from the resolved tracks (default track → Off).
  React.useEffect(() => {
    if (resolvedSubtitles.length > 0) {
      const defIdx = resolvedSubtitles.findIndex((s) => s.default);
      setSubtitleIdx(defIdx >= 0 ? defIdx : -1);
    } else {
      setSubtitleIdx(-1);
    }
  }, [resolvedSubtitles]);

  // Push subtitle mode changes to the underlying TextTracks.
  // Also syncs HLS subtitle track selection for embedded tracks.
  React.useEffect(() => {
    const v = videoRef.current;
    if (!v) return;
    const tracks = v.textTracks;
    for (let i = 0; i < tracks.length; i++) {
      tracks[i].mode = i === subtitleIdx ? "showing" : "disabled";
    }
    // Sync hls.js subtitle track index for embedded subtitle tracks
    const hls = hlsRef.current;
    if (hls && hls.subtitleTracks.length > 0) {
      hls.subtitleTrack = subtitleIdx >= 0 ? subtitleIdx : -1;
    }
  }, [subtitleIdx, resolvedSubtitles]);

  // Keep <video>.playbackRate in sync with state.
  React.useEffect(() => {
    const v = videoRef.current;
    if (v) v.playbackRate = playbackRate;
  }, [playbackRate]);

  // Fullscreen change listener
  React.useEffect(() => {
    const onFs = () => setIsFs(!!document.fullscreenElement);
    document.addEventListener("fullscreenchange", onFs);
    return () => document.removeEventListener("fullscreenchange", onFs);
  }, []);

  // Click-outside handler for popovers.
  React.useEffect(() => {
    if (!openPopover) return;
    const onDown = (e: MouseEvent) => {
      const target = e.target as Node | null;
      if (!target) return;
      const inside = popoverRefs.current.some((r) => r && r.contains(target));
      if (!inside) setOpenPopover(null);
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [openPopover]);

  const enterFullscreen = () => {
    const el = containerRef.current;
    if (!el) return;
    if (el.requestFullscreen) el.requestFullscreen();
  };
  const exitFullscreen = () => {
    if (document.fullscreenElement && document.exitFullscreen) document.exitFullscreen();
  };
  const toggleFullscreen = () => (document.fullscreenElement ? exitFullscreen() : enterFullscreen());

  const togglePlay = () => {
    const v = videoRef.current;
    if (!v) return;
    if (v.paused) {
      v.play().catch(() => {});
    } else {
      v.pause();
    }
  };

  const seekBy = (sec: number) => {
    const v = videoRef.current;
    if (!v || !v.duration) return;
    v.currentTime = Math.max(0, Math.min(v.duration, v.currentTime + sec));
  };

  const changeSpeed = (dir: -1 | 1) => {
    setPlaybackRate((cur) => {
      const idx = SPEEDS.indexOf(cur as (typeof SPEEDS)[number]);
      const baseIdx = idx >= 0 ? idx : SPEEDS.indexOf(1);
      const newIdx = Math.max(0, Math.min(SPEEDS.length - 1, baseIdx + dir));
      return SPEEDS[newIdx];
    });
  };

  const selectQuality = (q: VideoQuality) => {
    setSelectedQuality(q);
    applyQuality(q);
    setOpenPopover(null);
  };

  const isQualityAvailable = (q: Exclude<VideoQuality, "auto">): boolean => {
    const targetHeight = QUALITY_HEIGHTS[q];
    return levels.some((l) => l.height === targetHeight);
  };

  // HD badge label: shows the effective playing quality.
  const hdBadgeLabel = React.useMemo(() => {
    if (selectedQuality !== "auto") {
      return QUALITY_LABELS[selectedQuality];
    }
    if (effectiveHeight) return heightToLabel(effectiveHeight);
    return "AUTO";
  }, [selectedQuality, effectiveHeight]);

  // Keyboard shortcuts (only when player region is active)
  React.useEffect(() => {
    if (!playerActive) return;
    const onKey = (e: KeyboardEvent) => {
      const v = videoRef.current;
      if (!v) return;
      // Don't hijack modifier combos (Cmd/Ctrl/Alt) — let the browser handle them.
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      switch (e.key.toLowerCase()) {
        case " ":
        case "k":
          e.preventDefault();
          togglePlay();
          break;
        case "arrowleft":
          e.preventDefault();
          seekBy(-5);
          break;
        case "arrowright":
          e.preventDefault();
          seekBy(5);
          break;
        case "j":
          e.preventDefault();
          seekBy(-10);
          break;
        case "l":
          e.preventDefault();
          seekBy(10);
          break;
        case "f":
          e.preventDefault();
          toggleFullscreen();
          break;
        case "m":
          e.preventDefault();
          setMuted((m) => {
            if (v) v.muted = !m;
            return !m;
          });
          break;
        case "n":
          if (hasNext && onEnded && ended) {
            e.preventDefault();
            onEnded();
          }
          break;
        case "<":
          e.preventDefault();
          changeSpeed(-1);
          break;
        case ">":
          e.preventDefault();
          changeSpeed(1);
          break;
        case "escape":
          if (openPopover) {
            e.preventDefault();
            setOpenPopover(null);
          }
          break;
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [playerActive, hasNext, ended, onEnded, openPopover]);

  const togglePopover = (k: PopoverKind) =>
    setOpenPopover((cur) => (cur === k ? null : k));

  const popoverItemCls = (active: boolean) =>
    cn(
      "flex w-full items-center justify-between rounded-lg px-3 py-2 text-xs font-medium text-white/80 transition-colors hover:bg-white/10",
      active && "bg-primary/20 text-primary",
    );

  return (
    <div
      ref={containerRef}
      className={cn("group relative aspect-video w-full overflow-hidden rounded-xl bg-black", className)}
      onMouseEnter={() => setPlayerActive(true)}
      onMouseLeave={() => {
        setPlayerActive(false);
        setOpenPopover(null);
      }}
      onFocus={() => setPlayerActive(true)}
      onBlur={() => setPlayerActive(false)}
      tabIndex={0}
    >
      <video
        ref={videoRef}
        poster={poster}
        autoPlay={autoPlay}
        muted={muted}
        playsInline
        controls={false}
        className="h-full w-full"
        onLoadedData={() => setLoading(false)}
        onPlay={() => { setPlaying(true); setEnded(false); }}
        onPause={() => setPlaying(false)}
        onEnded={() => {
          setEnded(true);
          setPlaying(false);
          onEnded?.();
        }}
        onError={() => {
          setError("Failed to load stream.");
          setLoading(false);
        }}
        onTimeUpdate={(e) => {
          const v = e.currentTarget;
          if (v.duration && onProgress) {
            onProgress((v.currentTime / v.duration) * 100);
          }
          if (introWindow) {
            const inside = v.currentTime >= introWindow.start && v.currentTime < introWindow.end;
            setInIntro((prev) => (prev !== inside ? inside : prev));
          }
        }}
      >
        {resolvedSubtitles.map((s, i) => (
          <track
            key={`${s.lang}-${i}-${s.url}`}
            kind="subtitles"
            src={s.url}
            srcLang={s.lang}
            label={s.label}
            default={i === subtitleIdx && subtitleIdx >= 0}
          />
        ))}
      </video>

      {/* Skip Intro button — slides in from the right while inside the intro window */}
      <AnimatePresence>
        {inIntro && introWindow && (
          <motion.button
            type="button"
            initial={{ opacity: 0, x: 48 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 48 }}
            transition={{ duration: 0.25, ease: "easeOut" }}
            onClick={() => {
              const v = videoRef.current;
              if (v) v.currentTime = introWindow.end;
              setInIntro(false);
            }}
            className="absolute bottom-24 right-4 z-30 inline-flex h-10 items-center gap-2 rounded-xl bg-primary px-4 text-xs font-bold text-primary-foreground shadow-xl shadow-primary/30"
            aria-label="Skip intro"
          >
            <SkipForward className="h-4 w-4" />
            Skip Intro
          </motion.button>
        )}
      </AnimatePresence>

      {/* Center play/pause click target — toggles play, hides on fullscreen native controls */}
      <button
        onClick={togglePlay}
        aria-label={playing ? "Pause" : "Play"}
        className="absolute inset-0 flex items-center justify-center bg-transparent"
      >
        {!playing && !loading && !error && (
          <span className="pointer-events-none flex h-16 w-16 items-center justify-center rounded-full bg-black/60 text-white opacity-0 backdrop-blur transition-opacity duration-200 group-hover:opacity-100">
            <Play className="h-7 w-7 translate-x-0.5 fill-white" />
          </span>
        )}
      </button>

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

      {/* Bottom control bar — always visible at lower opacity, brightens on hover */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 flex items-center gap-2 bg-gradient-to-t from-black/85 via-black/40 to-transparent px-3 pb-3 pt-12 opacity-70 transition-opacity duration-200 group-hover:opacity-100">
        <button
          onClick={togglePlay}
          className="pointer-events-auto flex h-9 w-9 items-center justify-center rounded-lg bg-white/10 text-white backdrop-blur transition-colors hover:bg-white/20"
          aria-label={playing ? "Pause" : "Play"}
        >
          {playing ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4 translate-x-0.5" />}
        </button>
        <button
          onClick={() => seekBy(-10)}
          className="pointer-events-auto hidden h-9 w-9 items-center justify-center rounded-lg bg-white/10 text-white backdrop-blur transition-colors hover:bg-white/20 sm:flex"
          aria-label="Rewind 10s"
          title="Rewind 10s (J)"
        >
          <Rewind className="h-4 w-4" />
        </button>
        <button
          onClick={() => seekBy(10)}
          className="pointer-events-auto hidden h-9 w-9 items-center justify-center rounded-lg bg-white/10 text-white backdrop-blur transition-colors hover:bg-white/20 sm:flex"
          aria-label="Forward 10s"
          title="Forward 10s (L)"
        >
          <FastForward className="h-4 w-4" />
        </button>

        {hasNext && (
          <button
            onClick={() => onEnded?.()}
            className="pointer-events-auto inline-flex h-9 items-center gap-1.5 rounded-lg bg-primary/90 px-3 text-xs font-bold text-primary-foreground backdrop-blur transition-colors hover:bg-primary"
            aria-label={`Next episode${nextLabel ? ` (${nextLabel})` : ""}`}
            title={`Next episode (N)${nextLabel ? ` — ${nextLabel}` : ""}`}
          >
            <SkipForward className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Next</span>
            {nextLabel && <span className="hidden text-[10px] font-medium opacity-80 md:inline">{nextLabel}</span>}
          </button>
        )}

        <div className="ml-auto flex items-center gap-2">
          <span className="pointer-events-none hidden text-[10px] font-semibold uppercase tracking-wider text-white/70 lg:inline">
            {playerActive ? "Space · ←→ · F · M · N · < >" : ""}
          </span>

          {/* Playback speed — hidden on mobile (<640px) */}
          <div
            ref={(el) => { popoverRefs.current[0] = el; }}
            className="relative hidden sm:block"
          >
            <button
              onClick={() => togglePopover("speed")}
              className={cn(
                "pointer-events-auto inline-flex h-9 items-center gap-1.5 rounded-lg bg-white/10 px-2.5 text-white backdrop-blur transition-colors hover:bg-white/20",
                openPopover === "speed" && "bg-white/20",
                playbackRate !== 1 && "text-primary",
              )}
              aria-label={`Playback speed: ${playbackRate}x`}
              title="Playback speed (< >)"
            >
              <Gauge className="h-4 w-4" />
              <span className="text-[11px] font-bold">{playbackRate}x</span>
            </button>
            {openPopover === "speed" && (
              <div className="absolute bottom-12 right-0 z-30 w-44 rounded-xl border border-white/15 bg-black/85 p-1.5 backdrop-blur-xl shadow-2xl">
                <div className="px-3 pb-1 pt-1.5 text-[10px] font-semibold uppercase tracking-wider text-white/50">
                  Speed
                </div>
                {SPEEDS.map((s) => (
                  <button
                    key={s}
                    onClick={() => {
                      setPlaybackRate(s);
                      setOpenPopover(null);
                    }}
                    className={popoverItemCls(playbackRate === s)}
                  >
                    <span>{s}x</span>
                    {playbackRate === s && <span className="text-primary">●</span>}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Quality selector — HLS only, hidden on mobile (<640px) */}
          {kind === "hls" && (
            <div
              ref={(el) => { popoverRefs.current[1] = el; }}
              className="relative hidden sm:block"
            >
              <button
                onClick={() => togglePopover("quality")}
                className={cn(
                  "pointer-events-auto inline-flex h-9 items-center gap-1.5 rounded-lg bg-white/10 px-2.5 text-white backdrop-blur transition-colors hover:bg-white/20",
                  openPopover === "quality" && "bg-white/20",
                  selectedQuality !== "auto" && "text-primary",
                )}
                aria-label={`Quality: ${hdBadgeLabel}`}
                title="Stream quality"
              >
                <Settings2 className="h-4 w-4" />
                <span className="text-[10px] font-bold">{hdBadgeLabel}</span>
              </button>
              {openPopover === "quality" && (
                <div className="absolute bottom-12 right-0 z-30 w-44 rounded-xl border border-white/15 bg-black/85 p-1.5 backdrop-blur-xl shadow-2xl">
                  <div className="px-3 pb-1 pt-1.5 text-[10px] font-semibold uppercase tracking-wider text-white/50">
                    Quality
                  </div>
                  <button
                    onClick={() => selectQuality("auto")}
                    className={popoverItemCls(selectedQuality === "auto")}
                  >
                    <span>Auto</span>
                    {selectedQuality === "auto" && <span className="text-primary">●</span>}
                  </button>
                  {QUALITY_ORDER.map((q) => {
                    const avail = isQualityAvailable(q);
                    return (
                      <button
                        key={q}
                        disabled={!avail}
                        onClick={() => avail && selectQuality(q)}
                        className={
                          avail
                            ? popoverItemCls(selectedQuality === q)
                            : "flex w-full items-center justify-between rounded-lg px-3 py-2 text-xs font-medium text-white/30"
                        }
                      >
                        <span>{QUALITY_LABELS[q]}</span>
                        {avail ? (
                          selectedQuality === q ? <span className="text-primary">●</span> : null
                        ) : (
                          <span className="text-white/30">—</span>
                        )}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          <button
            onClick={() => {
              const v = videoRef.current;
              if (!v) return;
              v.muted = !muted;
              setMuted((m) => !m);
            }}
            className="pointer-events-auto flex h-9 w-9 items-center justify-center rounded-lg bg-white/10 text-white backdrop-blur transition-colors hover:bg-white/20"
            aria-label={muted ? "Unmute" : "Mute"}
            title={muted ? "Unmute (M)" : "Mute (M)"}
          >
            {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
          </button>

          {/* Subtitles / CC */}
          <div
            ref={(el) => { popoverRefs.current[2] = el; }}
            className="relative"
          >
            <button
              onClick={() => togglePopover("subtitles")}
              className={cn(
                "pointer-events-auto flex h-9 w-9 items-center justify-center rounded-lg bg-white/10 text-white backdrop-blur transition-colors hover:bg-white/20",
                openPopover === "subtitles" && "bg-white/20",
                subtitleIdx >= 0 && "bg-primary/90 text-primary-foreground hover:bg-primary",
              )}
              aria-label={subtitleIdx >= 0 ? "Subtitles on" : "Subtitles off"}
              title="Subtitles (CC)"
            >
              <Captions className="h-4 w-4" />
            </button>
            {openPopover === "subtitles" && (
              <div className="absolute bottom-12 right-0 z-30 w-44 rounded-xl border border-white/15 bg-black/85 p-1.5 backdrop-blur-xl shadow-2xl">
                <div className="px-3 pb-1 pt-1.5 text-[10px] font-semibold uppercase tracking-wider text-white/50">
                  Subtitles
                </div>
                <button
                  onClick={() => {
                    setSubtitleIdx(-1);
                    setOpenPopover(null);
                  }}
                  className={popoverItemCls(subtitleIdx === -1)}
                >
                  <span>Off</span>
                  {subtitleIdx === -1 && <span className="text-primary">●</span>}
                </button>
                {resolvedSubtitles.map((s, i) => (
                  <button
                    key={`${s.lang}-${i}`}
                    onClick={() => {
                      setSubtitleIdx(i);
                      setOpenPopover(null);
                    }}
                    className={popoverItemCls(subtitleIdx === i)}
                  >
                    <span className="truncate">{s.label}</span>
                    {subtitleIdx === i && <span className="text-primary">●</span>}
                  </button>
                ))}
              </div>
            )}
          </div>

          <button
            onClick={toggleFullscreen}
            className="pointer-events-auto flex h-9 w-9 items-center justify-center rounded-lg bg-white/10 text-white backdrop-blur transition-colors hover:bg-white/20"
            aria-label={isFs ? "Exit fullscreen" : "Fullscreen"}
            title={isFs ? "Exit fullscreen (F)" : "Fullscreen (F)"}
          >
            {isFs ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* "Up next" toast when media ends and a next episode is available */}
      {ended && hasNext && (
        <div className="pointer-events-none absolute bottom-20 right-4 z-10 flex items-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-xs font-bold text-primary-foreground shadow-xl shadow-primary/30 overlay-fade">
          <SkipForward className="h-4 w-4" />
          <span>Up next: {nextLabel ?? "Next episode"}</span>
        </div>
      )}
    </div>
  );
}
