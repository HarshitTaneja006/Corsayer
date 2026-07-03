# LiveTV (IPTV) Implementation Plan

> Production plan for adding a live TV browsing + playback feature to Corsayer,
> backed by the community-maintained [iptv-org](https://iptv-org.github.io/api/) dataset.
> Supersedes the rough spec in `~/Downloads/LIVETV.md` — notably, this plan treats
> iptv-org data as **untrusted third-party input**, not "trusted open-source" as the
> rough spec claimed.

---

## 1. Overview & Goals

Deliver a 1shows.org-style live TV experience inside the existing app shell:

- **Browse**: full-screen modal with country selector (sidebar), category filter, text
  search, responsive channel grid with logo tiles, infinite scroll.
- **Play**: full-screen HLS player overlay with channel switcher sidebar, mute toggle,
  retry on failure, Escape to close.
- **Backend**: two API routes (`/api/livetv`, `/api/livetv/:channelId`) that fetch,
  merge, validate, and cache iptv-org data server-side. The client never talks to
  iptv-org directly; it **does** talk directly to stream hosts for playback (see §7.8).

Non-goals: EPG/program guide, favorites, recording, stream health probing, proxying
video traffic.

Conventions to follow (verified in repo):

- API routes: `withErrors` wrapper → `getClientIp`/`rateLimit` → `getOrCreateUser` →
  `validate(zodSchema, ...)` → work (see `src/app/api/sources/route.ts`).
- Caching: `TmdbCache` table via `db.tmdbCache` upsert with `cacheKey`/`body`/`expiresAt`
  (pattern in `src/lib/tmdb.ts:89-118`). No schema change needed.
- UI: shadcn `Dialog`, dark theme with gold `text-primary` accent, `rounded-3xl` modal
  shells, `useUIStore` for open/close state (see `src/components/watchlist-modal.tsx`).
- Data fetching: TanStack Query with `enabled: open` so nothing loads until the modal opens.
- "Auth": `getOrCreateUser()` from `src/lib/user.ts` (anonymous cookie profile). The
  rough spec's "requires session" means exactly this — no real auth exists or is added.

---

## 2. Data Source & Risk Assessment

**Base URL**: `https://iptv-org.github.io/api/` (static GitHub Pages, no key needed).

| Endpoint | Contents | Approx. size |
|---|---|---|
| `channels.json` | ~10k channel metadata objects | ~5–8 MB |
| `streams.json` | ~10k stream entries (channel → `.m3u8` URL) | ~3–5 MB |
| `countries.json` | ~250 countries (code, name, flag emoji) | ~30 KB |
| `categories.json` | ~30 categories (id, name) | ~2 KB |

**Trust model — this is the key deviation from the rough spec:**

iptv-org is community-maintained via public pull requests. Anyone can submit a channel
with an arbitrary stream URL, logo URL, or name. Therefore:

- Stream URLs, logo URLs, names, and alt-names are **untrusted input** that transits our
  server and renders in our client. They get the same treatment we'd give user input:
  server-side validation, sanitization, length caps, protocol allow-listing.
- A malicious entry could point at an internal/private address (SSRF-bait if we ever
  proxied), embed credentials (`https://user:pass@host/…` → credential leak in Referer
  logs), use `javascript:`/`data:` schemes, or carry a 10 MB "name" to bloat our cache.
- GitHub Pages itself is HTTPS with a stable origin — the *transport* to iptv-org is
  fine; it's the *contents* we distrust.
- Availability risk: GitHub Pages outages or a removed dataset. Mitigation: the 1h DB
  cache serves stale-if-error (see §5), and all iptv failures degrade to an empty
  channel list with a user-facing error, never a 500 crash loop.
- Legal note: iptv-org indexes *publicly available* streams (MIT-licensed index). We do
  not host, proxy, or re-broadcast any stream — the browser connects to origin servers
  directly, same as opening the M3U in VLC.

---

## 3. Files to Create / Modify

| Path | Action | Purpose |
|---|---|---|
| `src/lib/iptv.ts` | **create** | Fetch/validate/merge/cache iptv-org data; filtering + pagination helpers |
| `src/app/api/livetv/route.ts` | **create** | GET list endpoint (filter/search/paginate) |
| `src/app/api/livetv/[channelId]/route.ts` | **create** | GET single channel |
| `src/components/hls-player.tsx` | **create** | Reusable `HlsPlayer` + inner `HlsVideo` (hls.js wiring, error matrix) |
| `src/components/livetv-player.tsx` | **create** | Full-screen player overlay (header, switcher sidebar, controls) |
| `src/components/livetv-modal.tsx` | **create** | Browse modal (sidebar filters, search, grid, infinite scroll) |
| `src/lib/store.ts` | **modify** | Add `livetvOpen` / `livetvPlayer` slices to `useUIStore` |
| `src/components/topbar.tsx` | **modify** | Add LiveTV button (lucide `Radio` icon) next to Watchlist/History |
| `src/components/app-shell.tsx` | **modify** | Mount `<LivetvModal />` and `<LivetvPlayer />` |
| `prisma/schema.prisma` | **no change** | Reuse `TmdbCache` (`cacheKey`/`body`/`expiresAt` already generic) |

`hls.js@1.6` is already in `package.json` — no dependency changes.

---

## 4. API Contract

### 4.1 Zod schemas (in `src/app/api/livetv/route.ts`)

```typescript
import { z } from 'zod'

// Strip C0/C1 control chars from free-text input
const stripCtl = (s: string) => s.replace(/[\u0000-\u001F\u007F-\u009F]/g, '')

const ListQuerySchema = z.object({
  country: z.string().trim().toUpperCase().regex(/^[A-Z]{2}$/).optional(),
  category: z.string().trim().toLowerCase().regex(/^[a-z]{2,20}$/).optional(),
  q: z.string().trim().transform(stripCtl).pipe(z.string().max(60)).optional(),
  page: z.coerce.number().int().min(1).max(10_000).default(1),
  limit: z.coerce.number().int().min(1).max(200).default(50),
})

// [channelId]/route.ts — iptv-org IDs look like "BBCNews.uk"
const ChannelIdSchema = z.string().regex(/^[A-Za-z0-9._-]{1,80}$/)
```

### 4.2 `GET /api/livetv`

Pipeline (mirrors `src/app/api/sources/route.ts`):
`withErrors` → `rateLimit(\`livetv:${ip}\`, { limit: 30, windowMs: 60_000 })` →
`getOrCreateUser()` → `validate(ListQuerySchema, Object.fromEntries(url.searchParams))`
→ `getMergedChannels()` → filter → paginate → `ok({...})`.

Response `200`:

```json
{
  "channels": [{ "id": "BBCNews.uk", "name": "BBC News", "logo": "https://…",
    "country": "GB", "countryName": "United Kingdom", "countryFlag": "🇬🇧",
    "category": "news", "url": "https://…/master.m3u8", "altNames": "BBC News Channel" }],
  "total": 9214, "page": 1, "totalPages": 185,
  "countries": [{ "code": "US", "name": "United States", "flag": "🇺🇸" }],
  "categories": [{ "id": "news", "name": "News" }]
}
```

`countries`/`categories` only include values that survive validation (i.e. have ≥1
playable channel), so the sidebar never shows dead filters. Errors: `422` validation
(`{error, details}` shape from `validate`), `429` rate limit, `502` when upstream is
down **and** no cache exists (`fail('Live TV data temporarily unavailable', 502)`),
`500` via `withErrors` fallback.

### 4.3 `GET /api/livetv/:channelId`

Rate limit `livetv-ch:${ip}` 60/min. Validates the id, looks it up in the merged map.
`200 → { channel: LiveChannel }`, `404 → fail('Channel not found', 404)`. Both routes
export `const dynamic = 'force-dynamic'`.

---

## 5. `src/lib/iptv.ts` — Client, Validation, Caching

### 5.1 Types

```typescript
export interface LiveChannel {
  id: string
  name: string
  logo: string | null      // validated https URL or null
  country: string          // ISO alpha-2
  countryName: string
  countryFlag: string
  category: string         // primary (first) category id, '' if none
  url: string              // validated https .m3u8 URL
  altNames: string         // sanitized, joined, ≤200 chars
}
```

### 5.2 Two-layer cache + stampede guard

- **Layer 1 (DB, 1h)**: raw upstream JSON in `TmdbCache` under keys `iptv:channels`,
  `iptv:streams`, `iptv:countries`, `iptv:categories`. Same upsert pattern as
  `tmdbFetch` — cache write failures are swallowed (SQLite handles multi-MB TEXT fine).
- **Layer 2 (module memory, 5min)**: the fully merged/validated `LiveChannel[]` plus
  `Map<string, LiveChannel>` by id, and the filtered countries/categories lists. Avoids
  re-parsing ~10 MB of JSON per request.
- **Stampede guard**: a module-level in-flight promise so N concurrent cold requests
  trigger exactly one upstream fetch+merge.
- **Stale-if-error**: if upstream fails but an *expired* DB row exists, serve it and log
  a warning — a flaky GitHub Pages moment shouldn't blank the feature.

```typescript
let memCache: { data: MergedData; expiresAt: number } | null = null
let inFlight: Promise<MergedData> | null = null
const MEM_TTL = 5 * 60_000
const DB_TTL = 60 * 60      // seconds

export async function getMergedChannels(): Promise<MergedData> {
  if (memCache && memCache.expiresAt > Date.now()) return memCache.data
  if (inFlight) return inFlight
  inFlight = buildMergedData()
    .then(data => {
      memCache = { data, expiresAt: Date.now() + MEM_TTL }
      return data
    })
    .finally(() => { inFlight = null })
  return inFlight
}
```

### 5.3 Hardened upstream fetch

15s timeout via `AbortController`; `Content-Length` check *and* a streamed byte cap
(Content-Length can be absent/lying on chunked responses); `JSON.parse` in try/catch;
top-level value must be an array.

```typescript
const MAX_BYTES = 30 * 1024 * 1024 // channels.json is ~8MB today; headroom, hard ceiling

async function fetchIptvJson(file: string): Promise<unknown[]> {
  const cacheKey = `iptv:${file.replace('.json', '')}`
  const cached = await db.tmdbCache.findUnique({ where: { cacheKey } })
  if (cached && cached.expiresAt > new Date()) return JSON.parse(cached.body)

  const controller = new AbortController()
  const t = setTimeout(() => controller.abort(), 15_000)
  try {
    const res = await fetch(`https://iptv-org.github.io/api/${file}`, {
      signal: controller.signal,
      headers: { Accept: 'application/json' },
      next: { revalidate: 0 },
    })
    if (!res.ok) throw new Error(`iptv-org ${file}: HTTP ${res.status}`)
    const len = Number(res.headers.get('content-length') ?? 0)
    if (len > MAX_BYTES) throw new Error(`iptv-org ${file}: too large (${len})`)

    // Streamed cap — do not trust Content-Length alone
    const reader = res.body!.getReader()
    const chunks: Uint8Array[] = []
    let total = 0
    for (;;) {
      const { done, value } = await reader.read()
      if (done) break
      total += value.byteLength
      if (total > MAX_BYTES) { controller.abort(); throw new Error(`iptv-org ${file}: exceeded byte cap`) }
      chunks.push(value)
    }
    let parsed: unknown
    try { parsed = JSON.parse(Buffer.concat(chunks).toString('utf8')) }
    catch { throw new Error(`iptv-org ${file}: invalid JSON`) }
    if (!Array.isArray(parsed)) throw new Error(`iptv-org ${file}: expected array`)

    const expiresAt = new Date(Date.now() + DB_TTL * 1000)
    try {
      await db.tmdbCache.upsert({
        where: { cacheKey },
        create: { cacheKey, body: JSON.stringify(parsed), expiresAt },
        update: { body: JSON.stringify(parsed), expiresAt, fetchedAt: new Date() },
      })
    } catch { /* ignore cache write errors, same as tmdb.ts */ }
    return parsed
  } catch (e) {
    if (cached) {  // stale-if-error
      console.warn(`[iptv] upstream failed, serving stale ${cacheKey}:`, e)
      return JSON.parse(cached.body)
    }
    throw e
  } finally {
    clearTimeout(t)
  }
}
```

### 5.4 Per-channel validation & merge (the security core)

Every merged channel passes `validateStreamUrl`; failures **skip the item**, never fail
the batch. HTTP-only streams are dropped entirely (they can't play under our CSP
`media-src 'self' https: blob:` anyway — mixed content; see §7.1).

```typescript
function isPrivateHost(hostname: string): boolean {
  const h = hostname.toLowerCase().replace(/^\[|\]$/g, '')
  if (h === 'localhost' || h.endsWith('.local') || h.endsWith('.internal')) return true
  // IPv4 literals in private/reserved ranges
  const m = h.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/)
  if (m) {
    const [a, b] = [Number(m[1]), Number(m[2])]
    return a === 10 || a === 127 || a === 0 || (a === 172 && b >= 16 && b <= 31)
      || (a === 192 && b === 168) || (a === 169 && b === 254) || a >= 224
  }
  // IPv6 loopback / link-local / unique-local literals
  if (h.includes(':')) return h === '::1' || h.startsWith('fe80') || h.startsWith('fc') || h.startsWith('fd')
  return false
}

