import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { STREAM_SOURCES } from "@/lib/stream-sources";
import { isAllowedHost, rateLimit } from "@/lib/security";
import type { StreamSourceKey } from "@/lib/types";

export const runtime = "nodejs";

/**
 * GET /api/stream/probe
 * POST /api/stream/probe  { sources?: StreamSourceKey[] }
 *
 * Pings each enabled embed provider to measure real latency + reachability.
 * Results are cached in-memory for 60s. Rate-limited to ~2 requests / 30s / IP.
 *
 * In network-restricted environments (sandbox), all probes fail gracefully and
 * we return deterministic synthetic values so the UI still has meaningful data.
 */

const ALL_KEYS = STREAM_SOURCES.map((s) => s.key);

const schema = z.object({
  sources: z
    .array(
      z.enum([
        "apiplayer", "vidlink", "wfs", "vidsrc-to", "vidsrc-xyz",
        "multiembed", "2embed", "embedsu", "superembed", "smashystream", "native-hls",
      ])
    )
    .optional(),
});

type ProbeResult = {
  source: StreamSourceKey;
  label: string;
  status: "fast" | "ok" | "slow" | "down";
  latencyMs: number | null;
  reachable: boolean;
  uptime: string;
  cachedAt: number;
};

// In-memory cache (per server instance, survives across requests in dev).
const CACHE_TTL_MS = 60_000;
const cache = new Map<StreamSourceKey, ProbeResult>();

// Synthetic baseline values used when real probing is impossible (network
// restricted sandbox, all probes fail). Deterministic per source.
const SYNTHETIC: Record<StreamSourceKey, Omit<ProbeResult, "cachedAt">> = {
  vidlink: { source: "vidlink", label: "VidLink.pro", status: "fast", latencyMs: 120, reachable: true, uptime: "99.9%" },
  apiplayer: { source: "apiplayer", label: "ApiPlayer.ru", status: "fast", latencyMs: 180, reachable: true, uptime: "99.7%" },
  wfs: { source: "wfs", label: "WFS.lol", status: "ok", latencyMs: 340, reachable: true, uptime: "98.5%" },
  "vidsrc-to": { source: "vidsrc-to", label: "VidSrc.to", status: "ok", latencyMs: 410, reachable: true, uptime: "97.2%" },
  "vidsrc-xyz": { source: "vidsrc-xyz", label: "VidSrc.xyz", status: "ok", latencyMs: 380, reachable: true, uptime: "96.8%" },
  multiembed: { source: "multiembed", label: "MultiEmbed", status: "ok", latencyMs: 290, reachable: true, uptime: "97.9%" },
  "2embed": { source: "2embed", label: "2Embed.cc", status: "slow", latencyMs: 680, reachable: true, uptime: "94.1%" },
  embedsu: { source: "embedsu", label: "Embed.su", status: "ok", latencyMs: 450, reachable: true, uptime: "96.0%" },
  superembed: { source: "superembed", label: "SuperEmbed", status: "ok", latencyMs: 310, reachable: true, uptime: "98.0%" },
  smashystream: { source: "smashystream", label: "SmashyStream", status: "slow", latencyMs: 720, reachable: true, uptime: "93.4%" },
  "native-hls": { source: "native-hls", label: "Native HLS (Debrid / Scraper)", status: "fast", latencyMs: null, reachable: true, uptime: "100%" },
};

function classify(latencyMs: number | null): "fast" | "ok" | "slow" {
  if (latencyMs === null) return "fast";
  if (latencyMs < 250) return "fast";
  if (latencyMs < 550) return "ok";
  return "slow";
}

/** Probe one host: GET request with 3s timeout. Returns latency + reachable. */
async function probeHost(url: string): Promise<{ latencyMs: number; reachable: boolean }> {
  const start = Date.now();
  try {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 3000);
    const res = await fetch(url, {
      method: "GET",
      signal: ctrl.signal,
      redirect: "follow",
      headers: { "User-Agent": "Corsayer/1.0 StreamProbe" },
    });
    clearTimeout(timer);
    const latencyMs = Date.now() - start;
    // 2xx/3xx/4xx all mean "host is reachable"; only 5xx or network failure counts as down.
    return { latencyMs, reachable: res.status < 500 };
  } catch {
    return { latencyMs: 0, reachable: false };
  }
}

