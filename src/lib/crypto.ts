/**
 * AES-256-GCM encryption for storing sensitive credentials (debrid API keys).
 *
 * The master key is read from ENCRYPTION_KEY env var (32-byte hex or base64).
 * If absent, we derive a per-instance key stored on disk (dev only — production
 * MUST set ENCRYPTION_KEY).
 */
import { createCipheriv, createDecipheriv, randomBytes, scryptSync } from 'crypto'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'fs'
import { join } from 'path'

const KEY_LEN = 32
const IV_LEN = 12

function getMasterKey(): Buffer {
  const envKey = process.env.ENCRYPTION_KEY
  if (envKey) {
    // Accept hex (64 chars) or base64
    if (/^[0-9a-fA-F]{64}$/.test(envKey)) return Buffer.from(envKey, 'hex')
    try {
      const b = Buffer.from(envKey, 'base64')
      if (b.length === KEY_LEN) return b
    } catch { /* fall through */ }
    if (process.env.NODE_ENV === 'production') {
      throw new Error(
        'ENCRYPTION_KEY must be a 32-byte key (64 hex chars or base64) in production'
      )
    }
    // Dev only: derive via scrypt with a per-install random salt
    return scryptSync(envKey, getDevSalt(), KEY_LEN)
  }

  if (process.env.NODE_ENV === 'production') {
    throw new Error('ENCRYPTION_KEY is required in production')
  }

  // Dev fallback: persist a random key in .corsayer-key
  const keyPath = join(process.cwd(), '.corsayer-key')
  const dataDir = join(process.cwd(), 'db')
  if (!existsSync(dataDir)) mkdirSync(dataDir, { recursive: true })
  if (existsSync(keyPath)) {
    return Buffer.from(readFileSync(keyPath, 'utf8').trim(), 'hex')
  }
  const key = randomBytes(KEY_LEN)
  writeFileSync(keyPath, key.toString('hex'), { mode: 0o600 })
  return key
}

/** Dev-only scrypt salt: persist a per-install random salt in .corsayer-salt */
function getDevSalt(): Buffer {
  const saltPath = join(process.cwd(), '.corsayer-salt')
  if (existsSync(saltPath)) {
    return Buffer.from(readFileSync(saltPath, 'utf8').trim(), 'hex')
  }
  const salt = randomBytes(16)
  writeFileSync(saltPath, salt.toString('hex'), { mode: 0o600 })
  return salt
}

let _key: Buffer | null = null
function key() {
  if (!_key) _key = getMasterKey()
  return _key
}

/** Encrypt plaintext -> base64(iv + ciphertext + tag) */
export function encrypt(plaintext: string): string {
  const iv = randomBytes(IV_LEN)
  const cipher = createCipheriv('aes-256-gcm', key(), iv)
  const ct = Buffer.concat([cipher.update(plaintext, 'utf8'), cipher.final()])
  const tag = cipher.getAuthTag()
  return Buffer.concat([iv, ct, tag]).toString('base64')
}

/** Decrypt base64(iv + ciphertext + tag) -> plaintext */
export function decrypt(encB64: string): string {
  try {
    const buf = Buffer.from(encB64, 'base64')
    if (buf.length < IV_LEN + 16) throw new Error('ciphertext too short')
    const iv = buf.subarray(0, IV_LEN)
    const tag = buf.subarray(buf.length - 16)
    const ct = buf.subarray(IV_LEN, buf.length - 16)
    const decipher = createDecipheriv('aes-256-gcm', key(), iv)
    decipher.setAuthTag(tag)
    return Buffer.concat([decipher.update(ct), decipher.final()]).toString('utf8')
  } catch (e) {
    throw new Error('Decryption failed — key may have rotated')
  }
}

/** Mask an API key for display: show first 4 + last 4 */
export function maskKey(k: string): string {
  if (!k) return ''
  if (k.length <= 8) return '•'.repeat(k.length)
  return k.slice(0, 4) + '•'.repeat(Math.min(k.length - 8, 20)) + k.slice(-4)
}
