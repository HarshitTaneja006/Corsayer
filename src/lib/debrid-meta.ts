import type { DebridProviderKey } from "./types";

/**
 * Client-safe debrid metadata (labels, colors, help text).
 * Kept separate from lib/debrid.ts (server-only) so client components
 * don't pull Node built-ins (fs/crypto) into the browser bundle.
 */

export interface DebridFeatures {
  price: string;
  cacheSize: string;
  maxSpeed: string;
  maxDownloads: string;
  usenet: boolean;
  cloudStorage: string;
  rateLimit: string;
}

export const DEBRID_META: Record<
  DebridProviderKey,
  { label: string; signupUrl: string; keyHelp: string; color: string; tagline: string; features: DebridFeatures }
> = {
  "real-debrid": {
    label: "Real-Debrid",
    signupUrl: "https://real-debrid.com",
    keyHelp: "Find it at real-debrid.com → Account → API Token",
    color: "from-amber-500/20 to-orange-500/10",
    tagline: "Most popular. Massive torrent cache, ~$3/mo.",
    features: {
      price: "$3/mo",
      cacheSize: "Huge (industry leading)",
      maxSpeed: "Unlimited",
      maxDownloads: "3 simultaneous",
      usenet: false,
      cloudStorage: "No",
      rateLimit: "5 req/sec",
    },
  },
  premiumize: {
    label: "Premiumize",
    signupUrl: "https://premiumize.me",
    keyHelp: "Find it at premiumize.me → Account → API Key",
    color: "from-emerald-500/20 to-teal-500/10",
    tagline: "Cloud downloader + seedbox hybrid.",
    features: {
      price: "$5/mo",
      cacheSize: "Large",
      maxSpeed: "Unlimited",
      maxDownloads: "5 simultaneous",
      usenet: true,
      cloudStorage: "100 GB",
      rateLimit: "10 req/sec",
    },
  },
  alldebrid: {
    label: "AllDebrid",
    signupUrl: "https://alldebrid.com",
    keyHelp: "Find it at alldebrid.com → Settings → API Key",
    color: "from-rose-500/20 to-pink-500/10",
    tagline: "Fast European CDN, broad host support.",
    features: {
      price: "$3/mo",
      cacheSize: "Large (EU CDN)",
      maxSpeed: "Unlimited",
      maxDownloads: "3 simultaneous",
      usenet: false,
      cloudStorage: "No",
      rateLimit: "8 req/sec",
    },
  },
};
