# Sports Feature Implementation Plan — Live Scores + Streams

> Status: PLANNED · Target: Corsayer (Next.js 16 App Router, bun, Prisma/SQLite)
> Source spec: `~/Downloads/SPORTS.md` · Data: TheSportsDB free tier

---

## 1. Overview & Goals

Add a full-screen **Sports** experience (1shows.org-style UX) reachable from a Trophy
icon in the topbar:

- **SportsModal** — sport tabs (15 curated sports), date navigation (Prev / Today /
  Next), league filter chips, team-name search, match cards grouped by league with
  live score / kickoff time / status badge, and quick filters: **All · Live ·
  Today's Matches**.
- **SportsPlayer** — full-screen sandboxed iframe overlay with a source switcher,
  identical security posture to the existing movie `player-overlay.tsx`.
- **Live scores** — 60-second auto-refresh while the modal is open and the tab is
  visible, backed by a two-layer cache so upstream load stays bounded no matter how
  many clients poll.

Non-goals: no stream proxying, no self-hosted sports scrapers, no historical stats
pages, no per-user favorites (can come later).

---

## 2. Data Source & Risk Assessment

### TheSportsDB free tier

Base URL: `https://www.thesportsdb.com/api/v1/json/{KEY}/` where `KEY` comes from
`THESPORTSDB_API_KEY`, defaulting to `3` (the public test key). Never hardcode a
paid key.

**Endpoint availability with key `3`** (must be verified during implementation with
live curls; design assumes the following, which matches TheSportsDB docs as of
mid-2026):

| Endpoint | Free key `3`? | Notes / fallback |
|---|---|---|
| `all_sports.php` | ✅ but **gimped** — returns only ~2 sports | We ship a **curated static list of 15 sports** and never call this endpoint. |
| `all_leagues.php` | ✅ | Returns full league list (name, sport, id). Filter server-side to our curated leagues per sport. |
| `eventsday.php?d=YYYY-MM-DD&s={sport}` | ✅ with limits | Result count is capped on the free tier and some minor leagues are omitted. Primary source for events + live. |
| `eventsseason.php?id={league}&s={season}` | ✅ (capped ~100 events) | Used only as a fallback when `eventsday` returns null for a league query. |
| `lookupevent.php?id={eventId}` | ✅ | Single-event details for the player header. |
| `livescore.php` (v2) | ❌ premium only | **Do not use.** "Live" is *derived*: fetch today's `eventsday` and filter by our normalized status. |

**Consequences baked into the design:**

1. `/api/sports/live` = `eventsday(today)` across curated sports, filtered to
   `status === 'live'`. It will lag real-time by up to the cache TTL (2–5 min for
   scores; acceptable and documented in the UI as "scores update periodically").
2. Upstream free tier is limited to **~30 req/min**. Our own per-IP limit is 30/min,
   but the real protection is the shared cache: every distinct upstream URL is hit
   at most once per 5 minutes regardless of client count, and a **date clamp of
   ±14 days** bounds the total key space.
3. TheSportsDB frequently returns `{"events": null}` instead of an empty array,
   returns HTML error pages on overload, and pads strings inconsistently. The
   client treats *every* upstream response as hostile input (see §5, §8).

### Curated sports list (fixed enum — the source of truth for validation)

Soccer, Basketball, Baseball, American Football, Ice Hockey, Rugby,
Australian Football, Motorsport, Boxing, MMA (fighting), Cricket, Golf, Cycling,
Snooker, Tennis. Each entry pins its major league IDs (e.g. Soccer → 4328 EPL,
4335 La Liga, 4332 Serie A, 4331 Bundesliga; Basketball → 4387 NBA; …) so league
chips render instantly without an upstream call.

---

## 3. Files to Create / Modify

