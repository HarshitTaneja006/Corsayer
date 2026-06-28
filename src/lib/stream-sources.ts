import type { StreamSource, StreamSourceKey } from "./types";

/**
 * Built-in catalog of streaming embed providers + the native HLS player.
 * These match the "Embed API" branch of the architecture diagram
 * (returns an iframe URL → iframe Player).
 *
 * Most are public third-party embeds. The "native-hls" source represents the
 * OS-scraper / debrid-resolved branch (returns a direct m3u8/mp4 → Native Player).
 */
export const STREAM_SOURCES: StreamSource[] = [
  {
    key: "vidlink",
    label: "VidLink.pro",
    description: "Fast, clean TMDB-aware embed. Great default for movies & TV.",
    kind: "iframe",
    enabled: true,
    priority: 10,
  },
  {
    key: "apiplayer",
    label: "ApiPlayer.ru",
    description: "Reliable multi-language embed with subtitle support.",
    kind: "iframe",
    enabled: true,
    priority: 9,
  },
  {
    key: "wfs",
    label: "WFS.lol",
    description: "Lightweight embed, minimal ads. Good fallback.",
    kind: "iframe",
    enabled: true,
    priority: 8,
  },
  {
    key: "vidsrc-to",
    label: "VidSrc.to",
    description: "Long-standing embed provider for movies & series.",
    kind: "iframe",
    enabled: true,
    priority: 7,
  },
  {
    key: "vidsrc-xyz",
    label: "VidSrc.xyz",
    description: "Alternate VidSrc endpoint with different CDN.",
    kind: "iframe",
    enabled: true,
    priority: 6,
  },
  {
    key: "multiembed",
    label: "MultiEmbed",
    description: "Aggregates multiple sources per title.",
    kind: "iframe",
    enabled: true,
    priority: 5,
  },
  {
    key: "2embed",
    label: "2Embed.cc",
    description: "Simple embed with episode picker for TV.",
    kind: "iframe",
    enabled: true,
    priority: 4,
  },
  {
    key: "embedsu",
    label: "Embed.su",
    description: "Community-maintained embed index.",
    kind: "iframe",
    enabled: true,
    priority: 3,
  },
  {
    key: "superembed",
    label: "SuperEmbed",
    description: "High-quality streams with quality selector.",
    kind: "iframe",
    enabled: true,
    priority: 2,
  },
  {
    key: "smashystream",
    label: "SmashyStream",
    description: "Multi-server embed, often cached CDNs.",
    kind: "iframe",
    enabled: true,
    priority: 1,
  },
  {
    key: "native-hls",
    label: "Native HLS (Debrid / Scraper)",
    description:
      "Resolves a direct .m3u8 / .mp4 stream via your debrid account or the open-source scraper engine. Plays in the native player — no third-party web player, no ads.",
    kind: "native",
    resilient: true,
    enabled: true,
    priority: 0,
  },
];

/**
 * Build the embed iframe URL for a given source + title.
 * `imdbId` is preferred by most providers; we fall back to tmdb id.
 */
export function buildEmbedUrl(
  source: StreamSourceKey,
  params: {
    tmdbId: number;
    type: "movie" | "tv";
    season?: number;
    episode?: number;
    imdbId?: string;
  }
): string {
  const { tmdbId, type, season, episode, imdbId } = params;
  const id = imdbId || String(tmdbId);
  const s = season ?? 1;
  const e = episode ?? 1;
  const tv = type === "tv";

  switch (source) {
    case "vidlink":
      return tv
        ? `https://vidlink.pro/tv/${tmdbId}/${s}/${e}`
        : `https://vidlink.pro/movie/${tmdbId}`;
    case "apiplayer":
      return tv
        ? `https://apiplayer.ru/player_api/tv/${tmdbId}?s=${s}&e=${e}`
        : `https://apiplayer.ru/player_api/movie/${tmdbId}`;
    case "wfs":
      return tv
        ? `https://wfs.lol/tv/${tmdbId}/${s}/${e}`
        : `https://wfs.lol/movie/${tmdbId}`;
    case "vidsrc-to":
      return tv
        ? `https://vidsrc.to/embed/tv/${tmdbId}/${s}/${e}`
        : `https://vidsrc.to/embed/movie/${tmdbId}`;
    case "vidsrc-xyz":
      return tv
        ? `https://vidsrc.xyz/embed/tv/${tmdbId}/${s}-${e}`
        : `https://vidsrc.xyz/embed/movie/${tmdbId}`;
    case "multiembed":
      return tv
        ? `https://multiembed.mov/?video_id=${tmdbId}&tmdb=1&s=${s}&e=${e}`
        : `https://multiembed.mov/?video_id=${tmdbId}&tmdb=1`;
    case "2embed":
      return tv
        ? `https://www.2embed.cc/embedtv/${tmdbId}&s=${s}&e=${e}`
        : `https://www.2embed.cc/embed/${tmdbId}`;
    case "embedsu":
      return tv
        ? `https://embedsu.com/tv/${tmdbId}/${s}/${e}`
        : `https://embedsu.com/movie/${tmdbId}`;
    case "superembed":
      return tv
        ? `https://multiembed.mov/?video_id=${tmdbId}&tmdb=1&s=${s}&e=${e}`
        : `https://multiembed.mov/?video_id=${tmdbId}&tmdb=1`;
    case "smashystream":
      return tv
        ? `https://embed.smashystream.com/playere.php?tmdb=${tmdbId}&season=${s}&episode=${e}`
        : `https://embed.smashystream.com/playere.php?tmdb=${tmdbId}`;
    case "native-hls":
      // Native source — the actual URL comes from the debrid/scraper resolver.
      return "";
    default:
      return "";
  }
}

export function getSource(key: StreamSourceKey): StreamSource | undefined {
  return STREAM_SOURCES.find((s) => s.key === key);
}
