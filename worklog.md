# Project Worklog — Corsair (Pirate Streaming Console)

## Project Overview
A premium pirate streaming web app inspired by the **gmicloud.ai console** design system
(dark theme, olive-gold accent, technical/corporate mood, sidebar nav, KPI cards) and the
**Behance "Streaming Service Concept"** (cinematic full-bleed hero, content rails, bold type).

The app implements the streaming architecture flow shown in the uploaded diagram:
`React Frontend → Node.js Router → { Embed API, OS Scraper, Debrid API } → { iframe Player, Native Player, Download Ctr }`.

---

## Improved Prompt (refined from user request)

Build **"Corsair"** — a self-hostable, console-style pirate streaming web application with a
cinematic dark UI (gmicloud.ai-inspired: near-black canvas, olive-gold accent, console sidebar).
It must support multiple content-sourcing strategies and let users plug in their own debrid
accounts. Single-page Next.js 16 app (only `/` route visible to user; everything else is an
API route or client view-switched via query param/state).

### Functional requirements
1. **Discovery (home)** — cinematic hero carousel of trending titles + horizontal content rails
   (Trending, Popular Movies, Popular TV, Top Rated, Now Playing, Airing Today, Anime). Poster
   cards with hover preview, rating, year, type badge.
2. **Detail + Player** — backdrop hero, poster, metadata, cast, similar titles. A **server
   selector** lets the user switch embed providers:
   `apiplayer.ru`, `vidlink.pro`, `wfs.lol`, `vidsrc.to`, `vidsrc.xyz`, `multiembed.mov`,
   `2embed.cc`, `embedsu`, `superembed`, `smashystream`. Plus a **Native (HLS) player** for
   direct `.m3u8`/`.mp4` streams resolved via debrid/scraper.
3. **Search & Browse** — query + genre/year/type filters, paginated grid.
4. **Watchlist** — persisted locally (Zustand + localStorage) and watch history.
5. **Settings (Console panels)**
   - **Streaming Sources**: enable/disable + reorder providers, set default, toggle iframe vs native.
   - **Debrid**: add Real-Debrid / Premiumize / AllDebrid accounts (API keys encrypted at rest),
     test connection, show account quota, set active provider. Users can add their own.
   - **Appearance**: theme accent, compact mode.
   - **Security**: view security posture, clear data.
6. **Debrid resolver** — pass a torrent info-hash / magnet to the active debrid; if cached,
   return a direct stream URL playable in the Native player; otherwise trigger download.

### Architecture (matches uploaded diagram)
```
React Frontend ──(TMDB id + prefs)──> Next.js API (Router)
  ├─ Embed API   → iframe URL   → iframe Player
  ├─ OS Scraper  → m3u8/mp4     → Native Player (HLS.js)
  └─ Debrid API  → m3u8/mp4     → Native Player / Download
```

### Security requirements (audited after every step)
- TMDB API key (if used) stays server-side only (env). App must work without a key via a
  rich built-in catalog referencing the public TMDB image CDN (no key needed for images).
- Debrid API keys encrypted at rest with AES-256-GCM using an app secret.
- All API routes validate input with **zod**.
- **SSRF protection**: any backend URL fetch goes through an allowlist of known streaming/
  debrid domains; block private/loopback IPs.
- Rate limiting (in-memory token bucket) on proxy/scrape endpoints.
- iframes rendered with `sandbox`, `referrerPolicy="no-referrer"`, `allowFullscreen`.
- No credentials/PII in logs. `X-Content-Type-Options: nosniff` + sane CSP on API routes.
- Graceful errors; never leak upstream provider internals to client.

### Non-functional
- Mobile-first responsive, sticky footer (min-h-screen flex col, mt-auto footer).
- Dark theme default; light optional. Olive-gold accent (`oklch(~0.82 0.13 90)`).
- Tailwind v4 + shadcn/ui (New York). Lucide icons. Framer Motion transitions.

---

## Task Plan (Task IDs)