| Path | Action | Purpose |
|---|---|---|
| `src/lib/sports.ts` | **create** | TheSportsDB client: fetch + timeout + size cap, normalization, status logic, 2-layer cache, stampede guard, curated sports registry, sports embed registry + URL builder. |
| `src/app/api/sports/route.ts` | **create** | GET sports + leagues (optionally filtered by sport). |
| `src/app/api/sports/events/route.ts` | **create** | GET events by sport/league/date. |
| `src/app/api/sports/live/route.ts` | **create** | GET today's events filtered to live. |
| `src/components/sports-modal.tsx` | **create** | Browse UI (tabs, date nav, chips, search, cards). |
| `src/components/sports-player.tsx` | **create** | Sandboxed iframe player + source switcher. |
| `src/lib/store.ts` | **modify** | `sportsOpen`, `setSportsOpen`, `sportsPlayer`, `openSportsPlayer`, `closeSportsPlayer` (mirrors existing `player`/`openPlayer` shape at `src/lib/store.ts:76`). |
| `src/components/topbar.tsx` | **modify** | Trophy icon button → `setSportsOpen(true)`. |
| `src/components/app-shell.tsx` | **modify** | Mount `<SportsModal />` and `<SportsPlayer />` overlays (same layer as `player-overlay.tsx`). |
| `next.config.ts` | **modify** | Add sports embed hosts to `embedFrameHosts` (see §6 — **required or iframes silently fail**). |
| `.env.example` | **modify** | Document `THESPORTSDB_API_KEY` (default `3`). |

No Prisma migration needed — we reuse the existing `TmdbCache` table exactly as
`src/lib/tmdb.ts` does, with `sports:`-prefixed cache keys.

---

## 4. API Contracts (with zod schemas)

All three routes follow the house pattern from `src/app/api/sources/route.ts`:
`withErrors` wrapper, `rateLimit(\`sports:{route}:${ip}\`, { limit: 30, windowMs: 60_000 })`,
`getOrCreateUser()` (the anonymous cookie identity — this *is* the project's
"auth"), `validate()` with zod, `ok()`/`fail()` responses, `export const dynamic =
'force-dynamic'`.

```ts
// src/lib/sports.ts — validation primitives (imported by all three routes)
import { z } from 'zod'

export const CURATED_SPORTS = [
  'Soccer', 'Basketball', 'Baseball', 'American Football', 'Ice Hockey',
  'Rugby', 'Australian Football', 'Motorsport', 'Boxing', 'Fighting',
  'Cricket', 'Golf', 'Cycling', 'Snooker', 'Tennis',
] as const
export type CuratedSport = (typeof CURATED_SPORTS)[number]

export const SportSchema = z.enum(CURATED_SPORTS)
export const LeagueIdSchema = z.string().regex(/^\d{1,8}$/, 'invalid league id')
export const EventIdSchema = z.string().regex(/^\d{1,12}$/, 'invalid event id')

/** YYYY-MM-DD, must be a real calendar date, clamped to ±14 days from today.
 *  The clamp prevents cache-key explosion and upstream abuse via date scanning. */
export const DateSchema = z.string()
  .regex(/^\d{4}-\d{2}-\d{2}$/)
  .refine((s) => {
    const d = new Date(s + 'T00:00:00Z')
    return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s
  }, 'not a real date')
  .refine((s) => {
    const diff = Math.abs(Date.parse(s + 'T00:00:00Z') - Date.now())
    return diff <= 14 * 86_400_000
  }, 'date must be within 14 days of today')
```

### GET `/api/sports?sport=Soccer`

Query: `{ sport: SportSchema.optional() }`. Response: `ok({ sports, leagues })`
where `sports` is the curated registry (id, name, icon key) and `leagues` comes
from cached `all_leagues.php` filtered to the curated sport(s). No `sport` param →
all curated sports + their pinned major leagues only (keeps payload small).

### GET `/api/sports/events?sport=Soccer&date=2026-07-03&league=4328`

Query schema: `{ sport: SportSchema.optional(), league: LeagueIdSchema.optional(),
date: DateSchema.default(today) }` with a `.refine` requiring at least one of
`sport`/`league`. Response: `ok({ events: SportsEvent[] })` — normalized events
(see §5), sorted live → upcoming (by kickoff) → finished.

### GET `/api/sports/live`

No params. Internally calls the same events pipeline for today across all curated
sports (one `eventsday.php?d={today}&s={sport}` per sport, all served from shared
cache), filters `status === 'live'`. Response: `ok({ events, asOf })` — `asOf` is
the cache timestamp so the UI can show "updated Xs ago".

### Upstream fetch core (pattern mirrors `rawFetch` in `src/lib/tmdb.ts:54`)

