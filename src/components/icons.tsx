'use client'

import { TrendingUp, Film, Tv, Star, Flame, Clock, Play, Bookmark, Sparkles, Compass } from 'lucide-react'

export { TrendingUp, Film, Tv, Star, Flame, Clock, Play, Bookmark, Sparkles, Compass }

export function ContinueWatchingIcon({ className }: { className?: string }) {
  return <Clock className={className} />
}
