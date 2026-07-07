/**
 * Central motion vocabulary for Corsayer, built on anime.js v4.
 * One easing family, one duration scale — used everywhere so motion feels like
 * one hand made it. All helpers no-op under prefers-reduced-motion.
 */
import { animate, stagger, type TargetsParam } from 'animejs'

export const MOTION = {
  ease: 'outExpo',
  duration: { fast: 300, base: 550, slow: 900 },
  stagger: 70,
} as const

export function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined') return true
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

/** Staggered rise-and-fade for the direct children of a container. */
export function revealChildren(
  el: HTMLElement,
  opts: { y?: number; delay?: number; staggerMs?: number } = {},
) {
  if (prefersReducedMotion()) return
  const { y = 20, delay = 0, staggerMs = MOTION.stagger } = opts
  animate(el.children as unknown as TargetsParam, {
    translateY: [y, 0],
    opacity: [0, 1],
    duration: MOTION.duration.base,
    ease: MOTION.ease,
    delay: stagger(staggerMs, { start: delay }),
  })
}

/** Single-element rise-and-fade. */
export function revealOne(el: HTMLElement, opts: { y?: number; delay?: number } = {}) {
  if (prefersReducedMotion()) return
  animate(el, {
    translateY: [opts.y ?? 16, 0],
    opacity: [0, 1],
    duration: MOTION.duration.base,
    ease: MOTION.ease,
    delay: opts.delay ?? 0,
  })
}

/** Crossfade helper for hero slide changes. */
export function crossfadeIn(el: HTMLElement) {
  if (prefersReducedMotion()) return
  animate(el, {
    opacity: [0, 1],
    scale: [1.02, 1],
    duration: MOTION.duration.slow,
    ease: MOTION.ease,
  })
}
