/**
 * Streaming source registry — multi-server selector for the player.
 *
 * Sources are categorized into three tiers:
 *
 * 1. **Embed providers** (apiplayer.ru, vidlink.pro, wfs.lol) — return an
 *    iframe URL that we embed for playback, with configurable sandboxing
 *    and a default of `none` (no `sandbox` attribute). These are the
 *    "shifting" public providers that may go up/down.
 *
 * 2. **Self-hosted scrapers** (VidSrc-Bypass, Movie-Scraper, Jackett,
 *    Prowlarr) — user-configured endpoints that return direct .m3u8/.mp4 URLs
 *    which we play in our own HLS.js player (no third-party iframe).
 *
 * 3. **Debrid providers** (Real-Debrid, Premiumize, AllDebrid) — given a
 *    torrent info-hash (resolved via Jackett/Prowlarr search), return a direct
 *    high-speed HTTP stream. Played in our own player.
 *
 * SECURITY: Embed iframes now default to no `sandbox` attribute at all
 * (`sandboxMode: 'none'`) for maximum playback compatibility. That is the
 * least restrictive option, so we still rely on the watch-page CSP to limit
 * iframe srcs to the configured provider list and never pass user tokens to
 * embeds.
 */

export type SourceTier = 'embed' | 'scraper' | 'debrid'

export interface EmbedSource {
  key: string
  name: string
  tier: SourceTier
  /** Build the embed URL for a given title */
  buildUrl: (params: SourceParams) => string
  /** Whether this source supports TV */
  supportsTv: boolean
  /** Whether this source supports movies */
  supportsMovie: boolean
  /** Optional quality labels the source advertises */
  qualities?: string[]
  /** Marketing blurb shown in UI */
  description: string
  /** Whether this source is enabled by default */
  defaultEnabled: boolean
  /** Sandbox mode for the iframe:
   *  - 'full': allow-scripts + allow-same-origin + allow-presentation
   *  - 'minimal': allow-scripts + allow-presentation + allow-popups (works with VidLink)
   *  - 'none': no sandbox attribute (most compatible, least secure)
   */
  sandboxMode?: 'full' | 'minimal' | 'none'
}

export interface SourceParams {
  mediaType: 'movie' | 'tv'
  tmdbId: number
  season?: number
  episode?: number
  /** IMDb ID if available (some providers prefer it) */
  imdbId?: string
  /** TVDB ID if available */
  tvdbId?: string
}

/**
 * Default embed providers. These are publicly-known streaming embed
 * endpoints. They shift frequently; users can override/add via settings.
 */
