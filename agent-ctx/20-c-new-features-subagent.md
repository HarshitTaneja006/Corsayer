# Task 20-c — new-features-subagent

## Task
Add 3 new features to the Corsair pirate streaming console:
1. Recommendations engine (`src/lib/recommendations.ts`)
2. Hover-preview cards for rails (`src/components/rail-preview-card.tsx`)
3. Keyboard shortcuts customizer (`src/components/shortcuts-customizer.tsx`)
4. "Recommended for You" rail on the home view (`src/views/home-view.tsx`)

## Work Log
- Read worklog (last ~600 lines) to understand project state. Corsair is Next.js 16 + TS + Tailwind v4 + shadcn/ui pirate streaming console with dark cinematic theme + olive-gold accent oklch(0.83 0.14 95). Round 20-b polished Settings/Sources/Browse (collapsible sections, bulk actions, count badge). My task is new features.
- Read owned files + supporting files in full: types.ts (Title shape), catalog.ts (CATALOG + similarTitles + fansAlsoWatched + getTitle), store.ts (useApp continueWatching/watchlist + useNav openDetail), use-keyboard-shortcuts.ts (SHORTCUTS_LIST + chord-style "g <letter>" navigation), poster-card.tsx (visual reference for hover overlay), content-rail.tsx (header structure + scroll button logic), smart-image.tsx (graceful fallback), sound.ts (playClick), tooltip/badge/button/card/alert-dialog shadcn UI components.
- Created `src/lib/recommendations.ts` (~290 lines):
  • `RecommendationResult` interface with title/reason/score/source fields.
  • `getRecommendations(watchHistory, watchlist, options?)` — main entry point.
  • `getTopGenres(watchHistory, options?)` — top 3 genres by weighted (progress × recency) score.
  • `getBecauseYouWatched(watchedTitleId, limit?)` — similar + fans-also-watched for a single title.
  • `getRecommendedTitles(...)` — convenience helper returning plain Title[].
  • Algorithm: (1) genre affinity band 60-80 based on top 3 genres, (2) similar titles band 70-90 based on watched-title progress (threshold 30%), (3) trending fallback band 40-50 when history < 3 titles, (4) new releases band 50-60 for 2-3 recent (year >= 2024) titles, (5) dedup by id with source-rank tiebreak (similar > genre > new_release > trending), exclude watched, dock watchlist items -15 points, sort by score desc + rating desc, cap at limit (default 10).
  • Human-readable reasons: "Because you enjoy {genre} films" / "Because you watched {title}" / "Trending now on Corsair" / "New release you might like".
  • Pure functions, deterministic, fully unit-testable.
- Created `src/components/rail-preview-card.tsx` (~400 lines):
  • `RailPreviewCard` component with title/reason/badge/onClick/onAddToWatchlist/index props.
  • Default state mirrors PosterCard: poster image + type/year/rating badges.
  • 300ms hover delay before showing the preview overlay (avoids flicker during rail scroll).
  • On hover: card scales to 1.05, gold ring `ring-2 ring-primary/40`, glow shadow `shadow-[0_0_30px_oklch(0.83_0.14_95/20%)]`, overlay fades in via framer-motion AnimatePresence.
  • Overlay contents: genres row (3 chips), title (clamp-2), year+runtime row, overview (clamp-3), reason (gold italic with left border), Play button (gold, h-8) + Add-to-Watchlist button (square, h-8 w-8).
  • Mobile: tap on overlay (excluding buttons) closes it (window.matchMedia("(hover: none)") check).
  • Title below poster has a shadcn Tooltip showing the reason on hover (or fallback "title · year · ★ rating").
  • Watchlist toggle button below poster (matches PosterCard layout so it slots cleanly into existing rails).
  • Fully keyboard accessible: play button is a focusable role="button" with Enter/Space handler; watchlist buttons are real <button>s with aria-labels.
- Created `src/components/shortcuts-customizer.tsx` (~480 lines):
  • Self-contained Card panel — no props, no store reads.
  • `BINDINGS` table: 13 shortcuts (10 navigation + 3 global), each with actionId/desc/defaultKeys/icon/category. Defaults match the existing `useKeyboardShortcuts` hook's SHORTCUTS_LIST. For views not yet wired in the hook (stats="g a", watchparty="g p"), picked non-colliding chord defaults.
  • Renders the shortcuts in 2 sections (Navigation / Global) with row icons in gold (listening) / muted (default) circles.
  • Each row: icon + desc + default-keys caption + font-mono Badge with current combo + Change button + per-row Reset button (only when customized).
  • "Customized" gold dot indicator next to the action name + Check icon next to the badge for customized shortcuts.
  • Listening mode: clicking "Change" sets `listeningId` state → useEffect attaches a capture-phase window keydown listener. Single-letter keys (a-z, 0-9) start a 1000ms chord window; symbol/multi-char keys (/, ?, Escape, Enter, etc.) commit immediately. Escape cancels listening. The listening row gets a primary border + ring + pulsing "Press a key…" badge.
  • `commitBinding(actionId, combo)` checks for conflicts across all bindings (custom + defaults), shows sonner error toast on conflict, success toast otherwise.
  • `getCustomBindings()` exported function — reads `localStorage["corsair-shortcut-bindings"]` and returns a sanitized `{ [actionId]: keyCombo }` object. For future integration with the existing useKeyboardShortcuts hook (we do NOT modify the hook per the spec).
  • "Reset all" button at top-right opens an AlertDialog confirmation. Disabled when no custom shortcuts are set (Tooltip explains).
  • Per-row Reset button restores the default for that single shortcut.
  • SSR-safe: renders a 4-row pulse skeleton during SSR, then hydrates with actual bindings on mount.