/** Returns a normalized https URL, or null if the entry must be dropped. */
export function validateStreamUrl(raw: unknown): string | null {
  if (typeof raw !== 'string' || raw.length === 0 || raw.length > 2048) return null
  let u: URL
  try { u = new URL(raw) } catch { return null }
  if (u.protocol !== 'https:') return null          // drops http:, data:, javascript:, rtmp:, …
  if (u.username || u.password) return null         // no credential-bearing URLs
  if (isPrivateHost(u.hostname)) return null        // no private/loopback/multicast literals
  return u.toString()
}

const sanitizeText = (v: unknown, max: number) =>
  typeof v === 'string' ? v.replace(/[\u0000-\u001F\u007F-\u009F]/g, '').slice(0, max).trim() : ''

async function buildMergedData(): Promise<MergedData> {
  const [channels, streams, countries, categories] = await Promise.all([
    fetchIptvJson('channels.json'), fetchIptvJson('streams.json'),
    fetchIptvJson('countries.json'), fetchIptvJson('categories.json'),
  ])

  const countryByCode = new Map<string, { name: string; flag: string }>()
  for (const c of countries) {
    if (c && typeof c === 'object' && typeof (c as any).code === 'string')
      countryByCode.set((c as any).code, {
        name: sanitizeText((c as any).name, 80), flag: sanitizeText((c as any).flag, 8),
      })
  }

  // First valid https stream per channel wins
  const streamByChannel = new Map<string, string>()
  for (const s of streams) {
    if (!s || typeof s !== 'object') continue
    const ch = (s as any).channel
    if (typeof ch !== 'string' || streamByChannel.has(ch)) continue
    const url = validateStreamUrl((s as any).url)
    if (url) streamByChannel.set(ch, url)
  }

  const merged: LiveChannel[] = []
  for (const raw of channels) {
    if (!raw || typeof raw !== 'object') continue           // skip malformed, keep going
    const c = raw as Record<string, unknown>
    if (typeof c.id !== 'string' || !/^[A-Za-z0-9._-]{1,80}$/.test(c.id)) continue
    if (c.closed || c.is_nsfw === true) continue            // defunct + NSFW filtered at source
    const url = streamByChannel.get(c.id)
    if (!url) continue                                       // no playable https stream
    const country = typeof c.country === 'string' && /^[A-Z]{2}$/.test(c.country) ? c.country : ''
    const meta = countryByCode.get(country)
    merged.push({
      id: c.id,
      name: sanitizeText(c.name, 120) || c.id,
      logo: validateStreamUrl(c.logo),                       // same https-only rule; null on failure
      country, countryName: meta?.name ?? country, countryFlag: meta?.flag ?? '',
      category: Array.isArray(c.categories) ? sanitizeText(c.categories[0], 20) : '',
      url,
      altNames: Array.isArray(c.alt_names) ? sanitizeText(c.alt_names.join(', '), 200) : '',
    })
  }
  // …build byId Map, distinct countries/categories present in `merged`, return
}
```

Notes:
- **NSFW**: `is_nsfw` channels are excluded during merge. Wiring `UserSettings.showAdult`
  would force per-user merged lists and break the shared memory cache — not "trivial",
  so v1 always excludes; noted as a possible follow-up (filter at request time, not merge time).
- iptv-org's real schema has `alt_names: string[]` and `categories: string[]` (the rough
  spec says comma-separated strings — the code above handles arrays and tolerates both).
- Search matches lowercase `name`, `id`, `altNames` via `String.prototype.includes` — no
  regex built from user input (avoids ReDoS).

---

## 6. HLS Player Design

### 6.1 Component split

```
LivetvPlayer (overlay: header, channel-switcher sidebar, mute, close)
  └── HlsPlayer  (per-URL error/retry state, owns retryNonce)
        └── HlsVideo key={`${url}::${retryNonce}`}  (owns Hls instance + <video>)