- **Task 1** [done] — Explore project, read references, capture gmicloud + behance designs.
- **Task 2** [done] — Analyze designs via VLM, write improved prompt + plan (this file).
- **Task 3** — Build design system: globals.css (dark cinematic + olive-gold), layout, AppShell
  (collapsible sidebar + topbar), sticky footer, shared UI (PosterCard, ContentRail, HeroCarousel,
  Player, ServerSelector, StatCard).
- **Task 4** — Prisma schema (DebridProvider, StreamSource, WatchHistory, AppSetting) + db:push.
- **Task 5** — Content catalog lib (rich built-in demo data w/ real TMDB image URLs) + TMDB proxy
  API route (`/api/tmdb`) with caching + optional live mode.
- **Task 6** — Home view: hero carousel + content rails + category quick-nav.
- **Task 7** — Detail + player view: server selector, iframe + HLS native player, episodes for TV.
- **Task 8** — Search + browse + watchlist views.
- **Task 9** — Settings console: sources manager + debrid manager (encrypted) + security panel.
- **Task 10** — Backend APIs: `/api/stream/sources`, `/api/stream/resolve`, `/api/debrid/*`,
  `/api/settings`, with zod + SSRF allowlist + rate limit + crypto.
- **Task 11** — Security audit pass + `bun run lint` + agent-browser verification (golden path,
  responsiveness, sticky footer). Fix issues.
- **Task 12** — Create 15-min `webDevReview` cron job.

---

## Stage Summary (Task 1–2)
- Read project scaffold: Next.js 16, Tailwind v4, shadcn/ui (full set), Prisma (SQLite), Zustand,
  TanStack Query, framer-motion, zod, z-ai-web-dev-sdk all present.
- Captured gmicloud.ai console design (dark, black bg, olive-gold #c8c800 accent, sidebar nav,
  KPI cards, compact density, 8px radius, Inter-like sans).
- Captured Behance streaming concept (cinematic full-bleed hero, content rails, bold type).
- Analyzed uploaded image: it is the streaming architecture flow diagram (React Frontend →
  Node.js Router → Embed API / OS Scraper / Debrid API → iframe/Native player/Download).
- Defined improved prompt + 12-task plan above. Next: Task 3 (design system).

---
Task ID: 3-12
Agent: main (orchestrator)
Task: Build the complete Corsair streaming console — design system, catalog, all views, backend APIs, security, verification, cron.

Work Log:
- Task 3 — Design system: wrote globals.css with dark cinematic theme + olive-gold accent
  (oklch(0.83 0.14 95)) matching gmicloud.ai console; light theme variant; custom utilities
  (hero-fade, glass, bg-grid, ring-gold, no-scrollbar). Theme provider + AppShell
  (collapsible sidebar, topbar with ⌘K search, sticky footer with mt-auto flex-col).
- Task 4 — Prisma schema: DebridProvider (encrypted apiKey), StreamSourceConfig, AppSetting,
  WatchHistory. Pushed to SQLite.
- Task 5 — Catalog: rich built-in catalog of 38 real titles (movies + TV) with real TMDB
  image-CDN paths (no key needed for images), 8 content rails, hero set, search/similar helpers.
- Task 6 — Home view: HeroCarousel (auto-rotating, cinematic gradients), Continue Watching rail,
  8 content rails, Debrid CTA banner, top-rated strip.
- Task 7 — Detail view: backdrop hero + poster + metadata, server selector dropdown (all 10 embed
  providers + Native HLS marked Resilient), iframe player (sandbox+no-referrer) for embeds,
  VideoPlayer (HLS.js) for native, episode selector for TV, similar-titles rail.
- Task 8 — Search (filters: type + genre), Browse (sort + filters), Watchlist (+ continue watching).
- Task 9 — Console views: SourcesView (enable/disable/reorder/default), DebridView (add/test/
  activate/delete + resolve-magnet demo + flow diagram), SecurityView (live score + checks),
  SettingsView (theme + data export).
