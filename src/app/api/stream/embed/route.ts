import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { buildEmbedUrl, getSource } from "@/lib/stream-sources";
import { validateExternalUrl } from "@/lib/security";
import type { StreamSourceKey } from "@/lib/types";

export const runtime = "nodejs";

const schema = z.object({
  source: z.enum([
    "apiplayer", "vidlink", "wfs", "vidsrc-to", "vidsrc-xyz",
    "multiembed", "2embed", "embedsu", "superembed", "smashystream", "native-hls",
  ]),
  tmdbId: z.number().int().positive(),
  type: z.enum(["movie", "tv"]),
  season: z.number().int().positive().optional(),
  episode: z.number().int().positive().optional(),
  imdbId: z.string().max(20).optional(),
});

// POST /api/stream/embed — returns a server-validated embed URL for the iframe player.
// Validates the final URL against the SSRF allowlist so a tampered source can't
// trick the client into loading an arbitrary domain.
export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => null);
    const parsed = schema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid input", issues: parsed.error.flatten() }, { status: 400 });
    }
    const { source, tmdbId, type, season, episode, imdbId } = parsed.data;
    const src = getSource(source as StreamSourceKey);
    if (!src) return NextResponse.json({ error: "Unknown source" }, { status: 400 });

    const url = buildEmbedUrl(source as StreamSourceKey, { tmdbId, type, season, episode, imdbId });
    if (!url) {
      return NextResponse.json({ error: "This source is resolved client-side (native player)." }, { status: 400 });
    }
    const check = validateExternalUrl(url);
    if (!check.ok) {
      return NextResponse.json({ error: check.error }, { status: 400 });
    }
    return NextResponse.json({ url, kind: src.kind, label: src.label });
  } catch (e: any) {
    return NextResponse.json({ error: "Failed to build embed URL." }, { status: 500 });
  }
}