```ts
const SPORTSDB_BASE = 'https://www.thesportsdb.com/api/v1/json'
const MAX_BODY_BYTES = 2_000_000 // size cap — free tier payloads are far smaller

function sportsKey(): string {
  return process.env.THESPORTSDB_API_KEY || '3' // '3' = public test key
}

async function rawSportsFetch(path: string, query: Record<string, string>): Promise<unknown> {
  const url = new URL(`${SPORTSDB_BASE}/${sportsKey()}/${path}`)
  for (const [k, v] of Object.entries(query)) url.searchParams.set(k, v)
  const controller = new AbortController()
  const t = setTimeout(() => controller.abort(), 10_000) // 10s timeout
  try {
    const res = await fetch(url, { signal: controller.signal, headers: { Accept: 'application/json' } })
    if (!res.ok) throw new Error(`TheSportsDB ${res.status}`)
    const text = await res.text()
    if (text.length > MAX_BODY_BYTES) throw new Error('TheSportsDB response too large')
    try { return JSON.parse(text) } catch { throw new Error('TheSportsDB returned non-JSON') }
  } finally { clearTimeout(t) }
}
```

### Event normalization (per-item shape validation — null-safe)

```ts
export interface SportsEvent {
  id: string; title: string; homeTeam: string; awayTeam: string
  homeScore: string | null; awayScore: string | null
  date: string; time: string | null; thumb: string | null
  league: string; leagueId: string | null; sport: string
  status: 'live' | 'finished' | 'upcoming' | 'postponed'
  homeBadge: string | null; awayBadge: string | null
}

/** Strip control chars, collapse whitespace, cap length. Applied to every
 *  upstream string before it reaches the client. */
function cleanStr(v: unknown, max = 100): string {
  if (typeof v !== 'string') return ''
  return v.replace(/[\u0000-\u001F\u007F-\u009F]/g, '').replace(/\s+/g, ' ').trim().slice(0, max)
}

export function normalizeEvents(raw: unknown): SportsEvent[] {
  // TheSportsDB returns { events: null } for empty days — never assume an array.
  const list = (raw as any)?.events
  if (!Array.isArray(list)) return []
  const out: SportsEvent[] = []
  for (const e of list) {
    if (!e || typeof e !== 'object') continue
    const id = cleanStr(e.idEvent, 12)
    if (!/^\d{1,12}$/.test(id)) continue           // event id must survive EventIdSchema
    out.push({
      id,
      title: cleanStr(e.strEvent, 200) || `${cleanStr(e.strHomeTeam)} vs ${cleanStr(e.strAwayTeam)}`,
      homeTeam: cleanStr(e.strHomeTeam), awayTeam: cleanStr(e.strAwayTeam),
      homeScore: e.intHomeScore == null ? null : cleanStr(String(e.intHomeScore), 5),
      awayScore: e.intAwayScore == null ? null : cleanStr(String(e.intAwayScore), 5),
      date: /^\d{4}-\d{2}-\d{2}$/.test(e.dateEvent ?? '') ? e.dateEvent : '',
      time: cleanStr(e.strTime, 8) || null,
      thumb: httpsUrlOrNull(e.strThumb), league: cleanStr(e.strLeague),
      leagueId: /^\d{1,8}$/.test(e.idLeague ?? '') ? e.idLeague : null,
      sport: cleanStr(e.strSport, 40),
      status: normalizeStatus(e),
      homeBadge: httpsUrlOrNull(e.strHomeTeamBadge), awayBadge: httpsUrlOrNull(e.strAwayTeamBadge),
    })
  }
  return out
}

function httpsUrlOrNull(v: unknown): string | null {
  if (typeof v !== 'string' || v.length > 500) return null
  try {
    const u = new URL(v)
    if (u.protocol !== 'https:') return null
    if (u.username || u.password) return null   // no credential-bearing URLs (audit fix)
    return u.toString()
  } catch { return null }
}
```

---

## 5. Match Status System

The rough spec's `normalizeStatus` has three bugs we fix:

1. **`parseInt('45 min') > 0` NaN trap inverted** — actually `parseInt('45 min')`
   *is* 45, which means garbage like `"2026"` or a stray year string would classify
   as live. We only accept a *pure* minute string with a bounded range.
2. **Order of checks** — `'ft'` substring matching ran before postponed/live checks
   but `status.includes('ft')` also matches `"aft. extra time"` variants; we match
   exact tokens first, substrings last.
3. **Unknown must never be live** — any unrecognized status falls through to
   `'upcoming'` (a false "upcoming" is annoying; a false "live" makes users open
   embed players for dead streams and hammers providers).

