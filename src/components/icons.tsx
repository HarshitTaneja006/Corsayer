'use client'

import { TrendingUp, Film, Tv, Star, Flame, Clock, Play } from 'lucide-react'

export { TrendingUp, Film, Tv, Star, Flame, Clock, Play }

export function ContinueWatchingIcon({ className }: { className?: string }) {
  return <Clock className={className} />
}
