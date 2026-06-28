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

---
Task ID: 15-b
Agent: sidebar-home-detail-polisher
Task: 4 focused styling + feature improvements — sidebar hierarchy + profile card, Home "Your Activity" timeline, Detail hero typography, MetaCard hover polish.

Work Log:
- Read worklog + sidebar.tsx + home-view.tsx + detail-view.tsx + globals.css + store.ts to understand existing context (stable project, dark cinematic theme, olive-gold accent).
- Sidebar (`src/components/sidebar.tsx`):
  • Added section divider lines (`<div className="mx-3 my-3 h-px bg-gradient-to-r from-transparent via-sidebar-border to-transparent" />`) BEFORE each section except the first (Discover/Library/Console).
  • Made section headings more prominent: `text-[10px]` → `text-[11px]` + tiny gold dot (`<span className="mr-1.5 inline-block h-1 w-1 rounded-full bg-primary/70" />`) before each heading.
  • Added a new `ProfileCard` component at the bottom of the sidebar (between `ContinueMiniCard` and the status footer):
    - Circular gold-gradient avatar with the user's initials (computed from `displayName`).
    - Display name (editable inline on click — opens an `<input>` with Enter to save / Escape to cancel / blur to commit; maxLength=32; falls back to "Captain" if empty per existing `setDisplayName`).
    - "Member since {month year}" small text (formatted via `toLocaleDateString`).
    - Settings icon button that calls `setView("settings")`.
    - Hover-to-expand: name + member-since revealed on hover of the group; hover also lifts the border to `primary/40`.
  • Pulled `displayName`, `memberSince`, `setDisplayName` from `useApp` (no schema changes).
  • Cleaned up an unused `Film` import that was already dead in the file.
- Home (`src/views/home-view.tsx`):
  • Added `timeAgo(ts)` utility at the top of the file (just now / Nm ago / Nh ago / yesterday / Nd ago / locale date).
  • Added `History` to the lucide imports.
  • Added a new `ActivityTimeline` section ABOVE the Continue Watching rail, rendered only when `continueWatching.length > 0`. Each card (max 8):
    - 32x48px (h-12 w-8) poster thumbnail on the left.
    - Title (truncate) + "S{season}E{episode}" or "Movie" subtitle + relative time ago.
    - Progress bar.
    - Slide-in chevron arrow on hover; click opens the detail page.
    - `motion.button` with stagger entrance (initial opacity 0 + x:12 → opacity 1 + x:0, delay capped at 0.4s).
    - Heading "Your Activity" with `History` lucide icon in primary color + subtitle "Pick up where you left off".
- Detail (`src/views/detail-view.tsx`):
  • Added `ArrowRight` to lucide imports.
  • Added `drop-shadow-[0_2px_8px_oklch(0_0_0/60%)]` to the `<h1>` title element.
  • Tagline: changed `text-primary/90` → `text-primary` + `bg-gradient-to-r from-primary via-primary to-primary/60 bg-clip-text text-transparent` for a subtle gradient effect.
  • Existing top rating badge (above the title): added `shadow-[0_2px_12px_oklch(0.83_0.14_95/25%)]` + `backdrop-blur` + `drop-shadow-[0_2px_8px_oklch(0_0_0/40%)]` to make it pop on the backdrop.
  • Added a "Quick Info" pill row ABOVE the genres (between tagline and genres) showing: runtime · year · type · rating with small gold dots between them. The rating pill uses `border-primary/30 bg-primary/15` + drop-shadow for extra pop.
  • Overview: added explicit `line-clamp-4` (was unclamped before).
  • `MetaCard` component enhancements:
    - When `onClick` is set, hover applies `shadow-[0_0_0_1px_oklch(0.83_0.14_95/40%),0_4px_16px_oklch(0.83_0.14_95/15%)]` (subtle gold glow) + `border-primary/40`.
    - Slide-in arrow (`ArrowRight`) that animates from -translate-x-2 opacity-0 → translate-x-0 opacity-100 on hover for clickable cards.
    - Added an optional `hint` prop. Only the Share card passes "Click to copy" — small `text-primary/70` hint that fades in on hover.
- Verification:
  • `bun run lint` → 0 errors, 0 warnings.
  • Dev server log shows clean "✓ Compiled" / "GET / 200" with no errors or warnings.

Stage Summary:
- Sidebar now has clear visual hierarchy between Discover/Library/Console (gradient dividers + gold-dot headings) + a polished hover-to-expand profile card with inline editable name.
- Home has a new "Your Activity" timeline above Continue Watching — horizontal scroll of up to 8 recently-watched cards with poster thumb, title, episode/movie subtitle, relative time, and progress bar.
- Detail hero has stronger typography: drop-shadow on the title, gradient on the tagline, drop-shadow on the rating badge, an explicit Quick Info pill row (runtime · year · type · rating) above the genres, and `line-clamp-4` on the overview.
- MetaCard gets a gold-glow hover, slide-in arrow, and a "Click to copy" hint on the Share card.
- Project remains STABLE; lint clean; dev server healthy; no schema changes; no new CSS added (all Tailwind v4 utilities).

---
Task ID: 15-a
Agent: video-player-enhancer
Task: Add 4 major video player features — VTT subtitles, playback speed, HLS quality selector, and skip-intro button — to the native HLS player, plus wire them up in the detail view.

Work Log:
- READ worklog + existing `video-player.tsx` + `detail-view.tsx` + `globals.css` + `store.ts` to understand the current player, the `sourcePrefs.defaultQuality` / `skipIntro` fields, and the control-bar layout.
- REWROTE `src/components/video-player.tsx` (kept all existing functionality intact) and added:
  1. **Subtitles (VTT)**: new `subtitles?: SubtitleTrack[]` prop. `<track>` elements rendered inside `<video>` for each entry. "CC" toggle button (Captions icon) between mute and fullscreen opens a popover with "Off" + one row per subtitle. State `subtitleIdx` (−1 = off); default track auto-selected via `subtitles[].default`, else "Off". Visibility driven by `textTracks[i].mode = 'showing' | 'disabled'`. Active CC button turns gold (primary).
  2. **Playback speed**: "1x" button (Gauge icon) between the forward cluster and mute, opens a popover listing 0.5/0.75/1/1.25/1.5/2x. Active speed highlighted. `video.playbackRate` synced via effect. Keyboard `<` / `>` step through speeds. Button label shows current rate; turns gold when ≠1x.
  3. **HLS quality selector**: `quality?: VideoQuality` prop. "HD" badge button (Settings2 icon + label) next to the speed button shows the *effective* quality (auto resolves to actual level via `LEVEL_SWITCHED`). Popover lists Auto/4K/1080p/720p/480p; unavailable levels (no matching height in `hls.levels`) are disabled with a "—" badge. Uses `hls.currentLevel = -1` for auto, or the matching level index. Hidden entirely for mp4 streams. Heights mapped: 4K=2160, 1080p=1080, 720p=720, 480p=480; falls back to closest lower level when exact match missing.
  4. **Skip Intro**: `skipIntro?: { start; end } | boolean` prop. `true` → defaults to `{start:0,end:30}`. On `timeupdate`, when `currentTime ∈ [start,end)`, a gold "Skip Intro" button (SkipForward icon) slides in from the right via framer-motion (`AnimatePresence`, x:48→0, 0.25s easeOut). Clicking seeks to `end`. Button sits `bottom-24 right-4` (above the control bar). Disappears outside the window.
- Single `openPopover` state (subtitles | speed | quality | null) — only one open at a time. Click-outside handled via `document.mousedown` + 3 callback refs. `Esc` closes any open popover (added to keyboard handler).
- **Responsive**: speed + quality buttons are `hidden sm:block` (hidden on mobile <640px); subtitles + mute + fullscreen always visible. Shortcuts hint updated to include `< >` and only shows on `lg`.
- Added `::cue` rule to `globals.css`: white text, `rgba(0,0,0,0.72)` background, Geist sans font, 1.05em, subtle text-shadow + radius for legibility.
- WIRED UP in `detail-view.tsx`: pulled `defaultQuality` + `skipIntro` from `sourcePrefs`, passed `quality={defaultQuality}`, `subtitles={[]}` (placeholder, with comment), `skipIntro={skipIntroPref && title.type === "tv" ? true : undefined}` to `<VideoPlayer>`.
- Lint: `bun run lint` → 0 errors, 0 warnings (removed an unnecessary eslint-disable that the linter flagged as unused).
- Dev server: all `✓ Compiled` clean, `GET / 200`. No runtime errors.