```ts
export function normalizeStatus(e: any): SportsEvent['status'] {
  const status = cleanStr(e?.strStatus, 40).toLowerCase()
  const hasScore = e?.intHomeScore != null && e?.intAwayScore != null

  // 1) Terminal states first — exact tokens before substrings.
  if (['ft', 'aet', 'pen', 'match finished', 'finished', 'full time'].includes(status)) return 'finished'
  if (status.includes('postponed') || status.includes('cancel') || status === 'ppd' || status.includes('abandon')) return 'postponed'
  if (status.includes('ft') || status.includes('final')) return 'finished'

  // 2) Explicit live tokens.
  const LIVE = ['1h', '2h', 'ht', 'q1', 'q2', 'q3', 'q4', 'ot', 'in play', 'live',
                'p1', 'p2', 'p3', 'et', 'break time', 'in progress']
  if (LIVE.includes(status)) return 'live'

  // 3) Pure minute markers e.g. "45", "45+2", "90'". NaN-safe: require a leading
  //    digit-only token, bound it to a plausible match clock.
  const minuteMatch = status.match(/^(\d{1,3})(?:\+\d{1,2})?'?$/)
  if (minuteMatch) {
    const min = Number(minuteMatch[1])
    if (Number.isFinite(min) && min >= 1 && min <= 150) return 'live'
  }

  // 4) No status: infer from score presence — score set means started/ended.
  //    A score with no status usually means finished on this API.
  if (status === '' && hasScore) return 'finished'

  // 5) Anything unrecognized is 'upcoming' — NEVER 'live'.
  return 'upcoming'
}
```

**Unit-test cases** (implement in `src/lib/__tests__/sports.test.ts` with `bun test`):

| Input `strStatus` | Scores set | Expected | Why |
|---|---|---|---|
| `"FT"` | yes | finished | exact token |
| `"Match Finished"` | yes | finished | exact token |
| `"AET"` | yes | finished | after extra time |
| `"45"` | yes | live | pure minute |
| `"45+2"` | yes | live | stoppage time |
| `"90'"` | yes | live | minute with tick |
| `"45 min"` | yes | **upcoming** | not a pure minute token (rough spec said live via parseInt — rejected as unsafe) |
| `"2026"` | no | upcoming | minute > 150 rejected |
| `"HT"` | yes | live | half time |
| `"Q3"` | yes | live | basketball quarter |
| `"Postponed"` | no | postponed | |
| `"Cancelled"` | no | postponed | |
| `""` | yes | finished | score, no status |
| `""` | no | upcoming | nothing known |
| `"Not Started"` | no | upcoming | fall-through |
| `null` / missing | no | upcoming | null-safety |

Scores render as plain JSX text (`{event.homeScore ?? '–'}`) — React escaping only,
no `dangerouslySetInnerHTML` anywhere in either component.

---

## 6. Streaming Architecture

### Sports embed registry (in `src/lib/sports.ts`, mirroring `EMBED_SOURCES` in `src/lib/sources.ts`)

Embed URLs are built **server-side or from this fixed client registry only** — the
client passes an `eventId` (validated `/^\d{1,12}$/`) and a `sourceKey`; a raw URL
from the client is never accepted or rendered.

```ts
export interface SportsEmbedSource {
  key: string; name: string
  buildUrl: (eventId: string) => string
  sandboxMode: 'full' | 'minimal' | 'none'
  description: string
}

export const SPORTS_EMBED_SOURCES: SportsEmbedSource[] = [
  {
    key: 'vidlink-sports', name: 'VidLink Sports', sandboxMode: 'full',
    description: 'Primary sports embed. Same operator as the movie VidLink source.',
    buildUrl: (id) => `https://vidlink.pro/sports/${assertEventId(id)}`,
  },
  {
    key: 'vidsrc-to-sports', name: 'VidSrc.to Sports', sandboxMode: 'full',
    description: 'Fallback embed. Heavier ads — keep sandboxed.',
    buildUrl: (id) => `https://vidsrc.to/v2/embed/sports/${assertEventId(id)}`,
  },
]

/** Defense-in-depth: revalidate at the interpolation point even though the API
 *  layer already validated. Throws rather than building a poisoned URL. */
