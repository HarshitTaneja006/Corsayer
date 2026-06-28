import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { decrypt } from "@/lib/security";
import { resolveDebrid } from "@/lib/debrid";

export const runtime = "nodejs";

const schema = z.object({
  tmdbId: z.number().int().positive(),
  type: z.enum(["movie", "tv"]),
  season: z.number().int().positive().optional(),
  episode: z.number().int().positive().optional(),
  magnetOrHash: z.string().max(2000).optional(),
});

/**
 * POST /api/stream/resolve
 * Implements the "OS Scraper" / "Debrid API" branches that return a direct
 * m3u8/mp4 URL for the Native player (no third-party web player, no ads).
 *
 * Flow:
 *  - If a magnet/hash + active debrid provider is provided → resolve via debrid.
 *  - Otherwise → return a demo direct HLS stream (the "OS scraper" mock,
 *    standing in for a self-hosted scraper engine resolving a public file host).
 */
export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => null);
    const parsed = schema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid input", issues: parsed.error.flatten() }, { status: 400 });
    }
    const { magnetOrHash } = parsed.data;

    // Try debrid resolution if a magnet is supplied and an active provider exists
    if (magnetOrHash && magnetOrHash.length >= 8) {
      const active = await db.debridProvider.findFirst({ where: { isActive: true } });
      if (active) {
        const key = decrypt(active.apiKeyEncrypted);
        if (key) {
          try {
            const stream = await resolveDebrid(active.provider as any, key, magnetOrHash);
            return NextResponse.json({
              ok: true,
              stream: { ...stream, source: `debrid:${active.provider}` },
            });
          } catch (e: any) {
            // Fall through to scraper demo with a note
            return NextResponse.json({
              ok: false,
              fallback: true,
              error: (e?.message || "Debrid resolve failed").slice(0, 200),
              stream: demoScraperStream(parsed.data.type),
            });
          }
        }
      }
    }

    // OS Scraper (demo) — returns a public test HLS stream so the native player
    // is fully functional out of the box. In a real deployment this calls your
    // self-hosted scraper (VidSrc-Bypass / Movie-Scraper) to resolve a real m3u8.
    return NextResponse.json({
      ok: true,
      stream: demoScraperStream(parsed.data.type),
    });
  } catch (e: any) {
    return NextResponse.json({ error: "Resolve failed." }, { status: 500 });
  }
}

function demoScraperStream(type: "movie" | "tv") {
  // Apple BipBop / Mux public sample (no key, no auth) — reliable for demos.
  const url = "https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8";
  return {
    url,
    kind: "hls" as const,
    source: type === "tv" ? "os-scraper:episode" : "os-scraper:movie",
    fileName: "scraper-resolved.m3u8",
    note: "Self-hosted scraper demo stream. Configure a debrid provider to resolve real titles.",
  };
}
