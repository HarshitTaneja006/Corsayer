import type { DebridProviderKey } from "./types";
import { validateExternalUrl, rateLimit } from "./security";

/**
 * Debrid provider integration layer.
 * Implements the "Debrid API" branch of the architecture diagram:
 *   [hash/magnet] → Debrid API → direct m3u8/mp4 → Native Player / Download
 *
 * Supports Real-Debrid, Premiumize, AllDebrid. Keys are passed in decrypted.
 */

export interface DebridAccountInfo {
  provider: DebridProviderKey;
  premium: boolean;
  expiration?: string;
  points?: number;
  email?: string;
}

export interface DebridResolvedStream {
  url: string;
  kind: "hls" | "mp4";
  fileName?: string;
  size?: number;
  expiresAt?: number;
}

const RD_BASE = "https://api.real-debrid.com/rest/1.0";
const PM_BASE = "https://api.premiumize.me/v1";
const AD_BASE = "https://api.alldebrid.com/v4";

async function safeFetch(url: string, init: RequestInit = {}, apiKey: string) {
  const v = validateExternalUrl(url);
  if (!v.ok) throw new Error(`Blocked by SSRF guard: ${v.error}`);
  const rl = rateLimit(`debrid:${url}`, { capacity: 5, refillPerSec: 1 });
  if (!rl.ok) throw new Error("Rate limit exceeded for debrid API. Slow down.");
  const headers = new Headers(init.headers);
  headers.set("User-Agent", "Corsayer/1.0 (+self-hosted streaming console)");
  return fetch(url, {
    ...init,
    headers,
    // Do not log auth headers anywhere; pass via header only.
  });
}

// ───────────────────────── REAL-DEBRID ─────────────────────────

async function rdTest(apiKey: string): Promise<DebridAccountInfo> {
  const res = await safeFetch(`${RD_BASE}/user`, {
    headers: { Authorization: `Bearer ${apiKey}` },
  }, apiKey);
  if (!res.ok) {
    const body = await res.text();
    throw new Error(`Real-Debrid error ${res.status}: ${body.slice(0, 120)}`);
  }
  const j = await res.json();
  return {
    provider: "real-debrid",
    premium: j.premium > 0,
    expiration: j.expiration ? new Date(j.expiration * 1000).toISOString() : undefined,
    points: j.points,
    email: j.email,
  };
}

async function rdResolve(apiKey: string, magnetOrHash: string): Promise<DebridResolvedStream> {
  const magnet = magnetOrHash.startsWith("magnet:")
    ? magnetOrHash
    : `magnet:?xt=urn:btih:${magnetOrHash}`;
  // 1. add magnet
  const addRes = await safeFetch(`${RD_BASE}/torrents/addMagnet`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: `magnet=${encodeURIComponent(magnet)}`,
  }, apiKey);
  if (!addRes.ok) throw new Error(`addMagnet failed: ${addRes.status}`);
  const added = await addRes.json();
  const torrentId = added.id;

  // 2. check info (cached?)
  const infoRes = await safeFetch(`${RD_BASE}/torrents/info/${torrentId}`, {
    headers: { Authorization: `Bearer ${apiKey}` },
  }, apiKey);
  const info = await infoRes.json();
  const link = info.links?.[0];
  if (!link) {
    // not cached yet — trigger select all then return waiting status
    await safeFetch(`${RD_BASE}/torrents/selectFiles/${torrentId}`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: "files=all",
    }, apiKey).catch(() => {});
    throw new Error("Torrent not yet cached on Real-Debrid. Download triggered — retry shortly.");
  }

  // 3. unrestrict link
  const unRes = await safeFetch(`${RD_BASE}/unrestrict/link`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: `link=${encodeURIComponent(link)}`,
  }, apiKey);
  if (!unRes.ok) throw new Error(`unrestrict failed: ${unRes.status}`);
  const un = await unRes.json();
  return {
    url: un.download,
    kind: un.download.endsWith(".m3u8") ? "hls" : "mp4",
    fileName: un.filename,
    size: un.filesize,
    expiresAt: Date.now() + 1000 * 60 * 60 * 4,
  };
}

// ───────────────────────── PREMIUMIZE ─────────────────────────

