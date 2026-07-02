'use client'

import { useUIStore } from '@/lib/store'

export function FooterLinks({ section, settings, label }: { section?: string; settings?: boolean; label: string }) {
  const setSettingsOpen = useUIStore(s => s.setSettingsOpen)

  const handleClick = (e: React.MouseEvent) => {
    e.preventDefault()
    if (settings) {
      setSettingsOpen(true)
    } else if (section) {
      document.getElementById(section)?.scrollIntoView({ behavior: 'smooth' })
    }
  }

  return (
    <li>
      <button
        onClick={handleClick}
        className="text-muted-foreground hover:text-primary transition-colors text-left"
      >
        {label}
      </button>
    </li>
  )
}
