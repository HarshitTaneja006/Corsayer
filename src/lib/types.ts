// Core domain types for Corsayer

export type MediaType = "movie" | "tv";

export interface Title {
  id: string; // internal id (we use tmdb id as string)
  tmdbId: number;
  type: MediaType;
  title: string;
  overview: string;
  posterPath: string | null; // TMDB poster path
  backdropPath: string | null; // TMDB backdrop path
  year: string | null;
  voteAverage: number; // 0-10
  voteCount: number;
  genres: string[];
  runtime?: number | null;
  /** TV only */
  seasons?: Season[];
  cast?: CastMember[];
  director?: string | null;
  tagline?: string | null;
  status?: string | null;
}

export interface Season {
  seasonNumber: number;
  name: string;
  episodeCount: number;
  airDate: string | null;
  overview?: string;
}

export interface CastMember {
  name: string;
  character: string;
  profilePath: string | null;
}

export interface ContentRail {
  id: string;
  title: string;
  titles: Title[];
}

export type StreamSourceKey =
  | "apiplayer"
  | "vidlink"
  | "wfs"
  | "vidsrc-to"
  | "vidsrc-xyz"
  | "multiembed"
  | "2embed"
  | "embedsu"
  | "superembed"
  | "smashystream"
  | "native-hls";

export interface StreamSource {
  key: StreamSourceKey;
  label: string;
  description: string;
  kind: "iframe" | "native";
  /** Whether this source is a self-hosted/OS scraper style (cannot be easily banned) */
  resilient?: boolean;
  enabled: boolean;
  priority: number;
}

export type DebridProviderKey = "real-debrid" | "premiumize" | "alldebrid";

export interface DebridProvider {
  id: string;
  provider: DebridProviderKey;
  label: string;
  apiKeyMasked: string;
  isActive: boolean;
  createdAt: string;
  /** account info returned by test, cached */
  accountInfo?: {
    expiration?: string;
    points?: number;
    premium?: number;
    email?: string;
  } | null;
}

export interface DebridConfig {
  provider: DebridProviderKey;
  apiKey: string;
  label?: string;
}

export interface ResolvedStream {
  url: string;
  kind: "iframe" | "hls" | "mp4";
  source: string;
  headers?: Record<string, string>;
  expiresAt?: number;
}

export interface SecurityAudit {
  area: string;
  status: "pass" | "warn" | "fail";
  detail: string;
}

export type ViewKey =
  | "home"
  | "detail"
  | "search"
  | "browse"
  | "watchlist"
  | "settings"
  | "sources"
  | "debrid"
  | "security"
  | "watchparty"
  | "stats";
