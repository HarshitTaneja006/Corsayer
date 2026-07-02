/**
 * Local user/profile helpers.
 *
 * v1 uses a single anonymous "operator" profile (no auth). The profile is
 * auto-created on first request and stored in a cookie so watch history &
 * settings persist across sessions on the same browser.
 *
 * RACE CONDITION FIX: On first page load, multiple API calls fire in parallel
 * (home, sources, settings, etc.). None have the cookie yet, so each would
 * create a new user. We fix this by using a deterministic DEFAULT_USER_ID
 * for all cookieless requests — the first request creates it, subsequent
 * parallel requests reuse it.
 *
 * Upgrade path: swap getOrCreateUser for a real NextAuth session check.
 */
import { db } from '@/lib/db'
import { cookies } from 'next/headers'

const COOKIE_NAME = 'corsayer_uid'
const DEFAULT_PROFILE_NAME = 'Captain'
/** Fixed ID for the anonymous operator — avoids race conditions on first load */
const DEFAULT_USER_ID = 'corsayer-default-operator'

export async function getOrCreateUser(): Promise<{ id: string; name: string }> {
  const store = await cookies()
  const existing = store.get(COOKIE_NAME)?.value

  if (existing) {
    const user = await db.user.findUnique({ where: { id: existing } })
    if (user) return { id: user.id, name: user.name }
  }

  // Use a deterministic default user ID to avoid race conditions.
  // upsert = create if not exists, otherwise return existing.
  const user = await db.user.upsert({
    where: { id: DEFAULT_USER_ID },
    create: {
      id: DEFAULT_USER_ID,
      name: DEFAULT_PROFILE_NAME,
      isActive: true,
      settings: { create: {} },
    },
    update: {},
  })

  // Set the cookie so subsequent requests reuse this user
  store.set(COOKIE_NAME, user.id, {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    maxAge: 60 * 60 * 24 * 365, // 1 year
  })

  return { id: user.id, name: user.name }
}

/** Get user ID from cookie without creating one (for read-only contexts) */
export async function getUserId(): Promise<string | null> {
  const store = await cookies()
  const id = store.get(COOKIE_NAME)?.value
  if (!id) return null
  const user = await db.user.findUnique({ where: { id }, select: { id: true } })
  return user?.id ?? null
}

/** Set the active profile name */
export async function setProfileName(name: string): Promise<void> {
  const { id } = await getOrCreateUser()
  await db.user.update({ where: { id }, data: { name } })
}
