# Corsayer Design System

> Derived from research of three reference sites:
> 1. **GMICloud Console** (`https://console.gmicloud.ai/`) — cloud-console dark theme, lime accent, Geist typography, 68px translucent topbar, square model cards
> 2. **Behance "Streaming Service Concept"** by Jesse Showalter (2021, Adobe XD) — cinematic dark theme, hero-banner + horizontal "My List" poster row, detail page with 32px-radius content card, cast/ratings grid, back-button navigation
> 3. **1Shows** (`https://1shows.org/`) — Next.js + DaisyUI + Tailwind, multi-server player, TMDB-backed browse grid, ClashDisplay + Inter typography, glassmorphism throughout, six "Main Server" sources + vidlink.pro integration

---

## 1. Executive Summary — Corsayer's Design Direction

**Corsayer** (corsair + layer — a pirate who lays siege to streaming) merges the three references into a single, opinionated dark-first identity:

| Influence | What we borrow |
|---|---|
| GMICloud | The disciplined **cloud-console shell**: fixed translucent topbar (68px), restrained palette, Geist typography, square-ish cards with dark gradient overlays on hover, monospace accents on technical metadata |
| Behance Streaming Concept | The **streaming-app content patterns**: full-bleed hero banner with overlaid title/CTA, horizontal poster carousels ("My List" / "Trending"), detail page with two-column metadata layout, cast grid, ratings panel, back-button navigation |
| 1Shows | The **practical pirate-site UX**: multi-server selector ("Main Server 1–6" + vidlink.pro / apiplayer.ru / wfs.lol), season/episode pickers, Auto-Next toggle, glassmorphic modals, sticky backdrop-blurred topbar, dense responsive poster grid (`grid-cols-3` → `xl:grid-cols-6`) |

**Brand direction (Pirate / Treasure):**
- Sophisticated dark theme — **deep teal-tinted charcoal** surfaces (not pure black, not zinc) evoking stormy ocean nights
- **Amber / Gold primary accent** (`oklch(0.78 0.16 75)`) — treasure, lantern light, parchment gilt — replaces 1Shows' blue and Behance's purple
- **Deep teal secondary accent** (`oklch(0.55 0.12 195)`) — ocean depths, oxidized copper — for secondary CTAs, links, and success states
- **Warm off-white foreground** (`oklch(0.96 0.005 90)`) — parchment, not cold zinc white — for body text
- **Burnished red** (`oklch(0.58 0.20 25)`) — for delete / destructive / "walk-the-plank" actions
- AVOID: indigo, blue, periwinkle, violet — explicitly forbidden by project rules
- AVOID cliché pirate motifs (skull-and-crossbones, Jolly Roger iconography). The theme is conveyed through *color temperature and material metaphor* (gold-on-charcoal, glassmorphism as sea-glass, subtle grain), not literal iconography

**Mood reference:** A treasure chest lid cracked open in a dim ship's cabin, lantern-light catching gold coins against weathered teak and rope — warm accent, cool surround, soft glass reflections.

---

## 2. Color Palette

All values are `oklch()` (OKLab chromaticity) for perceptual uniformity and Tailwind 4 / shadcn native support. Hex equivalents are approximate sRGB fallbacks.

### 2.1 Dark Theme (PRIMARY MODE — `.dark`)

```css
/* Core surfaces — deep teal-charcoal, NOT pure black */
--background:            oklch(0.165 0.012 235);  /* #0E1216 — page bg, stormy ocean night */
--foreground:            oklch(0.96  0.005 90);   /* #F4F1EB — parchment off-white */

--card:                  oklch(0.215 0.014 235);  /* #161B22 — card surface */
--card-foreground:       oklch(0.96  0.005 90);   /* parchment */

--popover:               oklch(0.235 0.016 235);  /* #1A2028 — dropdowns, menus */
--popover-foreground:    oklch(0.96  0.005 90);

--muted:                 oklch(0.27  0.014 235);  /* #232932 — muted surface (chips, secondary panels) */
--muted-foreground:      oklch(0.70  0.012 235);  /* #A1A8B0 — secondary text, metadata */

--secondary:             oklch(0.30  0.016 235);  /* #2A3138 — secondary buttons */
--secondary-foreground:  oklch(0.96  0.005 90);

/* Primary = Treasure Gold */
--primary:               oklch(0.78  0.16  75);   /* #E8A23D — gold */
--primary-foreground:    oklch(0.18  0.02  235);  /* #0E1216 — dark text on gold */

/* Accent = Deep Teal (ocean) */
--accent:                oklch(0.55  0.12  195);  /* #2A8F95 — teal */
--accent-foreground:     oklch(0.98  0.005 90);   /* near-white on teal */

--destructive:           oklch(0.58  0.20  25);   /* #B53D2E — burnished red */
--destructive-foreground:oklch(0.98  0.005 90);

/* Lines & focus */
--border:                oklch(0.32  0.014 235 / 0.6);  /* semi-transparent charcoal */
--input:                 oklch(0.30  0.014 235 / 0.7);
--ring:                  oklch(0.78  0.16  75);    /* gold focus ring */

/* Sidebar (when used in console-style views) */
--sidebar:               oklch(0.19  0.013 235);  /* slightly darker than bg */
--sidebar-foreground:    oklch(0.96  0.005 90);
--sidebar-primary:       oklch(0.78  0.16  75);   /* gold active item */
--sidebar-primary-foreground: oklch(0.18 0.02 235);
--sidebar-accent:        oklch(0.27  0.014 235);  /* hover bg */
--sidebar-accent-foreground: oklch(0.96 0.005 90);
--sidebar-border:        oklch(0.32  0.014 235 / 0.6);
--sidebar-ring:          oklch(0.78  0.16  75);

/* Charts (rating distributions, watch-history sparklines) */
--chart-1: oklch(0.78 0.16 75);   /* gold */
--chart-2: oklch(0.55 0.12 195);  /* teal */
--chart-3: oklch(0.62 0.14 50);   /* burnt orange */
--chart-4: oklch(0.58 0.16 145);  /* sea-green */
--chart-5: oklch(0.68 0.13 340);  /* rose — for "meh" ratings */

/* Custom Corsayer semantic tokens */
--gold-glow:             oklch(0.78 0.16 75 / 0.35);  /* hover glow shadow */
--teal-glow:             oklch(0.55 0.12 195 / 0.30);
--scrim:                 oklch(0.10 0.005 235 / 0.7);  /* hero overlay scrim */
--scrim-strong:          oklch(0.10 0.005 235 / 0.85);
```

### 2.2 Light Theme (SECONDARY — `:root`, for accessibility / settings toggle)

A warm parchment cream, not cold gray, so the brand identity persists.