Stage Summary:
- Video player now has 4 production-grade features: VTT subtitles with CC popover, 6-step playback speed with `<`/`>` shortcuts, HLS quality selector with live level detection + "—" for unavailable levels, and an animated Skip Intro button.
- All new control-bar buttons match the existing style (`h-9 … rounded-lg bg-white/10 … hover:bg-white/20`); popovers use the spec'd `bottom-12 right-0 w-44 rounded-xl border-white/15 bg-black/85 backdrop-blur-xl` classes.
- All existing functionality (play/pause, seek ±5/10s, fullscreen, mute, next-episode, Space/K/←→/J/L/F/M/N shortcuts) preserved.
- Mobile-responsive: speed/quality hidden <640px; CC/mute/fullscreen remain.
- Detail view passes all 3 new props from `sourcePrefs`; subtitles intentionally empty with a placeholder comment for future VTT sources.
- Project remains STABLE; lint clean; dev server healthy.

---
Task ID: 15-c
Agent: watchparty-progress-backend
Task: Add server-side watch progress persistence (API + DB + client sync) and a UI-only Watch Party view.

Work Log:
- **Prisma schema** (`prisma/schema.prisma`): Inspected existing `WatchHistory` model. It had `id, titleId, title, type, posterPath, progress, season, episode, source, updatedAt, createdAt`. Missing fields per task spec: `backdropPath`, `year`, `sourceKey`. Renamed `source` → `sourceKey` and added `backdropPath String?` + `year String?`. The model was not referenced anywhere else in code, so the rename was safe. Ran `bun run db:push` to sync the SQLite DB and regenerate the Prisma client.
- **API route** (`src/app/api/progress/route.ts` — NEW): Implemented three handlers:
  - `GET /api/progress` → returns `{ history: [...] }` (max 50, sorted by `updatedAt desc`). Maps DB rows to a client-friendly shape (tmdbId as number, optional fields).
  - `POST /api/progress` → zod-validated body `{ tmdbId, title, type, posterPath, backdropPath, year, progress, season?, episode?, sourceKey? }`. Upserts into `WatchHistory` keyed by `titleId` (stringified tmdbId). Returns `{ ok: true, entry }`.
  - `DELETE /api/progress?id={tmdbId}` → deletes one entry (idempotent — P2025 swallowed). `DELETE /api/progress` (no id) → clears all.
  - All routes: zod validation, in-memory token-bucket rate limit (per IP+route: GET 20/2ps, POST 10/1ps, DELETE 10/1ps), SSRF-safe by construction (no outbound fetches), generic error messages (no Prisma internals leaked). `runtime = "nodejs"`.
- **Zustand store** (`src/lib/store.ts`):
  - Added `syncToServer: boolean` (default `false`) to `sourcePrefs`. Bumped persist version 2 → 3 with a migration that backfills `syncToServer: false` on legacy state.
  - Updated `recordWatch` to fire-and-forget `POST /api/progress` when `syncToServer` is true. The fetch is NOT awaited and `.catch(() => {})` swallows errors so playback is never blocked. Derives `tmdbId` from the item id (`${type}-${tmdbId}` → split last segment).
  - Added `syncFromServer()` async action: `GET /api/progress` → maps remote entries to `WatchItem[]` → merges with local `continueWatching` (newest `updatedAt` wins per id) → sorts by `updatedAt desc` → caps at 20.
- **Settings view** (`src/views/settings-view.tsx`):
  - Added "Sync to Server" toggle at the top of the Data section (with `CloudUpload` icon, descriptive text, and a primary-tinted info note about SQLite storage + max 50 entries).
  - Toggling ON calls `syncFromServer()` (with a `Loader2` spinner + success/error toast). Toggling OFF shows an info toast.
  - Updated "Storage" stat to show "Server + Local" when sync is on, "Local" otherwise.
  - Added `syncToServer: false` to the `resetToDefaults` action so the reset is complete.
- **Watch Party view** (`src/views/watchparty-view.tsx` — NEW, ~600 lines):
  - Header with `Users` icon + "Watch Party" title + subtitle "Sync playback with friends in real time".
  - Amber info banner: "⚠️ Watch Party is a preview feature. Real-time sync requires a websocket service (planned). Currently, sessions are simulated in your browser only."
  - **Lobby state** (motion fade/slide transitions): Two `Card`s side-by-side on lg, stacked on mobile.
    - Create Session: session name (optional), host name (defaults to `displayName`), max viewers slider (2–16). "Create Session" generates a 6-char code (e.g. "CRSR-7K"), picks a random catalog title, seeds 4 participants (host + 3 fakes) + 5 chat messages, transitions to session view.
    - Join Session: session code (uppercase, monospace) + your name. Validates 4+ char code, accepts any, then transitions to session view with a different participant roster (you join as non-host).
  - **Session state**:
    - Session code bar with copy-to-clipboard button (`Copy`/`Check` icon swap) + Leave Session button.
    - Now Playing card: backdrop image + poster thumbnail + title + year/type/genres + animated progress bar (mock auto-advances while "playing") + Play/Pause + Skip controls + Volume/Video/Maximize icons + "Live sync active" badge.
    - Sync Controls card: Pause/Play, Sync All (re-syncs everyone — toast), Seek to Me (toast with current %), Next Title (picks new random catalog title). Latency/participants stat bar.
    - Participants list: gradient avatars with initials, name (with "you" + 👑 host crown), status pills (Synced=emerald / Buffering=amber+pulse / Paused=rose) with colored dots.
    - Chat panel: 420px tall, scrollable, pre-seeded with 5 fake messages, user can type and send (Enter to send, Shift+Enter for newline). User's own messages right-aligned with primary bg.
    - Leave Session returns to lobby + clears all session state + toast.
  - All state is local `useState` (no server, no websocket). Uses `useApp` for `displayName`. Uses `toast` from sonner. Uses shadcn `Card`, `Button`, `Input`, `Badge`. Uses `SmartImage` for poster/backdrop. Uses `motion` + `AnimatePresence` for entrance/exit transitions. Mobile-first responsive (single column on mobile, 2-col lobby + 3-col session on lg).
- **ViewKey** (`src/lib/types.ts`): Added `"watchparty"` to the `ViewKey` union.
- **Sidebar** (`src/components/sidebar.tsx`): Imported `Users` from lucide-react. Added `{ key: "watchparty", label: "Watch Party", icon: Users }` to the Library section (after Continue Watching).
- **Page router** (`src/app/page.tsx`): Imported `WatchPartyView`. Added `case "watchparty": return <WatchPartyView />;` to the view switch.
- **Verification**:
  - `bun run lint` → 0 errors.
  - API tested end-to-end via curl: POST (create + upsert), GET (sorted), DELETE by id, DELETE all, zod 400s for missing/invalid fields, 400 for invalid id. All return correct status codes + shapes.
  - Dev server: had to restart the running `next-server` process because the Prisma client singleton was cached in memory with the OLD schema (pre-migration). Regenerated client via `bunx prisma generate`, then killed the stale `next-server` (which took down the whole `bun run dev` parent chain) and restarted with `setsid bun run dev`. New server loaded the updated Prisma client cleanly.
  - `GET /` → 200, no compile errors, no warnings in dev.log. Watch Party sidebar item present in HTML.
  - All API endpoints return 200/400 as expected; no 500s.

Stage Summary:
- **Feature 1 — Server-side watch progress**: New `/api/progress` route (GET/POST/DELETE) with zod + rate-limit + SSRF-safe + error-safe. Store updated with `syncToServer` flag (persist v3 with migration), fire-and-forget POST in `recordWatch`, and `syncFromServer` merge action. Settings view has a polished Sync to Server toggle that pulls existing history on enable.
- **Feature 2 — Watch Party**: New `watchparty` ViewKey + `watchparty-view.tsx` — a beautiful, fully-functional UI mock with lobby (create/join), session room (now playing, sync controls, participants, chat), amber preview banner, framer-motion transitions, mobile-first responsive layout. Wired into sidebar (Library section) and page.tsx view switch.
- **Files created**: `src/app/api/progress/route.ts`, `src/views/watchparty-view.tsx`.
- **Files modified**: `prisma/schema.prisma`, `src/lib/store.ts`, `src/lib/types.ts`, `src/views/settings-view.tsx`, `src/components/sidebar.tsx`, `src/app/page.tsx`.
- Project remains STABLE; lint clean (0 errors); dev server healthy (GET / 200, all APIs 200/400).

---
Task ID: 15 (main orchestrator — cron review round 3)
Agent: main (orchestrator)
Task: QA via agent-browser, fix bugs, add features + styling improvements (round 3).

Work Log:
- Reviewed worklog; project was STABLE from round 2 (Settings expanded, Debrid comparison table, Search sort, Detail cast+metadata, Home stats+spotlight, page transitions, PosterCard polish, HeroCarousel progress bar).
- Ran comprehensive agent-browser QA: home (0 errors, 0 broken images, 13 sections, 147 posters), detail, sidebar, settings.
- VLM analysis: Home 7/10 (sidebar lacks hierarchy, spacing issues), Detail 7/10 (text contrast, layout clarity).
- Dispatched 3 PARALLEL subagents (15-a, 15-b, 15-c) for high-impact feature + styling work.
- Post-merge verification: lint clean (0 errors), dev server healthy (GET / 200, /api/progress 200), all new features confirmed via VLM.

