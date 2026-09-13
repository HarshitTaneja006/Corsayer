import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { decrypt, rateLimit, isAllowedHost } from "@/lib/security";

export const runtime = "nodejs";

/**
 * TMDB live-mode proxy.
 *
 *   GET /api/tmdb?endpoint=search/movie&query=batman
 *
 * Behavior:
 *   - If no API key is configured (env CORSAYER_TMDB_KEY / TMDB_API_KEY, OR the
 *     AppSetting row "tmdb_api_key"), returns `{ error, live: false }` with 200.
 *   - Otherwise proxies the request to https://api.themoviedb.org/3/{endpoint}
 *     with `api_key` appended, and returns TMDB's JSON response verbatim.
 *
 * Security:
 *   - `endpoint` is zod-validated against an allowlist of TMDB route prefixes.
 *   - SSRF: only `api.themoviedb.org` is ever fetched (hardcoded host; also
 *     double-checked against the lib/security allowlist).
 *   - Token-bucket rate limit: 30 req/min per IP.
 *   - 5-minute in-memory response cache (keyed by endpoint + sorted params).
 */

const TMDB_BASE = "https://api.themoviedb.org/3";
const CACHE_TTL_MS = 5 * 60 * 1000;

const endpointSchema = z
  .string()
  .min(3)
  .max(200)
  .regex(
    /^(search|movie|tv|trending|discover|genre|person)\//,
    "endpoint must start with one of: search/, movie/, tv/, trending/, discover/, genre/, person/"
  );

// Reject query params that look suspicious (path traversal / control chars).
const paramValueSchema = z
  .string()
  .max(200)
  .regex(/^[^\s<>{}|\\^`]*$/, "contains disallowed characters");

interface CacheEntry {
  at: number;
  body: unknown;
}
const cache = new Map<string, CacheEntry>();

function clientIp(req: NextRequest): string {
  return req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "anon";
}

/**
 * Resolve the active TMDB API key. Checks env first (cheap), then the
 * AppSetting table (lets the user paste a key at runtime via Settings).
 */
async function getApiKey(): Promise<string | null> {
  const envKey =
    process.env.CORSAYER_TMDB_KEY || process.env.TMDB_API_KEY || "";
  if (envKey && envKey.length >= 8) return envKey.trim();
  try {
    const row = await db.appSetting.findUnique({
      where: { key: "tmdb_api_key" },
    });
    if (!row?.value) return null;
    const dec = decrypt(row.value);
    return dec && dec.length >= 8 ? dec : null;
  } catch {
    return null;
  }
}

function cacheKey(endpoint: string, params: URLSearchParams): string {
  // Sort params so identical requests hit the same cache slot.
  const sorted = Array.from(params.entries())
    .filter(([k]) => k !== "XTransformPort")
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([k, v]) => `${k}=${v}`)
    .join("&");
  return `${endpoint}?${sorted}`;
}

export async function GET(req: NextRequest) {
  // Rate limit: 30/min per IP, refilled at 0.5/sec.
  const rl = rateLimit(`tmdb:get:${clientIp(req)}`, {
    capacity: 30,
    refillPerSec: 0.5,
  });
  if (!rl.ok) {
    return NextResponse.json(
      { error: "Too many TMDB requests. Please slow down." },
      { status: 429, headers: { "Retry-After": "5" } }
    );
  }

  const { searchParams } = new URL(req.url);
  const endpoint = searchParams.get("endpoint") ?? "";

  const epParsed = endpointSchema.safeParse(endpoint);
  if (!epParsed.success) {
    return NextResponse.json(
      { error: "Invalid endpoint", issues: epParsed.error.flatten() },
      { status: 400 }
    );
  }
  const safeEndpoint = epParsed.data;

  // Resolve API key (env OR AppSetting db row).
  const apiKey = await getApiKey();
  if (!apiKey) {
    // Live mode is OFF — let the client lib fall back to the built-in catalog.
    return NextResponse.json(
      { error: "TMDB live mode not configured", live: false },
      { status: 200 }
    );
  }

  // Build the outgoing URL. Copy all inbound params except our internal ones,
  // validate each value, then append the api_key.
  const outParams = new URLSearchParams();
  for (const [k, v] of searchParams.entries()) {
    if (k === "endpoint" || k === "XTransformPort") continue;
    const vParsed = paramValueSchema.safeParse(v);
    if (!vParsed.success) {
      return NextResponse.json(
        { error: `Invalid query parameter value for "${k}"` },
        { status: 400 }
      );
    }
    outParams.set(k, vParsed.data);
  }
  outParams.set("api_key", apiKey);

  const target = `${TMDB_BASE}/${safeEndpoint}?${outParams.toString()}`;

  // SSRF double-check (the host is hardcoded, but defense-in-depth).
  try {
    const u = new URL(target);
    if (u.hostname !== "api.themoviedb.org" || !isAllowedHost(u.hostname)) {
      return NextResponse.json(
        { error: "Blocked by SSRF allowlist." },
        { status: 400 }
      );
    }
  } catch {
    return NextResponse.json({ error: "Invalid target URL." }, { status: 400 });
  }

  // In-memory cache lookup.
  const key = cacheKey(safeEndpoint, outParams);
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < CACHE_TTL_MS) {
    return NextResponse.json(hit.body, { status: 200 });
  }

  // Proxy to TMDB.
  try {
    const upstream = await fetch(target, {
      method: "GET",
      headers: { Accept: "application/json", "User-Agent": "Corsayer/1.0" },
      // We never send credentials/cookies upstream.
      cache: "no-store",
    });

    if (!upstream.ok) {
      // Forward TMDB's error body but cap the status so the client can react.
      const text = await upstream.text();
      return NextResponse.json(
        {
          error: `TMDB responded ${upstream.status}`,
          detail: text.slice(0, 300),
          live: true,
        },
        {
          status:
            upstream.status >= 400 && upstream.status < 600
              ? upstream.status
              : 502,
        }
      );
    }

    const body: unknown = await upstream.json();

    // Cache for 5 minutes (only successful JSON bodies).
    cache.set(key, { at: Date.now(), body });
    // Best-effort cache GC: drop expired entries once we hit 256 slots.
    if (cache.size > 256) {
      const now = Date.now();
      for (const [k, v] of cache) {
        if (now - v.at > CACHE_TTL_MS) cache.delete(k);
      }
    }

    return NextResponse.json(body, { status: 200 });
  } catch {
    return NextResponse.json(
      { error: "Failed to reach TMDB.", live: true },
      { status: 502 }
    );
  }
}
