# Security Audit — LiveTV / Sports / WatchParty Implementation Plans

> Audit date: 2026-07-03 · Auditor: pre-implementation plan review
> Scope: `plans/LIVETV_PLAN.md`, `plans/SPORTS_PLAN.md`, `plans/WATCHPARTY_PLAN.md`
> Verdict: **all three plans APPROVED** after the fixes recorded below were applied.

---

## Method

Each plan was reviewed against:

1. The actual codebase (not the rough specs — the specs made claims the codebase
   does not support, e.g. an HMAC session system and `verifyOrigin` helper that
   never existed).
2. OWASP-style categories: injection, XSS, SSRF, CSRF/CSWSH, authN/authZ, rate
   limiting/DoS, information disclosure, cryptographic hygiene, supply-chain/
   third-party trust.
3. The project's existing security posture (`src/lib/ssrf.ts`, `src/lib/crypto.ts`,
   `src/lib/rate-limit.ts`, CSP in `next.config.ts`, sandboxed embed model in
   `src/lib/sources.ts`).

---

## Findings & Resolutions

### Cross-cutting

| # | Severity | Finding | Resolution |
|---|---|---|---|
| C-1 | **High (in rough specs)** | All three rough specs claimed security infrastructure that does not exist ("requires session", `getOrCreateAuthenticatedUser`, `verifySessionToken`, `verifyOrigin`). Implementing them verbatim would ship auth checks that silently do nothing. | Plans explicitly map spec claims to reality: LiveTV/Sports use the anonymous `getOrCreateUser()` identity (documented as-is); WatchParty plan **builds** the missing token + origin infrastructure (§6, §10 of that plan). |
| C-2 | Medium | Rough specs labeled community data sources (iptv-org, TheSportsDB) as "trusted". Both accept public contributions — that is user-generated content wearing a dataset costume. | All plans treat upstream fields as untrusted: per-item shape validation, control-char stripping, length caps, https-only URL allow-listing, React-text-node-only rendering. |
| C-3 | Low | Raw control characters were embedded in the sanitizer regexes of all three plan files (literal 0x00-0x1F bytes), which some editors/tools mangle. | Rewritten as explicit `0000-001F007F-009F` escapes. |

### LIVETV_PLAN.md

| # | Severity | Finding | Resolution |
|---|---|---|---|
| L-1 | High (design) | Proxying streams server-side would create an SSRF primitive (attacker-suppliable URLs in a community dataset) and a legal/bandwidth problem. | Plan §7.8: no proxying, browser connects directly; decision recorded with rationale. **Accepted.** |
| L-2 | High | Stream/logo URLs from the dataset could carry `javascript:`/`data:` schemes, embedded credentials, or private-IP hosts. | `validateStreamUrl`: https-only, credential check, private/loopback/link-local/multicast literal rejection. **Covered.** |
| L-3 | Medium | 10 MB-class upstream JSON = memory-exhaustion vector if Content-Length lies. | Streamed 30 MB byte cap independent of Content-Length + 15s abort + array assertion. **Covered.** |
| L-4 | Medium | Cache stampede on cold start (N requests → N × 10 MB fetches). | Module-level in-flight promise dedupe. **Covered.** |
| L-5 | Low | Search input as regex would allow ReDoS. | Plain `includes()` matching, 60-char cap. **Covered.** |
| L-6 | Low | Logo `<img>` requests leak app origin via Referer. | `referrerPolicy="no-referrer"`. **Covered.** |
| L-7 | Info | `stale-if-error` returns `JSON.parse(cached.body)` of previously validated data — poisoning would require prior upstream compromise, which per-item validation on every parse already bounds. | No change needed. |

### SPORTS_PLAN.md

| # | Severity | Finding | Resolution |
|---|---|---|---|
| S-1 | High | `eventId` interpolated into iframe `src` — URL injection would let an attacker steer the sandboxed iframe to an arbitrary origin (bounded by CSP, but still a phishing surface). | `/^\d{1,12}$/` at API layer **and** re-asserted at interpolation (`assertEventId`); raw client URLs never accepted; CSP frame-src as backstop. **Covered.** |
| S-2 | **Fixed during audit** | `httpsUrlOrNull` truncated URLs with `.slice(0, 500)` *after* validation (a truncated URL is a different URL) and did not reject credential-bearing (`user:pass@`) URLs, unlike the LiveTV plan's equivalent. | Patched: length check before parse, credential rejection added, returns normalized `u.toString()`. |
| S-3 | Medium | The rough spec's `normalizeStatus` used `parseInt(status) > 0` — `"2026"` or junk classifies as LIVE, driving users into dead embed streams. | Bounded pure-minute regex (1–150), exact-token-first ordering, unknown → `upcoming` never `live`, with a 16-case unit-test table. **Covered.** |
| S-4 | Medium | Date parameter without bounds = cache-key explosion (disk fill in `TmdbCache`) + upstream abuse. | Real-calendar-date check + ±14-day clamp; league regex + sport enum close the rest of the key space. **Covered.** |
| S-5 | Medium | `vidsrc.to` missing from CSP `frame-src` — feature would silently fail, tempting a future "just remove the CSP" fix. | Plan calls out the exact `next.config.ts` change with host-by-host justification and a console-violation test step. **Covered.** |
| S-6 | Low | Sports embed pages are aggressive malvertisers. | Sandbox default 'full', no `allow-top-navigation`/`allow-popups-to-escape-sandbox`, `no-referrer`; same accepted trade-off as movie player, documented. **Covered.** |
| S-7 | Info | API key `'3'` is TheSportsDB's public test key by their own docs — not a secret. Env-var override documented for paid keys, server-side only. | No change needed. |

