<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, shallowRef, watch } from 'vue'
import type { ServicesSceneController } from './servicesScene'
import { useSectionProgress } from '@/composables/useSectionProgress'

/**
 * Tu empresa al centro y las seis áreas de DASTI conectadas, en 3D.
 *
 * - Three.js se importa sólo cuando la figura se acerca a la vista, y sólo en
 *   escritorio con puntero fino (≥1024px). En móvil, sin WebGL o con
 *   prefers-reduced-motion se muestra el mismo esquema en SVG estático.
 * - El bucle se pausa fuera de pantalla y con la pestaña oculta.
 * - El scroll gira el sistema; el cursor lo inclina un poco.
 */
const props = withDefaults(defineProps<{ onInk?: boolean }>(), { onInk: false })

const areas = [
  { label: 'Software y web', token: 'accent' },
  { label: 'Correo', token: 'coral' },
  { label: 'Redes y WiFi', token: 'leaf' },
  { label: 'Equipos', token: 'wood' },
  { label: 'Automatización', token: 'sun' },
  { label: 'Asesoría', token: 'signal' },
]

const root = ref<HTMLElement>()
const canvas = ref<HTMLCanvasElement>()
const labelRefs = ref<HTMLElement[]>([])
const use3d = ref(false)
const ready = ref(false)
const controller = shallowRef<ServicesSceneController | null>(null)
const progress = useSectionProgress(root as never, 1, 0)

let nearIO: IntersectionObserver | null = null
let visIO: IntersectionObserver | null = null
let ro: ResizeObserver | null = null
let mo: MutationObserver | null = null
let onScreen = false

const readColors = () => {
  const cs = getComputedStyle(root.value || document.documentElement)
  return areas.map((a) => cs.getPropertyValue(`--c-${a.token}`).trim() || '#2563EB')
}
const sync = () => controller.value?.setVisible(onScreen && !document.hidden)
const onPointer = (e: PointerEvent) => {
  const r = root.value?.getBoundingClientRect()
  if (!r) return
  controller.value?.setPointer(((e.clientX - r.left) / r.width) * 2 - 1, ((e.clientY - r.top) / r.height) * 2 - 1)
}

watch(progress, (p) => controller.value?.setProgress(p))

async function boot() {
  if (controller.value || !canvas.value) return
  try {
    const { createServicesScene } = await import('./servicesScene')
    if (!canvas.value) return
    const c = createServicesScene({ canvas: canvas.value, colors: readColors(), labelEls: labelRefs.value, lite: false })
    controller.value = c
    const r = canvas.value.getBoundingClientRect()
    c.resize(r.width, r.height)
    c.setProgress(progress.value)
    ro = new ResizeObserver(([e]) => c.resize(e.contentRect.width, e.contentRect.height))
    ro.observe(canvas.value)
    visIO = new IntersectionObserver(([e]) => {
      onScreen = e.isIntersecting
      sync()
    })
    visIO.observe(canvas.value)
    mo = new MutationObserver(() => c.setColors(readColors()))
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })
    document.addEventListener('visibilitychange', sync)
    root.value?.addEventListener('pointermove', onPointer, { passive: true })
    ready.value = true
  } catch {
    use3d.value = false
  }
}

const hasWebGL = () => {
  try {
    const c = document.createElement('canvas')
    return !!(c.getContext('webgl2') || c.getContext('webgl'))
  } catch {
    return false
  }
}

onMounted(() => {
  const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  const desktop = window.matchMedia?.('(min-width: 1024px) and (pointer: fine)').matches
  if (reduced || !desktop || !hasWebGL()) return
  use3d.value = true
  nearIO = new IntersectionObserver(
    ([e]) => {
      if (e.isIntersecting) {
        nearIO?.disconnect()
        nearIO = null
        boot()
      }
    },
    { rootMargin: '300px 0px' },
  )
  if (root.value) nearIO.observe(root.value)
})

