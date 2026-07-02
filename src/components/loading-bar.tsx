'use client'

import { useIsFetching } from '@tanstack/react-query'
import { useEffect, useState } from 'react'
import { cn } from '@/lib/utils'

/**
 * Top loading progress bar — shows when any TanStack Query is fetching.
 * Slim gold bar at the very top of the viewport.
 */
export function LoadingBar() {
  const isFetching = useIsFetching()
  const [progress, setProgress] = useState(0)

  useEffect(() => {
    if (isFetching > 0) {
      // Start fetching: jump to 20%, then increment towards 90%
      const startTimer = setTimeout(() => setProgress(20), 0)
      const interval = setInterval(() => {
        setProgress(p => (p < 90 ? p + Math.random() * 8 : p))
      }, 300)
      return () => {
        clearTimeout(startTimer)
        clearInterval(interval)
      }
    } else if (progress > 0 && progress < 100) {
      // Done: complete to 100%, then reset after fade
      const completeTimer = setTimeout(() => setProgress(100), 0)
      const resetTimer = setTimeout(() => setProgress(0), 400)
      return () => {
        clearTimeout(completeTimer)
        clearTimeout(resetTimer)
      }
    }
  }, [isFetching, progress])

  if (progress === 0) return null

  return (
    <div className="fixed top-0 inset-x-0 z-[200] h-0.5 pointer-events-none">
      <div
        className={cn(
          'h-full bg-gradient-to-r from-primary via-primary to-accent',
          'transition-all duration-300 ease-out',
          progress === 100 && 'opacity-0 transition-opacity duration-300'
        )}
        style={{ width: `${progress}%` }}
      />
    </div>
  )
}