```

`HlsVideo` is remounted whenever the URL changes or a retry fires — the `key` bump
guarantees the old `Hls` instance, media element buffers, and listeners are torn down
(`hls.destroy()` in the effect cleanup) with zero state leakage between channels.

### 6.2 `src/components/hls-player.tsx` core

```typescript
'use client'
import Hls from 'hls.js'
// inside HlsVideo's useEffect:
const video = videoRef.current!
if (Hls.isSupported()) {
  const hls = new Hls({
    maxBufferLength: 30,
    manifestLoadingTimeOut: 15_000,
    levelLoadingTimeOut: 15_000,
    fragLoadingTimeOut: 20_000,
  })
  let netRetries = 0
  hls.on(Hls.Events.ERROR, (_evt, data) => {
    if (!data.fatal) return
    switch (data.type) {
      case Hls.ErrorTypes.NETWORK_ERROR:
        if (netRetries < 3) {
          netRetries++
          setTimeout(() => hls.startLoad(), 2_000)   // 3 attempts, 2s apart
        } else onFatal('network')                    // → parent shows Retry button
        break
      case Hls.ErrorTypes.MEDIA_ERROR:
        hls.recoverMediaError()                      // hls.js self-limits repeated recovery
        break
      default:
        onFatal('other')
    }
  })
  hls.loadSource(url)
  hls.attachMedia(video)
  video.play().catch(() => {})                       // autoplay may be blocked; muted default helps
  return () => hls.destroy()
} else if (video.canPlayType('application/vnd.apple.mpegurl')) {
  video.src = url                                    // Safari native HLS
  const onErr = () => onFatal('network')
  video.addEventListener('error', onErr)
  video.play().catch(() => {})
  return () => { video.removeEventListener('error', onErr); video.removeAttribute('src'); video.load() }
} else {
  onFatal('unsupported')
}
```

Fatal-error matrix:

| `data.type` | Action | UX |
|---|---|---|
| `NETWORK_ERROR` | `hls.startLoad()` ×3, 2s backoff | spinner + "Reconnecting…" |
| `MEDIA_ERROR` | `hls.recoverMediaError()` | transparent |
| other / retries exhausted / unsupported | surface to parent | error tile + **Retry** button (`retryNonce++` → remount) + "many public streams are intermittent" hint |

### 6.3 `livetv-player.tsx` & `livetv-modal.tsx`

- **Player overlay**: fixed full-screen (match `player-overlay.tsx` conventions), 16:9
  `<HlsPlayer>` main area, right sidebar listing the channels from the current browse
  result (passed via store) for one-click switching, header with logo/name/flag +
  close. `Escape` closes; mute defaults **on** (autoplay policy) with a visible unmute
  button. `<video>` gets `playsInline`, no `crossOrigin` attribute needed.
- **Browse modal**: `Dialog` shell copied from `watchlist-modal.tsx`
  (`max-w-6xl w-[95vw] h-[85vh] rounded-3xl`, `DialogTitle` sr-only). Left rail:
  countries (flag + name) and categories from the API response. Top: debounced (300ms)
  search input + result count badge. Grid: `grid-cols-3 md:grid-cols-4 xl:grid-cols-5`;
  card = logo `<img>` or first-letter tile fallback, name (React-escaped — never
  `dangerouslySetInnerHTML`), flag badge. Infinite scroll with
  `useInfiniteQuery({ queryKey: ['livetv', country, category, q], enabled: open })` +
  an `IntersectionObserver` sentinel.
- **Logo `<img>`**: plain `<img>` (not `next/image` — 10k arbitrary remote hosts can't
  be allow-listed), `loading="lazy"`, `referrerPolicy="no-referrer"`, `onError` swap to
  first-letter tile. `logo` is already server-validated https-or-null.

### 6.4 Store additions (`src/lib/store.ts`, inside `UIState`)

```typescript
/** LiveTV browse modal */
livetvOpen: boolean
setLivetvOpen: (o: boolean) => void
/** LiveTV player overlay; channel payload avoids a refetch, id enables deep-link later */
livetvPlayer: { channelId: string } | null
openLivetvPlayer: (p: { channelId: string }) => void
closeLivetvPlayer: () => void
```

Topbar: `Radio` icon button between History and Settings calling `setLivetvOpen(true)`;
mirror in the mobile drawer. App-shell: mount both components after `<HistoryModal />`.

---

## 7. Security — Implemented Mitigations

1. **Untrusted dataset**: every channel passes `validateStreamUrl` (URL parses, strictly
   `https:`, no embedded credentials, hostname not a private/loopback/link-local/multicast
   IP literal). `http://` streams are **dropped**, not flagged — the CSP would block them
   anyway (mixed content under `media-src 'self' https: blob:`), so shipping them as
   `insecure:true` would only render dead tiles. Logos pass the identical check or become `null`.
