# Watch Party Implementation Plan — Synchronized Group Viewing

> Status: PLANNED · Target: Corsayer (Next.js 16 App Router, bun, Prisma/SQLite)
> Source spec: `~/Downloads/WATCHPARTY.md` · Transport: Socket.io mini-service
>
> **The rough spec assumes infrastructure that does not exist in this codebase.**
> Section 2 maps every divergence and how this plan bridges it. Two of the spec's
> assumptions are rejected outright for security reasons (open-proxy Caddy routing,
> and implicit trust in a session system that was never built).

---

## 1. Overview & Goals

One user (the **host**) creates a room for a title, shares an 8-character room code,
and controls playback. Others **join** with the code and get:

- A participant list (host crowned) with online status
- Real-time chat (rate-limited, plain-text only)
- Playback sync — with an honesty caveat (§2.3): full sync only for direct-HLS
  sources; advisory sync ("host is at 42:10, playing") for sandboxed iframe embeds

Entry points: Users icon in topbar → Join modal; "Watch Party" button on title
detail → create room + overlay with code.

Non-goals v1: voice/video chat, persistent chat history, room passwords, host
transfer, horizontal scaling (in-memory rooms are an accepted single-instance
constraint; Redis adapter is the documented future path).

---

## 2. Gap Analysis — Rough Spec vs. Codebase Reality

| # | Spec assumption | Codebase reality | Plan bridge |
|---|---|---|---|
| 1 | "HMAC-signed session token (same token used by the main app)"; helpers `verifySessionToken`, `getOrCreateAuthenticatedUser` | **No session token system exists.** `src/lib/user.ts` sets a plain `corsayer_uid` cookie containing the raw user id; no HMAC, no expiry, no such helpers | Build `src/lib/session-token.ts`: short-lived HMAC-SHA256 tokens minted by a new `GET /api/watchparty/token` route (cookie-authenticated), verified by the socket service via shared `SESSION_SECRET` (§6) |
| 2 | Caddy routes WebSockets via `reverse_proxy localhost:{query.XTransformPort}` | Caddyfile is a plain `:81 → localhost:3000` proxy | **Spec pattern REJECTED — it is an open proxy.** Any visitor could set `?XTransformPort=5432` (or any loopback port) and tunnel to arbitrary local services: SSRF into Prisma studio, dev servers, metadata endpoints. Replace with **path-based routing to a hardcoded upstream** (§3.1) |
| 3 | `verifyOrigin` CSRF helper exists | Does not exist | Build `src/lib/origin.ts` (§7.3), use on all state-changing routes |
| 4 | Sync controls the player's `currentTime` | Movie playback is a **sandboxed third-party iframe** — we cannot read or set its position | Two-mode sync protocol (§2.3): `embed` mode (advisory banner + shared sourceKey) and `hls` mode (true sync on owned `<video>`) |
| 5 | socket.io available | Not in `package.json` | `bun add socket.io` (service) + `bun add socket.io-client` (app) |
| 6 | Prisma models exist | No WatchParty models; `User` has 6 existing relations | Schema additions with back-relations (§5) |

### 2.3 Sync reality with iframe embeds

Embed sources (`vidlink`, `vidsrc`, …) render in sandboxed cross-origin iframes.
There is no API to read/seek their video element. Pretending otherwise ships a
broken feature. The event protocol therefore carries `sourceKey` + intended state,
and the client renders per-tier:

- **embed tier**: participants auto-load the host's `sourceKey` for the same title;
  a sync banner shows "Host: ▶ 42:10" with a "match manually" hint. No fake seeking.
- **scraper/debrid tier (direct HLS)**: we own the `<video>` — participants hard-sync
  (seek if drift > 3s, play/pause mirrored).

Same events, two client behaviors. Nothing in the server cares which mode is active.

---

## 3. Architecture

```
Browser ──────────────┬──────────────────────────────────────────────
  Socket.io client    │ REST fetch()
  (auth: HMAC token)  │
──────────┼───────────┼──────────────────────────────────────────────
          ▼           ▼
   Caddy :81  (path routing — NO query-based port selection)
   ├── /socket.io/*  → reverse_proxy 127.0.0.1:3001   (watch-party svc)
   └── everything    → reverse_proxy 127.0.0.1:3000   (Next.js)
──────────┼───────────┼──────────────────────────────────────────────
          ▼           ▼
  Watch Party Service          Next.js API routes
  (Socket.io, 127.0.0.1:3001)  /api/watchparty/token   GET  mint HMAC token
  - in-memory rooms            /api/watchparty/create  POST create room
  - HMAC verify (shared        /api/watchparty/[code]  GET/POST/DELETE
    SESSION_SECRET)                     │
  - origin check, rate limits          ▼
  - HTTP POST /internal/create-room ◄── Prisma + SQLite (WatchParty tables)
    (loopback-only, shared-secret header)
```