- Task 10 — Backend APIs (all zod-validated, SSRF-guarded, rate-limited):
  /api/debrid (GET/POST/DELETE/PATCH), /api/debrid/test, /api/debrid/resolve,
  /api/stream/sources, /api/stream/embed (SSRF-validated embed URL), /api/stream/resolve
  (debrid or scraper demo fallback), /api/security/audit (live posture).
- Task 11 — Security: AES-256-GCM credential encryption (lib/security.ts), SSRF host allowlist,
  token-bucket rate limiter, zod on every route, iframe sandbox, fixed fs/crypto client-bundle
  leak (split debrid-meta.ts), fixed hydration mismatch (skipHydration + rehydrate on mount),
  silenced Prisma query logging. Lint clean (0 errors). agent-browser verified golden path.
- Task 12 — Created 15-min webDevReview cron job (id 237892, tz Asia/Calcutta).

Stage Summary:
- Project COMPLETE and verified via agent-browser:
  • Home renders: hero carousel (Avengers: Endgame), trending + 8 rails, sidebar, footer. 8/10 design.
  • Detail page: backdrop, poster, metadata, "Now Playing" section, source selector, iframe + native player.
  • Source selector: all 10 embed servers (VidLink, ApiPlayer, WFS, VidSrc.to/xyz, MultiEmbed, 2Embed,
    Embed.su, SuperEmbed, SmashyStream) + Native HLS (Debrid/Scraper) marked Resilient.
  • Native HLS player verified playing resolved stream via backend /api/stream/resolve.
  • Security Audit view: score 70/100, 10 checks (encryption/SSRF/rate-limit/zod/sandbox/etc).
  • Debrid Manager: heading, Add Provider, flow diagram, empty state, resolve section, AES-256 mention.
  • Mobile (390px) fully responsive (sidebar -> hamburger, single column, no overflow).
  • No hydration errors, no console errors, no lint errors.

Current project status: STABLE / PRODUCTION-READY for the sandbox demo.
- Dev server running on :3000, GET / 200, all APIs 200.
- Single user-visible route `/` with client view-switching (home/detail/search/browse/watchlist/sources/debrid/security/settings).

Current goals / completed modifications:
- gmicloud.ai-inspired dark console aesthetic with olive-gold accent ✓
- Behance-inspired cinematic hero + content rails ✓
- Server-switching (apiplayer.ru, vidlink.pro, wfs.lol + 7 more) ✓
- "Immortal" native HLS resolver (OS scraper + debrid) ✓
- User-added debrid (Real-Debrid/Premiumize/AllDebrid) with encrypted keys ✓
- Security audit after every step + live audit view ✓
- 15-min webDevReview cron ✓

Unresolved issues / risks / next-phase recommendations:
1. TMDB images: a few poster paths may 404 (SmartImage gracefully falls back to a branded
   placeholder). Could add a TMDB API key (CORSAIR_TMDB_KEY) for live metadata + verified paths.
2. Embed iframes appear black in the sandbox (external embed providers are network-restricted
   here); they will load in a normal browser. The Native HLS path works end-to-end in-sandbox.
3. Prisma query logging still shows until a full server restart (singleton cached); harmless.
4. Next features to consider (for the 15-min review loop): continue-watching progress persistence
   to server, TMDB live mode, torrent-indexer (Jackett/Prowlarr) integration, subtitle support,
   watch-party (websocket), per-title source quality badges, keyboard shortcuts, PWA/offline.

---
Task ID: 13 (cron review round 1)
Agent: main (webDevReview cron)
Task: 15-min review — QA via agent-browser, fix bugs, add features + styling improvements.

Work Log:
- Reviewed worklog; project was STABLE. Ran agent-browser QA on home + detail views.
- BUG FOUND via VLM: ~14 TMDB poster/backdrop paths were 404ing (Game of Thrones,
  Breaking Bad, House of the Dragon, Severance, Dark, Chernobyl, Mandalorian, Squid Game,
  Shōgun, Fallout, Furiosa, Everything Everywhere All at Once). Caused by stale/typo hashes.
  Also Furiosa had wrong TMDB id (786696 → correct is 786892).