2. **Query validation**: all params zod-validated with strict shapes (§4.1) — anchored
   regexes for `country`/`category`/`channelId`, control-char stripping + 60-char cap on
   `q`, bounded coerced ints, `limit ≤ 200`. `validate()` returns the standard 422 shape.
3. **NSFW**: `is_nsfw === true` excluded at merge time (plus `closed` channels).
   `UserSettings.showAdult` wiring deferred — per-user filtering would fragment the
   shared merge cache (see §5.4 note).
4. **Rate limits**: existing `rateLimit` lib — list `livetv:${ip}` 30/min, single
   `livetv-ch:${ip}` 60/min, honoring `TRUST_PROXY` semantics of `getClientIp`.
5. **Upstream hardening**: 15s `AbortController` timeout, `Content-Length` check + streamed
   30 MB byte cap, `JSON.parse` in try/catch, array-type assertion, per-item shape
   validation that skips malformed entries instead of failing the batch, stale-if-error fallback.
6. **Rendering untrusted strings**: names/altNames sanitized server-side (control chars
   stripped, length-capped) *and* rendered only through React text nodes — no
   `dangerouslySetInnerHTML` anywhere in the feature. Logos: `<img>` restricted to
   validated https URLs, `referrerPolicy="no-referrer"` (no app-URL leak to logo hosts),
   `onError` first-letter fallback. hls.js only ever receives the server-validated URL.
