<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, shallowRef, useId, watch } from 'vue'
import { ArrowRight, X } from '@lucide/vue'
import { serviceCategories } from '@/data/services'
import type { ServicesSceneController } from './servicesScene'

/**
 * Tu empresa al centro y las áreas de DASTI conectadas, en 3D y manipulable.
 *
 * - Las áreas salen de `serviceCategories`: si se agrega una, aparece sola.
 * - Arrastrar gira el sistema; tocar una esfera (o su botón en la leyenda)
 *   la trae al frente y muestra qué hacemos en esa área con su enlace.
 * - La leyenda es la vía accesible: botones con aria-pressed, flechas para
 *   recorrer, Escape para cerrar. La ficha se anuncia con aria-live.
 * - Three.js se importa sólo cuando la figura se acerca a la vista; el bucle
 *   se pausa fuera de pantalla o con la pestaña oculta. Sin WebGL se dibuja
 *   el mismo esquema en SVG y la leyenda sigue funcionando igual.
 */
/** inverse: sobre la banda azul de la marca (texto claro). No se llama «onInk»: Vue lo tomaría como listener. */
const props = withDefaults(defineProps<{ inverse?: boolean }>(), { inverse: false })

/** Nombre corto y tono por área (por número); si falta, se usa el de services.ts */
const AREA_STYLE: Record<string, { short: string; token: string }> = {
  '01': { short: 'Software y web', token: 'accent-2' },
  '02': { short: 'Correo', token: 'coral' },
  '03': { short: 'Redes y WiFi', token: 'leaf' },
  '04': { short: 'Equipos', token: 'wood' },
  '05': { short: 'Automatización', token: 'sun' },
  '06': { short: 'Asesoría', token: 'signal' },
  '07': { short: 'Punto de venta', token: 'basil' },
}

const areas = serviceCategories.map((c) => ({
  number: c.number,
  short: AREA_STYLE[c.number]?.short ?? c.label,
  token: AREA_STYLE[c.number]?.token ?? null,
  fallback: c.color,
  title: c.title,
  desc: c.desc,
  href: `/servicios#cat-${c.number}`,
}))
const toneOf = (a: (typeof areas)[number]) => (a.token ? `var(--c-${a.token}, ${a.fallback})` : a.fallback)

const root = ref<HTMLElement>()
const stage = ref<HTMLElement>()
const canvas = ref<HTMLCanvasElement>()
const labelRefs = ref<HTMLElement[]>([])
const chipRefs = ref<HTMLButtonElement[]>([])
const use3d = ref(false)
const ready = ref(false)
const interacted = ref(false)
const selected = ref<number | null>(null)
const hovered = ref<number | null>(null)
const controller = shallowRef<ServicesSceneController | null>(null)
const infoId = useId()
const logoUrl = `${import.meta.env.BASE_URL}img/favicon.png`

const current = computed(() => (selected.value === null ? null : areas[selected.value]))
const ariaLabel = `Tu empresa al centro, conectada con ${areas.map((a) => a.short.toLowerCase()).join(', ')}`

let nearIO: IntersectionObserver | null = null
let visIO: IntersectionObserver | null = null
let ro: ResizeObserver | null = null
let mo: MutationObserver | null = null
let onScreen = false

/**
 * Las esferas usan siempre los tonos del tema claro (los del oscuro son pastel
 * para texto y se lavan en 3D). Se leen de un elemento sonda con data-theme="light".
 */
const readColors = () => {
  const probe = document.createElement('span')
  probe.setAttribute('data-theme', 'light')
  probe.hidden = true
  ;(root.value || document.body).appendChild(probe)
  const light = getComputedStyle(probe)
  const colors = areas.map((a) => (a.token && light.getPropertyValue(`--c-${a.token}`).trim()) || a.fallback)
  probe.remove()
  const cs = getComputedStyle(root.value || document.documentElement)
  return { colors, backdrop: cs.getPropertyValue('--c-ink').trim() || '#123C8F' }
}
const sync = () => controller.value?.setVisible(onScreen && !document.hidden)

/* Selección: una sola fuente de verdad, la escena sólo la refleja */
watch(selected, (i) => controller.value?.select(i))

function pick(i: number | null) {
  interacted.value = true
  selected.value = i
}
function toggle(i: number) {
  pick(selected.value === i ? null : i)
}
function close() {
  const i = selected.value
  selected.value = null
  if (i !== null) nextTick(() => chipRefs.value[i]?.focus())
}
function onChipKey(e: KeyboardEvent, i: number) {
  const n = areas.length
  let next: number | null = null
  if (e.key === 'ArrowRight' || e.key === 'ArrowDown') next = (i + 1) % n
  else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') next = (i - 1 + n) % n
  else if (e.key === 'Home') next = 0
  else if (e.key === 'End') next = n - 1
  else if (e.key === 'Escape' && selected.value !== null) {
    e.preventDefault()
    close()
    return
  }
  if (next === null) return
  e.preventDefault()
  pick(next)
  chipRefs.value[next]?.focus()
}
function onRootKey(e: KeyboardEvent) {
  if (e.key === 'Escape' && selected.value !== null) close()
}
const chipEnter = (i: number) => controller.value?.highlight(i)
const chipLeave = () => controller.value?.highlight(null)