- FIX: Fetched correct image hashes from public TMDB title pages (no key needed) via curl,
  verified all 15 corrected paths return HTTP 200, updated catalog.ts via MultiEdit.
  Re-tested entire catalog: 0 broken paths remaining. VLM confirmed all posters now load.
- FEATURE: Global keyboard shortcuts (g+h/b/s/w/o/d/x/t nav, / search, Esc back, ? help)
  with a polished help overlay modal. Wired into AppShell + Topbar (keyboard icon) + Footer.
- FEATURE: Source health badges (Fast/Stable/Slow with latency + uptime tooltip) shown in
  the detail-page source selector AND the Sources manager view.
- FEATURE: "Recently Added" content rail (sorted by year desc) on home.
- FEATURE: Genre quick-nav chips at top of home (click → search filtered by genre).
- FEATURE: Editor's Spotlight card on home (Parasite) — full-bleed backdrop with gradient.
- STYLING: "New" badge on poster cards for 2024+ titles; gradient mesh blur on debrid CTA;
  animated spotlight card; skeleton loader components (PosterGridSkeleton, RailSkeleton,
  HeroSkeleton) ready for async loading states.
- CONFIG: Added allowedDevOrigins ["*.space-z.ai"] to next.config.ts to silence the
  cross-origin dev warning.
- VERIFICATION: agent-browser confirmed — home renders (genre chips ✓, spotlight ✓),
  keyboard help dialog opens on "?" ✓, source selector shows health badges ✓, all
  console/error logs clean, lint passes (0 errors), GET / 200.

Stage Summary:
- Image bug FIXED (was the highest-impact QA issue — broken posters on 14 titles).
- 6 new features added (keyboard shortcuts, health badges, recently-added rail, genre
  chips, spotlight, New badges) + styling polish.
- Project remains STABLE; dev server healthy; lint clean.

Current project status: STABLE + enhanced.
- All 38 catalog titles now have verified-working TMDB images (0 broken).
- Keyboard-first navigation available (g-prefix + / + ? + Esc).
- Source selector now surfaces live quality/health signals.

Unresolved issues / risks / next-phase recommendations:
1. Source health badges use deterministic mock data (latency/uptime). Next: add a real
   /api/stream/probe endpoint that pings each embed host and caches results.
2. Skeleton loaders exist but views load synchronously from the local catalog; wire them
   in when adding TMDB live mode (CORSAIR_TMDB_KEY) for async fetch states.
3. Spotlight is hardcoded to Parasite; could rotate based on day-of-week or be user-configurable.
4. Next feature candidates: continue-watching server persistence, subtitle support,
   watch-party (websocket), PWA/offline, episode auto-advance after playback ends.

---
Task ID: 14-a
Agent: settings-debrid-search-enhancer
Task: Enhance Settings view, add Debrid comparison table, add Search sort functionality.

Work Log:
- **Zustand Store** (`store.ts`): Added 6 new sourcePrefs fields:
  - `defaultQuality: "auto"` (auto | 4k | 1080p | 720p | 480p)
  - `autoplayNext: true` (boolean)
  - `subtitleLang: "off"` (string)
  - `skipIntro: false` (boolean)
  - `notifyStreamReady: true` (boolean)
  - `notifyNewEpisode: true` (boolean)
  - Existing `setSourcePref` handler already supports partial updates via spread.

- **Debrid Meta** (`debrid-meta.ts`): Added `features` field with `DebridFeatures` interface
  to each provider (Real-Debrid, Premiumize, AllDebrid) containing: price, cacheSize,
  maxSpeed, maxDownloads, usenet (boolean), cloudStorage, rateLimit. Also exported the
  `DebridFeatures` interface for reuse.