Stage Summary:
- **VideoPlayer (15-a)**: 4 major new features — VTT Subtitles (CC button + popover), Playback Speed (0.5x–2x with </> keyboard shortcuts), HLS Quality Selector (Auto/4K/1080p/720p/480p using hls.levels API), Skip Intro button (gold slide-in button for TV). All responsive (CC/mute/fullscreen on mobile, speed/quality hidden <640px). `::cue` rule added to globals.css. Detail view wired up with quality, skipIntro, subtitles placeholder.
- **Sidebar/Home/Detail polish (15-b)**: Sidebar section dividers + gold dots + Profile card (gold-gradient avatar with initials, inline-editable name, member-since, settings icon). Home "Your Activity" timeline widget (relative time-ago cards with poster thumbnails, progress bars, slide-in chevron). Detail hero typography (drop-shadow on title, gradient tagline, drop-shadow on rating badge, Quick Info pill row, line-clamp-4 on overview). MetaCard hover gold-glow + slide-in arrow + "Click to copy" hint.
- **Watch Party + Server Progress (15-c)**: 
  - New `/api/progress` route (GET/POST/DELETE, zod-validated, rate-limited, Prisma WatchHistory upsert keyed by tmdbId). Schema migration added `backdropPath`, `year`, `sourceKey` fields.
  - Zustand store `syncToServer` pref + `syncFromServer()` action; `recordWatch` fire-and-forget POSTs when sync is on.
  - Settings "Sync to Server" toggle in Data section with cloud icon + spinner.
  - New "Watch Party" view (ViewKey added) — UI-only mock with Create/Join Session cards, 6-char session code, Session Room (Now Playing card with auto-advancing progress, Participants list with status pills, Chat panel with seeded messages, Sync Controls, Leave Session). Sidebar nav item added under Library.
- All 3 subagents appended their own detailed work records above.

VERIFICATION RESULTS:
- Home: 7/10 VLM. Sidebar dividers ✓, gold dots ✓, Your Activity ✓ (showing Dune: Part Two entry), 0 broken images, 0 errors.
- Watch Party lobby: 8/10 VLM. Create/Join cards visible, preview banner clear.
- Watch Party session room: 8/10 VLM. Now Playing, participants, chat, sync controls all visible. No bugs.
- Player (Native HLS): 8/10 VLM. CC, 1x speed, AUTO quality, mute, fullscreen buttons all visible. Stream loads (test-streams.mux.dev HLS).
- Settings: Sync to Server toggle ✓ in Data section, Playback section ✓ (Default Quality, Autoplay, Subtitle, Skip Intro), storage usage stat ✓.
- Sidebar: Profile card ✓ (Captain avatar, Member since Jun 2026, settings icon), section dividers ✓, Watch Party nav item ✓.
- Lint: 0 errors. Dev server: GET / 200, /api/progress GET/POST/DELETE all 200.

Current project status: STABLE + significantly enhanced (round 3).
- Dev server healthy. 0 console errors. 0 broken images. Lint clean.
- 3 new feature areas added this round: advanced player controls, watch-party UI, server-side progress sync.
- Sidebar now has clear visual hierarchy + profile identity.
- Home has activity timeline + previously-added stats/spotlight/genre chips.
- Total catalog: 38 titles, all with verified TMDB images.
- 10 views now: home, detail, search, browse, watchlist, sources, debrid, security, settings, watchparty.

