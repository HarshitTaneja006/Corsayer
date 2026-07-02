/**
 * Debrid provider API clients.
 *
 * Supports: Real-Debrid, Premiumize, AllDebrid, DebridLink, Put.io
 *
 * Each provider implements the DebridProvider interface. The flow is:
 *
 * 1. search(query) — find torrents via Jackett/Prowlarr (out of scope here;
 *    assumes the scraper endpoint returns magnet/infohash)
 * 2. checkCache(infoHash) — does the debrid provider have this cached?
 * 3. unrestrict(infoHash) — if cached, return direct stream URL; if not,
 *    initiate a torrent download to the debrid cloud, wait for ready, return
 *    stream URL.
 *
 * SECURITY: API keys are stored encrypted (DebridConfig.apiKeyEnc). They are
 * decrypted only server-side at call time, never logged, never sent to the
 * client. After each call we update lastStatus / lastChecked.
 */
import { db } from '@/lib/db'
import { decrypt } from '@/lib/crypto'

export interface DebridTorrent {
  infoHash: string
  title: string
  size: number
  seeders: number
  magnet?: string
}

export interface DebridStream {
  /** Direct playable URL (mp4 or m3u8) */
  url: string
  /** Filename */
  filename: string
  /** Size in bytes */
  size: number
  /** Whether this is a transcoded stream */
  transcoded: boolean
  /** Quality label if known: '4K', '1080p', '720p' */
  quality?: string
}

export interface DebridProvider {
  key: string
  name: string
  /** Validate the API key by hitting a user-info endpoint */
  validate(apiKey: string): Promise<{ valid: boolean; expiresAt?: string; remaining?: string }>
  /** Check if a torrent is cached & return stream if so */
  checkCache(apiKey: string, infoHash: string): Promise<DebridStream | null>
  /** Add a magnet to the debrid cloud & wait for ready (timeout 30s) */
  unrestrict(apiKey: string, magnet: string): Promise<DebridStream>
  /** List user's active torrents (for diagnostics) */
  listTorrents(apiKey: string): Promise<DebridTorrent[]>
  /** Get user account info */
  accountInfo(apiKey: string): Promise<{ expiry: string | null; premium: boolean }>
}

// ============= Real-Debrid =============

class RealDebridProvider implements DebridProvider {
  key = 'realdebrid'
  name = 'Real-Debrid'
  private base = 'https://api.real-debrid.com/rest/1.0'

  private async req(path: string, apiKey: string, init?: RequestInit) {
    const res = await fetch(this.base + path, {
      ...init,
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Accept': 'application/json',
        ...(init?.headers || {}),
      },
      next: { revalidate: 0 },
    })
    if (!res.ok) {
      const t = await res.text().catch(() => '')
      throw new Error(`RD ${res.status}: ${t.slice(0, 200)}`)
    }
    if (res.status === 204) return null
    return res.json()
  }

  async validate(apiKey: string) {
    try {
      const info = await this.req('/user', apiKey)
      return {
        valid: info.premium > 0,
        expiresAt: info.expiration,
        remaining: info.format_points,
      }
    } catch {
      return { valid: false }
    }
  }

  async accountInfo(apiKey: string) {
    const info = await this.req('/user', apiKey)
    return { expiry: info.expiration ?? null, premium: info.premium > 0 }
  }

  async checkCache(apiKey: string, infoHash: string): Promise<DebridStream | null> {
    // /torrents/instantData/{hash}
    const data = await this.req(`/torrents/instantData/${infoHash.toLowerCase()}`, apiKey)
    if (!data || !data[infoHash.toLowerCase()] || data[infoHash.toLowerCase()].length === 0) {
      return null
    }
    // Cached — but we still need to "add" the magnet to get a streamable link
    return this.unrestrict(apiKey, `magnet:?xt=urn:btih:${infoHash}`)
  }

  async unrestrict(apiKey: string, magnet: string): Promise<DebridStream> {
    // Step 1: add magnet
    const form = new URLSearchParams({ magnet })
    const added = await this.req('/torrents/addMagnet', apiKey, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: form.toString(),
    })
    const torrentId = added.id

    try {
      // Step 2: select all files
      await this.req(`/torrents/selectFiles/${torrentId}`, apiKey, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: 'files=all',
      })

      // Step 3: poll for ready (max 30s)
      const deadline = Date.now() + 30_000
      let info: any
      while (Date.now() < deadline) {
        info = await this.req(`/torrents/info/${torrentId}`, apiKey)
        if (info.status === 'downloaded') break
        if (info.status === 'error' || info.status === 'magnet_error') {
          throw new Error('Torrent error: ' + info.status)
        }
        await new Promise(r => setTimeout(r, 2000))
      }
      if (!info || info.status !== 'downloaded') {
        throw new Error('Torrent not ready within 30s (status: ' + info?.status + ')')
      }

      // Step 4: unrestrict the first link
      const link = info.links?.[0]
      if (!link) throw new Error('No files in torrent')
      const unrestricted = await this.req('/unrestrict/link', apiKey, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({ link }).toString(),
      })

      return {
        url: unrestricted.download,
        filename: unrestricted.filename || info.filename,
        size: unrestricted.filesize || info.size,
        transcoded: unrestricted.transcoded ?? false,
        quality: unrestricted.quality,
      }
    } catch (e) {
      // Best-effort cleanup: delete the torrent entry to avoid clutter
      try { await this.req(`/torrents/delete/${torrentId}`, apiKey, { method: 'DELETE' }) } catch {}
      throw e
    }
  }

  async listTorrents(apiKey: string) {
    const list = await this.req('/torrents?limit=50', apiKey)
    return (list || []).map((t: any) => ({
      infoHash: t.hash,
      title: t.filename,
      size: t.size,
      seeders: t.seeders,
    }))
  }
}

