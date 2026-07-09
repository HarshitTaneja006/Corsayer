'use client'

/**
 * GoldDust - ambient lantern-light particle drift for the hero.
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
    // eslint-disable-next-line react-hooks/set-state-in-effect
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