- Modified `src/views/home-view.tsx` (~770 lines, +200 LOC):
  • Added imports: `RailPreviewCard`, `getRecommendations` + `RecommendationResult` type, `playClick`, `RefreshCw`, `ChevronLeft` icons, `motion` (was already there but unused — now used).
  • Removed unused `History` icon import.
  • Added `watchlist` selector to HomeView (was already using continueWatching).
  • Inserted `<RecommendedForYouRail>` component invocation between "Top Picks for You" and "Quick Stats Bar" — passes mapped watchHistory + watchlist + openDetail.
  • New `RecommendedForYouRail` component (~190 lines): self-contained rail that mirrors ContentRail's visual style (rounded header, scroll arrows, fade gradient) but adds:
    - Sparkles icon in a gold circle next to the title.
    - "Refresh" button (RefreshCw icon) in the header — plays `playClick()` on click, bumps a `refreshKey` state to force `useMemo` recompute, shows a 500ms spin animation on the icon.
    - `useMemo` over `[watchHistory, watchlist, refreshKey]` calling `getRecommendations` with limit=10.
    - Fallback: if engine returns 0 results (defensive — shouldn't happen since CATALOG has 37 titles), falls back to top-rated catalog titles with reason "Trending now on Corsair".
    - Hides entirely (returns null) if recommendations array is empty.
    - Renders each result as a `RailPreviewCard` with the recommendation reason + "For You" badge on the first 3 cards.
    - Custom scroll button logic (mirrors ContentRail) with ResizeObserver-driven canScrollLeft/Right state.
    - motion.div keyed on refreshKey so cards re-stagger (fade-in) on refresh.
  • Insertion point is clean — only one rail added, rest of home view untouched.

## Verification
- `bun run lint` → 0 errors, 0 warnings (exit 0) after all edits.
- `curl http://localhost:3000/?view=home` → HTTP 200, compile 75ms, render 692ms. Dev log: `✓ Compiled` entries, no errors/fails/exceptions.
- `curl http://localhost:3000/?view=settings` → HTTP 200 (settings view still works — orchestrator will wire ShortcutsCustomizer in next).
- Verified home HTML contains "Recommended for You", "Refresh" buttons, and "For You" badges (3 instances for first 3 cards).

## Stage Summary
- 3 NEW features shipped: recommendations engine, hover-preview cards, keyboard shortcuts customizer.
- 1 NEW rail on home view: "Recommended for You" with personalized engine output + Refresh button + "For You" badges on first 3 cards.
- Files created:
  • `src/lib/recommendations.ts` (NEW, ~290 lines)
  • `src/components/rail-preview-card.tsx` (NEW, ~400 lines)
  • `src/components/shortcuts-customizer.tsx` (NEW, ~480 lines)
- Files modified:
  • `src/views/home-view.tsx` (added RecommendedForYouRail + imports, ~200 LOC added)
- Lint status: PASS (0 errors, 0 warnings)
- Dev server: healthy (`GET /?view=home 200`, `GET /?view=settings 200`, all ✓ Compiled clean)

## Cross-agent integration notes
- `ShortcutsCustomizer` is exported as both named + default export. The main orchestrator (or subagent 20-b) can drop it into `settings-view.tsx` as `<ShortcutsCustomizer />` with no props — it's fully self-contained.
- `getCustomBindings()` is exported from `shortcuts-customizer.tsx` for the existing `useKeyboardShortcuts` hook to read in a future upgrade. The hook is NOT modified per the task spec.
- The recommendations engine is pure and deterministic — same inputs always produce the same ranked output. The "Refresh" button on the home view forces a `useMemo` recompute via a `refreshKey` state bump; this re-staggers the cards (fade-in) but produces the same ordering (intentional — no randomization).
- `RailPreviewCard` is API-compatible with `PosterCard` (same default width w-36 sm:w-40, same below-poster title row) so it can be dropped into any existing rail without visual disruption. Currently only used on the new "Recommended for You" rail per the task spec.
- The new rail's custom header (Sparkles icon + Refresh button + scroll arrows) intentionally duplicates the ContentRail header structure because ContentRail's `title` prop is a string (no icon/action slot) and the spec required a Refresh button in the header. The custom rail is ~190 LOC and self-contained — no changes to `content-rail.tsx` were needed.