### 3.1 Caddyfile (replaces current file — exact content)

```caddy
:81 {
	# WebSocket + polling traffic for the watch-party service — fixed upstream.
	# NEVER route by client-controlled query/header values (open-proxy/SSRF).
	handle /socket.io/* {
		reverse_proxy 127.0.0.1:3001 {
			header_up Host {host}
			header_up X-Forwarded-For {remote_host}
			header_up X-Forwarded-Proto {scheme}
			header_up X-Real-IP {remote_host}
		}
	}
	handle {
		reverse_proxy 127.0.0.1:3000 {
			header_up Host {host}
			header_up X-Forwarded-For {remote_host}
			header_up X-Forwarded-Proto {scheme}
			header_up X-Real-IP {remote_host}
		}
	}
}
```

The socket service binds `127.0.0.1:3001` only (never `0.0.0.0`) — Caddy is the sole
front door; direct LAN access to the service is impossible.

---

## 4. Files to Create / Modify

| Path | Action | Purpose |
|---|---|---|
| `prisma/schema.prisma` | **modify** | `WatchParty` + `WatchPartyParticipant` models + `User` back-relations |
| `src/lib/session-token.ts` | **create** | Mint/verify HMAC-SHA256 `uid.exp.sig` tokens |
| `src/lib/origin.ts` | **create** | `verifyOrigin(req)` CSRF helper |
| `src/app/api/watchparty/token/route.ts` | **create** | GET — mint socket token for cookie-identified user |
| `src/app/api/watchparty/create/route.ts` | **create** | POST — create room (DB + notify service) |
| `src/app/api/watchparty/[roomCode]/route.ts` | **create** | GET info / POST join / DELETE destroy |
| `mini-services/watch-party/index.ts` | **create** | Socket.io service (rooms, auth, chat, sync) |
| `mini-services/watch-party/package.json` | **create** | `socket.io` dep, `bun --hot index.ts` script |
| `src/lib/use-watch-party.ts` | **create** | Client hook: token fetch → connect → join → events |
| `src/components/watch-party-overlay.tsx` | **create** | Floating chat/participants panel |
| `src/components/watch-party-join-modal.tsx` | **create** | 8-char code entry modal |
| `src/lib/store.ts` | **modify** | `watchPartyOpen`, `watchParty: { roomCode, isHost } \| null`, open/close actions |
| `src/components/topbar.tsx` | **modify** | Users icon → join modal (desktop + mobile burger) |
| `src/components/app-shell.tsx` | **modify** | Mount overlay + join modal |
| `Caddyfile` | **replace** | Path-based routing (§3.1) |
| `.env.example` | **modify** | `SESSION_SECRET`, `ALLOWED_ORIGINS`, `WATCH_PARTY_INTERNAL_SECRET`, `WATCH_PARTY_PORT` |
| `package.json` | **modify** | `bun add socket.io-client` (app side) |

Dependency commands:

```bash
bun add socket.io-client            # in repo root (client hook)
cd mini-services/watch-party && bun add socket.io   # service
```

---

## 5. Database Schema

```prisma
model WatchParty {
  id              String   @id @default(cuid())
  roomCode        String   @unique          // 8-char, charset per §7.4
  hostId          String
  host            User     @relation("WatchPartyHost", fields: [hostId], references: [id], onDelete: Cascade)
  mediaType       String                    // 'movie' | 'tv' (zod-enforced at API)
  tmdbId          Int
  season          Int?
  episode         Int?
  title           String                    // sanitized, ≤100 chars
  playbackState   String   @default("{}")   // JSON snapshot for late joiners
  isActive        Boolean  @default(true)
  maxParticipants Int      @default(10)
  expiresAt       DateTime                  // creation + 6h
  createdAt       DateTime @default(now())
  updatedAt       DateTime @updatedAt

  participants    WatchPartyParticipant[]

  @@index([hostId])
  @@index([expiresAt])
}

model WatchPartyParticipant {
  id          String     @id @default(cuid())
  roomId      String
  room        WatchParty @relation(fields: [roomId], references: [id], onDelete: Cascade)
  userId      String
  user        User       @relation("WatchPartyMember", fields: [userId], references: [id], onDelete: Cascade)
  displayName String                        // sanitized, ≤30 chars
  isOnline    Boolean    @default(false)
  lastSeen    DateTime   @default(now())
  joinedAt    DateTime   @default(now())

  @@unique([roomId, userId])
  @@index([userId])
}
```