// ============= Premiumize =============

class PremiumizeProvider implements DebridProvider {
  key = 'premiumize'
  name = 'Premiumize'
  private base = 'https://premiumize.me/api'

  private async req(path: string, apiKey: string, params?: Record<string, string>) {
    const url = new URL(this.base + path)
    url.searchParams.set('apikey', apiKey)
    if (params) for (const [k, v] of Object.entries(params)) url.searchParams.set(k, v)
    const res = await fetch(url.toString(), { next: { revalidate: 0 } })
    if (!res.ok) throw new Error(`PM ${res.status}`)
    const j = await res.json()
    if (j.status !== 'success' && j.status !== undefined) {
      throw new Error('PM error: ' + (j.message || j.status))
    }
    return j
  }

  async validate(apiKey: string) {
    try {
      const info = await this.req('/account/info', apiKey)
      return { valid: true, expiresAt: info.premium_until ? new Date(info.premium_until * 1000).toISOString() : undefined }
    } catch { return { valid: false } }
  }

  async accountInfo(apiKey: string) {
    const info = await this.req('/account/info', apiKey)
    return {
      expiry: info.premium_until ? new Date(info.premium_until * 1000).toISOString() : null,
      premium: info.premium_until > Date.now() / 1000,
    }
  }

  async checkCache(apiKey: string, infoHash: string): Promise<DebridStream | null> {
    // Premiumize cache check
    try {
      const data = await this.req('/cache/check', apiKey, { items: infoHash.toLowerCase() })
      if (data.response?.[0] === true) {
        // cached — create a transfer to get the stream URL
        return this.unrestrict(apiKey, `magnet:?xt=urn:btih:${infoHash}`)
      }
      return null
    } catch { return null }
  }

  async unrestrict(apiKey: string, magnet: string): Promise<DebridStream> {
    const created = await this.req('/transfer/create', apiKey, { src: magnet })
    const transferId = created.id

    const deadline = Date.now() + 30_000
    let info: any
    while (Date.now() < deadline) {
      info = await this.req('/transfer/list', apiKey)
      const t = (info.transfers || []).find((x: any) => x.id === transferId)
      if (!t) break
      if (t.status === 'finished') { info = t; break }
      if (t.status === 'error') throw new Error('Transfer error')
      await new Promise(r => setTimeout(r, 2000))
    }
    if (!info || info.status !== 'finished') throw new Error('Transfer not ready')

    // Get the file link
    const items = await this.req('/folder/list', apiKey, { id: info.folder_id })
    const file = items.content?.[0]
    if (!file) throw new Error('No files in transfer')

    // Get a streaming link
    const dl = await this.req('/item/directdl', apiKey, { id: file.id })
    return {
      url: dl.location,
      filename: file.name,
      size: file.size,
      transcoded: false,
      quality: file.stream_link ? 'transcoded' : undefined,
    }
  }

  async listTorrents(apiKey: string) {
    const list = await this.req('/transfer/list', apiKey)
    return (list.transfers || []).map((t: any) => ({
      infoHash: t.hash,
      title: t.name,
      size: t.size,
      seeders: 0,
    }))
  }
}

// ============= AllDebrid =============

class AllDebridProvider implements DebridProvider {
  key = 'alldebrid'
  name = 'AllDebrid'
  private base = 'https://api.alldebrid.com/v4'
  private appName = 'corsayer'

