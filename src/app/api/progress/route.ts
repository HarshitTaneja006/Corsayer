import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { rateLimit } from "@/lib/security";

export const runtime = "nodejs";

/**
 * Server-side watch progress persistence.
 *
 * Three operations:
 *   GET    /api/progress              → list current user's history (max 50, by updatedAt desc)
 *   POST   /api/progress              → upsert one watch entry (keyed by tmdbId)
 *   DELETE /api/progress?id={tmdbId}  → delete one entry (or all when no id)
 *
 * Security:
 *   - All inputs validated with zod.
 *   - No outbound URL fetches (SSRF-safe by construction).
 *   - Token-bucket rate limit per IP.
 *   - Prisma internals are never leaked; generic error messages on failure.
 */

const MAX_HISTORY = 50;

const progressSchema = z.object({
  tmdbId: z.number().int().positive().max(2_000_000_000),
  title: z.string().min(1).max(300),
  type: z.enum(["movie", "tv"]),
  posterPath: z.string().max(200).nullable(),
  backdropPath: z.string().max(200).nullable(),
  year: z.string().max(20).nullable(),
  progress: z.number().min(0).max(100),
  season: z.number().int().positive().max(10_000).optional(),
  episode: z.number().int().positive().max(10_000).optional(),
  sourceKey: z.string().max(60).optional(),
});

function clientIp(req: NextRequest): string {
  return req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "anon";
}

function toJson(row: {
  id: string;
  titleId: string;
  title: string;
  type: string;
  posterPath: string | null;
  backdropPath: string | null;
  year: string | null;
  progress: number;
  season: number | null;
  episode: number | null;
  sourceKey: string | null;
  updatedAt: Date;
  createdAt: Date;
}) {
  return {
    id: row.id,
    tmdbId: Number(row.titleId),
    title: row.title,
    type: row.type as "movie" | "tv",
    posterPath: row.posterPath,
    backdropPath: row.backdropPath,
    year: row.year,
    progress: row.progress,
    season: row.season ?? undefined,
    episode: row.episode ?? undefined,
    sourceKey: row.sourceKey ?? undefined,
    updatedAt: row.updatedAt.toISOString(),
    createdAt: row.createdAt.toISOString(),
  };
}

// GET — current user's watch history (max 50, newest first)
export async function GET(req: NextRequest) {
  const rl = rateLimit(`progress:get:${clientIp(req)}`, {
    capacity: 20,
    refillPerSec: 2,
  });
  if (!rl.ok) {
    return NextResponse.json(
      { error: "Too many requests. Please slow down." },
      { status: 429, headers: { "Retry-After": "5" } }
    );
  }
  try {
    const rows = await db.watchHistory.findMany({
      orderBy: { updatedAt: "desc" },
      take: MAX_HISTORY,
    });
    return NextResponse.json({ history: rows.map(toJson) });
  } catch {
    return NextResponse.json(
      { error: "Failed to load watch history." },
      { status: 500 }
    );
  }
}

// POST — upsert one entry (keyed by tmdbId stored as titleId)
export async function POST(req: NextRequest) {
  const rl = rateLimit(`progress:post:${clientIp(req)}`, {
    capacity: 10,
    refillPerSec: 1,
  });
  if (!rl.ok) {
    return NextResponse.json(
      { error: "Too many requests. Please slow down." },
      { status: 429, headers: { "Retry-After": "5" } }
    );
  }
  try {
    const body = await req.json().catch(() => null);
    const parsed = progressSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid input", issues: parsed.error.flatten() },
        { status: 400 }
      );
    }
    const d = parsed.data;
    const titleId = String(d.tmdbId);

    const row = await db.watchHistory.upsert({
      where: { titleId },
      create: {
        titleId,
        title: d.title,
        type: d.type,
        posterPath: d.posterPath,
        backdropPath: d.backdropPath,
        year: d.year,
        progress: d.progress,
        season: d.season ?? null,
        episode: d.episode ?? null,
        sourceKey: d.sourceKey ?? null,
      },
      update: {
        title: d.title,
        type: d.type,
        posterPath: d.posterPath,
        backdropPath: d.backdropPath,
        year: d.year,
        progress: d.progress,
        season: d.season ?? null,
        episode: d.episode ?? null,
        sourceKey: d.sourceKey ?? null,
      },
    });

    return NextResponse.json({ ok: true, entry: toJson(row) });
  } catch {
    return NextResponse.json(
      { error: "Failed to save watch progress." },
      { status: 500 }
    );
  }
}

// DELETE — single entry (?id=) or clear all
export async function DELETE(req: NextRequest) {
  const rl = rateLimit(`progress:del:${clientIp(req)}`, {
    capacity: 10,
    refillPerSec: 1,
  });
  if (!rl.ok) {
    return NextResponse.json(
      { error: "Too many requests. Please slow down." },
      { status: 429, headers: { "Retry-After": "5" } }
    );
  }
  try {
    const { searchParams } = new URL(req.url);
    const idParam = searchParams.get("id");

    if (!idParam) {
      // Clear all
      await db.watchHistory.deleteMany({});
      return NextResponse.json({ ok: true, cleared: true });
    }

    // Validate id is a positive integer string (tmdbId)
    const idNum = Number(idParam);
    if (!Number.isInteger(idNum) || idNum <= 0 || idNum > 2_000_000_000) {
      return NextResponse.json({ error: "Invalid id." }, { status: 400 });
    }
    const titleId = String(idNum);

    try {
      await db.watchHistory.delete({ where: { titleId } });
    } catch {
      // Prisma throws P2025 if not found — treat as success (idempotent delete)
    }
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json(
      { error: "Failed to delete entry." },
      { status: 500 }
    );
  }
}