`User` additions (alongside the existing 6 relations):

```prisma
  hostedParties       WatchParty[]            @relation("WatchPartyHost")
  partyMemberships    WatchPartyParticipant[] @relation("WatchPartyMember")
```

Apply with `bun run db:push` (SQLite, no migration files in this project).

---

## 6. Session Token Protocol

**Why:** the socket service is a separate process; it cannot read Next's cookie
context or hit Prisma per-connection cheaply, and the raw `corsayer_uid` cookie
value must never double as a bearer credential (it is guessable — a fixed default
id). So Next mints a signed, expiring proof-of-identity for the socket handshake.

**Format:** `base64url(uid) + "." + exp + "." + base64url(hmacSha256(SESSION_SECRET, uid + "." + exp))`
— `exp` is unix seconds, TTL **6h** (matches max room lifetime; a token never
outlives the room it could join).

```ts
// src/lib/session-token.ts
import { createHmac, timingSafeEqual } from 'crypto'

const TTL_S = 6 * 60 * 60

function secret(): string {
  const s = process.env.SESSION_SECRET
  if (s && s.length >= 32) return s
  if (process.env.NODE_ENV === 'production')
    throw new Error('SESSION_SECRET (≥32 chars) is required in production')
  // Dev fallback: FIXED well-known value. A random per-boot secret would differ
  // between the Next process and the mini-service process, so tokens minted by
  // one would never verify in the other (audit fix). Dev-only; prod throws above.
  console.warn('[watch-party] SESSION_SECRET unset — using insecure dev default')
  return 'corsayer-dev-session-secret-do-not-use-in-production'
}
// NOTE: deliberately NOT derived from ENCRYPTION_KEY (src/lib/crypto.ts) —
// key separation: a leaked signing key must never unlock stored credentials.

function sign(payload: string): string {
  return createHmac('sha256', secret()).update(payload).digest('base64url')
}

export function mintToken(uid: string): string {
  const exp = Math.floor(Date.now() / 1000) + TTL_S
  const payload = `${Buffer.from(uid).toString('base64url')}.${exp}`
  return `${payload}.${sign(payload)}`
}

export function verifyToken(token: unknown): { uid: string } | null {
  if (typeof token !== 'string' || token.length > 512) return null
  const parts = token.split('.')
  if (parts.length !== 3) return null
  const [uidB64, expStr, sig] = parts
  const exp = Number(expStr)
  if (!Number.isInteger(exp) || exp * 1000 < Date.now()) return null
  const expected = sign(`${uidB64}.${expStr}`)
  const a = Buffer.from(sig), b = Buffer.from(expected)
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null
  try { return { uid: Buffer.from(uidB64, 'base64url').toString('utf8') } }
  catch { return null }
}
```

`GET /api/watchparty/token`: `withErrors` → rate limit `wp-token:${ip}` 10/min →
`getOrCreateUser()` → `ok({ token: mintToken(user.id), expiresIn: 21600 })`.
The mini-service imports the same module (or a copied verify-only version — the
service has its own package.json; prefer a small duplicated `verify.ts` with a
comment pinning it to the source file, since cross-package TS imports under bun
are brittle).

---

## 7. Socket.io Service Design (`mini-services/watch-party/index.ts`)

### 7.1 Server setup + handshake defenses