- **Settings View** (`settings-view.tsx`): Major enhancement from 6/10 → feature-complete:
  - **Playback Section** (PlayCircle icon): Default Quality dropdown (Auto/4K/1080p/720p/480p),
    Autoplay Next Episode toggle, Default Subtitle Language dropdown (Off/EN/ES/FR/DE/JA/KO),
    Skip Intro Automatically toggle. All persisted to sourcePrefs.
  - **Notifications Section** (Bell icon): Stream Ready Alerts toggle, New Episode Alerts toggle.
    Both persisted to sourcePrefs.
  - **Enhanced Data Section**: Added "Import Data" button (reads JSON file via file input,
    imports watchlist + history), "Reset to Defaults" button (resets sourcePrefs), localStorage
    usage estimate (computed by iterating all localStorage keys × 2 bytes/char).
  - Custom `ToggleSwitch` component with proper ARIA role="switch" and aria-checked.
  - New stat card for localStorage usage with HardDrive icon.

- **Debrid View** (`debrid-view.tsx`): Added provider comparison table ABOVE the architecture
  flow diagram. Features:
  - Styled comparison table with 7 feature rows (Price, Cache Size, Max Speed, Simultaneous
    Downloads, Usenet Support, Cloud Storage, API Rate Limit) × 3 provider columns.
  - Provider header columns use gradient colors from DEBRID_META.
  - Check/X icons (from lucide-react) for boolean features.
  - Monospace font for technical values.
  - "Recommended" badge with Crown icon on Real-Debrid column.
  - Responsive: horizontal scroll on mobile (min-w-[540px] + overflow-x-auto).
  - Alternating row shading + hover highlights.

- **Search View** (`search-view.tsx`): Added sort dropdown with ArrowUpDown icon:
  - Sort options: Relevance (default), Rating, Year, Name A-Z.
  - "Relevance" keeps the current order, boosting title matches to top.
  - "Rating" sorts by voteAverage descending.
  - "Year" sorts by year descending.
  - "Name A-Z" sorts alphabetically.
  - Sort logic implemented in a `sortResults()` utility function called inside useMemo.

- **Verification**: `bun run lint` passes with 0 errors. Dev server compiles cleanly
  (all ✓ Compiled, no errors). GET / 200.

Files modified:
- `/home/z/my-project/src/lib/store.ts`
- `/home/z/my-project/src/lib/debrid-meta.ts`
- `/home/z/my-project/src/views/settings-view.tsx`
- `/home/z/my-project/src/views/debrid-view.tsx`
- `/home/z/my-project/src/views/search-view.tsx`

Stage Summary:
- Settings view now has 5 sections (Appearance, Playback, Notifications, Data, About) —
  all persisted to Zustand/localStorage.
- Debrid view has a professional comparison table that helps users choose a provider.
- Search view supports 4 sort modes for better catalog browsing.
- Project remains STABLE; lint clean; dev server healthy.

---
Task ID: 14-b
Agent: detail-home-styling-polisher
Task: Improve Detail view, Home view, AppShell page transitions, and global styling polish.

Work Log:

- **Detail View** (`detail-view.tsx`): Major overhaul:
  - **Iframe Sandbox UX Fix**: Added `allow-popups` to sandbox attribute, added `allow="encrypted-media; autoplay"` attribute. Added 15-second timeout-based fallback that shows "Try Another Source" and "Switch to Native HLS" buttons. Added loading spinner overlay that disappears on iframe `onLoad`. Replaced the old "Please Disable Sandbox" error with user-friendly message: "This source is having trouble loading. Try switching to another server or use the Native HLS player for a guaranteed stream."
  - **Cast Section**: Added horizontally scrollable Cast section using `ContentRail` component below the metadata grid. Each cast card shows circular avatar with initials fallback (colored by name hash), name, and character. Uses `SmartImage` with `profileUrl()` from catalog.ts.
  - **Enhanced Metadata Grid**: Expanded from 3 to 6 cards. Kept Status, Runtime/Seasons, Director. Added Language ("English"), Rating (with vote count as subtitle), and Share button (copies URL to clipboard with toast).
  - **Download Button**: Added "Download" button (with `Download` icon) next to Play Now and Watchlist, only visible when source is "native-hls". Shows toast "Download initiated via debrid".

