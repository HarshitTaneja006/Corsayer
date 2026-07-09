'use client'

import dynamic from 'next/dynamic'
import { Button } from '@/components/ui/button'
import { ChevronRight } from 'lucide-react'

interface EmptyStatePromptProps {
  icon: React.ReactNode
  title: string
  description: string
  actionLabel: string
  onAction: () => void
}

const CompassLoader = dynamic(() => import('@/components/three/compass-loader'), { ssr: false })

/** Compact empty-state prompt with icon, title, description, and CTA button */
export function EmptyStatePrompt({ icon, title, description, actionLabel, onAction }: EmptyStatePromptProps) {
  return (
    <section className="px-4 sm:px-6 lg:px-8 max-w-screen-2xl mx-auto">
      <div className="flex flex-col items-center gap-4 p-5 rounded-2xl border border-dashed border-border/60 bg-card/30 text-center">
        <CompassLoader size={72} status={false} />
        <div className="flex flex-col items-center gap-1 max-w-md">
          <h3 className="font-semibold text-body-sm">{title}</h3>
          <p className="text-xs text-muted-foreground line-clamp-2">{description}</p>
        </div>
        <Button
          size="sm"
          variant="outline"
          className="rounded-full shrink-0 gap-1.5 border-primary/30 text-primary hover:bg-primary/10"
          onClick={onAction}
        >
          <span className="hidden sm:inline">{actionLabel}</span>
          <ChevronRight className="size-3.5" />
        </Button>
      </div>
    </section>
  )
}
