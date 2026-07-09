'use client'

/**
 * CompassLoader - a compact compass instrument with a tuned WebGL dial and a
 * CSS family fallback. Used on the initial home load and in empty states.
 */
import { useEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import { CompassMark } from '@/components/compass-mark'
import { prefersReducedMotion } from '@/lib/motion'
import { cn } from '@/lib/utils'

function readRootColor(rootStyles: CSSStyleDeclaration, name: string, fallback: string) {
  return rootStyles.getPropertyValue(name).trim() || fallback
}

function canvasSafeColor(rawColor: string, fallback: string) {
  if (typeof document === 'undefined') return fallback

  const canvas = document.createElement('canvas')
  const context = canvas.getContext('2d')
  if (!context) return fallback

  context.fillStyle = fallback
  context.fillStyle = rawColor
  return context.fillStyle
}

function getThemePalette() {
  if (typeof document === 'undefined') {
    return {
      primary: 'rgb(210, 168, 97)',
      accent: 'rgb(58, 179, 170)',
      border: 'rgb(73, 82, 100)',
      background: 'rgb(14, 17, 23)',
      card: 'rgb(22, 27, 34)',
      foreground: 'rgb(236, 239, 244)',
      glowWarm: 'rgb(196, 146, 65)',
      glowCool: 'rgb(34, 138, 146)',
    }
  }

  const rootStyles = getComputedStyle(document.documentElement)
  return {
    primary: canvasSafeColor(
      readRootColor(rootStyles, '--primary', readRootColor(rootStyles, '--gold-glow', 'rgb(210, 168, 97)')),
      'rgb(210, 168, 97)',
    ),
    accent: canvasSafeColor(
      readRootColor(rootStyles, '--accent', readRootColor(rootStyles, '--teal-glow', 'rgb(58, 179, 170)')),
      'rgb(58, 179, 170)',
    ),
    border: canvasSafeColor(readRootColor(rootStyles, '--border', 'rgb(73, 82, 100)'), 'rgb(73, 82, 100)'),
    background: canvasSafeColor(readRootColor(rootStyles, '--background', 'rgb(14, 17, 23)'), 'rgb(14, 17, 23)'),
    card: canvasSafeColor(readRootColor(rootStyles, '--card', 'rgb(22, 27, 34)'), 'rgb(22, 27, 34)'),
    foreground: canvasSafeColor(readRootColor(rootStyles, '--foreground', 'rgb(236, 239, 244)'), 'rgb(236, 239, 244)'),
    glowWarm: canvasSafeColor(
      readRootColor(rootStyles, '--gold-glow', readRootColor(rootStyles, '--primary', 'rgb(196, 146, 65)')),
      'rgb(196, 146, 65)',
    ),
    glowCool: canvasSafeColor(
      readRootColor(rootStyles, '--teal-glow', readRootColor(rootStyles, '--accent', 'rgb(34, 138, 146)')),
      'rgb(34, 138, 146)',
    ),
  }
}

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

    const palette = getThemePalette()
    const disposables: Array<THREE.BufferGeometry | THREE.Material> = []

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
    renderer.outputColorSpace = THREE.SRGBColorSpace
    mount.appendChild(renderer.domElement)

    const scene = new THREE.Scene()
    const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 20)
    camera.position.set(0, 0.06, 5.4)

    const ambient = new THREE.AmbientLight(palette.foreground, 1.55)
    scene.add(ambient)

    const keyLight = new THREE.DirectionalLight(palette.foreground, 1.6)
    keyLight.position.set(2.2, 3.5, 5.5)
    scene.add(keyLight)

    const rimLight = new THREE.DirectionalLight(palette.glowWarm, 0.8)
    rimLight.position.set(-3.2, -1.8, 4.5)
    scene.add(rimLight)

    const dial = new THREE.Group()
    dial.rotation.set(-0.42, 0.2, -0.14)
    scene.add(dial)

    const shell = new THREE.Mesh(
      new THREE.CylinderGeometry(1.68, 1.74, 0.16, 64, 1, false),
      new THREE.MeshStandardMaterial({
        color: palette.card,
        metalness: 0.45,
        roughness: 0.52,
        transparent: true,
        opacity: 0.92,
      }),
    )
    shell.rotation.x = Math.PI / 2
    shell.position.z = -0.12
    dial.add(shell)
    disposables.push(shell.geometry, shell.material)

    const face = new THREE.Mesh(
      new THREE.CylinderGeometry(1.38, 1.38, 0.08, 64, 1, false),
      new THREE.MeshStandardMaterial({
        color: palette.background,
        metalness: 0.2,
        roughness: 0.72,
        transparent: true,
        opacity: 0.88,
      }),
    )
    face.rotation.x = Math.PI / 2
    face.position.z = -0.02
    dial.add(face)
    disposables.push(face.geometry, face.material)

    const outerRing = new THREE.Mesh(
      new THREE.TorusGeometry(1.46, 0.09, 20, 96),
      new THREE.MeshStandardMaterial({
        color: palette.primary,
        emissive: palette.glowWarm,
        emissiveIntensity: 0.16,
        metalness: 0.82,
        roughness: 0.28,
        transparent: true,
        opacity: 0.9,
      }),
    )
    outerRing.rotation.x = Math.PI / 2
    outerRing.position.z = 0.02
    dial.add(outerRing)
    disposables.push(outerRing.geometry, outerRing.material)

    const innerRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.98, 0.04, 16, 96),
      new THREE.MeshStandardMaterial({
        color: palette.border,
        emissive: palette.foreground,
        emissiveIntensity: 0.04,
        metalness: 0.4,
        roughness: 0.62,
        transparent: true,
        opacity: 0.9,
      }),
    )
    innerRing.rotation.x = Math.PI / 2
    innerRing.position.z = 0.06
    dial.add(innerRing)
    disposables.push(innerRing.geometry, innerRing.material)

    Array.from({ length: 12 }, (_, index) => index * (Math.PI / 6)).forEach((angle, index) => {
      const majorTick = index % 3 === 0
      const tick = new THREE.Mesh(
        new THREE.BoxGeometry(0.07, majorTick ? 0.3 : 0.18, 0.05),
        new THREE.MeshStandardMaterial({
          color: majorTick ? palette.primary : palette.border,
          emissive: majorTick ? palette.glowWarm : palette.foreground,
          emissiveIntensity: majorTick ? 0.1 : 0.03,
          metalness: 0.28,
          roughness: 0.64,
          transparent: true,
          opacity: majorTick ? 0.92 : 0.7,
        }),
      )
      tick.position.set(Math.sin(angle) * 1.18, Math.cos(angle) * 1.18, 0.09)
      tick.rotation.z = -angle
      tick.rotation.y = 0.08
      dial.add(tick)
      disposables.push(tick.geometry, tick.material)
    })

    const needleGroup = new THREE.Group()
    needleGroup.rotation.z = 0.42
    needleGroup.position.z = 0.18
    dial.add(needleGroup)

    const needleShaft = new THREE.Mesh(
      new THREE.BoxGeometry(0.12, 1.02, 0.06),
      new THREE.MeshStandardMaterial({
        color: palette.accent,
        emissive: palette.glowCool,
        emissiveIntensity: 0.2,
        metalness: 0.34,
        roughness: 0.34,
      }),
    )
    needleShaft.position.y = 0.14
    needleGroup.add(needleShaft)
    disposables.push(needleShaft.geometry, needleShaft.material)

    const needleTip = new THREE.Mesh(
      new THREE.ConeGeometry(0.12, 0.24, 4),
      new THREE.MeshStandardMaterial({
        color: palette.accent,
        emissive: palette.glowCool,
        emissiveIntensity: 0.24,
        metalness: 0.3,
        roughness: 0.28,
      }),
    )
    needleTip.position.y = 0.74
    needleTip.rotation.z = Math.PI
    needleGroup.add(needleTip)
    disposables.push(needleTip.geometry, needleTip.material)

    const needleTail = new THREE.Mesh(
      new THREE.ConeGeometry(0.08, 0.18, 4),
      new THREE.MeshStandardMaterial({
        color: palette.border,
        emissive: palette.foreground,
        emissiveIntensity: 0.05,
        metalness: 0.22,
        roughness: 0.56,
      }),
    )
    needleTail.position.y = -0.52
    needleGroup.add(needleTail)
    disposables.push(needleTail.geometry, needleTail.material)

    const centerCap = new THREE.Mesh(
      new THREE.CylinderGeometry(0.13, 0.16, 0.12, 28, 1, false),
      new THREE.MeshStandardMaterial({
        color: palette.glowWarm,
        emissive: palette.primary,
        emissiveIntensity: 0.24,
        metalness: 0.58,
        roughness: 0.38,
      }),
    )
    centerCap.rotation.x = Math.PI / 2
    centerCap.position.z = 0.24
    dial.add(centerCap)
    disposables.push(centerCap.geometry, centerCap.material)

    const clock = new THREE.Clock()
    let raf = 0
    const tick = () => {
      const t = clock.getElapsedTime()
      const decay = Math.exp(-t * 0.95)
      const wobble = Math.sin(t * 5.5) * decay * 0.28 + Math.sin(t * 1.9) * decay * 0.06
      needleGroup.rotation.z = wobble
      centerCap.scale.setScalar(1 + Math.sin(t * 3.4) * decay * 0.04)
      renderer.render(scene, camera)
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)

    return () => {
      cancelAnimationFrame(raf)
      disposables.forEach((item) => {
        item.dispose()
      })
      renderer.dispose()
      if (renderer.domElement.parentNode === mount) {
        mount.removeChild(renderer.domElement)
      }
    }
  }, [mode, size])

  return (
    <div
      className={cn('flex flex-col items-center gap-3', className)}
      role={status ? 'status' : undefined}
      aria-live={status ? 'polite' : undefined}
      aria-hidden={status ? undefined : true}
    >
      {mode === 'webgl' ? (
        <div ref={mountRef} style={{ width: size, height: size }} aria-hidden />
      ) : (
        <CompassMark
          size={size}
          variant="badge"
          animated={!prefersReducedMotion()}
          aria-hidden
          className="pointer-events-none"
        />
      )}
      {status && label && <p className="text-body-sm text-muted-foreground">{label}</p>}
      {status && <span className="sr-only">{label ?? 'Loading'}</span>}
    </div>
  )
}

export default CompassLoader
