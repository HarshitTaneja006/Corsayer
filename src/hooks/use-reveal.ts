'use client'

/**
 * Reveal-on-scroll: attaches an IntersectionObserver to the returned ref and
 * plays a staggered child reveal the first time the element enters the viewport.
 * Children start hidden via inline style only when motion is allowed, so
 * reduced-motion users and SSR always see content.
 */
import { useEffect, useRef } from 'react'
import { revealChildren, prefersReducedMotion } from '@/lib/motion'

export function useReveal<T extends HTMLElement>(
  opts: { y?: number; staggerMs?: number; amount?: number } = {},
) {
  const ref = useRef<T | null>(null)
  const played = useRef(false)

  useEffect(() => {
    const el = ref.current
    if (!el || played.current || prefersReducedMotion()) return

    // Hide children up-front (JS-applied, so no-JS/SSR renders normally)
    for (const child of Array.from(el.children) as HTMLElement[]) {
      child.style.opacity = '0'
    }

    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting || played.current) return
        played.current = true
        revealChildren(el, opts)
        io.disconnect()
      },
      { threshold: opts.amount ?? 0.15 },
    )
    io.observe(el)
    return () => io.disconnect()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return ref
}