```ts
import { Server } from 'socket.io'

const ALLOWED = (process.env.ALLOWED_ORIGINS ?? 'http://localhost:81,http://localhost:3000')
  .split(',').map(s => s.trim()).filter(Boolean)

const io = new Server({
  cors: { origin: ALLOWED, credentials: false },
  maxHttpBufferSize: 4096,        // chat is ≤500 chars; nothing legitimate is bigger
  pingTimeout: 20_000,
  pingInterval: 25_000,
})

// Layer 1: CSWSH — reject bad/missing Origin even before auth.
io.use((socket, next) => {
  const origin = socket.handshake.headers.origin
  if (!origin || !ALLOWED.includes(origin)) return next(new Error('Forbidden'))
  next()
})

// Layer 2: authentication.
io.use((socket, next) => {
  const session = verifyToken(socket.handshake.auth?.token)
  if (!session) return next(new Error('Authentication required'))
  socket.data.userId = session.uid
  next()
})

io.listen(Number(process.env.WATCH_PARTY_PORT ?? 3001))
// bind note: socket.io on bun binds 0.0.0.0 by default — construct with an
// explicit http server: http.createServer().listen(3001, '127.0.0.1') and
// attach io to it. REQUIRED, not optional.
```

Connection-attempt limiter: in-memory `Map<ip, timestamps[]>`, 10 connects/min/IP
(from `X-Real-IP` header set by Caddy), checked in the first middleware.

### 7.2 Room state + zod on every event

```ts
interface RoomState {
  roomCode: string
  hostId: string
  title: string
  participants: Map<string, { displayName: string; socketId: string }>
  playback: { isPlaying: boolean; currentTime: number; lastUpdate: number; sourceKey: string | null }
  chat: { userId: string; displayName: string; message: string; ts: number }[]  // capped 200
  createdAt: number
  lastActivity: number
  emptyTimer: NodeJS.Timeout | null       // 30s grace on empty
  chatRate: Map<string, number[]>
}
const rooms = new Map<string, RoomState>()
const MAX_ROOMS = 500                      // create → 503 beyond this

const clean = (s: string, max: number) =>
  s.replace(/[\u0000-\u001F\u007F-\u009F]/g, '').trim().slice(0, max)

const JoinSchema = z.object({
  roomCode: z.string().regex(/^[A-Z2-9]{8}$/i),
  displayName: z.string().min(1).max(30).transform(s => clean(s, 30)),
})
const SyncSchema = z.object({
  isPlaying: z.boolean(),
  currentTime: z.number().finite().min(0).max(86_400),
  sourceKey: z.string().regex(/^[a-z0-9-]{1,40}$/).nullable().optional(),
})
const SeekSchema = z.object({ currentTime: z.number().finite().min(0).max(86_400) })
const ChatSchema = z.object({ message: z.string().min(1).max(500).transform(s => clean(s, 500)) })
```

Every handler: parse with `.safeParse`; on failure emit `error {message:'Invalid payload'}`
and return. Unknown event names are simply never registered — Socket.io drops them.

### 7.3 Handlers (authorization checks server-side, always)

- `room:join` — validate; room must exist, be active, `participants.size < maxParticipants`
  (10); cancel `emptyTimer` if pending; add participant; `socket.join(code)`; reply
  `room:state {participants, playback, hostId === userId ? crown flags : …}` — the
  payload maps participants to `{displayName}` only, **uid of other users is never
  emitted**; broadcast `user:joined {displayName}`.
- `player:sync` / `player:seek` — `if (socket.data.userId !== room.hostId) → error
  'Only the host can control playback'`. Validate, update `room.playback` +
  `lastUpdate: Date.now()`, broadcast `player:update` to the room (host included —
  idempotent echo simplifies client).
- `chat:message` — sliding-window limiter: keep timestamps ≤10s old per user, reject
  at 10 (`error 'Slow down'`); push to `room.chat` (shift when >200); broadcast
  `chat:message {displayName, message, ts}` (again: no uid).
- `room:leave` / `disconnect` — remove participant; if room empty, start 30s
  `emptyTimer` → delete in-memory room + mark DB `isActive: false` (fire-and-forget
  fetch to a Next internal route, or direct — the service does not link Prisma;
  keep DB truth eventually-consistent via the 5-min sweep instead: simpler, chosen).
- Sweep every 5 min: delete rooms with `createdAt + 6h < now` or
  `lastActivity + 6h < now`.
- Graceful shutdown: `SIGINT/SIGTERM` → `io.close()`.

### 7.4 Room creation flow + internal endpoint

`POST /api/watchparty/create` (Next) is the source of truth:

1. `verifyOrigin(req)` (§8.9) → 403 on mismatch
2. rate limit `wp-create:${ip}` 5/10min
3. `getOrCreateUser()`
4. zod body: `{ mediaType: z.enum(['movie','tv']), tmdbId: z.number().int().min(1).max(99_999_999), season/episode: z.number().int().min(0).max(9999).nullable().optional(), title: z.string().min(1).max(100).transform(clean) }`
5. Generate code with **`crypto.randomBytes`** (never `Math.random`):

