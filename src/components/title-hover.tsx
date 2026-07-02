'use client'

import { useState, useRef, useEffect } from 'react'
import { cn } from '@/lib/utils'

interface TitleHoverProps {
  text: string
  className?: string
  children?: React.ReactNode
}

/**
 * Shows a pop-up tooltip with the full text on hover.
 * Only pops up if the text is actually truncated (overflowing).
 * Appears above the element with a smooth animation.
 */
export function TitleHover({ text, className, children }: TitleHoverProps) {
  const [show, setShow] = useState(false)
  const [isTruncated, setIsTruncated] = useState(false)
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const checkTruncation = () => {
      const el = ref.current
      if (!el) return
      setIsTruncated(el.scrollWidth > el.clientWidth)
    }
    checkTruncation()
    // Re-check on resize
    const observer = new ResizeObserver(checkTruncation)
    if (ref.current) observer.observe(ref.current)
    return () => observer.disconnect()
  }, [text])

  return (
    <div
      className="relative"
      onMouseEnter={() => isTruncated && setShow(true)}
      onMouseLeave={() => setShow(false)}
    >
      <div
        ref={ref}
        className={cn('truncate', className)}
      >
        {children ?? text}
      </div>
      {show && isTruncated && (
        <div className="absolute bottom-full left-0 mb-1.5 z-50 px-2.5 py-1.5 rounded-lg bg-popover border border-border shadow-xl text-xs font-medium whitespace-nowrap pointer-events-none animate-fade-in-up">
          {text}
          <div className="absolute top-full left-3 -translate-y-1/2 size-2 rotate-45 bg-popover border-l border-b border-border" />
        </div>
      )}
    </div>
  )
}
