'use client'

import { useUIStore } from '@/lib/store'
import { prefersReducedMotion } from '@/lib/motion'

export function FooterLinks({ section, settings, label }: { section?: string; settings?: boolean; label: string }) {
  const setSettingsOpen = useUIStore(s => s.setSettingsOpen)

  const handleClick = (e: React.MouseEvent) => {
    e.preventDefault()
    if (settings) {
      setSettingsOpen(true)
    } else if (section) {
      document.getElementById(section)?.scrollIntoView({
        behavior: prefersReducedMotion() ? 'auto' : 'smooth',
      })
    }
  }

  return (
    <li>
      <button
        type="button"
        onClick={handleClick}
        className="text-left text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-card"
      >
        {label}
      </button>
    </li>
  )
}
