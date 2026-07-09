'use client'

/**
 * CompassLoader - a small wireframe compass rose (ring + needle) that wobbles
 * toward "north" like a real compass settling. Used on the initial home load
 * and inside empty states. Falls back to a CSS ring spinner under reduced
 * motion or if WebGL is unavailable.
 */
import { useEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import { cn } from '@/lib/utils'
import { prefersReducedMotion } from '@/lib/motion'

export function CompassLoader({
  size = 96,
  label,
  className,
  status = true,
}: {
  size?: number
  label?: string
  className?: string
  status?: boolean
}) {
  const mountRef = useRef<HTMLDivElement>(null)
  const [mode, setMode] = useState<'webgl' | 'css'>('css')

  useEffect(() => {
    if (!prefersReducedMotion()) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setMode('webgl')
    }
  }, [])

  useEffect(() => {
    if (mode !== 'webgl') return
    const mount = mountRef.current
    if (!mount) return

    let renderer: THREE.WebGLRenderer
    try {
      renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true })
    } catch {
      // eslint-disable-next-line react-hooks/set-state-in-effect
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
    <div className={cn('flex flex-col items-center gap-3', className)} role={status ? 'status' : undefined} aria-hidden={status ? undefined : true}>
      {mode === 'webgl' ? (
        <div ref={mountRef} style={{ width: size, height: size }} aria-hidden />
      ) : (
        <div
          aria-hidden
          style={{ width: size * 0.6, height: size * 0.6 }}
          className={cn(
            'rounded-full border-2 border-muted border-t-primary',
            prefersReducedMotion() ? 'animate-none' : 'animate-spin',
          )}
        />
      )}
      {status && label && <p className="text-body-sm text-muted-foreground">{label}</p>}
      {status && <span className="sr-only">{label ?? 'Loading'}</span>}
    </div>
  )
}

export default CompassLoader
