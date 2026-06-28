import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { decrypt } from "@/lib/security";
import { resolveDebrid } from "@/lib/debrid";

export const runtime = "nodejs";

const schema = z.object({
  id: z.string().min(1).max(60),
  magnetOrHash: z.string().min(8).max(2000),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => null);
    const parsed = schema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid input", issues: parsed.error.flatten() }, { status: 400 });
    }
    const { id, magnetOrHash } = parsed.data;

    const row = await db.debridProvider.findUnique({ where: { id } });
    if (!row) return NextResponse.json({ error: "Provider not found" }, { status: 404 });
    const key = decrypt(row.apiKeyEncrypted);
    if (!key) return NextResponse.json({ error: "Credential decryption failed" }, { status: 500 });

    const stream = await resolveDebrid(row.provider as any, key, magnetOrHash);
    return NextResponse.json({ ok: true, stream });
  } catch (e: any) {
    return NextResponse.json(
      { error: (e?.message || "Debrid resolve failed.").slice(0, 240) },
      { status: 502 }
    );
  }
}