export const EMBED_SOURCES: EmbedSource[] = [
  {
    key: 'vidlink',
    name: 'VidLink.pro',
    tier: 'embed',
    supportsMovie: true,
    supportsTv: true,
    qualities: ['HD', 'FHD'],
    defaultEnabled: true,
    sandboxMode: 'none',
    description: 'Clean embed with multi-quality. Good uptime, minimal popups.',
    buildUrl: (p) => {
      const base = 'https://vidlink.pro'
      if (p.mediaType === 'movie') return `${base}/movie/${p.tmdbId}`
      return `${base}/tv/${p.tmdbId}/${p.season ?? 1}/${p.episode ?? 1}`
    },
  },
  {
    key: 'vidking',
    name: 'VidKing.net',
    tier: 'embed',
    supportsMovie: true,
    supportsTv: true,
    qualities: ['HD', 'FHD', '4K'],
    defaultEnabled: true,
    sandboxMode: 'none',
    description: 'Multi-quality embed with 4K support. Fast loading, minimal ads.',
    buildUrl: (p) => {
      const base = 'https://vidking.net'
      if (p.mediaType === 'movie') return `${base}/embed/movie/${p.tmdbId}`
      return `${base}/embed/tv/${p.tmdbId}/${p.season ?? 1}/${p.episode ?? 1}`
    },
  },
  {
    key: 'vidsrc',
    name: 'VidSrc.net',
    tier: 'embed',
    supportsMovie: true,
    supportsTv: true,
    qualities: ['HD', 'CAM'],
    defaultEnabled: true,
    sandboxMode: 'none',
    description: 'Classic multi-server embed. Has popup ads; use an ad blocker.',
    buildUrl: (p) => {
      const base = 'https://vidsrc.net'
      if (p.mediaType === 'movie') return `${base}/embed/movie/${p.tmdbId}`
      return `${base}/embed/tv/${p.tmdbId}/${p.season ?? 1}/${p.episode ?? 1}`
    },
  },
  {
    key: 'vidsrcxyz',
    name: 'VidSrc.xyz',
    tier: 'embed',
    supportsMovie: true,
    supportsTv: true,
    qualities: ['HD', 'TS', 'CAM'],
    defaultEnabled: true,
    sandboxMode: 'none',
    description: 'Alternative VidSrc endpoint with different hosting. Episodes via dropdown.',
    buildUrl: (p) => {
      const base = 'https://vidsrc.xyz/embed'
      if (p.mediaType === 'movie') return `${base}/movie/${p.tmdbId}`
      return `${base}/tv/${p.tmdbId}/${p.season ?? 1}-${p.episode ?? 1}`
    },
  },
  {
    key: 'vidsrcicu',
    name: 'VidSrc.icu',
    tier: 'embed',
    supportsMovie: true,
    supportsTv: true,
    qualities: ['HD', 'FHD'],
    defaultEnabled: true,
    sandboxMode: 'none',
    description: 'Reliable VidSrc mirror. Good uptime, fast loading.',
    buildUrl: (p) => {
      const base = 'https://vidsrc.icu/embed'
      if (p.mediaType === 'movie') return `${base}/movie/${p.tmdbId}`
      return `${base}/tv/${p.tmdbId}/${p.season ?? 1}/${p.episode ?? 1}`
    },
  },
  {
    key: 'smashystream',
    name: 'SmashyStream',
    tier: 'embed',
    supportsMovie: true,
    supportsTv: true,
    qualities: ['HD', 'FHD'],
    defaultEnabled: true,
    sandboxMode: 'none',
    description: 'Multi-server with good quality. Minimal ads.',
    buildUrl: (p) => {
      const base = 'https://embed.smashystream.com/playere.php'
      if (p.mediaType === 'movie') return `${base}?tmdb=${p.tmdbId}`
      return `${base}?tmdb=${p.tmdbId}&season=${p.season ?? 1}&episode=${p.episode ?? 1}`
    },
  },
  {
    key: 'embedsu',
    name: 'Embed.su',
    tier: 'embed',
    supportsMovie: true,
    supportsTv: true,
    qualities: ['HD', '4K', 'CAM'],
    defaultEnabled: false,
    sandboxMode: 'none',
    description: 'Multi-server with 4K option on popular titles. Heavier ads.',
    buildUrl: (p) => {
      const base = 'https://embed.su/embed'
      if (p.mediaType === 'movie') return `${base}/movie/${p.tmdbId}`
      return `${base}/tv/${p.tmdbId}/${p.season ?? 1}/${p.episode ?? 1}`
    },
  },
  {
    key: 'multiembed',
    name: 'MultiEmbed',
    tier: 'embed',
    supportsMovie: true,
    supportsTv: true,
    qualities: ['HD'],
    defaultEnabled: false,
    sandboxMode: 'none',
    description: 'Aggregates several sources. Falls back gracefully.',
    buildUrl: (p) => {
      const base = 'https://multiembed.mov'
      if (p.mediaType === 'movie') return `${base}/?video_id=${p.tmdbId}&tmdb=1`
      return `${base}/?video_id=${p.tmdbId}&tmdb=1&s=${p.season ?? 1}&e=${p.episode ?? 1}`
    },
  },
  {
    key: '2embed',
    name: '2Embed.cc',
    tier: 'embed',
    supportsMovie: true,
    supportsTv: true,
    qualities: ['HD', 'CAM'],
    defaultEnabled: false,
    sandboxMode: 'none',
    description: 'Backup embed with subtitle support.',
    buildUrl: (p) => {
      const base = 'https://www.2embed.cc'
      if (p.mediaType === 'movie') return `${base}/embed/${p.tmdbId}`
      return `${base}/embedtv/${p.tmdbId}?s=${p.season ?? 1}&e=${p.episode ?? 1}`
    },
  },
]

/**
 * Debrid provider descriptors (UI metadata only — actual API calls happen in
 * the debrid lib).
 */
export const DEBRID_PROVIDERS = [
  {
    key: 'realdebrid',
    name: 'Real-Debrid',
    description: 'Most popular. Caches ~95% of torrents. ~$3/month.',
    apiUrl: 'https://api.real-debrid.com/rest/1.0',
    docsUrl: 'https://api.real-debrid.com',
    color: 'oklch(0.78 0.16 75)', // gold
    signupUrl: 'https://real-debrid.com/?id=1345763',
  },
  {
    key: 'premiumize',
    name: 'Premiumize',
    description: 'Cloud torrent + Usenet. Has transcoding API. ~$7/month.',
    apiUrl: 'https://premiumize.me/api',
    docsUrl: 'https://premiumize.me/api',
    color: 'oklch(0.55 0.12 195)', // teal
    signupUrl: 'https://premiumize.me',
  },
  {
    key: 'alldebrid',
    name: 'AllDebrid',
    description: 'Cheapest at ~$3/month. Smaller cache but fast EU servers.',
    apiUrl: 'https://api.alldebrid.com/v4',
    docsUrl: 'https://docs.alldebrid.com/',
    color: 'oklch(0.62 0.14 50)', // burnt orange
    signupUrl: 'https://alldebrid.com',
  },
  {
    key: 'debridlink',
    name: 'DebridLink',
    description: 'French provider with unlimited storage. ~$4/month.',
    apiUrl: 'https://debrid-link.com/api/v2',
    docsUrl: 'https://debrid-link.com/api_doc',
    color: 'oklch(0.58 0.16 145)',
    signupUrl: 'https://debrid-link.com',
  },
  {
    key: 'putio',
    name: 'Put.io',
    description: 'Cloud storage + torrent. WebDAV + streaming. ~$8/month.',
    apiUrl: 'https://api.put.io/v2',
    docsUrl: 'https://api.put.io/v2',
    color: 'oklch(0.68 0.13 340)',
    signupUrl: 'https://put.io',
  },
] as const