onBeforeUnmount(() => {
  nearIO?.disconnect()
  visIO?.disconnect()
  ro?.disconnect()
  mo?.disconnect()
  document.removeEventListener('visibilitychange', sync)
  root.value?.removeEventListener('pointermove', onPointer)
  controller.value?.dispose()
  controller.value = null
})

/* Esquema estático: mismas seis áreas alrededor de tu empresa */
const fallback = areas.map((a, i) => {
  const ang = -Math.PI / 2 + (i / areas.length) * Math.PI * 2
  return { ...a, x: 200 + Math.cos(ang) * 140, y: 170 + Math.sin(ang) * 118 }
})
</script>

<template>
  <figure ref="root" class="orbit" :class="{ 'on-ink-fig': props.onInk, 'is-ready': ready }" aria-label="Tu empresa al centro, conectada con software y web, correo, redes y WiFi, equipos, automatización y asesoría">
    <template v-if="use3d">
      <canvas ref="canvas" class="orbit-canvas" aria-hidden="true" />
      <span
        v-for="(a, i) in areas"
        :key="a.label"
        ref="labelRefs"
        class="orbit-label"
        :style="{ '--tone': `var(--c-${a.token})` }"
        aria-hidden="true"
      >{{ a.label }}</span>
    </template>
    <svg v-else class="orbit-svg" viewBox="0 0 400 340" aria-hidden="true">
      <ellipse cx="200" cy="170" rx="140" ry="118" fill="none" class="orbit-ring" />
      <line v-for="f in fallback" :key="`l${f.label}`" x1="200" y1="170" :x2="f.x" :y2="f.y" :style="{ stroke: `var(--c-${f.token})` }" class="orbit-line" />
      <rect x="168" y="138" width="64" height="64" rx="16" class="orbit-core" />
      <g v-for="f in fallback" :key="f.label">
        <circle :cx="f.x" :cy="f.y" r="13" :style="{ fill: `var(--c-${f.token})` }" />
        <text :x="f.x" :y="f.y + (f.y > 170 ? 32 : -22)" text-anchor="middle" class="orbit-text">{{ f.label }}</text>
      </g>
    </svg>
  </figure>
</template>

<style scoped>
.orbit {
  position: relative;
  width: 100%;
  aspect-ratio: 1 / 0.86;
  margin: 0;
}
.orbit-canvas {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  opacity: 0;
  transition: opacity 1.2s ease;
}
.is-ready .orbit-canvas { opacity: 1; }
.orbit-label {
  position: absolute;
  left: 0;
  top: 0;
  padding: 5px 10px;
  border-radius: 8px;
  font-size: 0.86rem;
  font-weight: 500;
  white-space: nowrap;
  color: var(--c-fg);
  background: var(--c-surface);
  border: 1px solid var(--c-line);
  box-shadow: var(--shadow-soft);
  pointer-events: none;
  opacity: 0;
  will-change: transform, opacity;
}
.orbit-label::before {
  content: '';
  display: inline-block;
  width: 8px;
  height: 8px;
  margin-right: 7px;
  border-radius: 3px;
  background: var(--tone);
  vertical-align: 0.02em;
}
.on-ink-fig .orbit-label {
  color: var(--c-on-ink);
  background: rgba(255, 255, 255, 0.1);
  border-color: rgba(255, 255, 255, 0.18);
  backdrop-filter: blur(8px);
  -webkit-backdrop-filter: blur(8px);
  box-shadow: none;
}

.orbit-svg { width: 100%; height: 100%; overflow: visible; }
.orbit-ring { stroke: var(--c-line-2); stroke-dasharray: 3 6; }
.on-ink-fig .orbit-ring { stroke: rgba(255, 255, 255, 0.22); }
.orbit-line { stroke-width: 1.4; opacity: 0.6; }
.orbit-core { fill: var(--c-surface); stroke: var(--c-line-2); }
.on-ink-fig .orbit-core { fill: #f4f7ff; stroke: none; }
.orbit-text { font-size: 13px; font-weight: 500; fill: var(--c-fg); }
.on-ink-fig .orbit-text { fill: var(--c-on-ink); }
</style>