```css
--background:            oklch(0.98  0.008 90);   /* #F8F4EC — parchment cream */
--foreground:            oklch(0.22  0.02  235);  /* #1B2128 — deep charcoal text */

--card:                  oklch(1     0     0);    /* pure white card */
--card-foreground:       oklch(0.22  0.02  235);

--popover:               oklch(1     0     0);
--popover-foreground:    oklch(0.22  0.02  235);

--muted:                 oklch(0.95  0.01  90);   /* #EEE8DA */
--muted-foreground:      oklch(0.45  0.015 235);  /* #5A6470 */

--secondary:             oklch(0.92  0.012 90);   /* #E8E0CC */
--secondary-foreground:  oklch(0.22  0.02  235);

/* Gold darkened for AA contrast on cream */
--primary:               oklch(0.62  0.15  68);   /* #C4842A — burnished gold */
--primary-foreground:    oklch(0.99  0.005 90);

--accent:                oklch(0.45  0.10  195);  /* darker teal */
--accent-foreground:     oklch(0.99  0.005 90);

--destructive:           oklch(0.50  0.20  25);
--destructive-foreground:oklch(0.99  0.005 90);

--border:                oklch(0.85  0.012 90);
--input:                 oklch(0.88  0.012 90);
--ring:                  oklch(0.62  0.15  68);

--sidebar:               oklch(0.96  0.01  90);
--sidebar-foreground:    oklch(0.22  0.02  235);
--sidebar-primary:       oklch(0.62  0.15  68);
--sidebar-primary-foreground: oklch(0.99 0.005 90);
--sidebar-accent:        oklch(0.93  0.012 90);
--sidebar-accent-foreground: oklch(0.22 0.02 235);
--sidebar-border:        oklch(0.85  0.012 90);
--sidebar-ring:          oklch(0.62  0.15  68);
```

### 2.3 Reference Palette Mapping (research provenance)

| Reference site | Original accent | Corsayer adaptation |
|---|---|---|
| GMICloud `#ddea4d` lime-yellow button | Lime-yellow | → Repurposed as inspiration for *warm* (not green) gold; we deepen and desaturate to `oklch(0.78 0.16 75)` |
| Behance purple `#7B2CBF` PLAY button | Violet | → Replaced with gold primary (project rule: no purple/blue) |
| 1Shows `hsl(212 98% 50%)` blue primary | Bright blue | → Replaced with gold primary; *but* the `hsl(42 98% 51%)` amber **warning** color from 1Shows' DaisyUI theme directly validates our gold direction |
| 1Shows `--b1: hsl(222 25% 10%)` = `#131720` | Dark navy base | → We keep the navy hue family but cool it slightly to teal-charcoal `oklch(0.165 0.012 235)` |
| GMICloud `lab(2.75 0 0)` near-black bg | Neutral near-black | → We add subtle teal chroma for warmth-on-coolth contrast |

---

## 3. Typography Scale

### 3.1 Font Families

Borrowing from GMICloud (Geist) and 1Shows (ClashDisplay + Inter), Corsayer standardizes on the **Geist** superfamily (already installed in project) for consistency with the Next.js + shadcn stack:

```css
--font-sans:    "Geist", ui-sans-serif, system-ui, sans-serif;  /* body, UI, default */
--font-mono:    "Geist Mono", ui-monospace, "SF Mono", monospace;  /* metadata, timestamps, code */
--font-display: "Geist", ui-sans-serif, system-ui, sans-serif;  /* same family, used at heavier weights for hero titles */
```

