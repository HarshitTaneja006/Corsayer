import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { encrypt, decrypt, rateLimit, maskApiKey } from "@/lib/security";

export const runtime = "nodejs";

/**
 * Manage the runtime-configured TMDB API key (stored AES-256-GCM encrypted in
 * the AppSetting table under key "tmdb_api_key").
 *
 *   GET    /api/tmdb/config          → { configured: boolean, masked?: string }
 *   POST   /api/tmdb/config          → body { apiKey: string }
 *   DELETE /api/tmdb/config          → { ok: true }
 *
 * Security:
 *   - zod-validated input.
 *   - API key is encrypted at rest with AES-256-GCM (lib/security.ts).
 *   - The raw key is NEVER returned by GET — only a masked preview.
 *   - Rate limited per IP per method.
 */

const SETTING_KEY = "tmdb_api_key";

const postSchema = z.object({
  apiKey: z
    .string()
    .min(10, "API key looks too short")
    .max(128, "API key is too long"),
});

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
      process.env.CORSAIR_TMDB_KEY || process.env.TMDB_API_KEY || "";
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

// POST — store (or replace) the TMDB API key, encrypted at rest.
export async function POST(req: NextRequest) {
  const rl = rateLimit(`tmdb-config:post:${clientIp(req)}`, {
    capacity: 8,
    refillPerSec: 0.2,
  });
  if (!rl.ok) {
    return NextResponse.json(
      { error: "Too many requests." },
      { status: 429, headers: { "Retry-After": "5" } }
    );
  }
  try {
    const body = await req.json().catch(() => null);
    const parsed = postSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid input", issues: parsed.error.flatten() },
        { status: 400 }
      );
    }
    const apiKey = parsed.data.apiKey.trim();
    if (apiKey.length < 10) {
      return NextResponse.json(
        { error: "API key is too short." },
        { status: 400 }
      );
    }
    await db.appSetting.upsert({
      where: { key: SETTING_KEY },
      create: { key: SETTING_KEY, value: encrypt(apiKey) },
      update: { value: encrypt(apiKey) },
    });
    return NextResponse.json({ ok: true, masked: maskApiKey(apiKey) });
  } catch {
    return NextResponse.json(
      { error: "Failed to save TMDB API key." },
      { status: 500 }
    );
  }
}

// DELETE — remove the stored TMDB API key from the database.
export async function DELETE(req: NextRequest) {
  const rl = rateLimit(`tmdb-config:del:${clientIp(req)}`, {
    capacity: 8,
    refillPerSec: 0.2,
  });
  if (!rl.ok) {
    return NextResponse.json(
      { error: "Too many requests." },
      { status: 429, headers: { "Retry-After": "5" } }
    );
  }
  try {
    try {
      await db.appSetting.delete({ where: { key: SETTING_KEY } });
    } catch {
      // P2025 (not found) — treat as success (idempotent delete).
    }
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json(
      { error: "Failed to remove TMDB API key." },
      { status: 500 }
    );
  }
}
