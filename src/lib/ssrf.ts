/**
 * SSRF protection for server-side fetches to user-configured URLs (scraper
 * baseUrl, etc.). Enforces an http(s) scheme and rejects hosts that resolve to
 * private, loopback, link-local, or cloud-metadata addresses.
 */
import { lookup } from 'dns/promises'
import { isIP } from 'net'

export class SsrfError extends Error {}

function ipIsBlocked(ip: string): boolean {
  const v = isIP(ip)
  if (v === 4) return ipv4Blocked(ip)
  if (v === 6) return ipv6Blocked(ip)
  return true // not a valid IP → block
}

function ipv4Blocked(ip: string): boolean {
  const p = ip.split('.').map(Number)
  if (p.length !== 4 || p.some(n => Number.isNaN(n) || n < 0 || n > 255)) return true
  const [a, b] = p
  if (a === 0) return true                         // 0.0.0.0/8
  if (a === 10) return true                        // 10/8 private
  if (a === 127) return true                       // loopback
  if (a === 169 && b === 254) return true          // link-local + 169.254.169.254 metadata
  if (a === 172 && b >= 16 && b <= 31) return true // 172.16/12 private
  if (a === 192 && b === 168) return true          // 192.168/16 private
  if (a === 100 && b >= 64 && b <= 127) return true // 100.64/10 CGNAT
  if (a >= 224) return true                         // multicast / reserved
  return false
}

function ipv6Blocked(ip: string): boolean {
  const lower = ip.toLowerCase()
  if (lower === '::1' || lower === '::') return true              // loopback / unspecified
  if (lower.startsWith('fe80')) return true                      // link-local
  if (lower.startsWith('fc') || lower.startsWith('fd')) return true // unique-local fc00::/7
  // IPv4-mapped (::ffff:a.b.c.d) — validate the embedded v4.
  const m = lower.match(/::ffff:(\d+\.\d+\.\d+\.\d+)$/)
  if (m) return ipv4Blocked(m[1])
  return false
}

/**
 * Validate a user-supplied URL for server-side fetching. Throws SsrfError on
 * disallowed scheme or an address that resolves into a blocked range.
 * Returns the parsed URL on success.
 */
export async function assertSafeFetchUrl(raw: string): Promise<URL> {
  let url: URL
  try {
    url = new URL(raw)
  } catch {
    throw new SsrfError('Invalid URL')
  }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') {
    throw new SsrfError('Only http(s) URLs are allowed')
  }

  const host = url.hostname
  // Literal IP host — check directly.
  if (isIP(host)) {
    if (ipIsBlocked(host)) throw new SsrfError('Blocked address')
    return url
  }

  // Resolve DNS and reject if any resolved address is blocked.
  let addrs: { address: string }[]
  try {
    addrs = await lookup(host, { all: true })
  } catch {
    throw new SsrfError('Host does not resolve')
  }
  if (addrs.length === 0) throw new SsrfError('Host does not resolve')
  for (const a of addrs) {
    if (ipIsBlocked(a.address)) throw new SsrfError('Blocked address')
  }
  return url
}
