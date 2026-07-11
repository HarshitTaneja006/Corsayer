# Corsayer Frontend Redesign Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.
>
> Plan authored 2026-07-06 using: `design-taste-frontend` (dials, redesign protocol, pre-flight),
> `frontend-design` (signature element, typography personality), `gpt-taste` (motion paradigms,
> hero discipline), `full-output-enforcement` (no placeholders), `superpowers:writing-plans` (format).

**Goal:** Recompose every user-facing surface of Corsayer into a cinematic, motion-rich media center while preserving the existing gold-on-teal-charcoal "pirate treasure" theme, using anime.js v4 for motion and three.js for ambient WebGL layers.

**Architecture:** Next.js 16 App Router stays untouched below the component layer (all API routes, Zustand store, TanStack Query, Prisma remain as-is). The redesign adds three foundations (typography token repair, an anime.js motion library, lazy-loaded three.js scenes) and then recomposes each surface on top of them. All motion is isolated in client leaf components, honors `prefers-reduced-motion`, and animates only `transform`/`opacity`.

**Tech Stack:** Next.js 16, React 19, Tailwind CSS 4 (`@theme` / `@utility` in `globals.css`), shadcn/ui + Radix (kept), anime.js `^4.5.0` (already installed), three.js `^0.185.1` (already installed), `next/font` (Geist + Space Grotesk), lucide-react (kept — project already depends on it), Bun.

---

## Design Read (taste-skill Section 0.B)

*Reading this as: redesign-overhaul of a self-hosted media center (Netflix-class consumer product UI) for design-conscious self-hosters, preserving the existing pirate/treasure dark identity, with a cinematic dark-consumer language, leaning toward Tailwind 4 + shadcn (kept) + anime.js motion + restrained WebGL ambience.*

**Honesty note (taste-skill Section 13):** Corsayer is product UI, not a landing page. The taste skill's marketing-page rules apply fully to the hero, CTA strip, footer, and empty states; product surfaces (player, settings, dialogs, command palette) follow the design system, the motion/a11y guardrails, and the consistency locks, but not landing-page composition rules (eyebrow counts, AIDA, etc.).

**Dials (redesign-overhaul: existing site reads ~4/4/5, overhaul = +2/+2/match):**

* `DESIGN_VARIANCE: 6`
* `MOTION_INTENSITY: 7`
* `VISUAL_DENSITY: 5`

**Signature element (frontend-design skill):** the **lantern sweep** — a single warm gold light that travels across surfaces: a one-time shimmer across the wordmark on load, a pointer-tracked glint on poster cards, an animated gold underline in the nav, and drifting gold-dust motes (three.js) in the hero. One motif, executed quietly everywhere. Boldness is spent here; everything else stays disciplined.