```ts
const CHARSET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'   // 32 chars, no 0/O/1/I
function generateRoomCode(): string {
  const bytes = randomBytes(8)
  let code = ''
  for (let i = 0; i < 8; i++) code += CHARSET[bytes[i] % 32]  // 32 divides 256 — no modulo bias
  return code
}
// DB-unique: loop max 5 attempts on P2002 unique violation, then 500.
```

6. `db.watchParty.create(…, expiresAt: now + 6h)`
7. Notify service: `POST http://127.0.0.1:3001/internal/create-room` with header
   `x-internal-secret: WATCH_PARTY_INTERNAL_SECRET` (32+ char shared secret; the
   service rejects the route without it — defense against anything that reaches
   the loopback port). Body: `{roomCode, hostId, title, maxParticipants}`.
   If the service is down → still 201 (socket join will lazily hydrate from DB via
   the same internal route pattern in reverse? **No** — keep v1 simple: if service
   notify fails, return 503 'Watch party service unavailable' and delete the row).
8. `ok({ roomCode, roomId, title, expiresAt }, { status: 201 })`

`GET /api/watchparty/[roomCode]` — rate limit 30/min; code zod
`/^[A-Z2-9]{8}$/i` normalized `.toUpperCase()`; **identical 404 body for
not-found, expired, and inactive** (`fail('Room not found', 404)` — no existence
oracle). Returns participants as `{displayName, isOnline}` only + playbackState +
expiresAt.

`POST /api/watchparty/[roomCode]` (join) — `verifyOrigin`, rate limit `wp-join:${ip}`
10/min, capacity check, upsert participant row, `ok({ roomCode, displayName, isHost })`.

`DELETE` — `verifyOrigin`, auth, `room.hostId === user.id` else 403, mark
`isActive: false`, best-effort notify service to kill the in-memory room + disconnect
sockets in it.

---

## 8. Real-Time Event Contract

### Client → Server

| Event | Payload (zod) | Permission | Failure semantics |
|---|---|---|---|
| `room:join` | `JoinSchema` | any authenticated | `error {message}` generic; join refused on full/missing room with the same message ('Unable to join room') |
| `room:leave` | `{}` | participant | idempotent |
| `player:sync` | `SyncSchema` | **host only** | `error 'Only the host can control playback'` |
| `player:seek` | `SeekSchema` | **host only** | same |
| `chat:message` | `ChatSchema` | participant, 10/10s | `error 'Slow down'` |

### Server → Client

| Event | Payload | Notes |
|---|---|---|
| `room:state` | `{ participants: [{displayName, isHost}], playback, youAreHost }` | on join; **no uids** |
| `player:update` | `{ isPlaying, currentTime, lastUpdate, sourceKey }` | client decides embed vs hls behavior (§2.3) |
| `chat:message` | `{ displayName, message, ts }` | plain text |
| `user:joined` / `user:left` | `{ displayName }` | |
| `error` | `{ message }` | always generic |

---

## 9. Frontend

### `src/lib/use-watch-party.ts`

Lifecycle: `fetch('/api/watchparty/token')` → `io('/', { path: '/socket.io',
auth: { token }, reconnectionAttempts: 5, reconnectionDelay: 1000,
reconnectionDelayMax: 8000 })` → on `connect` emit `room:join` → wire listeners →
cleanup disconnects on unmount. Exposes `{ isConnected, participants, messages,
playback, youAreHost, error, sendMessage, syncPlayback, seek, leave }`.
Same-origin connection (Caddy routes `/socket.io/*`) — no hardcoded ports, no
`XTransformPort` anywhere.

### `watch-party-overlay.tsx`

Floating bottom-left panel (portal, `z-50`, above player overlay): room code +
copy button, connection dot (green/amber/red), participant list with crown icon for
host, message list (auto-scroll, virtualized not needed at 200 cap), input + send.
**Chat renders exclusively as React text nodes — no `dangerouslySetInnerHTML`, no
markdown, no linkification in v1.** Long words `break-words`.

### `watch-party-join-modal.tsx`

shadcn Dialog matching existing modal conventions: monospace uppercase 8-char input
(`input-otp` is already a dependency — use it), client-side regex gate, GET room
info on submit, friendly 'Room not found' on 404, then opens overlay + title detail
for the room's tmdbId.