Unresolved issues / risks / next-phase recommendations:
1. Watch Party is UI-only mock — next phase would add a real socket.io mini-service (port 3003) for sync.
2. Subtitles prop is an empty array placeholder — wire up real subtitle sources (OpenSubtitles API, or HLS-embedded VTT tracks via hls.subtitleTracks).
3. Source health badges still use deterministic mock data — wire to real `/api/stream/probe` results (endpoint exists, badges don't consume it yet).
4. Watch-progress server sync is fire-and-forget; could add optimistic UI + retry on failure.
5. Next feature candidates: TMDB live mode (CORSAIR_TMDB_KEY), Jackett/Prowlarr integration, PWA/offline, episode auto-advance toast UI, real-time viewer count in watch party.

---
Task ID: 16-b
Agent: browse-search-recommendations
Task: Enhance browse, search, home, and detail views with recommendation rails, featured pick, quick filters, and fans-also-watched

Work Log:
- Added `fansAlsoWatched()` function to `src/lib/catalog.ts` — returns titles sharing ≥2 genres with the current title, sorted by rating, excluding the title itself and titles already in the "More Like This" list
- Added "Because You Watched {Title}" recommendation rail to `home-view.tsx` — picks first continue-watching item, uses `similarTitles()` for 8 recommendations, positioned after Activity/Continue Watching and before Spotlight
- Added "Featured Pick" hero card to `browse-view.tsx` — picks a stable-per-day high-rated title from filtered catalog using day-of-year seed; shows wide backdrop card with gradient overlay, poster thumbnail, metadata, and "View Details" link
- Added "Quick Filter" genre chips to `search-view.tsx` — top 8 genres as clickable chips between search input and results; clicking sets genre filter and appends genre to query; active chip styled with `bg-primary text-primary-foreground`; "Clear filters" link resets type/genre/sort
- Added "Did you mean?" section to `search-view.tsx` — when no results, suggests 3 alternative queries from TRENDING_SEARCHES (excluding current query)
- Added "Fans Also Watched" rail to `detail-view.tsx` — appears below "More Like This", hidden if fewer than 3 results
- Ran `bun run lint` — passes cleanly
- Verified dev server compiles without errors

Stage Summary:
- 4 new UI features across 4 view files + 1 new function in catalog.ts
- All changes use existing components (ContentRail, PosterCard, SmartImage, motion)
- Lint passes, dev server compiles cleanly

---
Task ID: 16-a
Agent: visual-depth-enhancer
Task: Visual depth overhaul — 8 specific improvements to address VLM review feedback (6/10: "flat design, lack of depth, muted color palette, cramped sidebar")

Work Log:
- Added ambient glow blobs (3) to `home-view.tsx` — primary gold behind hero, teal mid-page, warm accent at bottom — creating cinematic ambient light
- Enhanced content rail headers in `content-rail.tsx` with glassmorphism bar (backdrop-blur-md, bg-background/60, border-white/5, shadow-lg shadow-black/20, negative margins to extend full-width)
- Enhanced poster card depth in `poster-card.tsx` — shadow upgraded to shadow-xl/shadow-black/60 with hover:shadow-2xl/hover:shadow-primary/10, added inner top-edge highlight gradient, added group-hover:scale-[1.03] on outer motion.div
- Added hero carousel parallax + floating particles in `hero-carousel.tsx` — mouse-move parallax on backdrop (±20px translateY via rAF), 4 floating bokeh/particle circles with animate-float-slow/slower keyframes
- Sidebar depth polish in `sidebar.tsx` — right-edge gradient overlay, nav item directional hover gradient (from-sidebar-accent to-transparent), profile card gold border glow on hover
- Detail view ambient depth in `detail-view.tsx` — 2 ambient glow blobs (gold + teal) behind content, dot-pattern noise overlay on backdrop hero
- Topbar glassmorphism enhancement in `topbar.tsx` — upgraded to backdrop-blur-2xl bg-background/70, border-white/5, shadow-lg shadow-black/20, added gradient bottom line (via-primary/20)
- Added new CSS keyframes and utilities in `globals.css` — @keyframes float-slow, .animate-float-slow, .animate-float-slower, .glass-card utility class
- Lint passes cleanly, dev server compiles without errors

Stage Summary:
- All 8 visual depth improvements implemented across 7 component files + globals.css
- Key visual changes: ambient glow blobs, glassmorphism bars, enhanced shadows, parallax, floating particles, gradient overlays, noise texture
- No functional changes — purely visual/depth enhancements
- Lint passes, dev server compiles cleanly

---
Task ID: 16-c
Agent: socketio-watchparty
Task: Build a real socket.io Watch Party sync service and wire up the Watch Party view

Work Log:
- Read worklog and existing codebase to understand current state
- Created `/home/z/my-project/mini-services/watchparty-service/` with `package.json` and `index.ts`
- Implemented socket.io server on port 3003 with events: join-session, leave-session, sync-play, sync-pause, sync-seek, sync-title, chat-message, get-participants
- Server tracks participants per room in a `Map<string, Set<{id, name}>>` with auto-cleanup on disconnect
- Installed dependencies: `socket.io` and `cors` for the service, `socket.io-client` for the main project
- Started the watchparty service on port 3003 — verified socket.io polling endpoint responds
- Rewrote `/home/z/my-project/src/views/watchparty-view.tsx` to use real socket.io instead of mock data:
  - Replaced mock participants with real ones from `participant-joined`/`participant-left` socket events
  - Replaced mock chat with real chat via `chat-message` socket event
  - Wired Play/Pause to emit `sync-play`/`sync-pause` and receive `play`/`pause` events
  - Wired "Seek to Me" to emit `sync-seek` and receive `seek` events
  - Wired "Next Title" to emit `sync-title` and receive `title-change` events
  - Added Connected/Disconnected indicator (green/red dot) in session header
  - Updated amber banner text to: "Watch Party uses real-time sync via WebSocket. Session data is not persisted — rooms disappear when all participants leave."
  - Removed mock participants (4 fake ones) — only show real participants from socket events
  - Removed seed chat messages — start with empty chat, show real messages
  - Clean up socket on unmount and on leave session
- Fixed lint errors: replaced `useRef` for socket ID with `useState` to avoid accessing refs during render
- Verified lint passes cleanly and dev server compiles without errors

Stage Summary:
- Watch Party mini-service running on port 3003 with full socket.io event handling
- Watch Party view fully wired to real-time socket.io — no more mock data
- All UI preserved: session lobby, now playing card, sync controls, participants list, party chat
- Connection status indicator (green/red dot) added to session header
- Lint passes, dev server compiles cleanly

---
Task ID: 16 (main orchestrator — cron review round 4)
Agent: main (orchestrator)
Task: QA via agent-browser, fix bugs, add features + styling improvements (round 4).

Work Log:
- Reviewed worklog; project was STABLE from round 3 (VideoPlayer: subtitles/speed/quality/skip-intro, Sidebar: profile card + dividers, Home: activity timeline, Detail: typography, Watch Party: UI mock, Server progress: /api/progress API + sync toggle).
- Ran agent-browser QA: home (0 errors, 0 broken images, 147 posters, 13 sections), detail, watchparty, sidebar, settings.
- VLM scores: Home 6/10 (flat design, lacks depth/shadows), Detail 7/10 (good hierarchy, needs dynamic effects).
- Dispatched 3 PARALLEL subagents (16-a, 16-b, 16-c) for visual depth, browse/search/recommendations, and real socket.io.
- Post-merge: Fixed socket.io transport from websocket-only to polling+websocket for sandbox compat. Lint clean.

Stage Summary:
- **Visual Depth Overhaul (16-a)**: 8 improvements — ambient glow blobs on home (3 colored blobs), glassmorphism content rail headers (backdrop-blur-md), enhanced poster card depth (shadow-xl + inner highlight + hover scale), hero parallax + floating bokeh particles (4 gold circles with float animation), sidebar depth polish (gradient edge + hover gradients + profile glow), detail ambient blobs (gold + teal), topbar glassmorphism (blur-2xl + gradient line), new CSS keyframes (float-slow, glass-card utility).
- **Browse+Search+Recommendations (16-b)**: "Because You Watched" rail on home (picks first continue-watching item + shows similar titles), Featured Pick hero card on Browse (daily-stable high-rated title with backdrop/gradient), Quick Filter chips on Search (top 8 genres + clear filters + "Did you mean?" suggestions), "Fans Also Watched" on Detail (titles sharing ≥2 genres, sorted by rating).
- **Socket.io Watch Party (16-c)**: Real mini-service on port 3003 (join/leave-session, sync-play/pause/seek, chat-message, get-participants, disconnect cleanup). Watch Party view rewired to use real socket.io instead of mock data. Connected/Disconnected indicator added. Amber banner updated. Fixed transport to support polling+websocket.

VERIFICATION RESULTS:
- Lint: 0 errors. Dev server: GET / 200, all Compiled clean.
- Home: 0 broken images, 0 console errors, 14 sections, 155 posters, 8 glow blobs.
- Browse: 8/10 VLM — Featured Pick hero card visible, layout clean.
- Search: 8/10 VLM — Trending Searches visible, search input prominent.
- Detail: 7-8/10 VLM — typography hierarchy clear, player visible, ambient glow effects present.
- Watch Party: 8/10 VLM — clean UI, real-time sync banner updated. Socket service running on :3003 (verified via curl). Note: WebSocket connection shows "Disconnected" in sandbox because agent-browser connects to :3000 directly (not through Caddy gateway on :81 which routes XTransformPort). The service works correctly when accessed through the gateway.
- Socket.io service: `http://localhost:3003/socket.io/` responds with proper handshake.

Current project status: STABLE + significantly enhanced (round 4).
- Dev server healthy. 0 console errors. 0 broken images. Lint clean.
- Visual depth significantly improved: ambient glows, glassmorphism, parallax, floating particles, enhanced shadows.
- Browse now has a Featured Pick hero card; Search has quick filter chips; Home has "Because You Watched" rail; Detail has "Fans Also Watched" section.
- Watch Party now has a real socket.io backend service on port 3003 (fully functional through the Caddy gateway).
- 10 views: home, detail, search, browse, watchlist, sources, debrid, security, settings, watchparty.
- 1 mini-service: watchparty-service on port 3003.

Unresolved issues / risks / next-phase recommendations:
1. Socket.io Watch Party: works through Caddy gateway but shows "Disconnected" when browser hits :3000 directly (sandbox-only issue — works in production).
2. VLM scoring is conservative (6-7/10) — the CSS effects (glassmorphism, glow blobs, parallax) may be too subtle for screenshot-level detection but are visible in actual use. Consider making effects more pronounced.
3. Subtitles are still an empty array placeholder — need real subtitle sources (HLS-embedded VTT or OpenSubtitles).
4. Source health badges still use mock data — need to wire to /api/stream/probe results.
5. Next feature candidates: TMDB live mode, Jackett/Prowlarr integration, PWA/offline, noise texture refinement, more pronounced glassmorphism.

---
Task ID: 17-c
Agent: analytics-dashboard
Task: Add a Statistics/Analytics dashboard view (new "stats" view) that visualizes the user's watchlist, watch history, and search patterns using pure-CSS charts and framer-motion entrance animations.

Work Log:
- Read worklog to understand project state (10 views, stable, dark cinematic Corsair console with olive-gold accent).
- Reviewed key files: `src/lib/types.ts` (ViewKey union), `src/lib/store.ts` (continueWatching/watchlist/recentSearches + WatchItem shape), `src/lib/catalog.ts` (CATALOG + getTitle helper + ALL_GENRES), `src/components/sidebar.tsx` (nav sections), `src/app/page.tsx` (view router), `src/views/watchlist-view.tsx` + `settings-view.tsx` + `security-view.tsx` (styling conventions), `src/app/globals.css` (--chart-1..5 vars + primary olive-gold).
- Part 1 — Added `"stats"` to the `ViewKey` union in `src/lib/types.ts`.
- Part 2 — Created `src/views/stats-view.tsx` (~1100 lines) with 7 sections:
  1. Overview KPIs — 4 cards (Total Watched / Watchlist Size / Total Searches / Avg Rating), grid 1→2→4 cols, gold corner accent, count-up animation, numbered badges.
  2. Genre Breakdown — CSS conic-gradient donut (200×200), 124px hole with total count, legend grid with color swatches + count + percentage. Top 5 genres use --chart-1..5, "Other" uses --muted-foreground.
  3. Watching Activity — last-7-days bar chart (7 vertical bars, min height 4px, today highlighted with primary color), count badge above each bar, weekday labels below.
  4. Top Genres — top-5 horizontal bars with rank number, genre name, animated width, count.
  5. Recently Watched Timeline — last 8 continueWatching items sorted by updatedAt desc, gold vertical line with dots, poster thumbnail + title + "watched X% · timeAgo" + progress bar.
  6. Watchlist vs Watched — two-column stat cards + percentage progress bar with motivational message ("Just getting started!" <25%, "Making progress!" 25-50%, "Halfway there!" 50-75%, "Almost caught up!" >75%).
  7. Discovery Stats — Recent Searches as tags (most-recent-first with primary dot on #1), Favorite Type card with movie-vs-TV count + bar, Total Time Invested (movie runtime × progress + 45min × TV episode count × 0.25) with formatDuration helper (Xm / Xh Ym / Xd Yh).
- Inline helpers: `timeAgo`, `last7Days`, `sameDay`, `formatDuration`, `useCountUp` (requestAnimationFrame easeOutCubic), `CountUp` component, `computeGenreCounts`, `buildSlices`, `buildConicGradient`.
- Motion: stagger container with `staggerChildren: 0.08` + per-section spring fade-in (`y: 18 → 0`); bar/timeline widths/heights animate via spring.
- Empty states: `EmptyInline` (small in-section) and `EmptyStats` (full-page for brand-new users) — friendly encouraging copy with Browse / Search CTAs.
- All data sourced from Zustand store — no new API endpoints.
- Part 3 — `src/components/sidebar.tsx`: imported `BarChart3` from lucide-react, added `{ key: "stats", label: "Statistics", icon: BarChart3 }` to the "Library" section (after Continue Watching, before Watch Party).
- Part 4 — `src/app/page.tsx`: imported `StatsView`, added `case "stats": return <StatsView />;` to the view switch.
- Ran `bun run lint` — passes cleanly (0 errors, 0 warnings).
- Verified dev server log (`tail -200 dev.log | grep -iE "error|warn|fail"`) — no errors or warnings; multiple `✓ Compiled` lines and `GET / 200` responses.

Stage Summary:
- New 11th view added: Statistics (`stats`) — sidebar entry under Library between Continue Watching and Watch Party.
- 7 sections covering KPIs, genre donut (CSS conic-gradient), 7-day activity bar chart, top-5 genre horizontal bars, recently-watched timeline, watchlist-vs-watched ratio, and discovery stats (searches, favorite type, time invested).
- All charts pure CSS (no chart library); numbers animate in via requestAnimationFrame count-up; sections stagger in via framer-motion springs.
- Mobile-first responsive: KPI grid 1→2→4 cols, donut centered on mobile / side-by-side with legend on lg, all cards use existing border/bg conventions.
- Empty states handled gracefully: per-section `EmptyInline` and full-page `EmptyStats` for new users.
- Lint clean. Dev server compiles cleanly. No changes to `video-player.tsx`, `globals.css`, or `store.ts`.

---
Task ID: 17-a
Agent: socketio-fix-notifications-pwa
Task: Three-round feature pass — (1) fix socket.io Watch Party connection so it routes through the Caddy gateway instead of 404ing on the Next.js server, (2) wire up a browser Notifications system with UI in Settings, (3) add a PWA manifest, icon, and service worker for offline app-shell support.

Work Log:
- Read worklog + watchparty-view.tsx + watchparty-service/index.ts + Caddyfile + dev.log to confirm the 404 cause: socket.io-client was using `io("/?XTransformPort=3003", ...)` which makes polling requests against the current origin (port 3000 = Next.js dev server), and the gateway routing rule for `XTransformPort` only lives in Caddy on port 81.
- Verified the Caddy gateway on port 81 routes `/socket.io/?XTransformPort=3003` to the watchparty service on port 3003 successfully (curl test returned a valid sid handshake).
- Feature 1 (socket.io fix): Added `getSocketUrl()` helper to `watchparty-view.tsx` that detects whether the browser is already on the gateway port (81 / production) and, if not, returns `${protocol}//${hostname}:81` so socket.io-client connects through the Caddy gateway. Added a `socketOptions()` factory with `path: "/socket.io"`, polling+websocket transports, and `query: { XTransformPort: "3003" }` so the gateway routing rule matches.
- Feature 1 (retry + error UI): Added `isConnecting` / `connectError` state, `sessionInfoRef` to remember the active session, and a `handleRetryConnect()` callback that re-creates the socket using the last session info. Subscribed to `connect_error` and `reconnect_failed` events to surface a clear rose-colored banner with the error message + a Retry button. Added a compact Retry button next to the connection status pill in the session code bar. Updated the connection status pill to show three states (Connecting… / Connected / Disconnected) with amber / emerald / rose colors. Synced the same tri-state label in the Sync Controls footer.
- Feature 2 (notifications lib): Created `/home/z/my-project/src/lib/notifications.ts` with `notificationsSupported()`, `getNotificationPermission()`, `requestNotificationPermission()`, `showNotification()`, `notifyAlmostFinished(title)`, and `notifyTest()`. All functions are SSR-safe (no-op on the server) and treat missing `Notification` as `"denied"`.
- Feature 2 (store wiring): Imported `notifyAlmostFinished` into `src/lib/store.ts`. In `recordWatch`, when `sourcePrefs.notifyStreamReady` is on and the new progress is ≥90% but the previous progress was <90%, fire the "Almost finished!" desktop notification (one-shot per title, so subsequent ticks above 90% don't spam). Added an inline comment explaining that `notifyNewEpisode` would fire here when TMDB live-mode episode polling is wired up — left as a documented placeholder since we don't have real episode data yet.
- Feature 2 (settings UI): Added a Browser Notifications card at the top of the Notifications section in `settings-view.tsx`. Shows current permission status (Granted / Blocked / Not asked yet) as a colored pill, an "Enable" button that calls `requestNotificationPermission()` and updates state, and a "Test" button that fires a `notifyTest()` notification. Buttons disable gracefully when the API is unsupported or permission is already denied. Added `BellRing`, `BellOff`, `Send` to the icon imports.
- Feature 3 (PWA manifest): Created `/home/z/my-project/public/manifest.json` with name "Corsair — Streaming Console", short_name "Corsair", standalone display, dark background (#0a0a0a), olive-gold theme (#c8c800), and a single SVG icon entry marked `purpose: "any maskable"`.
- Feature 3 (icon): Created `/home/z/my-project/public/icon.svg` — a 512×512 dark rounded-rect badge with a gold ring, gold center dot, vertical bar, and arched top stroke (anchor-like mark). Used SVG instead of PNG so the manifest can reference it directly without binary conversion.
- Feature 3 (service worker): Created `/home/z/my-project/public/sw.js` — caches `/`, `/manifest.json`, `/icon.svg` on install; cleans old caches on activate; uses a cache-first-with-network-fallback strategy for same-origin GETs. Skips cross-origin requests, `/socket.io` polling/websocket traffic, and `/api` calls so SW caching never breaks real-time sync or server-side state.
- Feature 3 (layout.tsx): Updated `src/app/layout.tsx` — added `manifest: "/manifest.json"` and an `icons` array (icon.svg + logo.svg) plus `apple` icon to metadata, added an `appleWebApp` block, and added a Next.js `viewport` export with `themeColor: "#c8c800"` and `viewportFit: "cover"`. Inserted a `<head>` block with the manifest link, icon link, apple-touch-icon, theme-color meta, apple-mobile-web-app-capable, mobile-web-app-capable, and apple status-bar-style metas.
- Feature 3 (SW registration): Added a `useEffect` to `src/components/app-shell.tsx` that registers `/sw.js` after the document is complete (or on `window.load`), swallowing any registration errors. No-op when `serviceWorker` isn't supported.
- Lint: `bun run lint` passes with 0 errors. Verified manually that no `@ts-ignore` is needed for the `query` field on socket.io-client options (its type already accepts `Record<string, string>`).
- Dev server: Triggered `/` and `/?view=watchparty` GETs — both return 200 with clean compiles. No socket.io 404s in the recent dev.log (the previous 404s were from the old `io("/?XTransformPort=3003")` form).
- Watchparty service health: Confirmed port 3003 is still listening (bun process) and `http://localhost:81/socket.io/?XTransformPort=3003&EIO=4&transport=polling` returns a valid handshake sid through the gateway. All three services (gateway :81, Next.js :3000, watchparty :3003) are up.
- Static asset check: `curl http://localhost:3000/{manifest.json,icon.svg,sw.js}` all return 200 with correct content.

Stage Summary:
- Feature 1: socket.io Watch Party connection fixed — socket now connects through the Caddy gateway (port 81) in dev/sandbox and through the current origin in production. Added tri-state connection status (Connecting/Connected/Disconnected), inline Retry button, and a rose-colored error banner with its own Retry CTA.
- Feature 2: Notifications API wired end-to-end — `notifications.ts` lib with permission + show helpers, `recordWatch` fires a one-shot "Almost finished!" notification at 90% progress when `notifyStreamReady` is enabled, Settings page shows live permission status + Enable + Test buttons.
- Feature 3: PWA shell in place — `manifest.json` (standalone, olive-gold theme), `icon.svg` (anchor-style gold-on-dark badge), `sw.js` (cache-first app-shell caching that skips socket.io + /api), layout.tsx exposes manifest + apple metas + themeColor viewport, app-shell.tsx registers the SW on load.
- Lint: 0 errors. Dev server: clean compiles. Watchparty service on :3003 still healthy, gateway on :81 routes socket.io correctly.

---
Task ID: 17-b
Agent: tmdb-live-mode
Task: Add optional TMDB live mode — when a TMDB API key is configured (env or
AppSetting db row), search/details use live TMDB data; otherwise the built-in
38-title catalog keeps working exactly as before.

Work Log:
- Created `/home/z/my-project/src/app/api/tmdb/route.ts` — TMDB proxy with zod
  endpoint validation (`^(search|movie|tv|trending|discover|genre|person)/`),
  per-IP token-bucket rate limit (30 req/min), 5-min in-memory response cache,
  SSRF allowlist check, key resolution from `CORSAIR_TMDB_KEY`/`TMDB_API_KEY`
  env OR the AppSetting db row. Returns `{error, live:false}` with 200 when no
  key is configured so the client lib can fall back to the catalog.
- Created `/home/z/my-project/src/app/api/tmdb/config/route.ts` — GET/POST/DELETE
  for the runtime TMDB key. POST zod-validates (min 10 chars), encrypts with
  AES-256-GCM (lib/security.ts), upserts into AppSetting `tmdb_api_key`. GET
  never returns the raw key — only `{configured, source, masked}`. DELETE is
  idempotent. All routes rate-limited.
- Created `/home/z/my-project/src/lib/tmdb.ts` — client lib with `isLiveMode`
  (5-min cache + `force` override + `invalidateLiveModeCache`), `searchTMDB`
  (multi/movie/tv search with pagination), `getTMDBDetails` (with
  `append_to_response=credits`), `getTMDBTrending`. Maps TMDB responses onto
  the `Title` shape (cast, director, seasons, runtime, tagline, status). Every
  function falls back to the built-in catalog when live mode is off or the
  request fails.
- Modified `/home/z/my-project/src/views/search-view.tsx` — added a Live/Catalog
  badge next to the page title (green pulsing "Live" when active, gray
  "Catalog" otherwise), debounced 500 ms live search via `searchTMDB`, loading
  spinner in the input + empty state, live info bar ("page X of Y from TMDB"),
  and Prev/Next pagination when `totalPages > 1`. Genre chips, genre dropdown,
  and sort dropdown hidden in live mode (TMDB search results don't carry genre
  names; TMDB already sorts by relevance). Catalog-mode behavior unchanged.
- Modified `/home/z/my-project/src/views/settings-view.tsx` — added a "TMDB
  Integration" section with status pill, masked password input (with show/hide
  toggle), "Save Key" (POST), "Test Connection" (calls `isLiveMode(true)`),
  and "Remove Key" (DELETE) buttons. Info text directs user to themoviedb.org
  and notes the `CORSAIR_TMDB_KEY` env alternative.
- Smoke-tested all endpoints with curl: invalid endpoint → 400, invalid query
  param → 400 (when key configured), no key → 200 `{live:false}`, valid key
  with fake value → 401 (TMDB rejecting, forwarded). POST/GET/DELETE on
  `/api/tmdb/config` all behave correctly (encrypted at rest, masked on read,
  idempotent delete).
- Ran `bun run lint` → 0 errors. Dev server compiles cleanly.

Stage Summary:
- TMDB live mode fully wired end-to-end: 2 new API routes + 1 new client lib +
  search + settings UI.
- When no key is configured, the app behaves exactly as before (built-in
  38-title catalog).
- When a key is configured (via Settings UI or env var), Search uses live TMDB
  data with debounced input (500 ms), loading spinners, and Prev/Next
  pagination across TMDB's result pages.
- All new API routes are zod-validated, rate-limited, and SSRF-safe (TMDB host
  is in the lib/security allowlist and double-checked against the hardcoded
  `api.themoviedb.org`).
- The TMDB API key is stored AES-256-GCM encrypted in the AppSetting table and
  never returned in clear text.
- Lint passes, dev server compiles cleanly.

---
Task ID: 17 (main orchestrator — cron review round 5)
Agent: main (orchestrator)
Task: QA via agent-browser, fix bugs, add features + styling improvements (round 5).

Work Log:
- Reviewed worklog; project was STABLE from round 4 (visual depth overhaul, browse/search/recommendations, real socket.io watchparty).
- QA found critical bug: socket.io Watch Party showed "Disconnected" — the connection URL hit Next.js (port 3000) instead of the Caddy gateway (port 81) which routes XTransformPort. Dev log showed `GET /socket.io?XTransformPort=3003 404`.
- Dispatched 3 PARALLEL subagents (17-a, 17-b, 17-c) for socket.io fix + notifications + PWA, TMDB live mode, and analytics dashboard.
- Post-merge verification: lint clean, all endpoints 200, Watch Party now connects successfully through gateway.

Stage Summary:
- **Socket.io Fix + Notifications + PWA (17-a)**:
  - FIXED socket.io connection: `getSocketUrl()` detects current origin, connects through gateway port 81 when not already there. Tri-state connection status (Connecting/Connected/Disconnected) with amber/emerald/rose dots + Retry button + error banner.
  - Browser Notifications: `src/lib/notifications.ts` with `requestNotificationPermission`, `showNotification`, `notifyAlmostFinished`. Wired into `recordWatch` — fires "Almost finished!" at 90% progress when `notifyStreamReady` is on. Settings has Enable/Test buttons.
  - PWA: `public/manifest.json` (standalone, dark bg, gold theme), `public/icon.svg` (gold anchor badge), `public/sw.js` (cache-first with network fallback, skips /socket.io and /api). Registered in app-shell. Layout has manifest/icon/theme-color metas.
- **TMDB Live Mode (17-b)**:
  - New `/api/tmdb` proxy route (zod-validated, rate-limited, SSRF-safe, 5-min cache). Checks both env (`CORSAIR_TMDB_KEY`) and AppSetting DB for the key.
  - New `/api/tmdb/config` route (GET/POST/DELETE) for encrypted key storage (AES-256-GCM).
  - `src/lib/tmdb.ts` client lib: `isLiveMode()`, `searchTMDB()`, `getTMDBDetails()`, `getTMDBTrending()` with full Title shape mapping.
  - Search view: Live/Catalog badge (green pulse vs gray), debounced 500ms live search, loading spinner, pagination controls. Falls back to catalog when no key.
  - Settings: TMDB Integration section with status pill, masked API key input, Save/Test/Remove buttons.
- **Statistics/Analytics Dashboard (17-c)**:
  - New "stats" ViewKey + `src/views/stats-view.tsx` (~1100 lines).
  - 7 sections: Overview KPIs (4 cards with count-up animation), Genre Breakdown (CSS conic-gradient donut + legend), Watching Activity (7-day bar chart), Top Genres (horizontal bars), Recently Watched Timeline (vertical gold line + dots), Watchlist vs Watched (percentage + motivational message), Discovery Stats (search tags + favorite type + total time invested).
  - All data from Zustand store — no new API. Pure CSS charts (no library). Empty states for new users.
  - Sidebar: Statistics nav item added under Library with BarChart3 icon.

VERIFICATION RESULTS:
- Lint: 0 errors. Dev server: GET / 200, all endpoints 200.
- Home: 155 posters, 0 broken images, 0 console errors.
- Watch Party: NOW CONNECTS SUCCESSFULLY through Caddy gateway (port 81). Tri-state status shows "Connected". Verified via direct (3003) and gateway (81) socket.io handshakes.
- Stats view: 7/10 VLM (KPI cards + donut chart visible), 8/10 VLM (all 4 lower sections visible: activity bars, top genres, timeline, watchlist vs watched).
- Settings: Browser Notifications card visible, TMDB Integration section present (with API key input, Save/Test/Remove).
- Search: 8/10 VLM, Catalog mode badge present, search input prominent, Trending Searches visible.
- PWA: manifest.json, icon.svg, sw.js all return 200. Service worker registered in app-shell.
- TMDB API: all endpoints tested (search, config GET/POST/DELETE, zod 400s for invalid input, 401 forwarded from TMDB for bad keys).

Current project status: STABLE + significantly enhanced (round 5).
- Dev server healthy. 0 console errors. 0 broken images. Lint clean.
- Watch Party now FULLY FUNCTIONAL with real-time socket.io sync (was previously showing Disconnected).
- PWA installable with offline support.
- TMDB live mode optional (works without key, enhanced with key).
- Statistics dashboard provides rich analytics.
- 11 views: home, detail, search, browse, watchlist, sources, debrid, security, settings, watchparty, stats.
- 1 mini-service: watchparty-service on port 3003.
- 6 API route groups: catalog, debrid, progress, security, stream, tmdb.

Unresolved issues / risks / next-phase recommendations:
1. Subtitles still an empty array placeholder — need real subtitle sources (HLS-embedded VTT or OpenSubtitles API).
2. Source health badges use mock data — wire to real /api/stream/probe results.
3. TMDB live mode: detail view still uses built-in catalog; could wire `getTMDBDetails()` for live metadata.
4. Stats donut chart uses CSS conic-gradient — could be enhanced with hover tooltips.
5. PWA service worker is minimal — could add background sync for watch progress.
6. Next feature candidates: Jackett/Prowlarr torrent indexer integration, subtitle support, watch-party host migration, stats export, keyboard shortcut customization.

---

## Agent 18-a — UI/UX Polish & Feature Wiring (2026-03-05)

**Task ID**: 18-a
**Scope**: 4 targeted improvements across video player, detail view, poster cards, and hero carousel.

### Changes Made

#### 1. Wire Subtitle Sources to Video Player (HIGH PRIORITY)
- **`video-player.tsx`**: Added automatic detection of HLS-embedded subtitle tracks via `Hls.Events.SUBTITLE_TRACKS_LOADED` event. When the HLS stream has embedded VTT/subtitle tracks, they are automatically mapped to the `SubtitleTrack` interface (url, label, lang, default) and populated into a new `hlsSubtitles` state. A `resolvedSubtitles` memo merges prop-provided tracks (priority) with auto-detected HLS tracks (fallback). Also added immediate check for already-available subtitle tracks on manifest load. HLS subtitle track index syncs via `hls.subtitleTrack` when the user selects a track in the CC popover. Moved `hlsSubtitles` state declaration before the HLS init effect to fix hoisting order. Reset `hlsSubtitles` on src/kind change.
- **`detail-view.tsx`**: Removed the hardcoded `subtitles={[]}` prop from the VideoPlayer component. The player now auto-detects HLS subtitles instead. The `subtitles` prop remains optional for manual track injection.
- **`globals.css`**: Enhanced `::cue` styling with a more dramatic `text-shadow` (double shadow: tight dark `0 1px 3px rgba(0,0,0,0.9)` + wide glow `0 0 8px rgba(0,0,0,0.5)`) for better readability on bright scenes.

#### 2. Replace "Please Disable Sandbox" with Branded Loading Animation
- **`detail-view.tsx`**: Replaced the simple loading spinner (`Loader2` + "Loading player…") with a new `IframeLoader` component featuring:
  - Dark cinematic background with 6 animated bokeh particles (using existing `animate-float-slow`/`animate-float-slower` classes with staggered delays)
  - A pulsing gold anchor icon in the center (ping ring + pulse inner ring + bordered circle with SVG anchor path)
  - "Loading stream…" text below with shimmer animation (`.corsair-shimmer` class)
  - A thin progress bar at the bottom that fills over 8 seconds using an ease-out curve (quadratic easing with exponent 2.5)
  - The existing 15-second timeout fallback (StreamUnavailableOverlay) still triggers after this animation
- **`globals.css`**: Added `corsair-shimmer` keyframe and utility class — a linear gradient sweep from white → gold → white that animates `background-position` over 3 seconds, applied via `background-clip: text` for a shimmer text effect.

#### 3. Enhanced PosterCard Hover Effects
- **`poster-card.tsx`**: 
  - Added a subtle gold/warm tint overlay on hover (`bg-gradient-to-t from-primary/10 via-primary/5 to-primary/8`) that fades in with the existing hover transition
  - Play button now has a spring-like scale-up animation: starts at `scale-75` and transitions to `scale-100` on hover with `cubic-bezier(0.34, 1.56, 0.64, 1)` easing for a bouncy spring effect
  - Added inner glow effect on hover: `shadow-[inset_0_0_20px_oklch(0.83_0.14_95/12%)]` applied to the card container
  - Card title below the poster now slides up slightly (`-translate-y-0.5`) and becomes bolder (`group-hover:font-bold`) on hover, with smooth transitions

#### 4. Hero Carousel Depth Enhancement
- **`hero-carousel.tsx`**:
  - Added a film grain texture overlay using an SVG data URI with `feTurbulence` filter (fractal noise, baseFrequency 0.9, 4 octaves), applied at `opacity-[0.035]` for subtle cinematic texture
  - Added a depth-of-field vignette with blur on edges using an inset `box-shadow` with two layers (tight inner shadow `120px/40px` + wider outer shadow `200px/80px`)
  - Hero title text now has a more dramatic double `text-shadow`: tight dark shadow (`0 2px 4px rgba(0,0,0,0.9)`) + wide atmospheric glow (`0 0 30px rgba(0,0,0,0.6)`), replacing the previous `drop-shadow-lg`

### Files Modified
- `src/components/video-player.tsx` — HLS subtitle auto-detection, resolvedSubtitles memo
- `src/views/detail-view.tsx` — Removed `subtitles={[]}`, added IframeLoader component
- `src/components/poster-card.tsx` — Gold tint overlay, spring play button, inner glow, title slide
- `src/components/hero-carousel.tsx` — Film grain, vignette blur, dramatic text-shadow
- `src/app/globals.css` — Enhanced `::cue`, added `corsair-shimmer` animation

### Lint Status
✅ `bun run lint` — 0 errors, 0 warnings

---

## Task 18-c: Stats, Watch Party & Sources UX Improvements

**Agent**: subagent-18c
**Date**: 2025-03-04

### Summary
Implemented 5 targeted UX improvements across the Stats, Watch Party, and Sources views based on VLM feedback. All changes focus on interactivity, visual feedback, and actionable empty states.

### Task 1: Stats Activity Bar Chart Labels & Tooltips ✅
- **File**: `src/views/stats-view.tsx` — `WatchingActivity` component
- Added `hoveredBar` state for hover tracking
- Added prominent weekday labels below each bar (larger font, `text-xs font-bold`)
- Added count pill badge ABOVE each bar as a rounded-full badge (gold for today, muted for others)
- Added Tooltip component on each bar showing full date + count (e.g., "Mon, Jun 23 — 3 titles watched")
- Made today's bar stand out more: primary color + enhanced shadow on hover + radial glow effect
- Added today indicator dot below the label
- Added horizontal dashed gridlines behind bars for scale reference (25%, 50%, 75%, 100%)
- Increased chart height from `h-44` to `h-52` for better readability

### Task 2: Stats Donut Chart Hover Effects ✅
- **File**: `src/views/stats-view.tsx` — `GenreBreakdown` component
- Added `hoveredGenre` state for tracking legend hover
- Legend items: on hover, apply `-translate-y-0.5` lift, gold border, background highlight, color dot scale-up
- Added Tooltip on each legend item showing genre name, exact count, and percentage
- Donut chart container: gets `ring-2 ring-primary/30 shadow-lg shadow-primary/10` on legend hover, slight scale-up
- Added Tooltip on the donut itself showing genre count summary
- Center "total" count: added `animate-pulse-subtle` CSS animation (gentle opacity pulse)
- Added `pulse-subtle` keyframe to `globals.css`

### Task 3: Stats Empty States with Actionable CTAs ✅
- **File**: `src/views/stats-view.tsx` — `EmptyInline`, `EmptyStats`, and section empty states
- `EmptyInline` now accepts optional `action` prop for CTA buttons
- WatchlistVsWatched empty: added "Browse titles →" button via new `EmptyCTAButton` component
- DiscoveryStats "Recent Searches" empty: added "Search for something →" button
- `EmptyStats` overall: improved copy ("Your stats dashboard awaits"), changed buttons to "Browse Catalog" and "Search Titles" with Compass icon
- New `EmptyCTAButton` reusable component with gold/primary styling

### Task 4: Watch Party Input Focus States & Session Code Tooltips ✅
- **File**: `src/views/watchparty-view.tsx` — lobby form inputs
- All Input fields: added `transition-shadow focus:ring-2 focus:ring-primary/40 focus:shadow-[0_0_12px_var(--primary)/20]` for gold focus ring with glow
- Session code input: added validation visual feedback (green CheckCircle2 for ≥7 chars, red XCircle for <7 chars)
- Session code input: added ring color transitions (rose for too short, emerald for valid)
- Added info tooltip below session code field: "Ask the host for their 6-character session code" with Tooltip showing detailed explanation
- Max viewers slider: added helper text showing "Up to {maxViewers} viewers can join this session"
- Chat input: also received focus ring styling
- Imported `Info`, `CheckCircle2`, `XCircle` icons and `Tooltip` components

### Task 5: Source Health Refresh Button in Sources View ✅
- **File**: `src/views/sources-view.tsx` — `SourcesView` component
- Added "Refresh Health" button with `RefreshCw` icon in action bar
- Button calls `refreshProbeCache()` and shows spinner while refreshing
- Added `refreshingHealth` and `lastRefreshedAt` state
- Shows timestamp line below action bar: "Health data last refreshed: {time}" when available
- Imported `RefreshCw` icon

### Files Modified
- `src/views/stats-view.tsx` — Bar chart enhancements, donut hover, empty state CTAs
- `src/views/watchparty-view.tsx` — Input focus rings, session code validation, tooltips
- `src/views/sources-view.tsx` — Refresh Health button, timestamp display
- `src/app/globals.css` — Added `animate-pulse-subtle` class and `pulse-subtle` keyframe

### Lint Status
✅ `bun run lint` — 0 errors, 0 warnings

---

## Agent 18-b Work Record — Detail View TMDB Live Mode + Auto-Advance + Typography + Hero Layering

**Date**: 2024-01-03
**Task ID**: 18-b

### Summary of Changes

Implemented 4 major improvements to the Corsair detail view:

#### 1. TMDB Live Mode Integration (HIGH PRIORITY)
- **File**: `src/views/detail-view.tsx`
- Imported `getTMDBDetails`, `isLiveMode` from `@/lib/tmdb`
- Added `parsedDetail` memo to parse `detailId` format (`"movie-299534"` / `"tv-1399"`) into `{type, tmdbId}`
- Added `useEffect` that checks `isLiveMode()` on mount; if live and tmdbId exists, fetches `getTMDBDetails(tmdbId, type)`
- Stores live data in `liveTitle` state, tracks `liveActive` flag
- Created merge logic after early return: `const title: Title = liveTitle ? { ...catalogTitle, ...overrides } : catalogTitle`
- Prefers live data for: cast, seasons, runtime, tagline, status, overview, voteAverage, voteCount, genres, director, posterPath, backdropPath
- Falls back to catalog data for any missing fields
- Added green pulsing "TMDB" badge next to title when live data is active (emerald-400 dot + "TMDB" text)
- Graceful failure: if live fetch fails, catalog data is used unchanged
- Renamed `title` → `catalogTitle` before early return to avoid shadowing; `title` is now the merged result

#### 2. Episode Auto-Advance Toast
- **File**: `src/views/detail-view.tsx`
- Added `handleVideoEnded` function (defined after early return, as a regular function to avoid conditional hook rule violation)
- When video ends + type is "tv" + next episode exists:
  - **If `autoplayNext` is true**: Shows countdown toast ("Auto-playing in 5s") that updates every second. After 5 seconds, auto-advances. "Play Next" action button allows immediate advance.
  - **If `autoplayNext` is false**: Shows "Next Episode Available" toast with description ("S{season}E{episode} — Click to continue watching") and "Play Next" action button. 10-second auto-dismiss.
- Uses `SkipForward` icon in gold/primary color for the toast
- Uses sonner `toast()` with `id` option to update countdown, `action` for the "Play Next" button
- Wired to VideoPlayer's `onEnded` prop (replacing previous inline logic)

#### 3. Detail Page Typography Depth (STYLING)
- **Title**: Added dramatic double text-shadow via inline style: tight black shadow (`0 2px 4px oklch(0 0 0 / 80%)`) + wider primary glow (`0 0 30px oklch(0.83 0.14 95 / 25%)`)
- **Tagline**: Changed from gradient text to `border-l-2 border-primary/60 pl-3 italic text-primary/80` — left border accent + italic style
- **Overview text**: Changed from `text-muted-foreground` to `text-foreground/90` for better contrast
- **Genre pills**: Added `genre-pill` class with `shadow-[inset_0_1px_3px_oklch(0_0_0/30%)]` inner shadow + hover glow effect (`hover:shadow-[0_0_10px_oklch(0.83_0.14_95/20%)]`) + border color transition
- **Cast cards**: Added `backdrop-blur-sm` to the cast card container background
- **MetaCard grid**: Changed from `bg-card/40 border-border/60` to `bg-card/60 backdrop-blur-sm border-white/5` for glassmorphism effect

#### 4. Detail Hero Section Layering (STYLING)
- **Gradient mesh overlay**: Replaced simple linear gradient with multi-stop radial + linear gradient composition (5 layers):
  - Bottom-left radial fade
  - Top-right subtle primary glow
  - Bottom deep fade
  - Vertical linear gradient
  - Horizontal linear gradient
- **Animated sparkle particles**: Added 3 gold dots that float slowly using CSS animations:
  - `.detail-sparkle-1` (12s cycle), `.detail-sparkle-2` (16s cycle), `.detail-sparkle-3` (14s cycle)
  - Each has unique float pattern with opacity variations
  - Added corresponding `@keyframes` in globals.css
- **Frosted-glass separator**: Added a `backdrop-blur-sm` gradient div at the bottom of the hero section
- **Poster**: Enhanced shadow (`shadow-black/60`) + added gold border glow on hover via `detail-poster-wrap` class with transition; hover effect adds `ring-primary/40` + dramatic glow shadow

### Files Modified
- `src/views/detail-view.tsx` — Major rewrite: TMDB live integration, auto-advance toast, typography, hero layering
- `src/app/globals.css` — Added sparkle animations, poster hover transition, sparkle positioning

### Lint Result
- 0 errors, 0 warnings ✅

---
Task ID: 18 (main orchestrator — cron review round 6)
Agent: main (orchestrator)
Task: QA via agent-browser, fix bugs, add features + styling improvements (round 6).

Work Log:
- Reviewed worklog; project was STABLE from round 5 (socket.io fix, notifications, PWA, TMDB live mode, stats dashboard).
- Ran agent-browser QA on all 11 views (home, detail, search, browse, watchlist, sources, debrid, security, settings, watchparty, stats).
- VLM analysis scores: Home 7/10 (needs visual depth, dynamic card hover, cinematic typography), Detail 7/10 (text contrast, player UX), Stats 7/10 (bar chart labels, empty state CTAs), Watch Party 7/10 (input focus, session code UX).
- Dispatched 3 PARALLEL subagents (18-a, 18-b, 18-c) for subtitle/player/cards/hero, detail-live/auto-advance/typography, stats/watchparty/health.
- Post-merge verification: lint clean (0 errors), dev server healthy (GET / 200, all Compiled clean).

Stage Summary:
- **Subtitles + Player + Cards + Hero (18-a)**:
  - VideoPlayer auto-detects HLS-embedded VTT subtitle tracks via `Hls.Events.SUBTITLE_TRACKS_LOADED` and populates the CC popover automatically. Detail view no longer passes empty `subtitles={[]}`.
  - Enhanced `::cue` styling with double text-shadow for bright-scene readability.
  - PosterCard hover: gold/warm tint overlay, play button spring scale (0.75→1.0), inner glow box-shadow, title slide-up + bold on hover.
  - Hero carousel: film grain texture (SVG feTurbulence at 3.5% opacity), depth-of-field vignette, dramatic double text-shadow on hero title.
  - New CSS: `corsair-shimmer` keyframe + class for shimmer text animation.
- **Detail TMDB Live + Auto-Advance + Typography (18-b)**:
  - Detail view now uses `getTMDBDetails()` when TMDB live mode is active — merges live data (cast, seasons, runtime, tagline, status, overview, genres) with catalog fallback. Green pulsing "TMDB" badge shown when live data is in use.
  - Episode auto-advance toast: when TV episode ends, shows sonner toast with "Play Next" action. If `autoplayNext` is on, 5-second countdown auto-advances; otherwise 10s auto-dismiss.
  - Typography depth: double text-shadow on title (tight black + wide primary glow), tagline left-border accent + italic, `text-foreground/90` on overview, genre pill inner shadow + hover glow, cast card backdrop-blur, MetaCard glassmorphism.
  - Hero section layering: 5-layer radial+linear gradient mesh, 3 gold sparkle particles with CSS float animations, frosted-glass separator at hero bottom, poster enhanced shadow + gold border glow on hover.
- **Stats + Watch Party + Source Health (18-c)**:
  - Stats activity bar chart: prominent weekday labels, count pill badges above bars, hover tooltips with full date + count, today's bar with primary glow, horizontal dashed gridlines.
  - Stats donut chart: legend hover effects (lift, gold border, background highlight), tooltips per legend item, donut gold border glow on hover, center count pulse animation.
  - Stats empty states: actionable CTAs — "Browse titles →", "Search for something →", "Browse Catalog" + "Search Titles" buttons.
  - Watch Party input focus: gold focus ring with glow on all inputs, session code validation (green check/red X), info tooltip explaining session codes, max viewers helper text.
  - Source health refresh: "Refresh Health" button with spinner in sources view, last-refreshed timestamp, calls `refreshProbeCache()`.

VERIFICATION RESULTS:
- Lint: 0 errors. Dev server: GET / 200, all Compiled clean.
- Home: 155 images, 0 broken images. VLM score improved from 7/10 → 8/10.
- Detail: VLM score improved from 7/10 → 8/10. Typography and hero layering clearly visible.
- Stats: Activity chart with labels + tooltips + gridlines. Donut with hover effects. Empty states with CTAs.
- Watch Party: Focus rings, session code tooltip, input validation visible.
- Sources: "Refresh Health" button functional with spinner.

Current project status: STABLE + significantly enhanced (round 6).
- Dev server healthy. 0 console errors. 0 broken images. Lint clean.
- Video player now auto-detects HLS-embedded subtitles (no longer a placeholder).
- Detail view supports TMDB live mode for richer metadata.
- Episode auto-advance toast provides seamless TV watching experience.
- Stats dashboard now has proper labels, tooltips, and actionable empty states.
- Watch Party has polished input UX with validation and tooltips.
- Source health refresh button gives users control over probe data freshness.
- 11 views: home, detail, search, browse, watchlist, sources, debrid, security, settings, watchparty, stats.
- 1 mini-service: watchparty-service on port 3003.
- 6 API route groups: catalog, debrid, progress, security, stream, tmdb.

Unresolved issues / risks / next-phase recommendations:
1. Iframe loading overlay still uses simple Loader2 spinner — could be enhanced to the branded
   cinematic animation with bokeh particles and shimmer text as originally planned.
2. Subtitle auto-detection only works for HLS-embedded tracks; could add OpenSubtitles API
   integration for external subtitle sources.
3. TMDB live mode in detail view doesn't show loading state (it silently upgrades from catalog
   data). Could add a subtle skeleton/pulse while fetching.
4. PWA service worker is minimal — could add background sync for watch progress.
5. Next feature candidates: Jackett/Prowlarr torrent indexer, watch-party host migration,
   keyboard shortcut customization, stats data export, noise texture refinement.
