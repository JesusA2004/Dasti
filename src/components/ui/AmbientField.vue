<script setup lang="ts">
import { nextTick, onBeforeUnmount, onMounted, ref } from 'vue'

/**
 * AmbientField — fondo ambiental tranquilo (DESIGN.md §7).
 *
 * Pocas motas pequeñas y translúcidas que flotan despacio con los colores de
 * DASTI y de las áreas; las cercanas se unen con una línea muy tenue (como las
 * conexiones que DASTI hace entre sistemas). No es un indicador de nada.
 *
 * - Canvas 2D (sin WebGL), DPR limitado a 1.5, ~20–46 motas según el área.
 * - Se pausa fuera de pantalla y con la pestaña oculta.
 * - Escritorio (puntero fino): las motas se apartan suavemente del cursor y se
 *   desplazan con el scroll a distintas profundidades (parallax).
 * - prefers-reduced-motion: no se dibuja nada.
 * - Relee los colores del tema cuando cambia claro/oscuro.
 *
 * Uso: dentro de un contenedor `relative` → <AmbientField tones="accent,leaf" />
 */
const props = withDefaults(
  defineProps<{
    /** Tokens --c-* de los que se toman los colores (el primero domina) */
    tones?: string
    /** Motas por cada 100 000 px² */
    density?: number
    /** Dibuja líneas entre motas cercanas */
    links?: boolean
    /** Multiplicador de opacidad */
    strength?: number
  }>(),
  { tones: 'accent,accent,leaf,coral,sun', density: 2.4, links: true, strength: 1 },
)

const canvas = ref<HTMLCanvasElement>()
const enabled = ref(false)

interface Mote { x: number; y: number; vx: number; vy: number; r: number; a: number; z: number; c: number; ph: number }

let ctx: CanvasRenderingContext2D | null = null
let motes: Mote[] = []
let colors: string[] = []
let w = 0
let h = 0
let dpr = 1
let raf = 0
let inView = false
let fine = false
let px = -9999
let py = -9999
let scrollBase = 0
let io: IntersectionObserver | null = null
let ro: ResizeObserver | null = null
let mo: MutationObserver | null = null
let last = 0

const readColors = () => {
  const el = canvas.value
  if (!el) return
  const cs = getComputedStyle(el)
  colors = props.tones.split(',').map((t) => cs.getPropertyValue(`--c-${t.trim()}`).trim() || '#2563EB')
}

const seed = () => {
  const area = (w * h) / 100000
  const lowPower = !fine && (navigator.hardwareConcurrency || 8) <= 4
  const n = Math.round(Math.min(46, Math.max(14, area * props.density)) * (lowPower ? 0.6 : 1))
  motes = Array.from({ length: n }, () => {
    const z = 0.35 + Math.random() * 0.65 // profundidad: lejos (pequeña, lenta) → cerca
    return {
      x: Math.random() * w,
      y: Math.random() * h,
      vx: (Math.random() - 0.5) * 0.12 * z,
      vy: (-0.04 - Math.random() * 0.1) * z, // deriva lenta hacia arriba
      r: 0.8 + z * 1.9,
      a: (0.18 + Math.random() * 0.32) * props.strength,
      z,
      c: Math.random() < 0.55 ? 0 : 1 + Math.floor(Math.random() * Math.max(1, colors.length - 1)),
      ph: Math.random() * Math.PI * 2,
    }
  })
}

const resize = () => {
  const el = canvas.value
  if (!el || !ctx) return
  const r = el.getBoundingClientRect()
  w = Math.max(1, r.width)
  h = Math.max(1, r.height)
  dpr = Math.min(1.5, window.devicePixelRatio || 1)
  el.width = Math.round(w * dpr)
  el.height = Math.round(h * dpr)
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
  seed()
}