### Store additions (`src/lib/store.ts`)

```ts
watchPartyJoinOpen: boolean
setWatchPartyJoinOpen: (o: boolean) => void
watchParty: { roomCode: string; isHost: boolean; tmdbId: number; mediaType: 'movie' | 'tv' } | null
openWatchParty: (p: NonNullable<UIState['watchParty']>) => void
closeWatchParty: () => void
```

---

## 10. Security — Mitigations & Threat Model

Implemented layers (each verified in §11 tests):

1. **Socket authentication** — HMAC-SHA256 token, `timingSafeEqual`, expiry check,
   ≤512-char input guard, base64url payload (§6).
2. **CSWSH / origin pinning** — handshake Origin must be in `ALLOWED_ORIGINS`;
   checked before auth; browsers cannot fake Origin, so a hostile page cannot ride
   a victim's token even if it could obtain one.
3. **Authorization** — host-only sync/seek/destroy enforced server-side by uid
   comparison; join requires exact code; per-room data isolation via socket rooms.
4. **Room codes** — `crypto.randomBytes`, 32-char unambiguous set, no modulo bias
   (32 | 256), 32⁸ ≈ 1.1×10¹² space vs. 10 joins/min/IP brute limit ⇒ ~2×10⁵ years
   median to find one active room; DB-unique with bounded retry; uniform 404s (no
   existence oracle).
5. **Input sanitization** — zod on every REST body and every socket payload;
   control-char strip + length caps (name 30 / chat 500 / title 100); numeric
   bounds on `currentTime` (0–86 400, finite), `tmdbId`, season/episode;
   `sourceKey` regex; oversized frames impossible (`maxHttpBufferSize: 4096`).
6. **Chat XSS** — plain React text nodes only; policy stated in the component and
   this plan; no HTML/markdown/linkify sinks anywhere in the feature.
7. **Rate limits** — create 5/10min/IP, join 10/min/IP, token 10/min/IP (Next,
   existing `rateLimit` lib, `TRUST_PROXY` honored); chat 10/10s/user + connect
   10/min/IP (service, in-memory sliding windows).
8. **Resource caps** — 10 participants/room (API and socket), 200 chat msgs/room,
   500 rooms (create → 503), 6h hard expiry, 5-min sweep, 30s empty-room grace,
   4 KB frame cap.
9. **CSRF** — new `verifyOrigin(req)`: on POST/DELETE, require `Origin` (or
   `Referer` fallback) host to match the request `Host`, else 403; plus the
   existing `SameSite=lax` cookie. Applied to create/join/destroy.
10. **Info disclosure** — other users' ids never leave the server (displayName
    only); generic error strings; `withErrors` ref-id 500s (no stacks).
11. **Network topology** — service on loopback only; Caddy path-routing with
    hardcoded upstreams (spec's `XTransformPort` open-proxy **rejected**, §2);
    internal create-room route gated by `WATCH_PARTY_INTERNAL_SECRET` header.
12. **Key management** — `SESSION_SECRET` ≥32 chars required in prod, random
    per-boot in dev; independent from `ENCRYPTION_KEY` (key separation);
    `WATCH_PARTY_INTERNAL_SECRET` separate again. All documented in `.env.example`.

### Threat model

| Threat | Vector | Mitigation |
|---|---|---|
| Open proxy / SSRF via gateway | Spec's `reverse_proxy {query.XTransformPort}` | Rejected; fixed path→upstream map only (§3.1) |
| Unauthenticated socket access | Direct WS connect | HMAC token middleware; loopback bind + Caddy front |
| Cross-site WebSocket hijacking | Hostile page opens WS with victim ambient state | Origin allowlist pre-auth; token required in handshake payload (not cookie) |
| Token forgery / replay after expiry | Crafted `uid.exp.sig` | HMAC-SHA256 + `timingSafeEqual`; exp checked; 6h TTL |
| Non-host playback takeover | Forged `player:sync` | Server-side hostId check per event |
| Room-code brute force | Join spam | 32⁸ space vs 10/min/IP limit; uniform errors |
| Predictable codes | `Math.random` | `crypto.randomBytes`, bias-free mapping |
| Chat XSS | `<script>`/HTML in message | Sanitize + React-escape; no HTML sinks |
| Chat/connection flooding | Spam loops | 10/10s chat, 10/min connect, 4 KB frames, 200-msg cap |
| Memory exhaustion | Mass room creation | 5/10min/IP create + 500-room cap + expiry sweeps |
| CSRF room create/destroy | Cross-site form/fetch | `verifyOrigin` + SameSite cookie |
| Existence oracle | Differing not-found vs expired responses | Identical 404 body/status |
| uid leakage | Room state broadcast | displayName-only payloads |
| Loopback service abuse | Other local process hits :3001 | Internal-secret header on internal routes; auth on socket path |
| Key cross-contamination | Reusing AES key for HMAC | Separate `SESSION_SECRET`; prod-required, never derived |

---

## 11. Testing Checklist & Rollout

### Functional (two browser tabs)

1. `cd mini-services/watch-party && bun --hot index.ts` + `bun run dev` (+ Caddy for
   the integrated path; direct :3000 + :3001 works in dev via CORS allowlist).
2. Tab A: title → Watch Party → code appears in overlay. Tab B: Users icon → enter
   code → join. Both see 2 participants; chat round-trips <1s; host crown correct.
3. Host play/pause/seek → B's banner/HLS follows (test one embed title, one
   scraper/debrid HLS title for both sync modes).
