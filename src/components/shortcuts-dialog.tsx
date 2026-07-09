'use client'

import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog'
import { useUIStore } from '@/lib/store'
import { Keyboard } from 'lucide-react'

const SHORTCUTS = [
  {
    category: 'Navigation',
    items: [
      { keys: ['⌘', 'K'], label: 'Open search / command palette' },
      { keys: ['?'], label: 'Show this shortcuts dialog' },
      { keys: ['Esc'], label: 'Close current dialog / player' },
      { keys: ['/'], label: 'Focus search bar' },
      { keys: ['W'], label: 'Open Watchlist' },
      { keys: ['H'], label: 'Open History' },
      { keys: [','], label: 'Open Settings' },
    ],
  },
  {
    category: 'Player (Debrid sources)',
    items: [
      { keys: ['Space'], label: 'Play / Pause' },
      { keys: ['K'], label: 'Play / Pause' },
      { keys: ['F'], label: 'Toggle fullscreen' },
      { keys: ['M'], label: 'Mute / Unmute' },
      { keys: ['←'], label: 'Seek back 10s' },
      { keys: ['→'], label: 'Seek forward 10s' },
      { keys: ['↑'], label: 'Volume up 10%' },
      { keys: ['↓'], label: 'Volume down 10%' },
      { keys: ['0-9'], label: 'Jump to 0% to 90% of duration' },
    ],
  },
  {
    category: 'Gallery',
    items: [
      { keys: ['←'], label: 'Previous image' },
      { keys: ['→'], label: 'Next image' },
      { keys: ['Esc'], label: 'Close lightbox' },
    ],
  },
]

export function ShortcutsDialog() {
  const open = useUIStore(s => s.shortcutsOpen)
  const setOpen = useUIStore(s => s.setShortcutsOpen)

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="max-w-lg p-0 gap-0 overflow-hidden bg-card border-border rounded-2xl">
        <div className="p-5 border-b border-border/60 flex items-center gap-3">
          <Keyboard className="size-5 text-primary" />
          <h2 className="text-h4 font-semibold">Keyboard Shortcuts</h2>
        </div>
        <div className="p-5 space-y-5 max-h-[60vh] overflow-y-auto">
          {SHORTCUTS.map(section => (
            <div key={section.category}>
              <h3 className="text-overline text-muted-foreground font-semibold mb-2.5">{section.category}</h3>
              <div className="space-y-1.5">
                {section.items.map(item => (
                  <div key={item.label} className="flex items-center justify-between gap-3 py-1">
                    <span className="text-body-sm text-muted-foreground">{item.label}</span>
                    <div className="flex items-center gap-1 shrink-0">
                      {item.keys.map((k, i) => (
                        <kbd
                          key={i}
                          className="px-2 py-0.5 rounded-md bg-muted font-mono text-xs font-medium border border-border min-w-[24px] text-center"
                        >
                          {k}
                        </kbd>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </DialogContent>
      <DialogTitle className="sr-only">Keyboard Shortcuts</DialogTitle>
    </Dialog>
  )
}
