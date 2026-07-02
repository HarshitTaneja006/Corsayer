'use client'

import { useEffect, useRef, useCallback } from 'react'

interface TrackParams {
  mediaType: 'movie' | 'tv'
  tmdbId: number
  season?: number
  episode?: number
  sourceUsed?: string
  /** Only track when this is true (e.g. when a stream actually started playing) */
  enabled: boolean
}

/**
 * Hook to track video playback progress and POST it to /api/history.
 *
 * For embed (iframe) sources we can't read the inner playback state, so we
 * only record a "started watching" entry (position=0, duration=0) so the title
 * appears in Continue Watching.
 *
 * For the debrid <video> element we attach real timeupdate / pause / ended
 * listeners and POST every 15s with the current position.
 *
 * Usage:
 *   const track = useProgressTracking({ mediaType, tmdbId, season, episode, enabled })
 *   track.registerVideo(videoEl)   // optional, for real progress
 *   track.markStarted()            // call when stream begins
 */
export function useProgressTracking(params: TrackParams) {
  const videoRef = useRef<HTMLVideoElement | null>(null)
  const lastSaveRef = useRef(0)
  const startedRef = useRef(false)
  const paramsRef = useRef(params)

  // Update the ref in an effect (not during render) so we always read the
  // latest params inside async callbacks without re-creating the callbacks.
  useEffect(() => {
    paramsRef.current = params
  })

  const save = useCallback(async (position: number, duration: number, finished = false) => {
    const p = paramsRef.current
    if (!p.enabled) return
    try {
      await fetch('/api/history', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mediaType: p.mediaType,
          tmdbId: p.tmdbId,
          season: p.season,
          episode: p.episode,
          position: Math.floor(position),
          duration: Math.floor(duration),
          finished,
          sourceUsed: p.sourceUsed,
        }),
      })
    } catch {
      // silent — don't disrupt playback for analytics
    }
  }, [])

  const markStarted = useCallback(() => {
    if (startedRef.current) return
    startedRef.current = true
    save(0, 0, false)
  }, [save])

  const registerVideo = useCallback((el: HTMLVideoElement | null) => {
    // Detach previous
    if (videoRef.current) {
      videoRef.current.removeEventListener('timeupdate', onTimeUpdate)
      videoRef.current.removeEventListener('pause', onPause)
      videoRef.current.removeEventListener('ended', onEnded)
    }
    videoRef.current = el
    if (!el) return

    el.addEventListener('timeupdate', onTimeUpdate)
    el.addEventListener('pause', onPause)
    el.addEventListener('ended', onEnded)

    function onTimeUpdate() {
      const v = videoRef.current
      if (!v) return
      const now = Date.now()
      if (now - lastSaveRef.current > 15_000) {
        lastSaveRef.current = now
        save(v.currentTime, v.duration || 0, false)
      }
    }
    function onPause() {
      const v = videoRef.current
      if (!v) return
      save(v.currentTime, v.duration || 0, false)
    }
    function onEnded() {
      const v = videoRef.current
      if (!v) return
      save(v.duration || v.currentTime, v.duration || 0, true)
    }
  }, [save])

  // On unmount, save final position
  useEffect(() => {
    return () => {
      const v = videoRef.current
      if (v) save(v.currentTime, v.duration || 0, false)
      // If only "started" was recorded, no need to do anything else
    }
  }, [save])

  // Reset started state when the title changes
  useEffect(() => {
    startedRef.current = false
    lastSaveRef.current = 0
  }, [params.mediaType, params.tmdbId, params.season, params.episode])

  return { markStarted, registerVideo }
}
