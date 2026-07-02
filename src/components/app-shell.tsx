'use client'

import { Topbar } from '@/components/topbar'
import { Footer } from '@/components/footer'
import { CommandPalette } from '@/components/command-palette'
import { TitleDetailDialog } from '@/components/title-detail-dialog'
import { PlayerOverlay } from '@/components/player-overlay'
import { SettingsSheet } from '@/components/settings-sheet'
import { BrowseModal } from '@/components/browse-modal'
import { PersonDetailDialog } from '@/components/person-detail-dialog'
import { ShortcutsDialog } from '@/components/shortcuts-dialog'
import { LoadingBar } from '@/components/loading-bar'
import { useUIStore } from '@/lib/store'
import { useGlobalKeyboard } from '@/lib/use-global-keyboard'

export function AppShell({ children }: { children: React.ReactNode }) {
  const cmdkOpen = useUIStore(s => s.cmdkOpen)
  const setCmdkOpen = useUIStore(s => s.setCmdkOpen)

  // Wire up global keyboard shortcuts (G+H, B, /, ?, ,)
  useGlobalKeyboard()

  return (
    <>
      <LoadingBar />
      <Topbar />
      <main className="flex-1 pt-[68px] min-h-screen flex flex-col">
        {children}
      </main>
      <Footer />
      <CommandPalette open={cmdkOpen} onOpenChange={setCmdkOpen} />
      <TitleDetailDialog />
      <PlayerOverlay />
      <SettingsSheet />
      <BrowseModal />
      <PersonDetailDialog />
      <ShortcutsDialog />
    </>
  )
}