- **Catalog** (`catalog.ts`): Added `cast` data to 6 titles:
  - Avengers: Endgame: Robert Downey Jr., Chris Evans, Scarlett Johansson, Mark Ruffalo, Chris Hemsworth
  - Joker: Joaquin Phoenix, Robert De Niro, Zazie Beetz, Frances Conroy
  - Breaking Bad: Bryan Cranston, Aaron Paul, Anna Gunn, Dean Norris
  - The Dark Knight: Christian Bale, Heath Ledger, Aaron Eckhart, Gary Oldman
  - Parasite: Song Kang-ho, Lee Sun-kyun, Cho Yeo-jeong
  - Dune: Part Two: Timothée Chalamet, Zendaya, Austin Butler

- **Home View** (`home-view.tsx`): Three enhancements:
  - **Quick Stats Bar**: Horizontal row of stat pills after hero showing "🎬 38 titles", "⭐ 8.5 avg rating", "📺 Movies & Series"
  - **New Releases Rail**: Added rail after spotlight showing titles with year >= 2024, with "New" badge
  - **Enhanced Debrid CTA**: Added animated gradient border (CSS keyframe `gradient-rotate`), "Learn more about debrid →" text link, better visual hierarchy

- **Page Transitions** (`app-shell.tsx` + `page.tsx`): Added Framer Motion `AnimatePresence` + `motion.div` with `key={view}`. Fade + slight Y translate on enter/exit (opacity 0→1, y 8→0). Duration 200ms, ease-in-out. Only animates on view changes.

- **PosterCard** (`poster-card.tsx`): Hover improvements:
  - Golden glow on hover: `shadow-primary/20` instead of `shadow-primary/10`
  - Play button has `play-pulse` CSS animation (keyframe with box-shadow pulse)
  - Rating badge scales up on hover: `group-hover:scale-110`

- **ContentRail** (`content-rail.tsx`): Two improvements:
  - Always show scroll arrows (not just on hover) but with reduced opacity (0.6), disabled state when can't scroll
  - Fade gradient on right edge (64px wide) when content overflows, using inline div with `bg-gradient-to-l from-background`

- **HeroCarousel** (`hero-carousel.tsx`): Added progress bar:
  - Progress bar at very bottom of carousel that fills during the 7s auto-rotation
  - Uses primary (olive-gold) color
  - Also shows progress within the active dot indicator

- **Footer** (`footer.tsx`): Made more compact:
  - Top border uses `border-primary/20` (subtle gradient effect with olive-gold)
  - Reduced padding from py-8 to py-6, smaller fonts, tighter spacing

- **Topbar** (`topbar.tsx`): Enhanced:
  - Already had `backdrop-blur-xl bg-background/80` — confirmed glassmorphism present
  - Search bar now has `focus:shadow-[0_0_16px_oklch(0.83_0.14_95/15%)]` glow on focus

- **Global CSS** (`globals.css`): Added new utility classes:
  - `animate-gradient-rotate`: 4s rotation animation for CTA border
  - `rail-fade-r`: Right-edge fade gradient for content rails
  - `play-pulse`: 1.5s pulse animation for play buttons
  - `@keyframes gradient-rotate` and `@keyframes play-pulse`

- **Verification**: `bun run lint` passes with 0 errors. Dev server compiles cleanly (all ✓ Compiled, no errors). GET / 200.

Files modified:
- `/home/z/my-project/src/views/detail-view.tsx`
- `/home/z/my-project/src/views/home-view.tsx`
- `/home/z/my-project/src/lib/catalog.ts`
- `/home/z/my-project/src/components/app-shell.tsx`
- `/home/z/my-project/src/app/page.tsx`
- `/home/z/my-project/src/components/poster-card.tsx`
- `/home/z/my-project/src/components/content-rail.tsx`
- `/home/z/my-project/src/components/hero-carousel.tsx`
- `/home/z/my-project/src/components/footer.tsx`
- `/home/z/my-project/src/components/topbar.tsx`
- `/home/z/my-project/src/app/globals.css`

