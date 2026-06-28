import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { encrypt, decrypt, maskApiKey } from "@/lib/security";
import type { DebridProviderKey } from "@/lib/types";

export const runtime = "nodejs";

const createSchema = z.object({
  provider: z.enum(["real-debrid", "premiumize", "alldebrid"]),
  apiKey: z.string().min(8, "API key looks too short").max(256),
  label: z.string().max(40).optional(),
  makeActive: z.boolean().optional(),
});

// GET — list configured debrid providers (keys never returned in clear)
export async function GET() {
  try {
    const rows = await db.debridProvider.findMany({ orderBy: { createdAt: "asc" } });
    return NextResponse.json({
      providers: rows.map((r) => ({
        id: r.id,
        provider: r.provider as DebridProviderKey,
        label: r.label,
        apiKeyMasked: maskApiKey(decrypt(r.apiKeyEncrypted)),
        isActive: r.isActive,
        accountInfo: r.accountInfo ? safeParse(r.accountInfo) : null,
        createdAt: r.createdAt,
      })),
    });
  } catch (e) {
    return NextResponse.json({ error: "Failed to load providers." }, { status: 500 });
  }
}

// POST — add a debrid provider (encrypts the key)
export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => null);
    const parsed = createSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid input", issues: parsed.error.flatten() },
        { status: 400 }
      );
    }
    const { provider, apiKey, label, makeActive } = parsed.data;

    if (makeActive) {
      await db.debridProvider.updateMany({ data: { isActive: false } });
    }

    const row = await db.debridProvider.create({
      data: {
        provider,
        apiKeyEncrypted: encrypt(apiKey.trim()),
        label: label?.trim() || providerLabel(provider),
        isActive: !!makeActive,
      },
    });
    return NextResponse.json({
      id: row.id,
      provider: row.provider,
      label: row.label,
      apiKeyMasked: maskApiKey(apiKey),
      isActive: row.isActive,
    });
  } catch (e) {
    return NextResponse.json({ error: "Failed to save provider." }, { status: 500 });
  }
}

// DELETE — remove a provider
export async function DELETE(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");
    if (!id || id.length > 60) {
      return NextResponse.json({ error: "Invalid id" }, { status: 400 });
    }
    await db.debridProvider.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch (e) {
    return NextResponse.json({ error: "Failed to delete provider." }, { status: 500 });
  }
}

// PATCH — set active provider
export async function PATCH(req: NextRequest) {
  try {
    const body = await req.json().catch(() => null);
    const schema = z.object({ id: z.string().min(1).max(60) });
    const parsed = schema.safeParse(body);
    if (!parsed.success) return NextResponse.json({ error: "Invalid id" }, { status: 400 });
    await db.debridProvider.updateMany({ data: { isActive: false } });
    await db.debridProvider.update({ where: { id: parsed.data.id }, data: { isActive: true } });
    return NextResponse.json({ ok: true });
  } catch (e) {
    return NextResponse.json({ error: "Failed to set active." }, { status: 500 });
  }
}

function providerLabel(p: string) {
  return p === "real-debrid" ? "Real-Debrid" : p === "premiumize" ? "Premiumize" : "AllDebrid";
}

function safeParse(s: string) {
  try { return JSON.parse(s); } catch { return null; }
}