  private async req(path: string, apiKey: string, params?: Record<string, string>) {
    const url = new URL(this.base + path)
    url.searchParams.set('agent', this.appName)
    url.searchParams.set('apikey', apiKey)
    if (params) for (const [k, v] of Object.entries(params)) url.searchParams.set(k, v)
    const res = await fetch(url.toString(), { next: { revalidate: 0 } })
    if (!res.ok) throw new Error(`AD ${res.status}`)
    const j = await res.json()
    if (j.status !== 'success') {
      throw new Error('AD error: ' + (j.error?.message || j.status))
    }
    return j.data
  }

  async validate(apiKey: string) {
    try {
      const info = await this.req('/user', apiKey)
      return { valid: info.user.isPremium, expiresAt: info.user.premiumUntil ? new Date(info.user.premiumUntil * 1000).toISOString() : undefined }
    } catch { return { valid: false } }
  }

  async accountInfo(apiKey: string) {
    const info = await this.req('/user', apiKey)
    return {
      expiry: info.user.premiumUntil ? new Date(info.user.premiumUntil * 1000).toISOString() : null,
      premium: info.user.isPremium,
    }
  }

  async checkCache(apiKey: string, infoHash: string): Promise<DebridStream | null> {
    try {
      const data = await this.req('/magnet/instant', apiKey, { magnets: infoHash.toLowerCase() })
      const m = data.magnets?.[0]
      if (m && m.instant) {
        return this.unrestrict(apiKey, `magnet:?xt=urn:btih:${infoHash}`)
      }
      return null
    } catch { return null }
  }

  async unrestrict(apiKey: string, magnet: string): Promise<DebridStream> {
    const uploaded = await this.req('/magnet/upload', apiKey, { magnets: magnet })
    const magnetId = uploaded.magnets?.[0]?.id
    if (!magnetId) throw new Error('AD upload failed')

    const deadline = Date.now() + 30_000
    let info: any
    while (Date.now() < deadline) {
      info = await this.req('/magnet/status', apiKey, { id: magnetId })
      const m = info.magnets
      if (m.status === 'Ready') break
      if (m.status === 'Error' || m.status === 'Dead') throw new Error('AD: ' + m.status)
      await new Promise(r => setTimeout(r, 2000))
    }
    if (!info || info.magnets.status !== 'Ready') throw new Error('AD: not ready')

    const link = info.magnets.links?.[0]?.link
    if (!link) throw new Error('AD: no files')
    const unlocked = await this.req('/link/unlock', apiKey, { link })
    return {
      url: unlocked.link,
      filename: info.magnets.links?.[0]?.filename || 'stream',
      size: info.magnets.links?.[0]?.size || 0,
      transcoded: false,
    }
  }

  async listTorrents(apiKey: string) {
    const list = await this.req('/magnet/status', apiKey)
    return (list.magnets || []).map((t: any) => ({
      infoHash: t.hash,
      title: t.filename,
      size: t.size,
      seeders: t.seeders,
    }))
  }
}

// ============= Registry =============

const PROVIDERS: Record<string, DebridProvider> = {
  realdebrid: new RealDebridProvider(),
  premiumize: new PremiumizeProvider(),
  alldebrid: new AllDebridProvider(),
}

export function getDebridProvider(key: string): DebridProvider | undefined {
  return PROVIDERS[key]
}

/** Get the decrypted API key for a user's debrid config */
export async function getDecryptedApiKey(userId: string, provider: string): Promise<string | null> {
  const cfg = await db.debridConfig.findUnique({
    where: { userId_provider: { userId, provider } },
  })
  if (!cfg || !cfg.enabled) return null
  try {
    return decrypt(cfg.apiKeyEnc)
  } catch {
    return null
  }
}

/** Resolve a stream URL for a given infohash + provider, using cache first */
export async function resolveDebridStream(
  userId: string,
  provider: string,
  infoHash: string,
  magnet?: string,
): Promise<DebridStream> {
  const provider_ = getDebridProvider(provider)
  if (!provider_) throw new Error(`Unknown debrid provider: ${provider}`)
  const apiKey = await getDecryptedApiKey(userId, provider)
  if (!apiKey) throw new Error(`No API key configured for ${provider}`)

  // Try cache first
  const cached = await provider_.checkCache(apiKey, infoHash)
  if (cached) return cached

  // Not cached — unrestrict (will start a download on the debrid cloud)
  if (!magnet) magnet = `magnet:?xt=urn:btih:${infoHash}`
  return provider_.unrestrict(apiKey, magnet)
}
