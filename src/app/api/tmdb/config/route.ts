import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { decrypt, rateLimit, maskApiKey } from "@/lib/security";

export const runtime = "nodejs";

/**
 * Read-only TMDB API key status endpoint.
 *
 *   GET    /api/tmdb/config          → { configured: boolean, masked?: string, source?: "env"|"database" }
 *   POST   /api/tmdb/config          → 403 (disabled — env-only policy)
 *   DELETE /api/tmdb/config          → 403 (disabled — env-only policy)
 *
 * The TMDB API key is configured exclusively by the server operator via the
 * CORSAYER_TMDB_KEY (or TMDB_API_KEY) environment variable. End-users cannot
 * set, view (except masked), or remove the key. A legacy database-stored key
 * is still honoured by GET for backward compatibility, but can no longer be
 * written through this API.
 *
 * Security:
 *   - The raw key is NEVER returned by GET — only a masked preview.
 *   - GET is rate limited per IP.
 */

const SETTING_KEY = "tmdb_api_key";

function clientIp(req: NextRequest): string {
  return req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "anon";
}

// GET — does a TMDB key exist? (never returns the actual key)
export async function GET(req: NextRequest) {
  const rl = rateLimit(`tmdb-config:get:${clientIp(req)}`, {
    capacity: 20,
    refillPerSec: 2,
  });
  if (!rl.ok) {
    return NextResponse.json(
      { error: "Too many requests." },
      { status: 429, headers: { "Retry-After": "5" } }
    );
  }
  try {
    const row = await db.appSetting.findUnique({
      where: { key: SETTING_KEY },
    });
    const envKey =
      process.env.CORSAYER_TMDB_KEY || process.env.TMDB_API_KEY || "";
    const hasEnv = envKey.length >= 8;
    const hasDb = !!row?.value;
    if (hasDb) {
      const dec = decrypt(row!.value);
      return NextResponse.json({
        configured: true,
        source: "database",
        masked: maskApiKey(dec || ""),
      });
    }
    if (hasEnv) {
      return NextResponse.json({
        configured: true,
        source: "env",
        masked: maskApiKey(envKey),
      });
    }
    return NextResponse.json({ configured: false });
  } catch {
    return NextResponse.json(
      { error: "Failed to read TMDB config." },
      { status: 500 }
    );
  }
}

// POST — DISABLED. The TMDB API key is configured exclusively by the server
// operator via the CORSAYER_TMDB_KEY / TMDB_API_KEY environment variable.
// End-users cannot set, replace, or remove the key through the UI or API. This
// keeps the key fully server-side and prevents accidental leakage or
// tampering. The route returns 403 so any stale client code surfaces a clear
// error rather than silently succeeding.
export async function POST(req: NextRequest) {
  return NextResponse.json(
    {
      error:
        "TMDB API key is configured by the server operator via the CORSAYER_TMDB_KEY environment variable and cannot be set from the UI.",
    },
    { status: 403 }
  );
}

// DELETE — DISABLED for the same reason as POST (env-only policy).
export async function DELETE(req: NextRequest) {
  return NextResponse.json(
    {
      error:
        "TMDB API key is managed via the server environment variable CORSAYER_TMDB_KEY and cannot be removed from the UI.",
    },
    { status: 403 }
  );
}