async function boot(reduced: boolean, lite: boolean) {
  if (controller.value || !canvas.value || !stage.value) return
  try {
    const { createServicesScene } = await import('./servicesScene')
    if (!canvas.value || !stage.value) return
    const { colors, backdrop } = readColors()
    const c = createServicesScene({
      canvas: canvas.value,
      interactionEl: stage.value,
      colors,
      backdrop,
      labelEls: labelRefs.value,
      logoUrl,
      lite,
      reduced,
      onPick: (i) => {
        if (i === null && selected.value === null) return
        pick(i)
      },
      onHover: (i) => (hovered.value = i),
      onInteract: () => (interacted.value = true),
    })
    controller.value = c
    const r = canvas.value.getBoundingClientRect()
    c.resize(r.width, r.height)
    c.select(selected.value)
    ro = new ResizeObserver(([e]) => c.resize(e.contentRect.width, e.contentRect.height))
    ro.observe(canvas.value)
    visIO = new IntersectionObserver(([e]) => {
      onScreen = e.isIntersecting
      sync()
    })
    visIO.observe(canvas.value)
    mo = new MutationObserver(() => {
      const t = readColors()
      c.setColors(t.colors, t.backdrop)
    })
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })
    document.addEventListener('visibilitychange', sync)
    ready.value = true
  } catch {
    controller.value?.dispose()
    controller.value = null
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
  if (!hasWebGL()) return
  const reduced = !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  const lite = !window.matchMedia?.('(min-width: 1024px) and (pointer: fine)').matches
  use3d.value = true
  nearIO = new IntersectionObserver(
    ([e]) => {
      if (e.isIntersecting) {
        nearIO?.disconnect()
        nearIO = null
        boot(reduced, lite)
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
  controller.value?.dispose()
  controller.value = null
})

/* Esquema estático (sin WebGL): mismas áreas alrededor de tu empresa */
const fallback = areas.map((a, i) => {
  const ang = Math.PI / 2 + (i / areas.length) * Math.PI * 2
  return { ...a, i, x: 200 + Math.cos(ang) * 150, y: 165 + Math.sin(ang) * 112 }
})
</script>

<template>
  <figure
    ref="root"
    class="orbit"
    :class="{ 'on-ink-fig': props.inverse, 'is-ready': ready, 'has-3d': use3d }"
    :aria-label="ariaLabel"
    @keydown="onRootKey"
  >
    <div ref="stage" class="orbit-stage">
      <template v-if="use3d">
        <canvas ref="canvas" class="orbit-canvas" aria-hidden="true" />
        <span
          v-for="(a, i) in areas"
          :key="a.number"
          ref="labelRefs"
          class="orbit-label"
          :class="{ 'is-on': selected === i }"
          :style="{ '--tone': toneOf(a) }"
          aria-hidden="true"
        >{{ a.short }}</span>
      </template>
      <svg v-else class="orbit-svg" viewBox="0 0 400 330" aria-hidden="true">
        <ellipse cx="200" cy="165" rx="150" ry="112" fill="none" class="orbit-ring" />
        <line
          v-for="f in fallback"
          :key="`l${f.number}`"
          x1="200"
          y1="165"
          :x2="f.x"
          :y2="f.y"
          :style="{ stroke: toneOf(f) }"
          class="orbit-line"
          :class="{ 'is-on': selected === f.i }"
        />
        <rect x="166" y="131" width="68" height="68" rx="18" class="orbit-core" />
        <image :href="logoUrl" x="182" y="146" width="36" height="38" />
        <g v-for="f in fallback" :key="f.number" class="orbit-node" @click="toggle(f.i)">
          <circle :cx="f.x" :cy="f.y" :r="selected === f.i ? 17 : 13" :style="{ fill: toneOf(f) }" />
        </g>
      </svg>
      <p v-if="use3d" class="orbit-hint" :class="{ 'is-gone': interacted }" aria-hidden="true">Arrastra para girar · toca un área</p>
    </div>

    <div class="orbit-legend" role="group" aria-label="Áreas de servicio">
      <button
        v-for="(a, i) in areas"
        :key="a.number"
        ref="chipRefs"
        type="button"
        class="orbit-chip"
        :class="{ 'is-hover': hovered === i }"
        :style="{ '--tone': toneOf(a) }"
        :aria-pressed="selected === i"
        :aria-controls="infoId"
        :tabindex="(selected ?? 0) === i ? 0 : -1"
        @click="toggle(i)"
        @keydown="onChipKey($event, i)"
        @pointerenter="chipEnter(i)"
        @pointerleave="chipLeave"
        @focus="chipEnter(i)"
        @blur="chipLeave"
      >
        <span class="orbit-chip-dot" aria-hidden="true" />{{ a.short }}
      </button>
    </div>

    <div :id="infoId" class="orbit-info" aria-live="polite">
      <div v-if="current" :key="current.number" class="orbit-card" :style="{ '--tone': toneOf(current) }">
        <div class="min-w-0">
          <p class="orbit-card-title">{{ current.title }}</p>
          <p class="orbit-card-desc">{{ current.desc }}</p>
          <RouterLink :to="current.href" class="orbit-card-link">
            Ver servicios <ArrowRight :size="16" aria-hidden="true" />
          </RouterLink>
        </div>
        <button type="button" class="orbit-card-close" aria-label="Cerrar" @click="close">
          <X :size="18" aria-hidden="true" />
        </button>
      </div>
      <p v-else class="orbit-caption">Tu empresa al centro y un solo equipo para todo lo que conecta.</p>
    </div>
  </figure>
</template>

<style scoped>
.orbit {
  position: relative;
  width: 100%;
  margin: 0;
}
.orbit-stage {
  position: relative;
  width: 100%;
  aspect-ratio: 1 / 0.64;
  touch-action: pan-y;
  user-select: none;
  -webkit-user-select: none;
  -webkit-tap-highlight-color: transparent;
}
.orbit-canvas {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  opacity: 0;
  transition: opacity 1.1s ease;
}
.is-ready .orbit-canvas { opacity: 1; }

/* Etiquetas sobre las esferas (las coloca la escena) */
.orbit-label {
  position: absolute;
  left: 0;
  top: 0;
  white-space: nowrap;
  pointer-events: none;
  will-change: transform, opacity;
  display: inline-flex;
  align-items: center;
  gap: 7px;
  padding: 5px 11px 5px 9px;
  border-radius: 999px;
  font-size: 0.84rem;
  font-weight: 500;
  line-height: 1.2;
  color: var(--c-fg);
  background: var(--c-surface);
  border: 1px solid var(--c-line);
  box-shadow: var(--shadow-soft);
  opacity: 0;
}
.orbit-label::before {
  content: '';
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: var(--tone);
  flex: none;
}

.on-ink-fig .orbit-label {
  color: var(--c-on-ink);
  background: rgba(10, 28, 72, 0.42);
  border-color: rgba(255, 255, 255, 0.16);
  backdrop-filter: blur(10px);
  -webkit-backdrop-filter: blur(10px);
  box-shadow: 0 6px 18px -10px rgba(3, 12, 36, 0.6);
}
.on-ink-fig .orbit-label.is-on {
  color: #0f1b33;
  background: #fff;
  border-color: #fff;
}

/* Pista de uso: se va con la primera interacción */
.orbit-hint {
  position: absolute;
  left: 50%;
  top: 2%;
  transform: translateX(-50%);
  margin: 0;
  padding: 6px 14px;
  border-radius: 999px;
  font-size: 0.8rem;
  white-space: nowrap;
  color: var(--c-fg-2);
  background: var(--c-surface);
  border: 1px solid var(--c-line);
  pointer-events: none;
  opacity: 0;
  transition: opacity 0.5s ease;
}
.is-ready .orbit-hint { opacity: 1; transition-delay: 0.9s; }
.is-ready .orbit-hint.is-gone { opacity: 0; transition-delay: 0s; }
.on-ink-fig .orbit-hint {
  color: var(--c-on-ink-2);
  background: rgba(255, 255, 255, 0.08);
  border-color: rgba(255, 255, 255, 0.14);
}

/* Leyenda: también es el control accesible */
.orbit-legend {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 6px;
  margin-top: 12px;
}
.orbit-chip {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  min-height: 44px;
  padding: 0 14px 0 12px;
  border-radius: 999px;
  font-size: 0.88rem;
  font-weight: 500;
  color: var(--c-fg-2);
  background: transparent;
  border: 1px solid var(--c-line-2);
  cursor: pointer;
  transition: background-color 0.2s ease, color 0.2s ease, border-color 0.2s ease, transform 0.15s ease;
}
.orbit-chip:hover,
.orbit-chip.is-hover { color: var(--c-fg); border-color: var(--tone); }
.orbit-chip:active { transform: scale(0.97); }
.orbit-chip[aria-pressed='true'] { color: var(--c-fg); background: var(--c-surface); border-color: var(--tone); }
.orbit-chip:focus-visible { outline: 2px solid var(--c-accent); outline-offset: 2px; }
.orbit-chip-dot {
  width: 9px;
  height: 9px;
  border-radius: 50%;
  background: var(--tone);
  flex: none;
  transition: transform 0.2s ease;
}
.orbit-chip[aria-pressed='true'] .orbit-chip-dot { transform: scale(1.3); }

.on-ink-fig .orbit-chip { color: var(--c-on-ink-2); border-color: rgba(255, 255, 255, 0.2); }
.on-ink-fig .orbit-chip:hover,
.on-ink-fig .orbit-chip.is-hover { color: var(--c-on-ink); background: rgba(255, 255, 255, 0.07); border-color: rgba(255, 255, 255, 0.42); }
.on-ink-fig .orbit-chip[aria-pressed='true'] { color: #0f1b33; background: #fff; border-color: #fff; }
.on-ink-fig .orbit-chip:focus-visible { outline-color: #fff; }

/* Ficha del área elegida (o el pie de figura) */
.orbit-info {
  margin-top: 14px;
  min-height: 7.5rem;
  display: flex;
  align-items: flex-start;
  justify-content: center;
}
.orbit-caption {
  margin: 8px 0 0;
  text-align: center;
  font-size: 0.95rem;
  color: var(--c-fg-3);
}
.on-ink-fig .orbit-caption { color: var(--c-on-ink-3); }
.orbit-card {
  position: relative;
  display: flex;
  gap: 12px;
  width: 100%;
  max-width: 34rem;
  padding: 16px 12px 16px 20px;
  border-radius: 18px;
  background: var(--c-surface);
  border: 1px solid var(--c-line);
  border-left: 3px solid var(--tone);
  box-shadow: var(--shadow-float);
  animation: card-in 0.28s cubic-bezier(0.2, 0.8, 0.2, 1);
}
.orbit-card-title { margin: 0; font-size: 1.05rem; font-weight: 600; color: var(--c-fg); }
.orbit-card-desc { margin: 4px 0 0; font-size: 0.93rem; line-height: 1.5; color: var(--c-fg-2); }
.orbit-card-link {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-height: 44px;
  margin-top: 2px;
  font-size: 0.93rem;
  font-weight: 600;
  color: var(--c-accent);
  text-decoration: none;
}
.orbit-card-link:hover { text-decoration: underline; text-underline-offset: 3px; }
.orbit-card-link:focus-visible,
.orbit-card-close:focus-visible { outline: 2px solid var(--c-accent); outline-offset: 2px; border-radius: 8px; }
.orbit-card-close {
  flex: none;
  display: grid;
  place-items: center;
  width: 44px;
  height: 44px;
  margin: -6px 0 0 auto;
  border-radius: 12px;
  color: var(--c-fg-3);
  background: transparent;
  border: 0;
  cursor: pointer;
}
.orbit-card-close:hover { color: var(--c-fg); background: var(--c-accent-soft); }

.on-ink-fig .orbit-card {
  background: rgba(255, 255, 255, 0.97);
  border-color: transparent;
  border-left-color: var(--tone);
  box-shadow: 0 24px 60px -28px rgba(3, 12, 36, 0.7);
}
.on-ink-fig .orbit-card-title { color: #0f1b33; }
.on-ink-fig .orbit-card-desc { color: #46536a; }
.on-ink-fig .orbit-card-link { color: #1d4ed8; }
.on-ink-fig .orbit-card-close { color: #66738a; }
.on-ink-fig .orbit-card-close:hover { color: #0f1b33; background: rgba(37, 99, 235, 0.08); }
:root[data-theme='dark'] .on-ink-fig .orbit-card { background: #f4f7ff; }

@keyframes card-in {
  from { opacity: 0; transform: translateY(6px); }
  to { opacity: 1; transform: none; }
}

/* Esquema estático */
.orbit-svg { width: 100%; height: 100%; overflow: visible; }
.orbit-ring { stroke: var(--c-line-2); stroke-dasharray: 3 6; }
.on-ink-fig .orbit-ring { stroke: rgba(255, 255, 255, 0.22); }
.orbit-line { stroke-width: 1.4; opacity: 0.55; }
.orbit-line.is-on { stroke-width: 2.4; opacity: 1; }
.orbit-core { fill: var(--c-surface); stroke: var(--c-line-2); }
.on-ink-fig .orbit-core { fill: #f4f7ff; stroke: none; }
.orbit-node { cursor: pointer; }
.orbit-node circle { transition: r 0.2s ease; }

@media (max-width: 640px) {
  .orbit-stage { aspect-ratio: 1 / 0.74; }
  .orbit-label { font-size: 0.78rem; padding: 4px 9px 4px 8px; }
  .orbit-chip { font-size: 0.84rem; padding: 0 12px 0 10px; }
}
@media (prefers-reduced-motion: reduce) {
  .orbit-card { animation: none; }
  .orbit-canvas, .orbit-hint { transition: none; }
}
</style>