7. **Cache integrity**: all cache keys are the fixed set `iptv:channels|streams|countries|categories`
   — no user input ever forms a key or is written as a value; rows are written exclusively
   from server-fetched upstream bodies, so a poisoned entry would require upstream compromise
   (already covered by item 1's per-item validation on every parse).
8. **No stream proxying — explicit decision**: the server never fetches, rewrites, or
   relays `.m3u8`/segment traffic. Rationale: (a) **SSRF** — proxying attacker-suppliable
   URLs from a community dataset turns our server into an internal-network probe;
   (b) **bandwidth** — 10k live video streams through a single Next.js instance is a
   self-DoS; (c) **legal** — relaying third-party broadcasts changes our posture from
   "index/linker" to "re-broadcaster". The browser connects directly; CSP
   `connect-src 'self' https:` + `media-src 'self' https: blob:` already permit this
   for HTTPS-only streams (no `next.config.ts` change required).

### Threat-model table

| Threat | Vector | Mitigation |
|---|---|---|
| Malicious stream/logo URL (scheme abuse) | `javascript:`, `data:`, `rtmp:` URL in dataset | strict `https:` protocol allow-list in `validateStreamUrl` |
| SSRF / internal probing | private-IP or localhost URL in dataset; or proxying streams | no server-side stream fetching at all; private-host literals dropped defensively |
| Credential leakage | `https://user:pass@host` URLs | dropped when `username`/`password` present |
| Mixed-content playback failure | `http://` streams | dropped at merge; CSP blocks as backstop |
| XSS via channel metadata | script/HTML in `name`/`alt_names` | server-side sanitize + React escaping; no raw HTML sinks |
| Referrer leak to logo/stream hosts | `<img>` / hls.js requests | `referrerPolicy="no-referrer"` on imgs; streams get standard browser policy (origin-only per default `strict-origin-when-cross-origin`) |
| Memory exhaustion / zip-bomb JSON | oversized or malformed upstream body | 30 MB streamed cap, timeout, try/catch parse, array assertion |
| API abuse / scraping | hammering list endpoint (triggers upstream fetches) | 30/min + 60/min IP rate limits; caches absorb bursts |
| Cache poisoning | user-influenced cache keys/values | fixed `iptv:*` key namespace, server-only writes |
| ReDoS via search | pathological `q` regex | plain `includes()` matching, 60-char cap |
| NSFW exposure | `is_nsfw` channels | excluded by default at merge |

---

## 8. Testing Checklist & Rollout

### API (curl)

```bash
BASE=http://localhost:3000
curl -s "$BASE/api/livetv" | jq '.total, .page, .totalPages'
curl -s "$BASE/api/livetv?country=US&category=news&limit=5" | jq '.channels[].id'
curl -s "$BASE/api/livetv?q=bbc" | jq '.channels[].name'
curl -s "$BASE/api/livetv?limit=500"        # → 422 (limit max 200)
curl -s "$BASE/api/livetv?country=usa"      # → 422 (regex)
curl -s "$BASE/api/livetv?q=$(python3 -c 'print("a"*100)')"  # → 422 (q > 60)
curl -s "$BASE/api/livetv/BBCNews.uk" | jq '.channel.url'    # must be https://
curl -s "$BASE/api/livetv/../../etc/passwd" # → 422/404 (id regex)
for i in $(seq 1 35); do curl -s -o /dev/null -w "%{http_code}\n" "$BASE/api/livetv"; done  # 429 after 30
```

### Data integrity (one-off script or manual jq over the API)

- Zero channels with non-`https:` `url` or `logo`; zero with `@` credentials in URL host part.
- Zero `is_nsfw`/`closed` channels present.
- Cold start populates `TmdbCache` rows `iptv:*` with `expiresAt` ≈ now+1h; second
  request within 5min does not touch the DB (add temp debug log); request after 5min
  reads DB, not upstream. Kill network → stale-if-error still serves data.
- Fire 10 parallel cold requests → exactly one upstream fetch (stampede guard).

### UI (manual)

- Modal: open from topbar, country/category filter combos, search debounce, infinite
  scroll to end of a large country (US), broken-logo fallback tiles, Escape closes.
- Player: known-good channel plays in Chrome (hls.js) and Safari (native); channel
  switch fully resets state (no audio bleed); dead stream → 3 auto-retries then Retry
  button; mute toggle; Escape closes player before modal.
- XSS canary: temporarily inject a channel named `<img src=x onerror=alert(1)>` into
  the merge output in dev → renders as literal text everywhere.

### Rollout

1. Land `src/lib/iptv.ts` + both API routes; verify with curl checklist.
2. Land `hls-player.tsx` + `livetv-player.tsx`; test with a hardcoded channel id.
3. Land `livetv-modal.tsx` + store/topbar/app-shell wiring.
4. `bun run build` + full manual pass; check server logs for `[iptv]` warnings.
5. Ship. No migration, no env vars, no feature flag needed (feature is additive and
   isolated; worst-case failure mode is an error state inside the modal).

---

## 9. Effort Estimates & Implementation Order

| # | File | Size | Notes |
|---|---|---|---|
| 1 | `src/lib/iptv.ts` | **L** | validation + merge + 2-layer cache + stampede guard; the bulk of the logic |
| 2 | `src/app/api/livetv/route.ts` | **S** | thin: schemas + filter/paginate over merged data |
| 3 | `src/app/api/livetv/[channelId]/route.ts` | **S** | map lookup |
| 4 | `src/components/hls-player.tsx` | **M** | error matrix, remount lifecycle, Safari path |
| 5 | `src/components/livetv-player.tsx` | **M** | overlay layout + switcher sidebar |
| 6 | `src/components/livetv-modal.tsx` | **L** | filters, debounced search, infinite scroll, cards |
| 7 | `src/lib/store.ts` | **S** | 4 fields on `UIState` |
| 8 | `topbar.tsx` + `app-shell.tsx` | **S** | one button + two mounts |

Order = table order (backend → player → browse → wiring); each step is independently
testable. Rough total: ~2–3 focused days including the manual test pass.
