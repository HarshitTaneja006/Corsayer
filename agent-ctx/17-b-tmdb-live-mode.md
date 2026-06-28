# Task 17-b — tmdb-live-mode

## Goal
Add an optional TMDB live mode to Corsair: when an API key is configured (env var
or stored encrypted in the AppSetting table), search hits the live TMDB API;
otherwise the built-in 38-title catalog keeps working exactly as before.

## Files touched
- `src/app/api/tmdb/route.ts` (new) — TMDB proxy with zod endpoint validation,
  per-IP rate limit (30/min), 5-min in-memory response cache, SSRF allowlist
  check, key resolution from `CORSAIR_TMDB_KEY`/`TMDB_API_KEY` env or AppSetting.
- `src/app/api/tmdb/config/route.ts` (new) — GET/POST/DELETE for the runtime
  TMDB key. POST zod-validates (min 10 chars), encrypts with AES-256-GCM
  (lib/security.ts), stores under AppSetting `tmdb_api_key`. GET never returns
  the raw key, only `{configured, source, masked}`. All routes rate-limited.
- `src/lib/tmdb.ts` (new) — client lib: `isLiveMode(force?)` (5-min cache),
  `searchTMDB(query, opts)`, `getTMDBDetails(id, type)`, `getTMDBTrending(window)`,
  `invalidateLiveModeCache()`. Maps TMDB movie/tv/multi responses onto the
  `Title` shape, including cast, director, seasons, runtime, tagline, status.
  Every function transparently falls back to the built-in catalog when live
  mode is off or the request fails.
- `src/views/search-view.tsx` — added a Live/Catalog badge next to the page
  title (green pulsing "Live" when active, gray "Catalog" otherwise), debounced
  500 ms live search via `searchTMDB`, loading spinner in the input + in the
  empty state, live info bar with page x of y, and Prev/Next pagination when
  `totalPages > 1`. Genre chips, genre dropdown, and sort dropdown are hidden
  in live mode (TMDB search results don't carry genre names and TMDB already
  sorts by relevance). Catalog-mode behavior is unchanged.
- `src/views/settings-view.tsx` — added a "TMDB Integration" section with a
  status pill (Live/Catalog/Checking), masked password input with show/hide
  toggle, "Save Key", "Test Connection", and "Remove Key" buttons. Save POSTs
  to `/api/tmdb/config`; Test calls `isLiveMode(true)`; Remove DELETEs the key.
  Info text directs the user to themoviedb.org and notes the `CORSAIR_TMDB_KEY`
  env alternative. The raw key is never returned by the API.

## Verification
- `bun run lint` → 0 errors.
- `tail dev.log` → all "✓ Compiled" / "GET /api/tmdb/... 200" / "400" / "401"
  (TMDB rejecting the fake test key, as expected) — no warnings, no compile
  errors.
- Smoke-tested the endpoints with curl:
  - `GET /api/tmdb?endpoint=foo/bar` → 400 (invalid endpoint prefix)
  - `GET /api/tmdb?endpoint=movie/123` → 200 `{live:false}` (no key)
  - `GET /api/tmdb?endpoint=search/movie&query=batman<script>` → 400 (when key
    configured; rejected by per-param zod schema)
  - `POST /api/tmdb/config` with `{apiKey:"short"}` → 400 (zod validation)
  - `POST /api/tmdb/config` with valid key → 200 `{ok:true,masked:"test••••7890"}`
  - `GET /api/tmdb/config` after save → 200 `{configured:true,source:"database",masked:...}`
  - `DELETE /api/tmdb/config` → 200 `{ok:true}` (idempotent)
  - `GET /api/tmdb/config` after delete → 200 `{configured:false}`

## Implementation notes
- The `/api/tmdb` route resolves the key from env first (cheap) and falls back
  to the AppSetting db row, so the user can paste a key at runtime via Settings
  without restarting the dev server.
- The `isLiveMode()` lib function uses `/api/tmdb?endpoint=genre/movie/list`
  for the liveness probe. When no key is configured the route short-circuits
  with `{live:false}` without hitting TMDB; otherwise it proxies to TMDB. The
  result is cached in module-level state for 5 minutes (with a `force` override
  used by the Settings "Test Connection" button).
- TMDB `multi` search results include `media_type:"person"` rows — these are
  filtered out in `mapSearchItem`.
- The Settings "Status" pill reflects *whether a key is configured* (from
  `/api/tmdb/config` GET); the "Test Connection" button is the one that tests
  whether the key actually works against TMDB. This avoids confusing UX where
  an invalid key would show "Catalog mode (no key)" despite the key being
  stored.
- The `append_to_response=credits` query param for `getTMDBDetails` is sent as
  a separate query param (not embedded in the endpoint string) so the route's
  URL construction stays clean.