async function pmTest(apiKey: string): Promise<DebridAccountInfo> {
  const res = await safeFetch(`${PM_BASE}/account/info?apikey=${encodeURIComponent(apiKey)}`, {}, apiKey);
  if (!res.ok) throw new Error(`Premiumize error ${res.status}`);
  const j = await res.json();
  return {
    provider: "premiumize",
    premium: j.premium_until > 0,
    expiration: j.premium_until ? new Date(j.premium_until * 1000).toISOString() : undefined,
    points: j.points,
    email: j.email || j.customer_id?.toString(),
  };
}

async function pmResolve(apiKey: string, hash: string): Promise<DebridResolvedStream> {
  const res = await safeFetch(`${PM_BASE}/transfer/directdl`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: `apikey=${encodeURIComponent(apiKey)}&src=${encodeURIComponent(hash.startsWith("magnet:") ? hash : `magnet:?xt=urn:btih:${hash}`)}`,
  }, apiKey);
  if (!res.ok) throw new Error(`Premiumize resolve failed: ${res.status}`);
  const j = await res.json();
  const content = j.content?.[0];
  if (!content) throw new Error("Not cached on Premiumize yet.");
  return {
    url: content.link,
    kind: content.link.endsWith(".m3u8") ? "hls" : "mp4",
    fileName: content.path,
    size: content.size,
  };
}

// ───────────────────────── ALLDEBRID ─────────────────────────

async function adTest(apiKey: string): Promise<DebridAccountInfo> {
  const res = await safeFetch(`${AD_BASE}/user?agent=Corsayer&apikey=${encodeURIComponent(apiKey)}`, {}, apiKey);
  if (!res.ok) throw new Error(`AllDebrid error ${res.status}`);
  const j = await res.json();
  const u = j.data?.user;
  return {
    provider: "alldebrid",
    premium: u?.isPremium > 0,
    expiration: u?.premiumUntil ? new Date(u.premiumUntil * 1000).toISOString() : undefined,
    email: u?.email,
  };
}

async function adResolve(apiKey: string, magnet: string): Promise<DebridResolvedStream> {
  const m = magnet.startsWith("magnet:") ? magnet : `magnet:?xt=urn:btih:${magnet}`;
  const res = await safeFetch(`${AD_BASE}/magnet/upload?agent=Corsayer&apikey=${encodeURIComponent(apiKey)}&magnets[]=${encodeURIComponent(m)}`, {}, apiKey);
  if (!res.ok) throw new Error(`AllDebrid upload failed: ${res.status}`);
  const j = await res.json();
  const id = j.data?.magnets?.[0]?.id;
  if (!id) throw new Error("AllDebrid could not accept magnet.");
  // poll status
  const statusRes = await safeFetch(`${AD_BASE}/magnet/status?agent=Corsayer&apikey=${encodeURIComponent(apiKey)}&id=${id}`, {}, apiKey);
  const sj = await statusRes.json();
  const mag = sj.data?.magnets?.[0];
  const link = mag?.links?.[0]?.link;
  if (!link) throw new Error("Not cached on AllDebrid yet. Upload triggered — retry shortly.");
  const unRes = await safeFetch(`${AD_BASE}/link/unlock?agent=Corsayer&apikey=${encodeURIComponent(apiKey)}&link=${encodeURIComponent(link)}`, {}, apiKey);
  const uj = await unRes.json();
  return {
    url: uj.data?.link,
    kind: uj.data?.link?.endsWith(".m3u8") ? "hls" : "mp4",
    fileName: mag?.links?.[0]?.filename,
    size: mag?.links?.[0]?.size,
  };
}

// ───────────────────────── Public API ─────────────────────────

export async function testDebrid(provider: DebridProviderKey, apiKey: string): Promise<DebridAccountInfo> {
  switch (provider) {
    case "real-debrid": return rdTest(apiKey);
    case "premiumize": return pmTest(apiKey);
    case "alldebrid": return adTest(apiKey);
  }
}

export async function resolveDebrid(provider: DebridProviderKey, apiKey: string, magnetOrHash: string): Promise<DebridResolvedStream> {
  switch (provider) {
    case "real-debrid": return rdResolve(apiKey, magnetOrHash);
    case "premiumize": return pmResolve(apiKey, magnetOrHash);
    case "alldebrid": return adResolve(apiKey, magnetOrHash);
  }
}