4. Host closes room (DELETE) → B gets disconnected state; rejoining → 'Room not found'.
5. A+B leave → 30s later room gone (service log); rejoin within 30s → room preserved.

### Adversarial

```bash
# Wrong-code brute sim → 429 after 10 within a minute
for i in $(seq 1 12); do curl -s -o /dev/null -w '%{http_code}\n' -X POST \
  -H 'Origin: http://localhost:3000' http://localhost:3000/api/watchparty/ZZZZZZZ$i; done

# CSRF: cross-origin create → 403
curl -s -X POST http://localhost:3000/api/watchparty/create \
  -H 'Origin: https://evil.example' -H 'Content-Type: application/json' \
  -d '{"mediaType":"movie","tmdbId":550,"title":"x"}' -w '%{http_code}\n'

# Socket with no/garbage token → connect_error 'Authentication required' (browser console / small node script)
# Socket with spoofed Origin → rejected pre-auth (node script setting Origin: https://evil.example)
# Non-host emits player:sync → error event, no broadcast (assert in tab B console)
# Chat XSS: send <img src=x onerror=alert(1)> → renders as literal text both tabs
# Oversized frame: emit chat 10KB string → connection dropped by maxHttpBufferSize
# 11 rapid chat messages → 'Slow down' on the 11th
# Expired vs nonexistent room GET → byte-identical 404 bodies
```

### Rollout

1. Schema + `bun run db:push` → token lib + `/api/watchparty/token` (curl-verify a
   token round-trips through a standalone verify script).
2. Mini-service skeleton (auth + join + chat) → adversarial socket tests.
3. REST routes + `verifyOrigin` → curl suite above.
4. Hook + overlay + join modal + store/topbar wiring → two-tab pass.
5. Caddyfile swap last (dev works without it); verify `/socket.io/` proxies and the
   old `:81 → :3000` behavior is otherwise unchanged.
6. Document `SESSION_SECRET` generation in README snippet:
   `openssl rand -hex 32`.

---

## 12. Effort Estimates & Implementation Order

| # | File | Size | Notes |
|---|---|---|---|
| 1 | `prisma/schema.prisma` | S | Two models + two back-relations |
| 2 | `src/lib/session-token.ts` | M | Mint/verify + tests |
| 3 | `src/lib/origin.ts` | S | ~25 lines |
| 4 | `api/watchparty/token/route.ts` | S | Thin |
| 5 | `mini-services/watch-party/index.ts` | **XL** | Auth, origin, rooms, chat, sync, limits, sweeps, internal route |
| 6 | `api/watchparty/create/route.ts` | M | Code gen + service notify |
| 7 | `api/watchparty/[roomCode]/route.ts` | M | GET/POST/DELETE |
| 8 | `src/lib/use-watch-party.ts` | M | Connection lifecycle |
| 9 | `watch-party-overlay.tsx` | M | Chat panel |
| 10 | `watch-party-join-modal.tsx` | S | OTP-style input |
| 11 | store/topbar/app-shell | S | Wiring |
| 12 | `Caddyfile` + `.env.example` | S | §3.1 verbatim |

Order = 1→12. The mini-service (#5) dominates: budget ~2 days for it alone;
~4–5 focused days total including the adversarial test pass.