function assertEventId(id: string): string {
  if (!/^\d{1,12}$/.test(id)) throw new Error('invalid event id')
  return id
}
```

### Iframe security (identical posture to `player-overlay.tsx`)

- `sandbox={getSandboxAttribute(source.sandboxMode)}` — reuse the helper from
  `src/lib/sources.ts:341`. Default `'full'` = `allow-scripts allow-same-origin
  allow-presentation`. **No `allow-top-navigation`, no
  `allow-popups-to-escape-sandbox`, ever.**
- `referrerPolicy="no-referrer"`, `allow="encrypted-media; fullscreen; picture-in-picture"`.
- **Known caveat, kept consistent with the movie player:** the
  `allow-scripts` + `allow-same-origin` combination theoretically lets a frame
  remove its own sandbox (per HTML spec, this only bites if the frame were
  same-origin with us — it is not — but embed scripts still get full script
  execution in their own origin). This is the same accepted trade-off documented
  in `src/lib/sources.ts:18-22`; we do not deviate for sports.
- **Sports embed providers are high-risk for popups/malvertising** — arguably worse
  than movie embeds because live-event pages monetize aggressively. Default stays
  `'full'`; if a provider blocks playback under sandbox we offer the same per-source
  `'minimal'` opt-in via the existing settings UI pattern, never `'none'` by default.
- Source switcher remounts the iframe via `key={url}`; retry button re-sets the key.

### Required `next.config.ts` change — **iframes silently fail without this**

`frame-src` CSP is an allowlist. `vidlink.pro` is already present (movie embeds),
but **`vidsrc.to` is NOT** — it must be added to `embedFrameHosts`:

```ts
// next.config.ts — embedFrameHosts additions
  'https://vidsrc.to',      // sports fallback embed (NEW — vidsrc.net/.xyz/.icu are
  'https://*.vidsrc.to',    // already listed but .to is a distinct host)
```

Host-by-host justification:

| Host | Why allowed | Already in CSP? |
|---|---|---|
| `vidlink.pro` (+wildcard) | Primary sports embed; same provider already trusted for movies | ✅ yes — no change |
| `vidsrc.to` (+wildcard) | Fallback sports embed only | ❌ **must add** |

No other hosts are added. If implementation testing shows either provider redirects
its player to a sibling CDN domain inside the frame, that loads *within the
provider's frame* and needs no CSP change on our side (frame-src governs only the
top-level iframe src we set).

### Legal posture

Sports streams are third-party embeds; Corsayer frames them exactly as it frames
movie embeds and never proxies, caches, or rehosts stream bytes server-side. Only
JSON metadata (scores/fixtures) from TheSportsDB touches our server. Keep the same
disclaimer copy used for movie sources in the player footer.

---

## 7. Caching Design

Two layers, both keyed **exclusively from validated input** (enum sport, regex
league id, clamped date) so a malicious client cannot mint unbounded keys:

| Layer | TTL | Store | Keys |
|---|---|---|---|
| DB | **5 min** | `TmdbCache` table (reuse, same upsert pattern as `src/lib/tmdb.ts:104`) | `sports:list`, `sports:events:{leagueId}:{date}`, `sports:live:{date}` (and `sports:events:sport:{sport}:{date}` for sport-wide day queries) |
| Memory | **2 min** | module-level `Map<string, { data, expires }>` | same keys |

**Why shorter than the TMDB TTLs (30 min–1 week):** live scores go stale in
minutes, not hours. 5 min DB TTL bounds upstream to ≤1 fetch per key per 5 min
(fits the 30 req/min upstream cap even with all 15 sports polled); the 2 min memory
layer absorbs the 60 s client refresh storm without touching SQLite. League list
(`sports:list`) overrides to a 24 h TTL since leagues rarely change.

**Stampede guard (in-flight promise dedupe)** — critical because every open modal
fires the same query on the same 60 s tick:

```ts
const inflight = new Map<string, Promise<unknown>>()

