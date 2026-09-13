import crypto from "crypto";
import fs from "node:fs";
import path from "node:path";

/**
 * Encryption layer for stored credentials (debrid API keys).
 * Uses AES-256-GCM. The app secret is read from CORSAYER_SECRET env; if missing we
 * derive a stable per-install secret from a persisted random value (dev fallback).
 * NOTE: In production you MUST set CORSAYER_SECRET.
 */

const ALGO = "aes-256-gcm";
const IV_LEN = 12;

function getSecret(): string {
  const env = process.env.CORSAYER_SECRET;
  if (env && env.length >= 16) return env;
  // Dev fallback — derive from a persisted install id so encrypted values remain
  // decryptable across restarts in the sandbox.
  const idFile = path.join(process.cwd(), ".corsayer-install-id");
  let id: string;
  try {
    id = fs.readFileSync(idFile, "utf8").trim();
  } catch {
    id = crypto.randomBytes(32).toString("hex");
    try {
      fs.writeFileSync(idFile, id, { mode: 0o600 });
    } catch {
      /* ignore */
    }
  }
  return crypto.createHash("sha256").update("corsayer:" + id).digest("hex");
}

function key(): Buffer {
  return crypto.createHash("sha256").update(getSecret()).digest();
}

export function encrypt(plain: string): string {
  if (!plain) return "";
  const iv = crypto.randomBytes(IV_LEN);
  const cipher = crypto.createCipheriv(ALGO, key(), iv);
  const enc = Buffer.concat([cipher.update(plain, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return [iv, tag, enc]
    .map((b) => b.toString("base64"))
    .join(":");
}

export function decrypt(payload: string): string {
  if (!payload) return "";
  try {
    const [ivB, tagB, encB] = payload.split(":");
    if (!ivB || !tagB || !encB) return "";
    const iv = Buffer.from(ivB, "base64");
    const tag = Buffer.from(tagB, "base64");
    const enc = Buffer.from(encB, "base64");
    const decipher = crypto.createDecipheriv(ALGO, key(), iv);
    decipher.setAuthTag(tag);
    const dec = Buffer.concat([decipher.update(enc), decipher.final()]);
    return dec.toString("utf8");
  } catch {
    return "";
  }
}

export function maskApiKey(key: string): string {
  if (!key) return "—";
  const k = key.trim();
  if (k.length <= 8) return "•".repeat(k.length);
  return `${k.slice(0, 4)}${"•".repeat(Math.max(6, k.length - 8))}${k.slice(-4)}`;
}

/**
 * SSRF protection: only allow fetching known-safe external hostnames.
 * Any backend HTTP fetch for streaming/debrid must pass through this check.
 */
const ALLOWED_HOSTS = new Set<string>([
  // Streaming embed providers (iframe sources are client-side; this list is for
  // any server-side probing/resolve calls and to validate iframe targets).
  "apiplayer.ru",
  "vidlink.pro",
  "wfs.lol",
  "vidsrc.to",
  "vidsrc.xyz",
  "vidsrc.in",
  "vidsrc.me",
  "multiembed.mov",
  "2embed.cc",
  "2embed.to",
  "embedsu.com",
  "embed.su",
  "superembed.stream",
  "smashystream.com",
  "smashy.stream",
  // Debrid providers
  "api.real-debrid.com",
  "real-debrid.com",
  "api.premiumize.me",
  "premiumize.me",
  "api.alldebrid.com",
  "alldebrid.org",
  "alldebrid.com",
  // TMDB (public API + image CDN)
  "api.themoviedb.org",
  "image.tmdb.org",
  // Public torrent indexers (self-hosted in real deployments)
  "jackett.io",
  "prowlarr.com",
  // Common direct-stream CDNs that scrapers resolve to
  "googlevideo.com",
  "mxdcontent.net",
  "filemoon.sx",
  "filemoon.to",
  "vidplay.site",
  "vidplay.stream",
  "mycloud.online",
]);

const BLOCKED_HOST_FRAGMENTS = ["localhost", "127.0.0.1", "0.0.0.0", "metadata.google.internal"];

export function isAllowedHost(hostname: string): boolean {
  const host = hostname.toLowerCase().replace(/^www\./, "");
  if (BLOCKED_HOST_FRAGMENTS.some((f) => host === f || host.endsWith("." + f))) return false;
  // Block obvious private IP ranges
  if (/^\d+\.\d+\.\d+\.\d+$/.test(host)) {
    const [a, b] = host.split(".").map(Number);
    if (
      a === 10 ||                          // 10.0.0.0/8
      a === 127 ||                         // 127.0.0.0/8 (loopback)
      a === 0 ||                           // 0.0.0.0/8
      (a === 172 && b >= 16 && b <= 31) || // 172.16.0.0/12  (allows public 172.64.x Cloudflare)
      (a === 192 && b === 168) ||          // 192.168.0.0/16
      (a === 169 && b === 254)             // 169.254.0.0/16 (link-local / cloud metadata)
    ) {
      return false;
    }
  }
  // Exact match or suffix match on allowed domains
  for (const allowed of ALLOWED_HOSTS) {
    if (host === allowed || host.endsWith("." + allowed)) return true;
  }
  return false;
}

export function validateExternalUrl(raw: string): { ok: boolean; url: string; error?: string } {
  try {
    const u = new URL(raw);
    if (u.protocol !== "https:" && u.protocol !== "http:") {
      return { ok: false, url: raw, error: "Only http(s) URLs are permitted." };
    }
    if (!isAllowedHost(u.hostname)) {
      return {
        ok: false,
        url: raw,
        error: `Host "${u.hostname}" is not in the streaming/debrid allowlist.`,
      };
    }
    return { ok: true, url: raw };
  } catch {
    return { ok: false, url: raw, error: "Invalid URL." };
  }
}

/** In-memory token-bucket rate limiter (per IP, per route prefix). */
const buckets = new Map<string, { tokens: number; last: number }>();

export function rateLimit(
  key: string,
  opts: { capacity: number; refillPerSec: number }
): { ok: boolean; remaining: number } {
  const now = Date.now();
  const b = buckets.get(key) ?? { tokens: opts.capacity, last: now };
  const elapsed = (now - b.last) / 1000;
  b.tokens = Math.min(opts.capacity, b.tokens + elapsed * opts.refillPerSec);
  b.last = now;
  if (b.tokens < 1) {
    buckets.set(key, b);
    return { ok: false, remaining: 0 };
  }
  b.tokens -= 1;
  buckets.set(key, b);
  retur