### WATCHPARTY_PLAN.md

| # | Severity | Finding | Resolution |
|---|---|---|---|
| W-1 | **Critical (in rough spec)** | Spec's Caddy pattern `reverse_proxy localhost:{query.XTransformPort}` is an **open proxy**: any visitor picks any loopback port via query string — SSRF into Prisma Studio, dev servers, anything on localhost. | Plan rejects the pattern explicitly (§2 row 2, §3.1): path-based routing to hardcoded upstreams only. **Fixed by design.** |
| W-2 | **Fixed during audit** | Dev fallback for `SESSION_SECRET` was random-per-boot **per process** — the Next app and the mini-service are separate processes, so dev tokens minted by Next would *never* verify in the service. Not a vulnerability, but a guaranteed dev-breakage that historically gets "fixed" by weakening verification. | Patched: fixed well-known dev-only constant + startup warning; production still hard-fails without a real ≥32-char secret. |
| W-3 | High | Cross-Site WebSocket Hijacking: WS handshakes are not subject to CORS; a token-bearing handshake from a hostile origin must be refused. | Origin allowlist middleware runs *before* auth; token travels in `handshake.auth` (not a cookie), so ambient authority never rides along. **Covered.** |
| W-4 | High | Room-code guessing → join spam. | `crypto.randomBytes` (no `Math.random`), 32-char unambiguous charset, modulo-bias-free (32 divides 256), 32⁸ space vs 10 joins/min/IP; uniform 404s prevent an existence oracle. **Covered.** |
| W-5 | High | Non-host playback takeover / event forgery. | Server-side `userId === room.hostId` on `player:sync`/`player:seek`/DELETE; zod `safeParse` on every event payload; unknown events unregistered. **Covered.** |
| W-6 | Medium | Chat XSS. | Control-char strip + 500-char cap server-side; render exclusively as React text nodes; no markdown/linkify/HTML sinks — stated as policy in plan and component. **Covered.** |
| W-7 | Medium | Resource exhaustion: rooms, chat, frames, connections. | 500-room cap, 10 participants, 200 msgs/room, `maxHttpBufferSize: 4096`, chat 10/10s, connect 10/min/IP, 6h expiry + 5-min sweep + 30s empty grace. **Covered.** |
| W-8 | Medium | CSRF on create/join/destroy (SameSite=lax cookie still sends on top-level POST navigations in some flows). | New `verifyOrigin()` on all state-changing routes + lax cookie as second layer. **Covered.** |
| W-9 | Medium | Socket.io on bun binds `0.0.0.0` by default → LAN could bypass Caddy. | Plan mandates explicit `http.createServer().listen(3001, '127.0.0.1')`; internal `/internal/create-room` additionally gated by `WATCH_PARTY_INTERNAL_SECRET` header. **Covered.** |
| W-10 | Medium | Timing attacks on token verification. | `timingSafeEqual` with length pre-check; 512-char input guard before any parsing. **Covered.** |
| W-11 | Low | Key reuse between AES credential store and HMAC signing. | `SESSION_SECRET` independent of `ENCRYPTION_KEY`, never derived; documented key-separation note. **Covered.** |
| W-12 | Low | uid leakage to other participants. | All broadcast payloads carry `displayName` only. **Covered.** |
| W-13 | Info | In-memory rooms = single-instance only. | Documented as accepted v1 constraint; Redis adapter named as scale path. Honest, acceptable. |

---

## Residual Risks (accepted, documented)

1. **Third-party embeds** (sports + movie parity): sandboxed cross-origin iframes
   still execute arbitrary provider JS in their own origin; popup/malvertising
   pressure is mitigated, not eliminated. Mitigation parity with the existing movie
   player; users advised to run an ad blocker (already the project's stance).
2. **`allow-scripts` + `allow-same-origin` sandbox combo**: theoretical sandbox
   self-removal applies only to same-origin frames (ours are cross-origin);
   consistent with the documented decision in `src/lib/sources.ts:18-22`.
3. **Public IPTV streams are intermittent and geo-fenced** — availability, not
   security. The retry UX handles it.
4. **Anonymous identity model**: without real auth, "host" is a browser cookie.
   Fine for a self-hosted single-operator app; revisit all three features' authZ
   if multi-user auth ever lands (the token protocol in WatchParty §6 is designed
   to survive that swap).
5. **In-memory rate limiting** resets on process restart and is per-instance —
   matches the existing `src/lib/rate-limit.ts` posture; acceptable single-instance.

## Approval

- LIVETV_PLAN.md — **approved** (no changes required beyond C-3 regex hygiene)
- SPORTS_PLAN.md — **approved** after S-2 patch (applied)
- WATCHPARTY_PLAN.md — **approved** after W-2 patch (applied)
