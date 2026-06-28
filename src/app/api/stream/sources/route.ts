import { NextResponse } from "next/server";
import { STREAM_SOURCES, buildEmbedUrl } from "@/lib/stream-sources";

export const runtime = "nodejs";

// GET /api/stream/sources — returns available sources + builds embed URL for a title
export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const tmdbId = Number(searchParams.get("tmdbId"));
  const type = searchParams.get("type") === "tv" ? "tv" : "movie";
  const season = Number(searchParams.get("season")) || undefined;
  const episode = Number(searchParams.get("episode")) || undefined;
  const imdbId = searchParams.get("imdbId") || undefined;

  const sources = STREAM_SOURCES.map((s) => ({
    ...s,
    embedUrl:
      s.key === "native-hls"
        ? null
        : buildEmbedUrl(s.key, { tmdbId, type, season, episode, imdbId }),
  }));

  return NextResponse.json({ sources });
}