/**
 * Scraper endpoint types — the "immortal" self-hosted engines.
 */
export const SCRAPER_TYPES = [
  {
    key: 'vidsrc-bypass',
    name: 'VidSrc-Bypass',
    description: 'Reverse-engineers Filemoon/Vidplay/MyCloud eval(atob()) encryption chains. Returns direct .m3u8.',
    repo: 'https://github.com/search?q=vidsrc+bypass',
  },
  {
    key: 'movie-scraper',
    name: 'Movie-Scraper',
    description: 'Minimalist Node.js scraper. Direct handshake with raw stream providers.',
    repo: 'https://github.com/4texas4',
  },
  {
    key: 'jackett',
    name: 'Jackett',
    description: 'Self-hosted meta-search for torrent trackers. Returns magnet links.',
    repo: 'https://github.com/Jackett/Jackett',
  },
  {
    key: 'prowlarr',
    name: 'Prowlarr',
    description: 'Jackett alternative with better indexer management. Pairs with Sonarr/Radarr.',
    repo: 'https://github.com/Prowlarr/Prowlarr',
  },
  {
    key: 'torbox',
    name: 'TorBox Scraper',
    description: 'Custom TorBox-based scraper. Returns cached torrents as direct streams.',
    repo: 'https://torbox.app',
  },
  {
    key: 'custom',
    name: 'Custom Endpoint',
    description: 'Any self-hosted scraper exposing a JSON API matching our schema.',
    repo: '',
  },
] as const

/** Get embed sources filtered by media type */
export function embedSourcesFor(mediaType: 'movie' | 'tv'): EmbedSource[] {
  return EMBED_SOURCES.filter(s =>
    mediaType === 'movie' ? s.supportsMovie : s.supportsTv
  )
}

/** Find an embed source by key */
export function getEmbedSource(key: string): EmbedSource | undefined {
  return EMBED_SOURCES.find(s => s.key === key)
}

/**
 * CSP-friendly iframe sandbox attributes. We intentionally DO NOT include
 * allow-top-navigation or allow-popups-to-escape-sandbox — embeds cannot
 * redirect our page or spawn unsandboxed popups.
 *
 * Note: Many embed providers (VidLink, VidSrc, etc.) detect `allow-same-origin`
 * in the sandbox and block playback with a "Please Disable Sandbox" message.
 * Use `getSandboxAttribute()` per-source instead of this constant.
 */
export const IFRAME_SANDBOX = 'allow-scripts allow-same-origin allow-presentation'

/**
 * Minimal sandbox: only allow-scripts + allow-presentation + allow-popups.
 * This is the mode that works with most embed providers (VidLink, VidSrc, etc.)
 * which detect `allow-same-origin` and block playback.
 * Still prevents top-navigation, form submission, and sandbox-escaping popups.
 */
export const IFRAME_SANDBOX_MINIMAL = 'allow-scripts allow-presentation allow-popups'

/**
 * Get the sandbox attribute for a given source's sandbox mode.
 * Returns undefined for 'none' mode (no sandbox attribute).
 */
export function getSandboxAttribute(mode?: 'full' | 'minimal' | 'none'): string | undefined {
  if (mode === undefined) return undefined
  if (mode === 'none') return undefined
  if (mode === 'minimal') return IFRAME_SANDBOX_MINIMAL
  return IFRAME_SANDBOX
}

/**
 * Allowed iframe src domains for the watch page CSP. Derived from the active
 * embed sources + user-configured scraper endpoints.
 */
export function allowedEmbedDomains(): string[] {
  const domains = new Set<string>()
  for (const s of EMBED_SOURCES) {
    try {
      const u = new URL(s.buildUrl({ mediaType: 'movie', tmdbId: 1 }))
      domains.add(u.hostname)
    } catch { /* ignore */ }
  }
  return [...domains]
}