async function dedupedFetch<T>(key: string, fn: () => Promise<T>): Promise<T> {
  const existing = inflight.get(key)
  if (existing) return existing as Promise<T>
  const p = fn().finally(() => inflight.delete(key))
  inflight.set(key, p)
  return p as Promise<T>
}
```

Read path: memory → DB (`expiresAt > now`) → `dedupedFetch` → upstream → write DB
(try/catch, ignore write errors) → write memory → return. On upstream failure with
an *expired* DB entry present, serve the stale entry and flag `stale: true` rather
than erroring (sports UX degrades gracefully when TheSportsDB is down).

**Client-side (TanStack Query):**

```ts
useQuery({
  queryKey: ['sports-events', sport, date, league],
  queryFn: fetchEvents,
  refetchInterval: 60_000,
  refetchIntervalInBackground: false, // §8.8 — no refresh when tab hidden
  enabled: sportsOpen,                // no polling when modal closed
  staleTime: 30_000,
})
```

---

## 8. Security

### Mitigations checklist

1. **API key** — `THESPORTSDB_API_KEY` env var, default `'3'`; documented in
   `.env.example`; key never reaches the client (all upstream calls server-side).
2. **Input validation** — zod on every route: sport from the fixed 15-name enum,
   league `/^\d{1,8}$/`, date regex + real-calendar-date check + ±14-day clamp.
3. **Embed URL integrity** — eventId `/^\d{1,12}$/` validated at the API layer *and*
   re-asserted at URL interpolation (`assertEventId`); URLs built only from the
   fixed registry; raw client URLs rejected.
4. **Iframe hardening** — sandbox without top-navigation, `no-referrer`, scoped
   `allow` list, CSP `frame-src` allowlist (§6).
5. **Rate limiting** — 30/min/IP per route via existing `rateLimit()`.
6. **Upstream hostility handling** — 10 s abort, 2 MB size cap, JSON parse in
   try/catch, per-item shape validation, `events: null` handled, string
   sanitization (control chars stripped, 100-char cap) on every field.
7. **Output safety** — all data rendered via JSX text nodes (React escaping); badge
   image URLs restricted to `https:` (and rendered via plain `<img>`/`next/image`
   with no `remotePatterns` widening needed since we use unoptimized imgs like the
   TMDB posters).
8. **Load control** — polling only while modal open + tab visible; shared cache +
   stampede dedupe caps upstream fan-out.
9. **Identity** — `getOrCreateUser()` on all routes (anonymous cookie identity —
   the project's standing auth model; no new auth surface added).

### Threat model

| Threat | Vector | Mitigation |
|---|---|---|
| URL injection into iframe `src` | Attacker-crafted `eventId` like `123/../evil` or `123#@evil.com` | Regex `/^\d{1,12}$/` at API + `assertEventId` at build; fixed registry; CSP frame-src as final backstop |
| Malvertising / popup abuse from embeds | Sports embed provider serves hostile JS in frame | Sandbox (no top-nav, no popup escape), `no-referrer`, no tokens/cookies shared cross-origin, CSP |
| Cache-key explosion / disk fill | Date/league scanning to mint unlimited `TmdbCache` rows | Date clamp ±14d, league regex (finite space), sport enum; keys derived only from validated input |
| Upstream abuse via our server (open proxy) | Using our API to relay arbitrary TheSportsDB queries | Fixed endpoint set, validated params only, per-IP 30/min, shared cache |
| Stored XSS via team/league names | Malicious strings in TheSportsDB community data | Control-char strip + length cap + React escaping; no innerHTML |
| Fake "live" states | Garbage `strStatus` (e.g. `"2026"`) classified live → users open dead streams, hammer providers | Bounded minute parsing, unknown→`upcoming`, exact-token-first ordering |
| DoS via slow/huge upstream responses | TheSportsDB overloaded, returns HTML or hangs | 10 s abort, 2 MB cap, JSON try/catch, stale-cache fallback |
| Thundering herd on refresh tick | Many clients refetch same key at :00 | In-flight promise dedupe + 2 min memory cache |
| Referer leakage to embed hosts | Browser sends our origin to providers | `referrerPolicy="no-referrer"` on iframe |
| Key leakage | Paid key hardcoded / shipped to client | Env-only, server-only usage, `'3'` default documented |

---

## 9. Testing Checklist & Rollout

### API (curl, dev server on :3000)