const hexA = (c: string, a: number) => {
  // Acepta #RRGGBB; otros formatos caen en globalAlpha
  if (c.startsWith('#') && c.length === 7) {
    const n = parseInt(c.slice(1), 16)
    return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`
  }
  return c
}

const frame = (t: number) => {
  raf = 0
  if (!ctx || !inView || document.hidden) return
  const dt = Math.min(3, last ? (t - last) / 16.7 : 1)
  last = t
  const scrollY = fine ? window.scrollY - scrollBase : 0
  ctx.clearRect(0, 0, w, h)

  const pts: { x: number; y: number; m: Mote }[] = []
  for (const m of motes) {
    m.ph += 0.006 * dt
    m.x += (m.vx + Math.sin(m.ph) * 0.05 * m.z) * dt
    m.y += m.vy * dt
    // Apartarse del cursor con suavidad
    if (fine) {
      const dx = m.x - px
      const dy = m.y - (py + scrollY * m.z * 0.15)
      const d2 = dx * dx + dy * dy
      if (d2 < 14400) {
        const f = (1 - d2 / 14400) * 0.35 * m.z
        m.x += (dx / Math.sqrt(d2 + 1)) * f * dt
        m.y += (dy / Math.sqrt(d2 + 1)) * f * dt
      }
    }
    if (m.y < -10) { m.y = h + 10; m.x = Math.random() * w }
    if (m.x < -10) m.x = w + 10
    else if (m.x > w + 10) m.x = -10
    // Parallax de scroll: las motas cercanas se mueven más
    let y = m.y - scrollY * m.z * 0.15
    y = ((y % (h + 20)) + h + 20) % (h + 20) - 10
    pts.push({ x: m.x, y, m })
  }

  if (props.links) {
    ctx.lineWidth = 0.7
    for (let i = 0; i < pts.length; i++) {
      for (let j = i + 1; j < pts.length; j++) {
        const a = pts[i]
        const b = pts[j]
        const dx = a.x - b.x
        const dy = a.y - b.y
        const d2 = dx * dx + dy * dy
        if (d2 < 12100) {
          const al = (1 - d2 / 12100) * 0.16 * props.strength * Math.min(a.m.z, b.m.z)
          ctx.strokeStyle = hexA(colors[0], al)
          ctx.beginPath()
          ctx.moveTo(a.x, a.y)
          ctx.lineTo(b.x, b.y)
          ctx.stroke()
        }
      }
    }
  }

  for (const p of pts) {
    const tw = 0.75 + Math.sin(p.m.ph * 1.7) * 0.25
    ctx.fillStyle = hexA(colors[p.m.c] || colors[0], p.m.a * tw)
    ctx.beginPath()
    ctx.arc(p.x, p.y, p.m.r, 0, Math.PI * 2)
    ctx.fill()
  }

  raf = requestAnimationFrame(frame)
}

const play = () => {
  if (!raf && inView && !document.hidden) {
    last = 0
    raf = requestAnimationFrame(frame)
  }
}

const onPointer = (e: PointerEvent) => {
  const r = canvas.value?.getBoundingClientRect()
  if (!r) return
  px = e.clientX - r.left
  py = e.clientY - r.top + (window.scrollY - scrollBase) * 0.15
}
const onVisibility = () => play()

onMounted(() => {
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return
  enabled.value = true
  nextTick(() => {
    const el = canvas.value
    if (!el) return
    ctx = el.getContext('2d')
    if (!ctx) return
    fine = !!window.matchMedia?.('(min-width: 1024px) and (pointer: fine)').matches
    scrollBase = window.scrollY + el.getBoundingClientRect().top - window.innerHeight
    readColors()
    resize()
    ro = new ResizeObserver(() => resize())
    ro.observe(el)
    io = new IntersectionObserver(([e]) => {
      inView = e.isIntersecting
      if (inView) play()
    })
    io.observe(el)
    mo = new MutationObserver(() => readColors())
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })
    document.addEventListener('visibilitychange', onVisibility)
    if (fine) window.addEventListener('pointermove', onPointer, { passive: true })
  })
})

onBeforeUnmount(() => {
  if (raf) cancelAnimationFrame(raf)
  io?.disconnect()
  ro?.disconnect()
  mo?.disconnect()
  document.removeEventListener('visibilitychange', onVisibility)
  window.removeEventListener('pointermove', onPointer)
})
</script>

<template>
  <canvas v-if="enabled" ref="canvas" class="ambient-field" aria-hidden="true" />
</template>

<style scoped>
.ambient-field {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
  z-index: 0;
  /* Se desvanece en los bordes para no cortar en seco */
  mask-image: radial-gradient(ellipse 90% 85% at 50% 50%, #000 55%, transparent 100%);
  -webkit-mask-image: radial-gradient(ellipse 90% 85% at 50% 50%, #000 55%, transparent 100%);
  animation: ambient-in 1.6s ease both;
}
@keyframes ambient-in { from { opacity: 0; } to { opacity: 1; } }
</style>