> Optional future upgrade: install **ClashDisplay** (free variable font, 1Shows' actual display face) and expose as `--font-display` for hero/landing titles. Geist alone is sufficient for v1.

### 3.2 Type Scale (Tailwind 4 tokens)

| Token | Size / Line-height | Weight | Tracking | Use case |
|---|---|---|---|---|
| `text-display` | 64px / 1.05 | 600 | -0.02em | Hero banner title (movie/TV name on landing hero) |
| `text-h1` | 48px / 1.10 | 600 | -0.02em | Page H1, detail page title (matches Behance 48px) |
| `text-h2` | 36px / 1.15 | 600 | -0.015em | Section title ("Trending", "Continue Watching") |
| `text-h3` | 28px / 1.20 | 600 | -0.01em | Subsection, modal title |
| `text-h4` | 22px / 1.30 | 600 | -0.005em | Card title, settings section |
| `text-body-lg` | 18px / 1.55 | 400 | 0 | Hero synopsis, important body |
| `text-body` | 16px / 1.55 | 400 | 0 | Default body (matches GMICloud & 1Shows base) |
| `text-body-sm` | 14px / 1.50 | 400 | 0 | Secondary text, metadata (matches GMICloud button text) |
| `text-caption` | 12px / 1.40 | 500 | +0.04em UPPERCASE | Badges, ratings label, "HD" tag (matches 1Shows `text-xs font-semibold uppercase`) |
| `text-overline` | 11px / 1.40 | 600 | +0.08em UPPERCASE | Top-of-card kicker ("CONTINUE WATCHING") |
| `text-mono-sm` | 13px / 1.45 | 500 | 0 | Server URLs, TMDB IDs, timestamps (Geist Mono) |

### 3.3 Weight Scale

- `400` Regular — body, secondary
- `500` Medium — buttons, captions, navigation, metadata
- `600` Semibold — all headings, card titles, primary CTAs
- `700` Bold — reserved for hero display only (use sparingly)

---

## 4. Spacing & Radius System

### 4.1 Spacing Scale (4px base unit, Tailwind default)

| Token | px | Use |
|---|---|---|
| `0` | 0 | flush |
| `0.5` | 2 | icon-to-text micro-gap |
| `1` | 4 | badge internal, dense lists |
| `1.5` | 6 | small input padding-y |
| `2` | 8 | button icon gap, card internal micro |
| `3` | 12 | small chip padding, grid gutter (mobile) |
| `4` | 16 | default gap, input padding, body line-spacing |
| `5` | 20 | card padding (mobile), section sub-gap |
| `6` | 24 | card padding (desktop), section gap |
| `8` | 32 | card padding (large), section gap |
| `10` | 40 | hero internal, section spacing |
| `12` | 48 | detail page padding, modal padding |
| `16` | 64 | hero outer padding, page gutter |
| `20` | 80 | hero top/bottom padding |
| `24` | 96 | major section breaks |
| `32` | 128 | hero on large displays |

**Container widths:**
- `max-w-screen-2xl` → 1536px (page max)
- Content gutter: `px-4 sm:px-6 lg:px-8` (16 / 24 / 32px)
- Topbar height: **68px** (matches GMICloud exactly; 1Shows uses 66px — we round up to 68)
- Sidebar width (when shown on settings/console views): **260px** collapsed-rail, **288px** expanded

### 4.2 Radius Scale

```css
--radius: 0.75rem;  /* 12px — base, applied to buttons & inputs */

--radius-xs:  4px;   /* badges, density tags */
--radius-sm:  6px;   /* small chips (matches GMICloud chip radius baseline) */
--radius-md:  8px;   /* inputs, small buttons (matches Behance button radius) */
--radius-lg:  12px;  /* default button, small card */
--radius-xl:  16px;  /* poster cards, default card (matches 1Shows `rounded-xl`) */
--radius-2xl: 20px;  /* hero panels, large cards */
--radius-3xl: 32px;  /* detail page content card, modals (matches Behance 32px detail card) */
--radius-full: 9999px; /* pills, action FABs, avatars, play-button overlays (matches 1Shows `rounded-full`) */
```

---

## 5. Component Inventory

shadcn/ui components already in project (`src/components/ui/`) — all retained. Below is *how to style each* against the Corsayer tokens.

### 5.1 Buttons (`button.tsx`)

**Variants:**

| Variant | When | Style |
|---|---|---|
| `default` (primary) | Play, Sign In, Confirm | `bg-primary text-primary-foreground hover:bg-primary/90 shadow-lg shadow-[--gold-glow] hover:shadow-[--gold-glow] hover:scale-[1.02] active:scale-95 transition-all duration-200` |
| `secondary` | Cancel, secondary action | `bg-secondary text-secondary-foreground hover:bg-secondary/80` |
| `accent` (custom) | "Add to list", "Watch Party", links | `bg-accent text-accent-foreground hover:bg-accent/90` |
| `outline` | Filter chips, dialog dismiss | `border border-border bg-transparent hover:bg-muted` |
| `ghost` | Icon buttons, nav items | `hover:bg-white/5 hover:backdrop-blur-sm rounded-full` (matches 1Shows `btn-ghost rounded-full bg-white bg-opacity-5 backdrop-blur-sm`) |
| `destructive` | Delete account, remove key | `bg-destructive text-destructive-foreground hover:bg-destructive/90` |
| `link` | "Forgot password?" | `text-primary underline-offset-4 hover:underline` |

**Sizes:** `sm` (h-9, px-3), `default` (h-10, px-4), `lg` (h-12, px-6), `icon` (h-10 w-10).

**Pill CTA** (custom variant for hero Play button): `rounded-full px-6 py-3 bg-primary text-primary-foreground font-medium shadow-xl shadow-[--gold-glow] hover:scale-105 active:scale-95 transition-all duration-200`

### 5.2 Cards (`card.tsx`)

- **Movie poster card** (browse grid): `rounded-xl overflow-hidden bg-card border border-border/50 group relative` with `aspect-poster` (2:3) inner image; on hover, scale image `group-hover:scale-105`, fade in a dark scrim `bg-gradient-to-t from-black/80 via-black/20 to-transparent`, reveal play button overlay (`absolute bottom-3 left-1/2 -translate-x-1/2 rounded-full bg-black/70 backdrop-blur-md opacity-0 group-hover:opacity-100`) — pattern lifted from 1Shows
- **Detail/info card** (movie detail page): `rounded-3xl bg-card p-8 border border-border` (matches Behance 32px-radius detail card)
- **Dashboard card** (settings/console): `rounded-xl bg-card p-6 border border-border` (matches GMICloud square-ish card)
- **Glass card** (overlay panels, hover menus): `bg-white/5 backdrop-blur-md border border-white/10 rounded-xl` (matches 1Shows glassmorphism)

### 5.3 Inputs (`input.tsx`, `textarea.tsx`)

- `h-10 rounded-lg bg-input border border-border px-3 text-body placeholder:text-muted-foreground`
- Focus: `focus:ring-2 focus:ring-ring focus:border-transparent transition-all` (gold ring)
- Disabled: `opacity-50 cursor-not-allowed`
- For server-URL / API-key fields, use `font-mono text-mono-sm` (Geist Mono) to signal "this is technical"

### 5.4 Navigation

- **Topbar** (always visible, 68px): `fixed top-0 inset-x-0 h-[68px] z-40 bg-background/85 backdrop-blur-lg border-b border-border/60` — matches both GMICloud (68px translucent header) and 1Shows (`bg-base-100 backdrop-blur bg-opacity-[85%]`)
- **Logo** (left): "Corsayer" wordmark in `font-display font-semibold text-h4` with a subtle gold gradient `bg-gradient-to-br from-primary to-accent bg-clip-text text-transparent` OR a custom mark
- **Primary nav** (center-left): Home, Movies, TV Shows, Anime — `ghost` variant buttons, active state uses `bg-white/5 text-foreground` + `font-medium`
- **Search** (center-right): `Command`-style palette (⌘K) — uses `dialog.tsx` + `command.tsx`
- **User menu** (right): `dropdown-menu.tsx` with avatar, settings, sign-out
- **Sidebar** (settings & library views only): `sidebar.tsx` with 260px width, `bg-sidebar border-r border-sidebar-border`, nav items use `sidebar-primary` (gold) for active

### 5.5 Dialogs & Modals (`dialog.tsx`, `alert-dialog.tsx`, `sheet.tsx`)

- Overlay: `bg-black/80 backdrop-blur-xl` (matches 1Shows modal pattern)
- Content: `bg-card border border-border rounded-3xl p-6 sm:p-8 shadow-2xl`
- Sheet (mobile nav / filters): slide-in from right, `w-full max-w-sm bg-background`

### 5.6 Selectors

- **Server selector** (player page): `select.tsx` or custom radio-group styled as pills: each server is a `toggle-group.tsx` item with `data-[state=on]:bg-primary data-[state=on]:text-primary-foreground rounded-md px-3 py-2 text-body-sm font-medium border border-border` — labels: "Main Server 1–6", "vidlink.pro", "apiplayer.ru", "wfs.lol"
- **Season/Episode picker**: `tabs.tsx` for seasons, `scroll-area.tsx` + `command.tsx` list for episodes
- **Quality selector**: `toggle-group.tsx` (HD / 4K / Auto)

### 5.7 Toasts (`sonner.tsx`)

- Position: bottom-right
- Style: `bg-card border-border rounded-xl shadow-lg` with `font-body-sm`
- Success: `border-l-4 border-l-[--accent]` (teal)
- Error: `border-l-4 border-l-destructive`
- Info: `border-l-4 border-l-primary` (gold)

### 5.8 Badges & Chips (`badge.tsx`)

- **Quality badge** ("HD", "4K"): `bg-primary/15 text-primary border border-primary/30 rounded-md px-2 py-0.5 text-caption font-semibold uppercase tracking-wider` — gold tinted
- **Rating badge** (TMDB score): `bg-black/70 text-white rounded-md px-2 py-1 text-xs font-semibold backdrop-blur-sm` (matches 1Shows pattern, used as top-left overlay on posters)
- **Source badge** ("vidlink.pro"): `bg-accent/15 text-accent border border-accent/30 rounded-md px-2 py-0.5 text-caption` — teal tinted
- **New episode dot**: `w-2 h-2 rounded-full bg-primary` (gold dot)

### 5.9 Progress & Loading

- **Loading spinner**: `w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin` (gold, matches 1Shows)
- **Skeleton**: `bg-muted animate-pulse rounded-md` (no shimmer — keep it minimal like GMICloud)
- **Watch progress bar** (on continue-watching posters): `h-1 bg-primary/30 rounded-full` with `bg-primary` inner fill at watch percentage
- **Player scrubber**: custom HLS.js component, gold fill on `--primary`

### 5.10 Tables (`table.tsx`)

Used in admin / library / API-key management views (GMICloud-style console):
- Header: `bg-muted/50 text-caption font-medium uppercase tracking-wider text-muted-foreground h-10`
- Row: `h-12 border-b border-border hover:bg-muted/30`
- Cell: `px-4 text-body-sm`

### 5.11 Forms (`form.tsx` + `label.tsx`)

- Label: `text-body-sm font-medium text-foreground`
- Help text: `text-body-sm text-muted-foreground`
- Error: `text-body-sm text-destructive`

### 5.12 Specialized Components (custom-built on top of shadcn primitives)

| Component | Built from | Purpose |
|---|---|---|
| `<HeroBanner>` | `card.tsx` + custom | Full-bleed 16:9 hero on home page, gradient scrim, title + synopsis + Play + Add-to-List buttons |
| `<PosterGrid>` | `aspect-ratio.tsx` + custom | Responsive `grid grid-cols-3 sm:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-3` (matches 1Shows) |
| `<PosterCard>` | `card.tsx` + `badge.tsx` | Single movie/TV poster with hover reveal |
| `<CarouselRow>` | `carousel.tsx` | Horizontal scroll for "Trending", "Continue Watching" — snap-x, hidden scrollbar, prev/next FABs |
| `<MovieDetail>` | `card.tsx` + `tabs.tsx` + `avatar.tsx` | Two-column detail page (backdrop left, info right), Cast tab, Recommendations tab |
| `<PlayerShell>` | custom | 16:9 video + sidebar of seasons/episodes/servers |
| `<ServerSelector>` | `toggle-group.tsx` | Multi-server picker (Main Server 1–6, vidlink, apiplayer, wfs.lol) |
| `<DebridKeyForm>` | `form.tsx` + `input.tsx` | Real-Debrid / Premiumize / AllDebrid key entry with masked input + test-connection button |
| `<CommandPalette>` | `dialog.tsx` + `command.tsx` | ⌘K search across titles, settings, history |
| `<WatchProgress>` | `progress.tsx` | Continue-watching indicator |

---

## 6. Layout Patterns

### 6.1 App Shell — Console-style (GMICloud influence)

```
┌─────────────────────────────────────────────────────────────┐
│  TOPBAR (h-68, bg/85 backdrop-blur, border-b)               │
│  [Logo]  Home Movies TV Anime    [⌘K Search]    [Avatar ▾]  │
├──────────┬──────────────────────────────────────────────────┤
│          │                                                  │
│ SIDEBAR  │  MAIN CONTENT                                    │
│ (260px)  │  px-6 lg:px-8 py-6                              │
│          │  max-w-screen-2xl mx-auto                        │
│ - Home   │                                                  │
│ - Library│  [Page H1 36px]                                  │
│ - History│                                                  │
│ - Watch  │  [Content...]                                    │
│   list   │                                                  │
│ - Settings                                                  │
│          │                                                  │
└──────────┴──────────────────────────────────────────────────┘
```

**When to use:** Settings, Library, History, API-key management — anywhere we need a console feel (matches GMICloud). Sidebar collapses to icon-rail on `lg:` and to a Sheet on mobile.

### 6.2 App Shell — Streaming-style (Behance + 1Shows influence)

```
┌─────────────────────────────────────────────────────────────┐
│  TOPBAR (h-68, bg/85 backdrop-blur, border-b)               │
│  [Logo]  Home Movies TV Anime    [⌘K Search]    [Avatar ▾]  │
├─────────────────────────────────────────────────────────────┤
│                                                             │
│  HERO BANNER (h-[60vh] min-h-[400px])                       │
│  Full-bleed backdrop image, gradient scrim from-left+bottom │
│  ┌─ Title (display 64px)                                    │
│  ┌─ Synopsis (body-lg, 2 lines max)                         │
│  ┌─ [▶ Play] [+ Add to List]                                │
│                                                             │
│  ── CONTINUE WATCHING ──                                    │
│  [Poster] [Poster] [Poster] [Poster] [Poster] →             │
│                                                             │
│  ── TRENDING MOVIES ──                                      │
│  [Poster] [Poster] [Poster] [Poster] [Poster] [Poster] →    │
│                                                             │
│  ── TRENDING TV ──                                          │
│  [Poster] [Poster] [Poster] [Poster] [Poster] [Poster] →    │
│                                                             │
│  ── POPULAR ANIME ──                                        │
│  [Poster] [Poster] [Poster] [Poster] [Poster] →             │
│                                                             │
│  FOOTER (border-t, py-12, text-body-sm text-muted-fg)       │
└─────────────────────────────────────────────────────────────┘
```

**When to use:** Home page (`/`), Movies browse (`/movies`), TV browse (`/tv`), Anime browse (`/anime`). No sidebar — full content width.

### 6.3 Detail Page (Behance influence)

```
┌─────────────────────────────────────────────────────────────┐
│  TOPBAR                                                     │
├─────────────────────────────────────────────────────────────┤
│  ← Back                                                     │
│                                                             │
│  ┌─────────────────────────────────────────────────────┐    │
│  │  BACKDROP IMAGE (h-[50vh] 16:9, rounded-3xl top)    │    │
│  │  gradient-to-b from-transparent to-background       │    │
│  │                                                     │    │
│  │  ┌──Poster──┐  TITLE (display 48-64px)              │    │
│  │  │  2:3     │  2021 · 1h 52m · Action · ⭐ 8.2     │    │
│  │  │  rounded │  [▶ Play Now]  [+ Watchlist]          │    │
│  │  │  -xl     │  Synopsis (body-lg, 3-4 lines)...     │    │
│  │  └──────────┘                                       │    │
│  └─────────────────────────────────────────────────────┘    │
│                                                             │
│  ┌─────────────────────────────────────────────────────┐    │
│  │  TABS: Overview | Cast | Seasons | Recommendations  │    │
│  │  ─────────────────────────────────────────────────  │    │
│  │  [Tab content in body text, grid, etc.]             │    │
│  └─────────────────────────────────────────────────────┘    │
│                                                             │
│  ── RECOMMENDATIONS ──                                      │
│  [Poster] [Poster] [Poster] [Poster] [Poster] →             │
└─────────────────────────────────────────────────────────────┘
```

**When to use:** `/movie/[id]`, `/tv/[id]`. Backdrop + poster overlapping content card with 32px radius (Behance pattern).

### 6.4 Player Page (1Shows influence)

```
┌─────────────────────────────────────────────────────────────┐
│  TOPBAR (compact, h-14)                                     │
├──────────────────────────────────┬──────────────────────────┤
│                                  │  EPISODES PANEL          │
│  VIDEO PLAYER (16:9)             │  (w-80 lg:w-96)          │
│  HLS.js, custom controls         │                          │
│                                  │  [Season ▾]              │
│  ─ gold scrubber bar ──          │  ┌────────────────────┐  │
│  ⏯ ⏭ 🔊 [HD ▾] [Server ▾] ⛶    │  │ Ep 1 · The Pilot   │  │
│                                  │  │ Ep 2 · Storm ...    │  │
│  Now Playing:                    │  │ Ep 3 · ...          │  │
│  Show Title S1:E2 "Episode Name" │  │ (current = gold)   │  │
│                                  │  └────────────────────┘  │
│  ── SERVER SELECTOR ──           │                          │
│  [Main 1] [Main 2] [vidlink]     │  [Auto Next: ON]         │
│  [apiplayer] [wfs.lol]           │  [Auto Skip Intro]       │
│                                  │                          │
│  ── NEXT EPISODE ──              │                          │
│  [Mini poster + "Play Next →"]   │                          │
└──────────────────────────────────┴──────────────────────────┘
```

**When to use:** `/watch/[type]/[id]/[season]/[episode]`. Server selector pills, gold scrubber, episodes sidebar (matches 1Shows multi-server pattern).

### 6.5 Settings Page (GMICloud-style console)

```
┌──────────────────────────┬─────────────────────────────────┐
│  TOPBAR                  │                                 │
├──────────────────────────┼─────────────────────────────────┤
│  SETTINGS NAV            │  SETTINGS CONTENT               │
│  (sidebar.tsx)           │                                 │
│                          │  ┌─ Profile ────────────────┐   │
│  • Profile               │  │ Avatar, username, email  │   │
│  • Appearance            │  └──────────────────────────┘   │
│  • Debrid Keys           │                                 │
│  • Scraper Endpoints     │  ┌─ Debrid Keys ────────────┐   │
│  • Playback              │  │ Real-Debrid [••••] [Test]│   │
│  • Privacy               │  │ Premiumize  [••••] [Test]│   │
│  • About                 │  │ AllDebrid    [••••] [Test]│  │
│                          │  └──────────────────────────┘   │
│                          │                                 │
└──────────────────────────┴─────────────────────────────────┘
```

**When to use:** `/settings/*`. Uses sidebar.tsx for sub-nav (matches GMICloud cloud-console feel).

### 6.6 Search Results (1Shows influence)

```
┌─────────────────────────────────────────────────────────────┐
│  TOPBAR                                                     │
├─────────────────────────────────────────────────────────────┤
│  ← [Search "the matrix" — 23 results]   [Filter: All ▾]     │
│                                                             │
│  ┌─────────────────────────────────────────────────────┐    │
│  │  [Poster] The Matrix (1999) · Sci-Fi · ⭐ 8.7      │    │
│  │           "When a beautiful stranger..."            │    │
│  │           [▶ Play] [+ Watchlist]                    │    │
│  └─────────────────────────────────────────────────────┘    │
│                                                             │
│  ┌─────────────────────────────────────────────────────┐    │
│  │  [Poster] The Matrix Reloaded (2003) · Sci-Fi       │    │
│  │  ...                                                │    │
│  └─────────────────────────────────────────────────────┘    │
│                                                             │
│  [Load more] or pagination.tsx                              │
└─────────────────────────────────────────────────────────────┘
```

**When to use:** `/search?q=...`. Horizontal-list result rows (more scannable than a grid for ranked search).

---

## 7. Corsayer Brand Direction

### 7.1 Name Resonance
**Corsayer** = **corsair** (pirate/privateer) + **layer** (one who lays siege, or a stratum). The brand identity should evoke:
- **Lantern-lit warmth** against **storm-lit coolth** — gold on teal-charcoal
- **Weathered authenticity** — parchment off-whites, burnished (not chrome) metals, glassmorphism as sea-glass
- **Quiet menace** — restrained, not bombastic; no skull-and-crossbones; the brand whispers pirate, doesn't shout it

### 7.2 Accent Color Rationale

| Color | oklch | Hex approx | Why |
|---|---|---|---|
| **Treasure Gold** (primary) | `0.78 0.16 75` | #E8A23D | The signature accent. Warm enough to feel like gold bullion, desaturated enough to avoid looking like a candy wrapper. Pairs with deep teal-charcoal like brass on a ship's wheel |
| **Deep Teal** (accent) | `0.55 0.12 195` | #2A8F95 | Secondary CTA, links, success. Evokes ocean depth and oxidized copper (the green patina on old ship fittings). Cool counterpoint to gold |
| **Burnished Red** (destructive) | `0.58 0.20 25` | #B53D2E | Delete / "walk the plank" actions. Earthy like dried blood or old ship paint, not screaming fire-engine red |
| **Sea-Green** (success alt) | `0.65 0.13 145` | #4FA86F | Reserved for "safe harbor" success states (key verified, source healthy) — chart-4 token |
| **Rose** (chart accent) | `0.68 0.13 340` | #C76E84 | Reserved for "meh" ratings / NSFW tags — chart-5 token |

### 7.3 Material Metaphors to Express in CSS

1. **Glassmorphism as sea-glass** — `bg-white/5 backdrop-blur-md border border-white/10` — used on overlays, hovers, sticky bars (1Shows pattern, retained)
2. **Lantern glow** — `shadow-lg shadow-[--gold-glow]` on primary buttons — gold casts a soft warm halo
3. **Parchment text** — `oklch(0.96 0.005 90)` foreground — warmer than `zinc-100`, signals age and authenticity
4. **Stormy ocean** — `oklch(0.165 0.012 235)` background — the subtle teal chroma (0.012) is the difference between "lazy pure black" and "considered charcoal"; it's the cool that makes the gold feel warm
5. **Hairline brass borders** — `border border-border/60` — thin, semi-transparent, like tarnished brass inlay

### 7.4 What to AVOID

- ❌ Indigo, blue, periwinkle, violet, lavender — project rule
- ❌ Pure black (`oklch(0 0 0)`) backgrounds — too cold; our background has chroma for warmth
- ❌ Pure white (`oklch(1 0 0)`) text — too clinical; we use parchment off-white
- ❌ Cliché pirate iconography (skulls, crossed swords, Jolly Roger, treasure chests as logos) — brand is conveyed through *material*, not *motif*
- ❌ Neon/brights — keep saturation in the `0.10–0.20` range; corsair gold is burnished, not Vegas gold
- ❌ Drop shadows on text — use scrim gradients instead

---

## 8. Recommended shadcn Theme Variable Overrides

Drop these into `/home/z/my-project/src/app/globals.css`, **replacing** the existing `:root` and `.dark` blocks. Keep the `@theme inline` mapping block as-is (already correct for Tailwind 4).

```css
:root {
  /* === LIGHT THEME (parchment cream) === */
  --radius: 0.75rem;

  --background: oklch(0.98  0.008 90);
  --foreground: oklch(0.22  0.020 235);

  --card: oklch(1 0 0);
  --card-foreground: oklch(0.22 0.020 235);

  --popover: oklch(1 0 0);
  --popover-foreground: oklch(0.22 0.020 235);

  --primary: oklch(0.62 0.15 68);           /* burnished gold for AA on cream */
  --primary-foreground: oklch(0.99 0.005 90);

  --secondary: oklch(0.92 0.012 90);
  --secondary-foreground: oklch(0.22 0.020 235);

  --muted: oklch(0.95 0.010 90);
  --muted-foreground: oklch(0.45 0.015 235);

  --accent: oklch(0.45 0.10 195);           /* deeper teal on cream */
  --accent-foreground: oklch(0.99 0.005 90);

  --destructive: oklch(0.50 0.20 25);
  --destructive-foreground: oklch(0.99 0.005 90);

  --border: oklch(0.85 0.012 90);
  --input: oklch(0.88 0.012 90);
  --ring: oklch(0.62 0.15 68);

  --chart-1: oklch(0.62 0.15 68);
  --chart-2: oklch(0.45 0.10 195);
  --chart-3: oklch(0.55 0.14 50);
  --chart-4: oklch(0.55 0.13 145);
  --chart-5: oklch(0.58 0.13 340);

  --sidebar: oklch(0.96 0.010 90);
  --sidebar-foreground: oklch(0.22 0.020 235);
  --sidebar-primary: oklch(0.62 0.15 68);
  --sidebar-primary-foreground: oklch(0.99 0.005 90);
  --sidebar-accent: oklch(0.93 0.012 90);
  --sidebar-accent-foreground: oklch(0.22 0.020 235);
  --sidebar-border: oklch(0.85 0.012 90);
  --sidebar-ring: oklch(0.62 0.15 68);

  /* === Corsayer custom tokens === */
  --gold-glow: oklch(0.62 0.15 68 / 0.25);
  --teal-glow: oklch(0.45 0.10 195 / 0.20);
  --scrim: oklch(0.10 0.005 235 / 0.65);
  --scrim-strong: oklch(0.10 0.005 235 / 0.85);
}

.dark {
  /* === DARK THEME (primary — stormy teal-charcoal + gold) === */
  --radius: 0.75rem;

  --background: oklch(0.165 0.012 235);
  --foreground: oklch(0.96  0.005 90);

  --card: oklch(0.215 0.014 235);
  --card-foreground: oklch(0.96 0.005 90);

  --popover: oklch(0.235 0.016 235);
  --popover-foreground: oklch(0.96 0.005 90);

  --primary: oklch(0.78  0.16 75);          /* treasure gold */
  --primary-foreground: oklch(0.18 0.020 235);

  --secondary: oklch(0.30 0.016 235);
  --secondary-foreground: oklch(0.96 0.005 90);

  --muted: oklch(0.27 0.014 235);
  --muted-foreground: oklch(0.70 0.012 235);

  --accent: oklch(0.55 0.12 195);           /* deep teal */
  --accent-foreground: oklch(0.98 0.005 90);

  --destructive: oklch(0.58 0.20 25);
  --destructive-foreground: oklch(0.98 0.005 90);

  --border: oklch(0.32 0.014 235 / 0.6);
  --input: oklch(0.30 0.014 235 / 0.7);
  --ring: oklch(0.78 0.16 75);

  --chart-1: oklch(0.78 0.16 75);
  --chart-2: oklch(0.55 0.12 195);
  --chart-3: oklch(0.62 0.14 50);
  --chart-4: oklch(0.58 0.16 145);
  --chart-5: oklch(0.68 0.13 340);

  --sidebar: oklch(0.19 0.013 235);
  --sidebar-foreground: oklch(0.96 0.005 90);
  --sidebar-primary: oklch(0.78 0.16 75);
  --sidebar-primary-foreground: oklch(0.18 0.020 235);
  --sidebar-accent: oklch(0.27 0.014 235);
  --sidebar-accent-foreground: oklch(0.96 0.005 90);
  --sidebar-border: oklch(0.32 0.014 235 / 0.6);
  --sidebar-ring: oklch(0.78 0.16 75);

  /* === Corsayer custom tokens === */
  --gold-glow: oklch(0.78 0.16 75 / 0.35);
  --teal-glow: oklch(0.55 0.12 195 / 0.30);
  --scrim: oklch(0.10 0.005 235 / 0.7);
  --scrim-strong: oklch(0.10 0.005 235 / 0.85);
}
```

Add these custom utilities to the `@layer base` block at the bottom of `globals.css`:

```css
@layer base {
  * {
    @apply border-border outline-ring/50;
  }
  body {
    @apply bg-background text-foreground antialiased;
    font-feature-settings: "rlig" 1, "calt" 1, "ss01" 1;
  }
  /* Custom utility: lantern glow shadow on gold elements */
  .shadow-gold {
    box-shadow: 0 4px 24px -4px var(--gold-glow), 0 0 0 1px var(--primary) inset;
  }
  /* Custom utility: scrim gradient for hero overlays */
  .scrim-bottom {
    background: linear-gradient(to top, var(--scrim-strong) 0%, var(--scrim) 40%, transparent 100%);
  }
  .scrim-left {
    background: linear-gradient(to right, var(--scrim-strong) 0%, var(--scrim) 50%, transparent 100%);
  }
  /* Custom utility: hide scrollbar on horizontal carousels */
  .scrollbar-hide {
    -ms-overflow-style: none;
    scrollbar-width: none;
  }
  .scrollbar-hide::-webkit-scrollbar {
    display: none;
  }
}
```

Add aspect-ratio utilities to `@theme inline` (Tailwind 4 doesn't ship `aspect-poster`):

```css
@theme inline {
  /* ... existing mappings ... */
  --aspect-poster: 2 / 3;
  --aspect-video: 16 / 9;
  --aspect-card: 3 / 4;
}
```

Then use `aspect-[2/3]` in markup, or define a `@utility aspect-poster { aspect-ratio: 2/3; }`.

---

## 9. Implementation Order (for next agents)

1. **Apply globals.css overrides** — paste the Section 8 blocks into `src/app/globals.css`, replacing the default shadcn values
2. **Set dark mode as default** — add `className="dark"` to `<html>` in `src/app/layout.tsx` (streaming apps are dark-first; light mode is opt-in via user preference)
3. **Build the AppShell** — topbar with logo, primary nav, search trigger, user menu
4. **Build the home page** — HeroBanner + 3–4 CarouselRow sections pulling from TMDB trending endpoints
5. **Build PosterCard + PosterGrid** — the workhorse components
6. **Build MovieDetail page** — backdrop + poster overlap + tabs (Overview, Cast, Recommendations)
7. **Build PlayerShell + ServerSelector** — HLS.js integration with multi-server fallback (Main Server 1–6 + vidlink + apiplayer + wfs.lol)
8. **Build Settings page** — sidebar shell + Debrid key forms + Scraper endpoint config
9. **Build Command Palette** — ⌘K search

---

## 10. Research Provenance — Per-Site Findings

### 10.1 GMICloud Console (`https://console.gmicloud.ai/`)

**Captured via** `agent-browser` (snapshot, screenshot, eval of computed styles).

**Layout:** Public "Models" browse page (auth-walled console not accessible). Fixed 68px topbar with logo + nav + "SIGN IN" button. Below: H2 "Models" (48px, weight 400) with subhead, then a horizontal scrollbar of category filter chips ("All 262", "LLM 113", "Image 36"...), then a horizontal scrollbar of provider filter chips ("Aliyun", "Google", "Anthropic"...), then a grid of square model cards (222×222px each) with dark overlay that lightens on hover.

**Color palette (extracted from CSS custom properties on `:root`):**
- `--background`: `lab(2.75% 0 0)` ≈ `oklch(0.18 0 0)` — near-black, neutral
- `--foreground`: `lab(98.26% 0 0)` ≈ `oklch(0.985 0 0)` — near-white
- `--primary`: `#ddea4d` (RGB 221, 234, 77) — **lime-yellow** accent
- `--primary-foreground`: `#0a0a0a` — near-black text on lime
- `--secondary`: `lab(15.204% 0 0)` ≈ `oklch(0.20 0 0)` — dark gray panel
- `--muted`: `#ffffff1f` — white at 12% alpha (glass chip bg)
- `--accent`: `#6369234d` — olive-tinted at 30% alpha
- `--border`: `#404040` — mid-gray border
- `--ring`: `lab(48.5% 0 0)` ≈ `oklch(0.5 0 0)` — mid-gray focus
- `--card`: `#171717f2` — near-black with 95% alpha
- `--header-height`: `68px`

**Typography:** Geist (sans) + Geist Mono (mono). Body 16px / weight 400. H2 48px / weight 400 (light weight on big headings is intentional — keeps the console calm). Button text 14px / weight 500. Caption 12px / weight 500.

**Component patterns:**
- **Primary button**: lime-yellow bg `#ddea4d`, near-black text, Geist Mono 14px/500, no border radius shown (square buttons — a strong brand choice)
- **Filter chip (active)**: same lime-yellow bg, black text, no radius, `px-4`, 14px/500
- **Filter chip (inactive)**: `oklab(0.37 0 0 / 0.3)` (semi-transparent white-gray), white text, no radius
- **Model card**: 222×222 square, dark surface `lab(15.2 0 0)`, dark overlay `bg-black/40` on the icon tile that lightens to `bg-black/10` on hover (`group-hover:bg-black/10`), no border radius on the tile
- **Input field**: dark glass `oklab(0.37 0 0 / 0.3)` with `border-input` ring
- **Badge**: light-lime bg `rgb(240, 246, 175)` (variant of primary), black text, `px-2 py-0.5`, 12px/500 — used for "30% off" tags

**Spacing:** No explicit spacing scale exposed; inferred from class names — `page-px` (page horizontal padding), `gap-2`, `px-4`, `py-0.5`. Header height fixed at 68px. Cards use square aspect (1:1) at 222px.

**Notable UI patterns:**
- Heavy use of horizontal scrollbars with hidden scroll indicators (`scrollbar-hide`)
- Glass chips (semi-transparent white) for inactive filters
- Solid lime-yellow for active filter / primary CTA — *very* high contrast against the dark
- Square corners across the board (no rounded radius on cards or chips) — this is GMICloud's most distinctive choice
- The "Models" page itself is a public showcase; the authed console would have a sidebar (which we model on Settings)

### 10.2 Behance "Streaming Service Concept" by Jesse Showalter

**Captured via** `agent-browser` (snapshot) + image download + VLM analysis (z-ai vision) on both project module images.

**Concept 1 — Browse / Dashboard page:**
- **Layout**: Topbar (horizontal nav: DASHBOARD, MOVIES, SERIES, KIDS + search icon + avatar), then full-bleed hero banner with movie backdrop + overlaid title + PLAY button + add-to-list circular icon, then horizontal-scroll "MY LIST" row of movie posters (2:3 aspect)
- **Background**: dark muted teal-green `#1A2A2A` with subtle gradient (lighter center, darker edges) — semi-transparent over hero
- **Surface**: solid black `#000000` container holding hero + grid (creates stark contrast)
- **Text**: primary `#FFFFFF`, secondary `#CCCCCC` / `#B3B3B3` (light gray for metadata)
- **Accent**: vibrant violet `#7B2CBF` for PLAY button; lighter `#9D4EDD` for hover/icon variants — *we replace this with gold for Corsayer*
- **Typography**: Modern sans-serif (Inter-like). Hero title 48px / weight 700 (uppercase). Subtitle 14px / 400. Section title 20px / 600. Nav 14px / 400.
- **Buttons**: PLAY = violet `#7B2CBF`, white text, `8px` radius. Add-to-list = circular icon button, transparent bg, white plus icon, hover → light-violet bg
- **Posters**: rectangular, 1px white border, 4px radius, 2:3 aspect ratio, title in bold white at bottom
- **Spacing**: container 32px padding, hero 16px, grid gutter 12px, topbar 16px from top, hero 24px from topbar
- **Mood**: dark, immersive, cinematic, "theater-like"

**Concept 2 — Detail page:**
- **Layout**: Full-screen hero backdrop with dark overlay, central content card (rounded-rect `#1E1E1E`, 32px radius, 32px padding), back button top-left, two-column inside the card (movie poster 16:9 left, info right), then CAST section (3-column grid), then RATINGS section (2-column label/value)
- **Background**: `#121212` near-black
- **Surface**: `#1E1E1E` content card
- **Text**: primary `#FFFFFF`, secondary `#B3B3B3`, hyperlinked cast names `#8A2BE2` (violet — again we replace with teal)
- **Section headers** (CAST, RATINGS): 14px / weight 500, muted `#4A4A4A`
- **Typography**: Bold all-caps 48px title, regular 16px description, medium 14px cast names
- **Back button**: icon + "Back to main Dashboard", white on dark
- **Card padding**: 32px internal, 24px section gap, 16px grid gap, 8px line-height body
- **Mood**: premium, sophisticated, immersive — content-first

### 10.3 1Shows (`https://1shows.org/`)

**Captured via** `agent-browser` (initial open redirected to YouTube captcha — 1Shows uses a `devtools-detector` library that redirects to `youtube.com/watch?v=jy4qYmf3TxA` when DevTools is opened; `agent-browser eval` calls trigger this). Pivoted to **direct curl** of HTML + all 9 CSS chunks + main JS bundles, parsed for class names, font-face rules, and color custom properties. Confirmed accurate via cross-reference with meta theme-color tag (`#131720`) in the raw HTML.

**Stack:** Next.js 14 App Router + Tailwind CSS 3.4.19 + DaisyUI + custom fonts.

**Color palette (extracted from DaisyUI HSL CSS variables in `d340fb3cc5a0ca4c.css`):**
- `--b1: 222 25% 10%` → base-100 = `#131720` (dark navy — matches meta theme-color exactly)
- `--b2: 224 27% 8%` → base-200 = `#0E1218`
- `--b3: 222 31% 6%` → base-300 = `#0A0D13`
- `--bc: 220 3% 80%` → base-content (text) = `#C9CCD1`
- `--p: 212 98% 50%` → primary = `#0496FF` (bright blue — we **do not** adopt this)
- `--pf: 212 98% 43%` → primary-focus = darker blue
- `--pc: 0 0% 100%` → primary-content = white
- `--s: 217 7% 51%` → secondary = muted gray
- `--a: 224 76% 48%` → accent = blue
- `--n: 215 28% 17%` → neutral
- `--su: 170 79% 55%` → success = teal/mint
- `--wa: 42 98% 51%` → warning = **amber gold `#FBA413`** ← this validates Corsayer's gold direction
- `--er: 0 63% 54%` → error = red

**Fonts (extracted from `@font-face` rules in CSS):**
- `Blanka` (alias) → loads `ClashDisplay-Variable.ttf` — geometric display font, used for headings/buttons via `.blanka` class
- `stardom` (alias) → loads `Boska-Variable.ttf` — display serif accent
- `Electronica Display Outline` → loads `ElectronicaDisplayOutline.ttf` — outline display
- `Inter` (loaded via Next.js font optimization) — UI body

**Layout:**
- Topbar: `bg-base-100 backdrop-blur bg-opacity-[85%] text-white` — sticky 66px translucent
- Primary nav: Home, Movies, TV Shows, Anime, Search, Login
- Browse grids: `grid-cols-3` (mobile) → `xl:grid-cols-4/5/6` (desktop), `gap-3`
- Poster cards: `aspect-poster rounded-xl` (2:3 aspect, 16px radius)
- Hero: `bg-gradient-to-br from-black/60 via-black/40 to-black/60 backdrop-blur-sm` overlay
- Modals: `fixed inset-0 flex items-center justify-center bg-black/80 backdrop-blur-xl p-4`

**Component patterns (extracted from class strings in JS bundles):**
- **Primary button (login)**: `bg-gradient-to-r from-blue-900 to-blue-600 text-white rounded-lg hover:from-blue-800 hover:to-blue-500 focus:ring-2 focus:ring-blue-500 transition-all duration-200 shadow-lg hover:shadow-blue-500/50 active:scale-95 flex items-center gap-2 font-medium blanka` — gradient bg, glow shadow on hover, scale-95 on active. **We adopt the structural pattern (gradient + glow + scale) but swap blue → gold.**
- **Pill nav button**: `btn btn-ghost rounded-full bg-white bg-opacity-5 backdrop-blur-sm text-sm` — glass pill
- **Round action FAB** (top-right of card): `absolute top-5 right-5 z-50 p-2.5 rounded-full text-slate-300 hover:text-white bg-black/30 hover:bg-black/60 backdrop-blur-md transition-all hover:scale-110`
- **Play overlay** (bottom-center of card): `absolute bottom-12 left-1/2 -translate-x-1/2 p-3.5 rounded-full bg-black/70 hover:bg-black/90 text-white backdrop-blur-md transition-all opacity-0 group-hover:opacity-100 hover:scale-110`
- **Quality/episode badge** (top-left): `absolute top-2 left-2 rounded-md bg-black/70 px-2 py-1 text-xs font-semibold text-white shadow-sm`
- **Input**: `w-full p-3 rounded-lg bg-white/10 backdrop-blur-sm text-white border border-white/20 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all hover:bg-white/15 cursor-pointer` — glass input with focus ring
- **Skeleton**: `animate-pulse bg-gray-400 bg-opacity-20 rounded`
- **Loading spinner**: `animate-spin w-8 h-8 border-2 border-blue-500 border-t-transparent rounded-full` (we swap blue → gold)
- **Glass panel**: `bg-secondary bg-opacity-10 p-2 backdrop-blur rounded-xl` + `hover:bg-opacity-30`

**Player features (confirmed in JS):**
- Multi-server: "Main Server 1" through "Main Server 6"
- vidlink.pro integration (matches Corsayer's planned sources: apiplayer.ru, vidlink.pro, wfs.lol)
- "Select Season" / "Select Episode" pickers
- "Auto Next" toggle
- "Watch Party" feature
- "Watchlist" feature
- TMDB integration: `/api/trending/movie/week`, `/api/trending/tv/week`

**Spacing patterns:**
- Page padding: `px-4 sm:px-6 lg:px-8`
- Card padding: `p-2` to `p-3.5` (compact)
- Grid gap: `gap-3` (12px) — denser than Behance's 16px

**Mood:** Dark, dense, glass-heavy, slightly cyberpunk. The dense grid + glassmorphism + gradient buttons create a "premium pirate" feel that we adapt (with gold replacing blue) for Corsayer.

---

## 11. Summary

Corsayer's design system is a **synthesis**, not a copy:
- **Structural discipline** from GMICloud (68px topbar, restrained palette, console feel for settings)
- **Cinematic content patterns** from Behance (hero banner, horizontal carousel, 32px-radius detail card, cast/ratings grid, back-button nav)
- **Practical pirate-site UX** from 1Shows (multi-server selector, season/episode pickers, dense responsive grid, glassmorphism, gradient glow buttons)
- **Brand identity** unique to Corsayer: deep teal-charcoal + treasure gold + parchment text, with deep teal as secondary accent — explicitly avoiding the indigo/blue/violet used by all three references

The result is a streaming platform that *feels* like a privateer's lantern-lit cabin: warm gold accents against stormy charcoal, glass surfaces like sea-glass, and a quiet, confident console shell — appropriate for a tool that aggregates pirate streaming sources with debrid-powered playback.

**File:** `/home/z/my-project/DESIGN_SYSTEM.md` (this document)
