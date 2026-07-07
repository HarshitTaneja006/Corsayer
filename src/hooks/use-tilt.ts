'use client'

/**
 * Pointer-tracked 3D tilt. Mutates CSS custom properties directly (no React
 * state, no re-renders). Disabled on coarse pointers and reduced motion.
 * CSS consumes: --tilt-x/--tilt-y (deg) and --glare-x/--glare-y (%).
 */
import { useEffect, useRef } from 'react'

export function useTilt<T extends HTMLElement>(maxDeg = 6) {
  const ref = useRef<T | null>(null)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    if (
      window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
      window.matchMedia('(pointer: coarse)').matches
    ) return

    let raf = 0
    const onMove = (e: PointerEvent) => {
      cancelAnimationFrame(raf)
      raf = requestAnimationFrame(() => {
        const r = el.getBoundingClientRect()
        const px = (e.clientX - r.left) / r.width   // 0..1
        const py = (e.clientY - r.top) / r.height
        el.style.setProperty('--tilt-x', `${((py - 0.5) * -2 * maxDeg).toFixed(2)}deg`)
        el.style.setProperty('--tilt-y', `${((px - 0.5) * 2 * maxDeg).toFixed(2)}deg`)
        el.style.setProperty('--glare-x', `${(px * 100).toFixed(1)}%`)
        el.style.setProperty('--glare-y', `${(py * 100).toFixed(1)}%`)
      })
    }
    const onLeave = () => {
      cancelAnimationFrame(raf)
      el.style.setProperty('--tilt-x', '0deg')
      el.style.setProperty('--tilt-y', '0deg')
    }
    el.addEventListener('pointermove', onMove)
    el.addEventListener('pointerleave', onLeave)
    return () => {
      cancelAnimationFrame(raf)
      el.removeEventListener('pointermove', onMove)
      el.removeEventListener('pointerleave', onLeave)
    }
  }, [maxDeg])

  return ref
}