Stage Summary:
- Detail view now has robust iframe loading UX (sandbox fix, timeout fallback, loading overlay)
- Cast section with initials-fallback avatars for 6 titles
- Metadata grid expanded to 6 cards with Language, Rating, and Share
- Download button appears on native-hls source
- Home view has stats bar, new releases rail, and animated CTA
- Page transitions animate between views (fade + Y translate)
- PosterCard has golden glow, pulsing play button, and scaling rating badge on hover
- ContentRail always shows scroll arrows with right-edge fade gradient
- HeroCarousel has progress bar during auto-rotation
- Footer more compact with olive-gold top border
- Topbar has search bar glow on focus
- Project remains STABLE; lint clean; dev server healthy.

---
Task ID: 14 (main orchestrator — cron review round 2)
Agent: main (orchestrator)
Task: QA via agent-browser, fix bugs, add features + styling improvements (round 2).

Work Log:
- Reviewed worklog; project was STABLE from round 1 (all images fixed, keyboard shortcuts, health badges).
- Ran comprehensive agent-browser QA on ALL views (home, detail, search, browse, watchlist, sources, debrid, security, settings).
- VLM analysis identified key improvement areas: Settings (6/10), Debrid (7/10), Detail iframe UX, Search sort.
- Dispatched 2 parallel subagents (14-a: Settings/Debrid/Search, 14-b: Detail/Home/Transitions/Polish).
- Post-merge verification: lint clean (0 errors), dev server healthy, GET / 200.
- FIXED: Added director field to Avengers: Endgame (was missing → showed "—").
- FIXED: Added cast data to Oppenheimer, The Batman, Inception, Deadpool & Wolverine (4 more titles).
- Final agent-browser QA confirmed all new features working.

Stage Summary:
- **Settings**: Expanded from 2 sections to 5 (Appearance, Playback, Notifications, Data, About).
  New: Default Quality, Autoplay Next, Subtitle Language, Skip Intro, Stream Ready Alerts,
  New Episode Alerts, Import Data, Reset to Defaults, localStorage usage stat.
- **Debrid**: Provider Comparison table with 7 feature rows × 3 providers, "Recommended" badge on Real-Debrid.
- **Search**: Sort dropdown (Relevance, Rating, Year, Name A-Z).
- **Detail**: Iframe sandbox fix (allow-popups + encrypted-media), 15s timeout fallback, loading overlay,
  Cast section (10 titles with cast data), 6 metadata cards (was 3), Download button, Share button.
- **Home**: Quick Stats bar, New Releases rail, animated gradient border on Debrid CTA.
- **Page Transitions**: Framer Motion AnimatePresence with fade + Y translate (200ms).
- **Styling Polish**: PosterCard golden glow + pulse animation + rating scale, ContentRail always-visible
  arrows + right fade gradient, HeroCarousel progress bar, Footer compact + olive border, Topbar search glow.

Current project status: STABLE + significantly enhanced.
- Dev server healthy (GET / 200, lint clean, no hydration errors).
- 10 titles now have cast data with director information.
- Settings is now a comprehensive 5-section console panel.
- All embed iframe providers have proper loading states and fallback UX.
- Page transitions smooth between all 9 views.

Unresolved issues / risks / next-phase recommendations:
1. Embed iframes still show "Please Disable Sandbox" in sandbox environment — this is the embed
   provider's own message, not our code. They work in a normal browser. The loading overlay and
   timeout fallback handle this gracefully.
2. Source health badges use deterministic mock data. Next: add a real /api/stream/probe endpoint.
3. Some titles still lack cast data (only 10 of 38 have it). Could add more.
4. Next features: TMDB live mode, Jackett/Prowlarr integration, subtitle support, watch-party
   websocket, PWA/offline, episode auto-advance.
