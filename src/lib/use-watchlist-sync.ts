'use client'

import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useEffect } from 'react'
import { useUIStore } from '@/lib/store'

/**
 * Syncs the user's watchlist IDs into the Zustand store.
 * Mount this once in the AppShell — all PosterCards read from the store
 * instead of each making their own useQuery call (which caused 180+ fetches).
 */
export function useWatchlistSync() {
  const setWatchlistIds = useUIStore(s => s.setWatchlistIds)

  const { data } = useQuery<{ items: { mediaType: string; tmdbId: number }[] }>({
    queryKey: ['watchlist'],
    queryFn: async () => {
      const res = await fetch('/api/watchlist')
      if (!res.ok) return { items: [] }
      return res.json()
    },
    staleTime: 30_000,
  })

  useEffect(() => {
    const ids = new Set<string>()
    for (const item of data?.items ?? []) {
      ids.add(`${item.mediaType}:${item.tmdbId}`)
    }
    setWatchlistIds(ids)
  }, [data, setWatchlistIds])
}