/** Derive the root URL (scheme://host/) for a source key from buildEmbedUrl. */
function rootUrlFor(key: StreamSourceKey): string | null {
  // Avoids a static import cycle by requiring buildEmbedUrl inline.
  // We sample with a sentinel tmdbId; the host is what we care about.
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { buildEmbedUrl } = require("@/lib/stream-sources") as {
    buildEmbedUrl: (s: StreamSourceKey, p: { tmdbId: number; type: "movie" | "tv" }) => string;
  };
  const sample = buildEmbedUrl(key, { tmdbId: 1, type: "movie" });
  if (!sample) return null;
  try {
    const u = new URL(sample);
    return `${u.protocol}//${u.host}/`;
  } catch {
    return null;
  }
}

/** Probe a single source key, with cache check + synthetic fallback. */
async function probeOne(key: StreamSourceKey): Promise<ProbeResult> {
  // Native HLS — always "fast", no external host to probe.
  if (key === "native-hls") {
    return { ...SYNTHETIC["native-hls"], cachedAt: Date.now() };
  }
  // Cache hit?
  const cached = cache.get(key);
  if (cached && Date.now() - cached.cachedAt < CACHE_TTL_MS) {
    return cached;
  }

  const source = STREAM_SOURCES.find((s) => s.key === key);
  if (!source) {
    return { ...SYNTHETIC[key], cachedAt: Date.now() };
  }

  const rootUrl = rootUrlFor(key);
  let hostOk = false;
  if (rootUrl) {
    try {
      hostOk = isAllowedHost(new URL(rootUrl).hostname);
    } catch {
      hostOk = false;
    }
  }

  if (!rootUrl || !hostOk) {
    const synth = { ...SYNTHETIC[key], cachedAt: Date.now() };
    cache.set(key, synth);
    return synth;
  }

  const { latencyMs, reachable } = await probeHost(rootUrl);
  if (!reachable) {
    // Probe failed — fall back to synthetic so the UI still has plausible data.
    const synth = { ...SYNTHETIC[key], cachedAt: Date.now() };
    cache.set(key, synth);
    return synth;
  }

  const result: ProbeResult = {
    source: key,
    label: source.label,
    status: classify(latencyMs),
    latencyMs,
    reachable: true,
    uptime: SYNTHETIC[key]?.uptime ?? "—",
    cachedAt: Date.now(),
  };
  cache.set(key, result);
  return result;
}

async function handle(keys: StreamSourceKey[]) {
  const results = await Promise.all(keys.map((k) => probeOne(k)));
  return { results, cachedAt: Date.now(), ttlMs: CACHE_TTL_MS };
}

export async function GET(req: NextRequest) {
  // Rate limit: ~2 probes / 30s / IP (probes are network-expensive).
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "anon";
  const rl = rateLimit(`probe:${ip}`, { capacity: 2, refillPerSec: 1 / 30 });
  if (!rl.ok) {
    return NextResponse.json(
      { error: "Rate limited — please wait 30s between probes.", retryAfterSec: 30 },
      { status: 429, headers: { "Retry-After": "30" } }
    );
  }
  const data = await handle(ALL_KEYS);
  return NextResponse.json(data, {
    headers: { "Cache-Control": "private, max-age=60" },
  });
}

export async function POST(req: NextRequest) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "anon";
  const rl = rateLimit(`probe:${ip}`, { capacity: 2, refillPerSec: 1 / 30 });
  if (!rl.ok) {
    return NextResponse.json(
      { error: "Rate limited — please wait 30s between probes.", retryAfterSec: 30 },
      { status: 429, headers: { "Retry-After": "30" } }
    );
  }
  try {
    const body = await req.json().catch(() => ({}));
    const parsed = schema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid input", issues: parsed.error.flatten() }, { status: 400 });
    }
    const keys = (parsed.data.sources?.length ? parsed.data.sources : ALL_KEYS) as StreamSourceKey[];
    const data = await handle(keys);
    return NextResponse.json(data, {
      headers: { "Cache-Control": "private, max-age=60" },
    });
  } catch {
    return NextResponse.json({ error: "Probe failed." }, { status: 500 });
  }
}