**Astryx evaluation (user request):** [astryx.atmeta.com](https://astryx.atmeta.com/) is Meta's open-source design system — 160+ React components styled with **StyleX**, currently **Beta v0.1.3**. Verdict: **do not adopt.** (1) StyleX is a compile-time CSS-in-JS paradigm that conflicts with the existing Tailwind 4 + CSS-variable token system; (2) replacing 50 shadcn/Radix components is weeks of rewrite with zero visual payoff; (3) Beta maturity is wrong for a "keep the theme, make it beautiful" redesign. anime.js and three.js deliver the actual goal.

---

## Global Constraints

* **Theme lock:** every oklch value in `src/app/globals.css` `:root` / `.dark` stays byte-identical. Gold `--primary`, teal `--accent`, charcoal surfaces are the brand.
* **IA lock (taste-skill 11.F):** no changes to routes, nav labels, API endpoints, Zustand store shape, query keys, form field names, or section anchor ids (`#home`, `#movies`, `#tv`, `#anime`, `trending`, …).
* **No new heavy dependencies:** anime.js and three.js are already in `package.json`. The only addition is the Space Grotesk font via `next/font/google` (zero runtime deps).
* **Motion rules:** animate `transform` + `opacity` only; zero `window.addEventListener('scroll')` (the one existing violation in `topbar.tsx:26-31` gets removed); every animation gated behind `prefers-reduced-motion`; three.js scenes lazy-loaded via `next/dynamic`, disposed on unmount, paused when off-screen or tab-hidden, capped at DPR 2, skipped entirely on mobile (`pointer: coarse`) and reduced motion.
* **No `useState` for continuous pointer/scroll values** — refs + direct style mutation or CSS custom properties.
* **Shape consistency lock:** interactive pills = `rounded-full`; cards/tiles = `rounded-xl`; modals/sheets = `rounded-3xl`. This is the existing de-facto rule — it becomes documented and enforced.
* **Copy rules:** zero em-dashes (`—`) or en-dashes (`–`) in any visible string touched by this plan (taste-skill 9.G). Plain hyphen only. No "Scroll to explore" cues, no decorative status dots, no section-number eyebrows.
* **Icons:** lucide-react stays (taste-skill 3.C override: project already depends on it). One family, `strokeWidth` default 2.
* **Verification:** repo has no test framework, so each task's gate is: `bun run lint` passes, `bun run dev` visual check (light + dark + reduced-motion), and the final task runs `bun run build`. Commit after every task.
* **Full output (full-output-enforcement):** implementers write complete files — no `// rest unchanged` elisions inside a rewritten component.

---

## File Structure (what gets created / modified)

```
Create:
  src/lib/motion.ts                      anime.js v4 wrapper: tokens, reveal, sweep, stagger
  src/hooks/use-reveal.ts                IntersectionObserver reveal-on-scroll hook
  src/hooks/use-tilt.ts                  pointer-tracked 3D tilt + glare (CSS transforms, no three.js)
  src/components/three/gold-dust.tsx     lazy ambient particle layer (hero)
  src/components/three/compass-loader.tsx  3D loader for loading/empty states (with CSS fallback)

Modify:
  src/app/globals.css                    add @utility type scale, font-display token, lantern-sweep utilities
  src/app/layout.tsx                     add Space Grotesk font, fix em-dash in metadata
  src/components/topbar.tsx              scroll-listener removal, nav underline, wordmark shimmer
  src/components/hero-banner.tsx         full recomposition (entrance choreography, ken-burns, dust, progress indicators)
  src/components/poster-card.tsx         tilt + glint, refined meta, skeleton polish
  src/components/carousel.tsx            edge fades, reveal stagger, header refinement
  src/components/title-detail-dialog.tsx entrance choreography + consistency pass
  src/components/watchlist-modal.tsx     consistency pass (radius, glass, reveal)
  src/components/history-modal.tsx       consistency pass
  src/components/browse-modal.tsx        consistency pass
  src/components/person-detail-dialog.tsx consistency pass
  src/components/settings-sheet.tsx      consistency pass (focus states, radius)
  src/components/command-palette.tsx     glass + radius consistency
  src/components/empty-state-prompt.tsx  compass-loader empty art
  src/components/footer.tsx              recomposition
  src/app/page.tsx                       CTA strip recomposition, loading state upgrade, reveal wiring

Delete:
  tailwind.config.ts                     dead config (Tailwind 4 reads @theme from globals.css; no @config
                                         directive references this file; its hsl() vars don't even match the
                                         oklch tokens). Verify then remove.
```

---

## Task 1: Typography & Token Repair (the invisible bug fix)

**Why first:** `text-display`, `text-h1`…`text-h4`, `text-body-lg`, `text-body-sm`, `text-caption`, `font-display` are referenced **103×** across components but defined nowhere — Tailwind 4 silently drops unknown classes, so the entire type hierarchy is currently browser-default. Defining them is the single biggest visual lift in the plan (taste-skill 11.D lever #1).

**Files:**
- Modify: `src/app/layout.tsx`
- Modify: `src/app/globals.css`
- Delete: `tailwind.config.ts`

**Interfaces:**
- Produces: utilities `text-display`, `text-h1`, `text-h2`, `text-h3`, `text-h4`, `text-body-lg`, `text-body`, `text-body-sm`, `text-caption`, `font-display` — every later task relies on these rendering correctly.

- [ ] **Step 1: Add Space Grotesk display font in `src/app/layout.tsx`**

Replace the font block at the top:

```tsx
import { Geist, Geist_Mono, Space_Grotesk } from "next/font/google";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const spaceGrotesk = Space_Grotesk({
  variable: "--font-space-grotesk",
  subsets: ["latin"],
  weight: ["500", "600", "700"],
});
```

And add the variable to `<body>` className:

```tsx
className={`${geistSans.variable} ${geistMono.variable} ${spaceGrotesk.variable} antialiased bg-background text-foreground min-h-screen flex flex-col`}
```

- [ ] **Step 2: Fix the em-dash in metadata (taste-skill 9.G)**

In the same file: `title: "Corsayer — Self-Hosted Media Center"` becomes `title: "Corsayer | Self-Hosted Media Center"` (both places: `metadata.title` and `openGraph.title`).

- [ ] **Step 3: Define the type scale in `src/app/globals.css`**

Add to `@theme inline` (after the existing `--font-mono` line):

```css
  --font-display: var(--font-space-grotesk);
```

Then add a new block after the `@theme inline` block:

```css
/* === Type scale (DESIGN_SYSTEM.md Section 3) — used 103x across components === */
@utility text-display {
  font-size: clamp(2.25rem, 4.5vw, 4rem);
  line-height: 1.05;
  letter-spacing: -0.02em;
}
@utility text-h1 {
  font-size: clamp(1.875rem, 3.2vw, 3rem);
  line-height: 1.1;
  letter-spacing: -0.02em;
}
@utility text-h2 {
  font-size: clamp(1.5rem, 2.4vw, 2.25rem);
  line-height: 1.15;
  letter-spacing: -0.015em;
}
@utility text-h3 {
  font-size: 1.25rem;
  line-height: 1.3;
  letter-spacing: -0.01em;
}
@utility text-h4 {
  font-size: 1.125rem;
  line-height: 1.4;
}
@utility text-body-lg {
  font-size: 1.0625rem;
  line-height: 1.65;
}
@utility text-body {
  font-size: 0.9375rem;
  line-height: 1.6;
}
@utility text-body-sm {
  font-size: 0.875rem;
  line-height: 1.5;
}
@utility text-caption {
  font-size: 0.6875rem;
  line-height: 1.35;
  letter-spacing: 0.04em;
}
```

- [ ] **Step 4: Add the lantern-sweep utilities to `@layer utilities` in `globals.css`**

```css
  /* Lantern sweep — the signature motif. A warm light band that crosses a surface once. */
  @keyframes lantern-sweep {
    from { transform: translateX(-120%) skewX(-18deg); }
    to { transform: translateX(220%) skewX(-18deg); }
  }
  .lantern-sweep {
    position: relative;
    overflow: hidden;
  }
  .lantern-sweep::after {
    content: "";
    position: absolute;
    inset: 0 auto 0 0;
    width: 40%;
    background: linear-gradient(100deg, transparent, oklch(0.9 0.1 85 / 0.18), transparent);
    transform: translateX(-120%) skewX(-18deg);
    pointer-events: none;
  }
  @media (prefers-reduced-motion: no-preference) {
    .lantern-sweep-run::after {
      animation: lantern-sweep 1.1s cubic-bezier(0.16, 1, 0.3, 1) 0.4s 1 both;
    }
  }
  /* Edge fade masks for carousels */
  .fade-x {
    mask-image: linear-gradient(to right, transparent, black 3%, black 97%, transparent);
  }
```

- [ ] **Step 5: Verify `tailwind.config.ts` is dead, then delete it**

Run: `grep -rn "@config" src/app/globals.css postcss.config.mjs` → expect no matches (Tailwind 4 only loads a JS config via `@config`). Also note its `hsl(var(--...))` colors never matched the oklch variables. Delete the file.

- [ ] **Step 6: Lint + visual check**

Run: `bun run lint` → expect pass. Run `bun run dev`, open http://localhost:3000 → hero title and section headers must now render dramatically larger/tighter (the scale finally applies), wordmark uses Space Grotesk.

- [ ] **Step 7: Commit**

```bash
git add src/app/layout.tsx src/app/globals.css
git rm tailwind.config.ts
git commit -m "fix(design): define missing type-scale utilities, add display font, remove dead tailwind config"
```

---

## Task 2: Motion Foundation (anime.js v4)

**Files:**
- Create: `src/lib/motion.ts`
- Create: `src/hooks/use-reveal.ts`

**Interfaces:**
- Produces: `MOTION` tokens; `revealChildren(el, opts?)`; `useReveal<T extends HTMLElement>(opts?) => RefObject<T | null>`; `prefersReducedMotion(): boolean`. Consumed by Tasks 4-11.

- [ ] **Step 1: Write `src/lib/motion.ts`**

```ts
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
```

- [ ] **Step 2: Write `src/hooks/use-reveal.ts`**

```ts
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
```

- [ ] **Step 3: Lint**

Run: `bun run lint` → expect pass (unused-export warnings acceptable until Task 4 wires them in; if the ESLint config errors on unused exports, it won't — these are module exports).

- [ ] **Step 4: Commit**

```bash
git add src/lib/motion.ts src/hooks/use-reveal.ts
git commit -m "feat(motion): anime.js v4 motion vocabulary + reveal-on-scroll hook"
```

---

## Task 3: Three.js Foundation (gold dust + compass loader)

**Files:**
- Create: `src/components/three/gold-dust.tsx`
- Create: `src/components/three/compass-loader.tsx`

**Interfaces:**
- Produces: `<GoldDust className? />` (fills its nearest positioned ancestor, pointer-events-none) and `<CompassLoader size? label? />`. Both must be imported via `next/dynamic` with `ssr: false` by consumers (Tasks 5, 10).

**Guardrails baked in (taste-skill 6.A/6.B/6.E):** lazy module, `prefers-reduced-motion` → render nothing (dust) / CSS fallback (loader), `pointer: coarse` → skip dust on mobile, DPR capped at 2, rAF paused via IntersectionObserver + `visibilitychange`, full `dispose()` cleanup.

- [ ] **Step 1: Write `src/components/three/gold-dust.tsx`**

```tsx
'use client'

/**
 * GoldDust — ambient lantern-light particle drift for the hero.
 * ~350 additive gold points slowly rising and swaying. Deliberately quiet:
 * opacity is low, motion is slow, and the layer is decorative only.
 * Renders nothing under reduced motion or on coarse pointers.
 */
import { useEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import { cn } from '@/lib/utils'

const COUNT = 350

export function GoldDust({ className }: { className?: string }) {
  const mountRef = useRef<HTMLDivElement>(null)
  const [enabled, setEnabled] = useState(false)

  useEffect(() => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const coarse = window.matchMedia('(pointer: coarse)').matches
    if (!reduce && !coarse) setEnabled(true)
  }, [])

  useEffect(() => {
    if (!enabled) return
    const mount = mountRef.current
    if (!mount) return

    const scene = new THREE.Scene()
    const camera = new THREE.PerspectiveCamera(60, 1, 0.1, 50)
    camera.position.z = 10

    const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: false })
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    renderer.setClearColor(0x000000, 0)
    mount.appendChild(renderer.domElement)

    // Particle cloud
    const positions = new Float32Array(COUNT * 3)
    const speeds = new Float32Array(COUNT)
    for (let i = 0; i < COUNT; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 24      // x
      positions[i * 3 + 1] = (Math.random() - 0.5) * 14  // y
      positions[i * 3 + 2] = (Math.random() - 0.5) * 6   // z
      speeds[i] = 0.15 + Math.random() * 0.35
    }
    const geometry = new THREE.BufferGeometry()
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3))

    const material = new THREE.PointsMaterial({
      color: new THREE.Color('#e8a23d'), // --primary gold, sRGB approx
      size: 0.06,
      transparent: true,
      opacity: 0.55,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
    const points = new THREE.Points(geometry, material)
    scene.add(points)

    const clock = new THREE.Clock()
    let raf = 0
    let running = true

    const resize = () => {
      const { clientWidth: w, clientHeight: h } = mount
      renderer.setSize(w, h, false)
      camera.aspect = w / Math.max(h, 1)
      camera.updateProjectionMatrix()
    }
    resize()
    const ro = new ResizeObserver(resize)
    ro.observe(mount)

    const tick = () => {
      if (!running) return
      const t = clock.getElapsedTime()
      const pos = geometry.attributes.position as THREE.BufferAttribute
      for (let i = 0; i < COUNT; i++) {
        // Slow rise with sinusoidal sway; wrap at top
        let y = pos.getY(i) + speeds[i] * 0.008
        if (y > 7) y = -7
        pos.setY(i, y)
        pos.setX(i, pos.getX(i) + Math.sin(t * 0.4 + i) * 0.0015)
      }
      pos.needsUpdate = true
      points.rotation.y = t * 0.01
      renderer.render(scene, camera)
      raf = requestAnimationFrame(tick)
    }

    // Pause when off-screen or tab hidden
    const io = new IntersectionObserver(([entry]) => {
      running = entry.isIntersecting && document.visibilityState === 'visible'
      if (running) { clock.start(); raf = requestAnimationFrame(tick) }
      else cancelAnimationFrame(raf)
    })
    io.observe(mount)
    const onVis = () => {
      running = document.visibilityState === 'visible'
      if (running) raf = requestAnimationFrame(tick)
      else cancelAnimationFrame(raf)
    }
    document.addEventListener('visibilitychange', onVis)

    raf = requestAnimationFrame(tick)

    return () => {
      cancelAnimationFrame(raf)
      io.disconnect()
      ro.disconnect()
      document.removeEventListener('visibilitychange', onVis)
      geometry.dispose()
      material.dispose()
      renderer.dispose()
      mount.removeChild(renderer.domElement)
    }
  }, [enabled])

  if (!enabled) return null
  return (
    <div
      ref={mountRef}
      aria-hidden
      className={cn('absolute inset-0 pointer-events-none', className)}
    />
  )
}

export default GoldDust
```

- [ ] **Step 2: Write `src/components/three/compass-loader.tsx`**

```tsx
'use client'

/**
 * CompassLoader — a small wireframe compass rose (ring + needle) that wobbles
 * toward "north" like a real compass settling. Used on the initial home load
 * and inside empty states. Falls back to a CSS ring spinner under reduced
 * motion or if WebGL is unavailable.
 */
import { useEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import { cn } from '@/lib/utils'

export function CompassLoader({
  size = 96,
  label,
  className,
}: {
  size?: number
  label?: string
  className?: string
}) {
  const mountRef = useRef<HTMLDivElement>(null)
  const [mode, setMode] = useState<'webgl' | 'css'>('css')

  useEffect(() => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (!reduce) setMode('webgl')
  }, [])

  useEffect(() => {
    if (mode !== 'webgl') return
    const mount = mountRef.current
    if (!mount) return

    let renderer: THREE.WebGLRenderer
    try {
      renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true })
    } catch {
      setMode('css')
      return
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    renderer.setSize(size, size, false)
    renderer.setClearColor(0x000000, 0)
    mount.appendChild(renderer.domElement)

    const scene = new THREE.Scene()
    const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 20)
    camera.position.z = 5

    const gold = new THREE.Color('#e8a23d')
    const teal = new THREE.Color('#2a8f95')

    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(1.5, 0.03, 8, 64),
      new THREE.MeshBasicMaterial({ color: gold, transparent: true, opacity: 0.85 }),
    )
    scene.add(ring)

    const needle = new THREE.Mesh(
      new THREE.ConeGeometry(0.12, 1.4, 4),
      new THREE.MeshBasicMaterial({ color: teal, transparent: true, opacity: 0.9 }),
    )
    needle.position.y = 0.35
    const needleGroup = new THREE.Group()
    needleGroup.add(needle)
    scene.add(needleGroup)

    const clock = new THREE.Clock()
    let raf = 0
    const tick = () => {
      const t = clock.getElapsedTime()
      // Compass settle: damped wobble around north
      needleGroup.rotation.z = Math.sin(t * 2.2) * 0.5 * Math.exp(-((t % 4) * 0.6))
      ring.rotation.x = Math.sin(t * 0.5) * 0.25
      ring.rotation.y = t * 0.4
      renderer.render(scene, camera)
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)

    return () => {
      cancelAnimationFrame(raf)
      ring.geometry.dispose()
      ;(ring.material as THREE.Material).dispose()
      needle.geometry.dispose()
      ;(needle.material as THREE.Material).dispose()
      renderer.dispose()
      mount.removeChild(renderer.domElement)
    }
  }, [mode, size])

  return (
    <div className={cn('flex flex-col items-center gap-3', className)} role="status">
      {mode === 'webgl' ? (
        <div ref={mountRef} style={{ width: size, height: size }} aria-hidden />
      ) : (
        <div
          aria-hidden
          style={{ width: size * 0.6, height: size * 0.6 }}
          className="rounded-full border-2 border-muted border-t-primary animate-spin"
        />
      )}
      {label && <p className="text-body-sm text-muted-foreground">{label}</p>}
      <span className="sr-only">{label ?? 'Loading'}</span>
    </div>
  )
}

export default CompassLoader
```

- [ ] **Step 3: Lint + smoke check**

Run: `bun run lint` → pass. Temporarily drop `<CompassLoader label="Charting a course" />` into `page.tsx`'s loading branch in the dev server to confirm rendering, then leave it (Task 10 formalizes this).

- [ ] **Step 4: Commit**

```bash
git add src/components/three
git commit -m "feat(three): gold-dust ambient layer and compass loader with a11y/perf guards"
```

---

## Task 4: Topbar Recomposition

**Files:**
- Modify: `src/components/topbar.tsx`

**Interfaces:**
- Consumes: `MOTION`, `prefersReducedMotion` from `src/lib/motion.ts` (Task 2); `.lantern-sweep` utilities (Task 1).
- Preserves: all `useUIStore` calls, NAV items/labels/hrefs, all aria-labels, 68px height.

**Design spec:**
1. **Kill the scroll listener** (`topbar.tsx:26-31`, banned by taste-skill 5.D). Replace with a 1px sentinel `<div>` rendered by `AppShell`-independent trick: the header observes a sentinel placed via `position:absolute; top:0` inside the header's own portal-free DOM. Concretely: render `<div ref={sentinelRef} aria-hidden className="absolute top-0 h-px w-px" />` as the header's previous sibling is not possible from inside the component, so instead observe `document.body` scroll via IntersectionObserver on a sentinel the component itself appends: simplest correct implementation below.
2. **At rest** the bar is fully transparent (`bg-transparent`, no border) so the hero backdrop runs behind it; **scrolled** it gains `bg-background/85 backdrop-blur-lg border-b border-border/60 shadow-lg shadow-black/20`. Transition via `transition-colors duration-300`.
3. **Wordmark lantern sweep:** wrap the `Corsayer` span with `lantern-sweep lantern-sweep-run` so the gold light crosses it once on load.
4. **Nav active underline:** each nav Button gets a `relative` wrapper with an `<span aria-hidden className="nav-ink absolute -bottom-0.5 left-3 right-3 h-px bg-primary origin-left scale-x-0" />`; on hover/focus, scale to 1 via CSS (`group-hover:scale-x-100 transition-transform duration-300`). Pure CSS, no JS.

- [ ] **Step 1: Replace the scroll listener with an IntersectionObserver sentinel**

Replace lines 24-31 of `topbar.tsx` with:

```tsx
  const [scrolled, setScrolled] = useState(false)
  const sentinelRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    // Sentinel injected at the very top of <body>; when it leaves the viewport
    // the page has scrolled. Replaces the banned window scroll listener.
    const sentinel = document.createElement('div')
    sentinel.setAttribute('aria-hidden', 'true')
    sentinel.style.cssText = 'position:absolute;top:0;left:0;height:1px;width:1px;pointer-events:none;'
    document.body.prepend(sentinel)
    sentinelRef.current = sentinel
    const io = new IntersectionObserver(([entry]) => setScrolled(!entry.isIntersecting))
    io.observe(sentinel)
    return () => { io.disconnect(); sentinel.remove() }
  }, [])
```

Add `useRef` to the react import.

- [ ] **Step 2: Transparent-at-rest header classes**

Replace the `<header className={...}>` block:

```tsx
    <header
      className={cn(
        'fixed top-0 inset-x-0 h-[68px] z-50 transition-colors duration-300',
        scrolled
          ? 'bg-background/85 backdrop-blur-lg border-b border-border/60 shadow-lg shadow-black/20'
          : 'bg-transparent border-b border-transparent',
      )}
    >
```

Note: the mobile nav drawer (line 136) must keep its own solid background — it already has `bg-background/95`, unchanged.

- [ ] **Step 3: Wordmark sweep + display font**

```tsx
        <Link href="/" className="flex items-center gap-2 group shrink-0">
          <span className="relative flex size-9 items-center justify-center rounded-lg bg-gradient-to-br from-primary to-accent shadow-gold">
            <Compass className="size-5 text-primary-foreground" strokeWidth={2.2} />
          </span>
          <span className="font-display text-h4 font-semibold tracking-tight hidden sm:inline lantern-sweep lantern-sweep-run">
            <span className="text-gradient-gold">Corsayer</span>
          </span>
        </Link>
```

- [ ] **Step 4: Nav hover underline**

Replace the desktop nav map body:

```tsx
          {NAV.map((item) => (
            <Button
              key={item.key}
              variant="ghost"
              size="sm"
              asChild
              className="group relative rounded-full px-3 text-body-sm font-medium hover:bg-white/5"
            >
              <Link href={item.href}>
                <item.icon className="size-4 mr-1.5" />
                {item.label}
                <span
                  aria-hidden
                  className="absolute -bottom-px left-3 right-3 h-px bg-primary origin-left scale-x-0 group-hover:scale-x-100 group-focus-visible:scale-x-100 transition-transform duration-300"
                />
              </Link>
            </Button>
          ))}
```

- [ ] **Step 5: Verify**

`bun run lint` → pass. Dev check: bar transparent over hero, solid after scrolling 1px, sweep plays once, underlines animate, reduced-motion shows no sweep (drawer/search/all buttons unchanged).

- [ ] **Step 6: Commit**

```bash
git add src/components/topbar.tsx
git commit -m "feat(topbar): transparent-at-rest glass bar, IO scroll sentinel, lantern wordmark, nav underlines"
```

---

## Task 5: Hero Recomposition (the centerpiece)

**Files:**
- Modify: `src/components/hero-banner.tsx`

**Interfaces:**
- Consumes: `revealChildren`, `crossfadeIn`, `prefersReducedMotion` (Task 2); `GoldDust` via `next/dynamic` (Task 3).
- Preserves: `HeroSlide` interface, `openPlayer`/`openTitleDetail` wiring, trailer iframe behavior (3s delay, mute toggle), `HeroWatchlistButton` logic verbatim, `id="home"` anchor, `HeroSkeleton` export.

**Design spec (taste-skill hero discipline + gpt-taste cinematic rules):**
1. Height rises to `h-[78vh] min-h-[480px] max-h-[900px]` — the hero is the thesis. Content stays bottom-left (asymmetric, ANTI-CENTER at VARIANCE 6). Title ≤ 2 lines enforced with `line-clamp-2 max-w-3xl`.
2. **Ken-burns backdrop:** the `<Image>` wrapper gets a slow scale 1.0 → 1.06 over the slide's 10s lifetime (CSS keyframe, `transform` only, gated by `prefers-reduced-motion`).
3. **Entrance choreography:** on mount and on each slide change, the content column (`badges`, `title`, `overview`, `CTAs`) plays `revealChildren` (y: 24, stagger 90ms). The backdrop crossfades via `crossfadeIn`.
4. **Gold dust:** `<GoldDust />` layered between scrims and content, `next/dynamic(() => import('@/components/three/gold-dust'), { ssr: false })`.
5. **Progress indicators:** replace static pills with timed bars — each indicator is a 2px track (`w-8 bg-white/20`); the active one contains a gold fill that animates `scaleX 0 → 1` over 10s (CSS animation synced to the same 10_000ms the `setInterval` uses; restart via `key={idx}`). Functional motion: it tells the user when the slide advances (taste-skill "motion must be motivated": state transition).
6. Title gets `font-display`; overview stays `line-clamp-3 max-w-xl`.

- [ ] **Step 1: Add imports and dynamic GoldDust at the top of `hero-banner.tsx`**

```tsx
import dynamic from 'next/dynamic'
import { useRef } from 'react'
import { revealChildren, crossfadeIn } from '@/lib/motion'

const GoldDust = dynamic(() => import('@/components/three/gold-dust'), { ssr: false })
```

(merge `useRef` into the existing react import)

- [ ] **Step 2: Add ken-burns + indicator keyframes to `globals.css` `@layer utilities`**

```css
  /* Hero ken-burns — slow push-in over a slide's 10s life */
  @keyframes ken-burns {
    from { transform: scale(1); }
    to { transform: scale(1.06); }
  }
  @media (prefers-reduced-motion: no-preference) {
    .animate-ken-burns { animation: ken-burns 10s linear both; }
  }
  /* Hero slide progress fill */
  @keyframes slide-progress {
    from { transform: scaleX(0); }
    to { transform: scaleX(1); }
  }
  @media (prefers-reduced-motion: no-preference) {
    .animate-slide-progress {
      animation: slide-progress 10s linear both;
      transform-origin: left;
    }
  }
```

- [ ] **Step 3: Choreograph the content column**

Inside `HeroBanner`, add refs and effects:

```tsx
  const contentRef = useRef<HTMLDivElement>(null)

  // Entrance + per-slide re-entrance choreography
  useEffect(() => {
    if (contentRef.current) revealChildren(contentRef.current, { y: 24, staggerMs: 90 })
  }, [idx])
```

Attach `ref={contentRef}` to the existing `<div className="max-w-2xl">` content column and `key={idx}` to it so children re-render per slide. In `HeroBackdrop`, call `crossfadeIn` on the wrapper div via a ref in a mount effect.

- [ ] **Step 4: Layer the section**

New section structure (content shown compressed here; implementer writes the full file — the badge row, CTAs, and `HeroWatchlistButton` bodies are copied verbatim from the current file):

```tsx
    <section
      id="home"
      className="relative h-[78vh] min-h-[480px] max-h-[900px] w-full overflow-hidden scroll-mt-[68px]"
    >
      <HeroBackdrop key={idx} slide={slide} />

      <div className="absolute inset-0 scrim-left pointer-events-none" />
      <div className="absolute inset-0 scrim-bottom pointer-events-none" />

      {/* Signature: lantern dust drifting in the dark, behind the copy */}
      <GoldDust />

      <div className="relative h-full flex items-end pb-12 sm:pb-16 lg:pb-20 px-4 sm:px-6 lg:px-12 max-w-screen-2xl mx-auto">
        <div ref={contentRef} key={idx} className="max-w-3xl">
          {/* badges row — unchanged from current file */}
          <h1 className="font-display text-display font-bold tracking-tight text-white mb-4 drop-shadow-2xl line-clamp-2">
            {slide.title}
          </h1>
          {/* overview — unchanged */}
          {/* CTA row — unchanged (Play Now / More Info / HeroWatchlistButton) */}

          {slides.length > 1 && (
            <div className="flex items-center gap-1.5 mt-8">
              {slides.map((_, i) => (
                <button
                  key={i}
                  onClick={() => setIdx(i)}
                  className="relative h-0.5 w-8 rounded-full bg-white/20 overflow-hidden"
                  aria-label={`Go to slide ${i + 1}`}
                >
                  {i === idx && (
                    <span key={idx} className="absolute inset-0 bg-primary animate-slide-progress" />
                  )}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
```

In `HeroBackdrop`, add `animate-ken-burns` to the backdrop `<Image>` className and remove the flat `bg-black/20` overlay div (the two scrims carry readability; verify text contrast visually — if any slide is too bright, re-add as `bg-black/15`).

- [ ] **Step 5: Verify**

Dev check: staggered text entrance on load and on every slide change; gold dust drifts on desktop, absent on mobile emulation and reduced-motion; indicator fills over exactly one slide cycle; trailer + mute + watchlist behaviors identical; title never exceeds 2 lines (test with a long title like "The Lord of the Rings: The Return of the King").

- [ ] **Step 6: Commit**

```bash
git add src/components/hero-banner.tsx src/app/globals.css
git commit -m "feat(hero): cinematic recomposition with entrance choreography, ken-burns, gold dust, timed indicators"
```

---

## Task 6: Poster Card v2 (tilt + glint)

**Files:**
- Create: `src/hooks/use-tilt.ts`
- Modify: `src/components/poster-card.tsx`

**Interfaces:**
- Produces: `useTilt<T>(maxDeg?) => RefObject<T | null>` — sets `--tilt-x`, `--tilt-y`, `--glare-x`, `--glare-y` custom properties on the element from pointer position. No React state (taste-skill 3.B).
- Preserves: all props, watchlist toggle, click/keyboard handlers, badges, progress bar, `PosterCardSkeleton`.

- [ ] **Step 1: Write `src/hooks/use-tilt.ts`**

```ts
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
```

- [ ] **Step 2: Add tilt/glare CSS to `globals.css` `@layer utilities`**

```css
  /* Poster tilt (consumed by use-tilt hook) */
  .tilt-card {
    transform: perspective(800px) rotateX(var(--tilt-x, 0deg)) rotateY(var(--tilt-y, 0deg));
    transform-style: preserve-3d;
    transition: transform 0.15s ease-out;
    will-change: transform;
  }
  .tilt-glare {
    position: absolute;
    inset: 0;
    pointer-events: none;
    opacity: 0;
    transition: opacity 0.25s ease-out;
    background: radial-gradient(
      circle at var(--glare-x, 50%) var(--glare-y, 50%),
      oklch(0.9 0.1 85 / 0.16),
      transparent 55%
    );
  }
  .group:hover .tilt-glare { opacity: 1; }
```

- [ ] **Step 3: Wire into `poster-card.tsx`**

- Import `useTilt`, call `const tiltRef = useTilt<HTMLDivElement>(6)` in `PosterCard`.
- On the root card `div`: add `ref={tiltRef}` and `tilt-card` to the className; change `hover:scale-[1.03]` to `hover:scale-[1.02]` (tilt supplies the depth now) and `duration-150` to `duration-200`.
- Inside the `aspect-poster` wrapper, add as last child: `<div aria-hidden className="tilt-glare rounded-xl" />`.
- Poster image hover zoom `group-hover:scale-110` softens to `group-hover:scale-105 duration-500` (calmer, premium).
- Title strip: title becomes `font-medium` at `text-body-sm` with `leading-snug` (unchanged size), year row unchanged.

- [ ] **Step 4: Verify**

Dev check: cards tilt toward the pointer with a warm glint following it; no tilt on touch emulation/reduced motion; watchlist toggle, play overlay, rating badge, progress bar all still work; keyboard focus ring intact.

- [ ] **Step 5: Commit**

```bash
git add src/hooks/use-tilt.ts src/components/poster-card.tsx src/app/globals.css
git commit -m "feat(cards): pointer-tracked tilt with lantern glint on poster cards"
```

---

## Task 7: Carousel v2

**Files:**
- Modify: `src/components/carousel.tsx`

**Interfaces:**
- Consumes: `useReveal` (Task 2), `.fade-x` (Task 1).
- Preserves: `CarouselItem` type, `CarouselRow`/`PosterGrid` props, `sectionId` anchors, scroll-by logic.

**Design spec:**
1. Track gets `fade-x` mask so rows dissolve at the edges instead of clipping.
2. First-view reveal: wrap the track with `useReveal` (y: 16, stagger 40ms) — posters cascade in as each row enters the viewport.
3. Header: title keeps icon; add item count as quiet meta (`<span className="text-caption text-muted-foreground font-mono">{items.length}</span>`); arrows become `opacity-0 group-hover/row:opacity-100 focus-visible:opacity-100 transition-opacity` (section gets `group/row`) so chrome only appears when wanted. Arrows keep their aria-labels and stay keyboard-focusable (`focus-visible:opacity-100` makes them appear on tab).
4. Snap: `scrollSnapType` stays `x proximity` on desktop; each item gets `scroll-snap-align: start` via `snap-start` class.

- [ ] **Step 1: Implement all four changes in `carousel.tsx`**

Key diff regions:

```tsx
  const trackRef = useReveal<HTMLDivElement>({ y: 16, staggerMs: 40 })
```

```tsx
    <section id={sectionId} className="group/row relative scroll-mt-[88px]">
      <div className="flex items-center justify-between mb-3 px-4 sm:px-6 lg:px-8 max-w-screen-2xl mx-auto">
        <div className="flex items-baseline gap-2.5">
          {icon}
          <h2 className="font-display text-h3 font-semibold tracking-tight">{title}</h2>
          <span className="text-caption text-muted-foreground font-mono">{items.length}</span>
        </div>
        <div className="flex items-center gap-1 opacity-0 group-hover/row:opacity-100 focus-within:opacity-100 transition-opacity duration-200">
          {/* both arrow Buttons unchanged */}
        </div>
      </div>

      <div
        ref={trackRef}
        className="fade-x flex gap-3 sm:gap-4 overflow-x-auto scrollbar-hide px-4 sm:px-6 lg:px-8 max-w-screen-2xl mx-auto pb-2"
        style={{ scrollSnapType: 'x proximity' }}
      >
        {/* items: each wrapper div gains `snap-start` */}
      </div>
    </section>
```

Note: `useReveal` targets the track's children (the poster wrappers) — loading skeletons render before data, so the reveal ref must only attach when `!loading` (`ref={loading ? undefined : trackRef}`).

- [ ] **Step 2: Verify**

Dev check: rows fade at edges; posters cascade on first scroll-into-view; arrows appear on row hover and on keyboard focus; count renders; anchors (`/#movies` etc.) still scroll correctly.

- [ ] **Step 3: Commit**

```bash
git add src/components/carousel.tsx
git commit -m "feat(carousel): edge fades, first-view cascade, quiet hover chrome"
```

---

## Task 8: Overlay Consistency Pass (detail dialog, modals, palette, settings)

**Files:**
- Modify: `src/components/title-detail-dialog.tsx`, `src/components/person-detail-dialog.tsx`, `src/components/watchlist-modal.tsx`, `src/components/history-modal.tsx`, `src/components/browse-modal.tsx`, `src/components/command-palette.tsx`, `src/components/settings-sheet.tsx`

**Interfaces:**
- Consumes: `revealChildren` (Task 2). No prop/store changes anywhere.

**Design spec — one rule set applied to all seven surfaces:**
1. **Shape lock:** every overlay shell is `rounded-3xl` (sheet: `rounded-l-3xl`); internal cards `rounded-xl`; interactive chips/buttons `rounded-full`. Audit each file and correct strays.
2. **Glass lock:** overlay shells use the existing `.glass-strong` utility + `border border-border/60`; remove any ad-hoc `bg-black/x backdrop-blur` combos in shells (contextual chips over imagery keep theirs).
3. **Entrance:** each dialog's main content container plays `revealChildren(el, { y: 12, staggerMs: 50 })` once when its data finishes loading (in the existing `useEffect`/query-success paths — for `title-detail-dialog.tsx` attach to the metadata column, not the backdrop).
4. **Detail dialog hero:** backdrop area gets the same `scrim-bottom` treatment as the main hero + `font-display text-h1` title; season pills, cast row cards, and recommendation grid inherit Task 6's poster card automatically.
5. **Focus visibility:** every interactive element in these files must show `focus-visible:ring-2 focus-visible:ring-ring` — audit and add where missing (a11y regression guard, taste-skill 11.C).
6. **Copy audit while in each file:** replace any visible `—`/`·`-spam per Global Constraints (the poster-card meta `·` separator is allowed: 1 per line).

- [ ] **Step 1:** Apply the rule set to `title-detail-dialog.tsx` (largest surface first). Verify trailer, gallery lightbox arrows, season picker, share button all work.
- [ ] **Step 2:** Apply to `watchlist-modal.tsx`, `history-modal.tsx`, `browse-modal.tsx` (grids inherit new cards; check empty states).
- [ ] **Step 3:** Apply to `person-detail-dialog.tsx`, `command-palette.tsx`, `settings-sheet.tsx`. The settings sheet is 1238 lines of forms: shape/focus audit only, no layout changes.
- [ ] **Step 4:** `bun run lint` + full dev click-through of all seven overlays (open, interact, Escape-close, keyboard nav).
- [ ] **Step 5: Commit**

```bash
git add src/components/*.tsx
git commit -m "refactor(overlays): unified glass/shape/focus system with entrance choreography"
```

---

## Task 9: Footer + CTA Strip Recomposition

**Files:**
- Modify: `src/components/footer.tsx`, `src/components/footer-links.tsx` (read first; keep link data), `src/app/page.tsx` (CTA strip section only)

**Design spec:**
1. **CTA strip (`page.tsx:218-246`):** keep the copy and the single `Configure sources` CTA (no duplicate-intent CTAs) but recompose as an asymmetric split: left column copy (unchanged text), right column a quiet visual — the compass mark at large scale (`Compass` icon, `size-40`, `text-primary/10`, slow CSS rotation 60s linear, paused under reduced motion). Remove both decorative blur blobs. Border becomes `border-primary/15`; background `bg-card` flat (taste-skill 4.4: cards only when hierarchy demands — this one does, it is the page's single conversion moment).
2. **Footer:** three-zone composition: (a) brand block: mark + one-line description; (b) link columns from `footer-links.tsx` unchanged; (c) bottom strip: legal line + keyboard-shortcut hint (`Press ? for shortcuts`, wired to existing shortcuts dialog store action if exported, else static text). A single hairline `border-t border-border/40` separates zones. `useReveal` on the footer root.
3. Zero em-dashes, zero decorative dots in all copy touched.

- [ ] **Step 1:** Read `footer.tsx` + `footer-links.tsx` fully, then recompose per spec.
- [ ] **Step 2:** Recompose the CTA strip in `page.tsx`.
- [ ] **Step 3:** Verify + commit:

```bash
git add src/components/footer.tsx src/components/footer-links.tsx src/app/page.tsx
git commit -m "feat(footer,cta): asymmetric CTA recomposition and three-zone footer"
```

---

## Task 10: Loading & Empty States (compass everywhere)

**Files:**
- Modify: `src/app/page.tsx` (loading branch), `src/components/empty-state-prompt.tsx`

**Interfaces:**
- Consumes: `CompassLoader` via `next/dynamic` `{ ssr: false }` (Task 3).

- [ ] **Step 1:** `page.tsx` loading branch: keep the skeleton rows (shape-matched loaders are correct per taste-skill 4.5) but replace the bare `HeroSkeleton` interior with a centered `<CompassLoader size={110} label="Charting your course" />` over the shimmer.
- [ ] **Step 2:** `empty-state-prompt.tsx`: replace the plain icon circle with `<CompassLoader size={72} />` (webgl mode only when motion allowed; its built-in CSS fallback covers the rest) above the existing title/description/action. Keep props identical.
- [ ] **Step 3:** Error state in `page.tsx` (lines 71-85): keep copy, add the compass in CSS-fallback mode by passing nothing (it self-selects), title gets `font-display`.
- [ ] **Step 4:** Verify (throttle network to see loading; clear history to see empty states) + commit:

```bash
git add src/app/page.tssx src/components/empty-state-prompt.tsx
git commit -m "feat(states): compass loader across loading, empty, and error states"
```

(fix the typo: `src/app/page.tsx`)

---

## Task 11: Page Assembly + Reveal Wiring

**Files:**
- Modify: `src/app/page.tsx`

**Design spec:** section rhythm. The home page is 12+ carousel rows of identical layout — acceptable for a media library (rows ARE the product), but the page gains rhythm markers:
1. Vertical spacing scale: `space-y-12` becomes `space-y-14`; the CTA strip and people row get `py-4` breathing room.
2. `GenreChipsRow` and `PeopleRow` act as the layout-family breaks between poster rows (they already exist — confirm their styling matches the new type scale, adjust headers to `font-display text-h3`).
3. Every `CarouselRow` already self-reveals (Task 7) — no extra wiring needed here; confirm no double-reveal.

- [ ] **Step 1:** Apply spacing + header-font changes; read `genre-chips-row.tsx` and `people-row.tsx` and align their headers/chips to the type scale and shape lock (`rounded-full` chips).
- [ ] **Step 2:** Verify full-page scroll feel + commit:

```bash
git add src/app/page.tsx src/components/genre-chips-row.tsx src/components/people-row.tsx
git commit -m "feat(home): section rhythm, aligned row headers, breathing room"
```

---

## Task 12: Pre-Flight Audit + Build Gate (taste-skill Section 14)

**Files:** none created; fixes land wherever the audit finds violations.

- [ ] **Step 1: Mechanical sweeps**

```bash
# Em-dash / en-dash ban (visible strings)
grep -rn "—\|–" src/components src/app --include="*.tsx" | grep -v "^\s*//"
# Banned scroll listeners
grep -rn "addEventListener('scroll'\|addEventListener(\"scroll\"" src
# Undefined utility check — every custom class must now exist
grep -rno "text-display\|text-h[1-4]\|text-body-lg\|text-body-sm\|text-caption\|font-display" src --include="*.tsx" | wc -l   # count only, all defined in Task 1
```

Expected: zero matches for the first two greps. Fix any stragglers.

- [ ] **Step 2: Checklist run** (each verified in the running app)

- Theme lock: no oklch value changed (`git diff --stat` on globals.css shows additions only in utility blocks)
- Shape lock: pills full / cards xl / modals 3xl everywhere
- Color lock: gold primary + teal accent only; no new hues introduced
- Button contrast: gold-on-charcoal and charcoal-on-gold both ≥ WCAG AA (existing tokens already pass; verify new glare/scrim layers don't sit over text)
- Reduced motion: with OS setting on — no dust, no tilt, no sweeps, no ken-burns, no reveals (content fully visible), CSS spinner fallback
- Mobile (375px): no dust, no tilt, single-column collapse, no horizontal scrollbar
- Both themes: light mode (settings toggle) renders correctly on all touched surfaces
- Keyboard: tab through topbar → hero CTAs → a carousel (arrows reachable) → open/close each overlay
- `useEffect` cleanup: every animation/observer effect returns a cleanup (re-read Tasks 2-6 code)

- [ ] **Step 3: Performance check**

Run `bun run build` → must succeed. In dev tools: confirm `gold-dust` and `compass-loader` chunks are lazy (network tab shows them loading after first paint); Lighthouse run on `/` targeting LCP < 2.5s (hero image is `priority`, dust loads after), CLS < 0.1 (skeletons shape-matched).

- [ ] **Step 4: Final commit**

```bash
git add -A
git commit -m "chore(design): pre-flight audit fixes and build verification"
```

---

## Self-Review (performed while writing)

1. **Spec coverage:** theme preserved (Global Constraints); anime.js used (Tasks 2, 4, 5, 7, 8); three.js used per user's three placements — hero ambience (T5), loading/empty (T10), tilt delivered CSS-first as agreed (T6); Astryx evaluated with a verdict (Design Read); "whole frontend" covered: topbar, hero, cards, carousels, all 7 overlays, footer, CTA, states, page assembly.
2. **Placeholder scan:** all foundation files (Tasks 1-3, 6) carry complete code; recomposition tasks carry exact diff regions plus explicit "copied verbatim" pointers to existing code — no TBDs.
3. **Type consistency:** `revealChildren(el, {y, delay, staggerMs})`, `useReveal({y, staggerMs, amount})`, `useTilt(maxDeg)`, `<GoldDust className?>`, `<CompassLoader size? label? className?>` — names match across all consuming tasks.
4. **Known risk flags for implementers:** anime.js v4 import surface is `animate`, `stagger` from `'animejs'` (v4 API — do not use v3's `anime()` default export). Three.js color values are sRGB approximations of the oklch tokens; if the gold reads wrong on wide-gamut displays, sample the computed `--primary` at runtime instead.