```bash
# Sports + leagues
curl -s 'http://localhost:3000/api/sports' | jq '.sports | length'         # → 15
curl -s 'http://localhost:3000/api/sports?sport=Soccer' | jq '.leagues[0]'
curl -s 'http://localhost:3000/api/sports?sport=Quidditch' -w '%{http_code}' # → 400 (enum)

# Events — valid, invalid league, invalid/malicious date, out-of-range date
curl -s "http://localhost:3000/api/sports/events?sport=Soccer&date=$(date +%F)" | jq '.events | length'
curl -s 'http://localhost:3000/api/sports/events?league=4328abc' -w '%{http_code}'   # → 400
curl -s 'http://localhost:3000/api/sports/events?sport=Soccer&date=2026-02-30' -w '%{http_code}' # → 400 (not a real date)
curl -s 'http://localhost:3000/api/sports/events?sport=Soccer&date=2020-01-01' -w '%{http_code}' # → 400 (clamp)

# Live + rate limit
curl -s 'http://localhost:3000/api/sports/live' | jq '{n: (.events|length), asOf}'
for i in $(seq 1 35); do curl -s -o /dev/null -w '%{http_code}\n' 'http://localhost:3000/api/sports/live'; done | sort | uniq -c  # expect 429s after 30
```

### Upstream verification (do this FIRST during implementation)

```bash
K=3; B="https://www.thesportsdb.com/api/v1/json/$K"
curl -s "$B/all_leagues.php" | jq '.leagues | length'
curl -s "$B/eventsday.php?d=$(date +%F)&s=Soccer" | jq '.events | length'   # may be null!
curl -s "$B/eventsday.php?d=$(date +%F)&s=Snooker" | jq '.events'           # null-events path
curl -s "$B/lookupevent.php?id=1032723" | jq '.events[0].strStatus'
curl -s "$B/eventsseason.php?id=4328&s=2025-2026" | jq '.events | length'   # confirm cap
```

Record which endpoints/params actually work with key `3` and adjust the fallback
chain in §2 before writing the client.

### Scenario testing

- **Live-match day** (weekend afternoon, Soccer): LIVE badge pulses, scores change
  across a 5-min window without reload, 60 s refetch visible in network tab, no
  refetch after switching tabs (visibility gate).
- **No-matches day** (e.g. Snooker on a random Tuesday): `events: null` upstream →
  clean empty state ("No matches for this date"), no crash, no error toast.
- **TheSportsDB down** (block host in `/etc/hosts` or point env at black-hole):
  first load shows friendly error state; with warm cache, stale data served with
  `stale: true`; server logs one timeout per key per TTL, not per request.
- **Player**: watch button opens SportsPlayer; both sources render; switching
  remounts iframe; **verify no CSP violation in console for `vidsrc.to`** (this
  proves the `next.config.ts` change); Escape closes; no popup escapes sandbox.
- **Unit tests**: `bun test` — the §5 status table plus `normalizeEvents` on
  `{events: null}`, malformed items, and control-char names.

### Rollout

1. Land lib + routes + tests (no UI) → verify with curls above.
2. Land UI + store + topbar + CSP change behind nothing (feature is additive; the
   Trophy button is the only entry point).
3. Post-launch: watch server logs for upstream 429s for a week; if hit, raise DB
   TTL to 10 min before considering a paid key.

---

## 10. Effort Estimates & Implementation Order

| # | File | Size | Notes |
|---|---|---|---|
| 1 | `.env.example` | S | One documented line. |
| 2 | `src/lib/sports.ts` | **L** | The bulk: registry, fetch, cache, dedupe, normalize, status, embed builder, schemas. Write tests alongside. |
| 3 | `src/app/api/sports/route.ts` | S | Thin wrapper over lib. |
| 4 | `src/app/api/sports/events/route.ts` | M | Param combination logic + fallback chain. |
| 5 | `src/app/api/sports/live/route.ts` | S | Reuses events pipeline. |
| 6 | `src/lib/store.ts` additions | S | Five fields, mirrors existing player slice. |
| 7 | `next.config.ts` | S | Two lines in `embedFrameHosts` — do together with #9 so it's testable. |
| 8 | `src/components/sports-modal.tsx` | **L** | Tabs, date nav, chips, search, cards, filters, query wiring. |
| 9 | `src/components/sports-player.tsx` | M | Clone the shape of `player-overlay.tsx`, swap registry. |
| 10 | `topbar.tsx` + `app-shell.tsx` | S | Trophy button + overlay mounts. |

Order: 1 → 2 (with upstream verification curls first) → 3–5 → curl testing →
6 → 7+9 → 8 → 10 → scenario testing. Total: roughly 2–3 focused days, with
`src/lib/sports.ts` and `sports-modal.tsx` dominating.
