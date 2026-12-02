<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, shallowRef, watch } from 'vue'
import {
  DEFAULT_NFC_TEXTURE,
  NFC_LAYER_LABELS,
  type NfcCardMode,
  type NfcSceneController,
} from './nfcCardTypes'

/**
 * NfcCard3D — render en tiempo real de la tarjeta NFC física (Three.js).
 *
 * - three se importa de forma dinámica sólo cuando el componente se acerca al
 *   viewport (IntersectionObserver). El bucle se pausa fuera de pantalla o con
 *   la pestaña oculta, y todo se libera al desmontar.
 * - Sin WebGL o con prefers-reduced-motion se muestra una imagen estática del
 *   diseño real enmarcada como tarjeta: el contenido nunca depende de WebGL.
 * - Estados: spin (giro), front, back, layers (capas), tap (toque con teléfono).
 *   Se controla con v-model:mode y con los botones accesibles del propio visor.
 */
const props = withDefaults(
  defineProps<{
    /** Textura WebP del frente (catálogo /img/products/nfc/3d). */
    design?: string
    /** Imagen para la alternativa estática (por defecto, la misma textura). */
    fallbackSrc?: string
    /** Nombre del diseño para el texto alternativo. */
    designName?: string
    mode?: NfcCardMode
    /** Botones visibles. Lista vacía = sin controles. */
    buttons?: NfcCardMode[]
    /** El desplazamiento de la página impulsa el giro. */
    scrollSpin?: boolean
    /** Muestra las etiquetas de capas en la vista explosionada. */
    labels?: boolean
    /** Carga inmediata (sin esperar a que esté cerca del viewport). */
    eager?: boolean
    /** Fondo sobre el que se dibuja: ajusta colores de controles y etiquetas. */
    tone?: 'ink' | 'paper'
  }>(),
  {
    design: DEFAULT_NFC_TEXTURE,
    fallbackSrc: undefined,
    designName: 'diseño del catálogo DASTI',
    mode: 'spin',
    buttons: () => ['front', 'back', 'layers', 'tap', 'spin'],
    scrollSpin: false,
    labels: true,
    eager: false,
    tone: 'ink',
  },
)
const emit = defineEmits<{ 'update:mode': [mode: NfcCardMode] }>()

const BUTTON_LABELS: Record<NfcCardMode, string> = {
  front: 'Frente',
  back: 'Reverso',
  layers: 'Capas',
  tap: 'Toque',
  spin: 'Girar',
}
const MODE_DESCRIPTIONS: Record<NfcCardMode, string> = {
  spin: 'La tarjeta gira lentamente.',
  front: 'Frente de la tarjeta con el diseño impreso.',
  back: 'Reverso de la tarjeta con el código QR personalizado y el texto «Acerca tu teléfono».',
  layers: 'Vista por capas: frente impreso, chip NFC con su antena, núcleo y reverso con QR.',
  tap: 'Un teléfono se acerca a la tarjeta y lee el chip NFC.',
}

const root = ref<HTMLElement>()
const stageEl = ref<HTMLElement>()
const canvasEl = ref<HTMLCanvasElement>()
const labelEls: HTMLElement[] = []

const fallback = ref(false)
/** Lienzo estrecho (< 560px): etiquetas numeradas + leyenda bajo el visor. Mismo umbral que la escena. */
const compact = ref(false)
const ready = ref(false)
const loading = ref(false)
const current = ref<NfcCardMode>(props.mode)
const controller = shallowRef<NfcSceneController | null>(null)

watch(
  () => props.mode,
  (m) => {
    current.value = m
    controller.value?.setMode(m)
  },
)
watch(
  () => props.design,
  (d) => controller.value?.setDesign(d),
)

const setMode = (m: NfcCardMode) => {
  current.value = m
  controller.value?.setMode(m)
  emit('update:mode', m)
}

/** En la alternativa estática sólo existen frente y reverso. */
const visibleButtons = computed(() => (fallback.value ? props.buttons.filter((b) => b === 'front' || b === 'back') : props.buttons))
const posterSide = computed(() => (current.value === 'back' ? 'back' : 'front'))
const posterSrc = computed(() => props.fallbackSrc ?? props.design)
const ariaLabel = computed(
  () => `Tarjeta NFC en 3D con el ${props.designName}. ${MODE_DESCRIPTIONS[current.value]}`,
)
const liveText = ref('')
watch(current, (m) => (liveText.value = MODE_DESCRIPTIONS[m]))

/* ── Ciclo de vida ── */
let nearIO: IntersectionObserver | null = null
let visIO: IntersectionObserver | null = null
let ro: ResizeObserver | null = null
let unmounted = false
let lastScrollY = 0
let onScreen = false

function hasWebGL() {
  try {
    const c = document.createElement('canvas')
    const gl = (c.getContext('webgl2') || c.getContext('webgl')) as WebGLRenderingContext | null
    if (!gl) return false
    gl.getExtension('WEBGL_lose_context')?.loseContext()
    return true
  } catch {
    return false
  }
}

const isLite = () => !!window.matchMedia?.('(max-width: 767px), (pointer: coarse)').matches

function syncVisibility() {
  controller.value?.setVisible(onScreen && !document.hidden)
}

function onScroll() {
  const y = window.scrollY
  const d = y - lastScrollY
  lastScrollY = y
  if (onScreen && Math.abs(d) < 400) controller.value?.nudge(d)
}

function toFallback() {
  controller.value?.dispose()
  controller.value = null
  ready.value = false
  fallback.value = true
}

async function init() {
  if (loading.value || controller.value || !canvasEl.value || !stageEl.value) return
  loading.value = true
  try {
    const { createNfcScene } = await import('./nfcScene')
    if (unmounted || !canvasEl.value) return
    const ctrl = await createNfcScene({
      canvas: canvasEl.value,
      design: props.design,
      mode: current.value,
      lite: isLite(),
      labelEls,
      onReady: () => (ready.value = true),
      onContextLost: () => toFallback(),
    })
    if (unmounted) {
      ctrl.dispose()
      return
    }
    controller.value = ctrl
    const r = stageEl.value.getBoundingClientRect()
    compact.value = r.width < 560
    ctrl.resize(r.width, r.height)
    ro = new ResizeObserver(([entry]) => {
      if (!entry) return
      const { width, height } = entry.contentRect
      compact.value = width < 560
      controller.value?.resize(width, height)
    })
    ro.observe(stageEl.value)
    visIO = new IntersectionObserver(([entry]) => {
      onScreen = !!entry?.isIntersecting
      syncVisibility()
    })
    visIO.observe(stageEl.value)
    if (props.scrollSpin) {
      lastScrollY = window.scrollY
      window.addEventListener('scroll', onScroll, { passive: true })
    }
  } catch (err) {
    if (import.meta.env.DEV) console.warn('[NfcCard3D] WebGL no disponible, se usa la imagen estática.', err)
    toFallback()
  } finally {
    loading.value = false
  }
}

onMounted(() => {
  const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  if (reduced || !hasWebGL()) {
    fallback.value = true
    return
  }
  document.addEventListener('visibilitychange', syncVisibility)
  if (props.eager) {
    void init()
    return
  }
  nearIO = new IntersectionObserver(
    ([entry]) => {
      if (!entry?.isIntersecting) return
      nearIO?.disconnect()
      nearIO = null
      void init()
    },
    { rootMargin: '400px 0px' },
  )
  if (root.value) nearIO.observe(root.value)
})

onBeforeUnmount(() => {
  unmounted = true
  nearIO?.disconnect()
  visIO?.disconnect()
  ro?.disconnect()
  document.removeEventListener('visibilitychange', syncVisibility)
  window.removeEventListener('scroll', onScroll)
  controller.value?.dispose()
  controller.value = null
})

defineExpose({ setMode })
</script>

<template>
  <figure ref="root" class="nfc3d" :class="[tone === 'ink' ? 'is-ink' : 'is-paper', { 'is-compact': compact }]">
    <div ref="stageEl" class="nfc3d-stage">
      <!-- Imagen estática: alternativa sin WebGL / movimiento reducido, y póster mientras carga el 3D -->
      <div
        class="nfc3d-poster"
        :class="{ 'is-hidden': ready && !fallback }"
        :role="fallback ? 'img' : undefined"
        :aria-label="fallback ? ariaLabel : undefined"
        :aria-hidden="fallback ? undefined : 'true'"
      >
        <div class="nfc3d-poster-card">
          <img
            v-if="posterSide === 'front'"
            :src="posterSrc"
            alt=""
            decoding="async"
            :loading="eager ? 'eager' : 'lazy'"
            class="h-full w-full object-cover"
          />
          <div v-else class="nfc3d-back" aria-hidden="true">
            <img src="/img/logo.png" alt="" class="w-[46%]" />
            <svg viewBox="0 0 25 25" class="nfc3d-qr" shape-rendering="crispEdges">
              <path
                fill="currentColor"
                d="M0 0h7v7H0zM1 1v5h5V1zM2 2h3v3H2zM18 0h7v7h-7zm1 1v5h5V1zm1 1h3v3h-3zM0 18h7v7H0zm1 1v5h5v-5zm1 1h3v3H2zM9 0h2v2H9zm4 1h2v3h-2zM9 4h3v2H9zm5 3h3v2h-3zM8 8h2v3H8zm4 1h3v2h-3zm5 2h2v3h-2zM9 13h3v2H9zm5 1h2v2h-2zm4 2h4v2h-4zM8 17h2v3H8zm4 1h3v2h-3zm7 2h3v2h-3zm-5 3h3v2h-3zM0 9h2v2H0zm3 2h3v2H3zm-3 3h2v2H0zm21-5h2v3h-2zm2 4h2v2h-2z"
              />
            </svg>
            <span class="nfc3d-back-annot">Tu código QR personalizado</span>
            <span class="nfc3d-back-cta">Acerca tu teléfono</span>
          </div>
        </div>
      </div>

      <canvas
        v-if="!fallback"
        ref="canvasEl"
        class="nfc3d-canvas"
        :class="{ 'is-ready': ready }"
        role="img"
        :aria-label="ariaLabel"
      />

      <!-- Etiquetas de la vista por capas (posicionadas desde la escena) -->
      <div v-if="!fallback && labels" class="nfc3d-labels" aria-hidden="true">
        <div v-for="(l, i) in NFC_LAYER_LABELS" :key="l.id" :ref="(el) => { if (el) labelEls[i] = el as HTMLElement }" class="nfc3d-label">
          <span class="nfc3d-label-num">{{ i + 1 }}</span>
          <span class="nfc3d-label-rule" />
          <span class="nfc3d-label-text">
            <span class="nfc3d-label-title">{{ l.title }}</span>
            <span class="nfc3d-label-detail">{{ l.detail }}</span>
          </span>
        </div>
      </div>

      <p v-if="!fallback && ready && buttons.length" class="nfc3d-hint" aria-hidden="true">Arrastra para girar la tarjeta</p>
    </div>

    <!-- Leyenda de capas en pantallas estrechas (sustituye a las etiquetas flotantes) -->
    <ol v-if="compact && labels && !fallback && current === 'layers'" class="nfc3d-legend">
      <li v-for="(l, i) in NFC_LAYER_LABELS" :key="l.id">
        <span class="nfc3d-legend-num" aria-hidden="true">{{ i + 1 }}</span>
        <span><strong>{{ l.title }}</strong> {{ l.detail }}</span>
      </li>
    </ol>

    <figcaption v-if="visibleButtons.length" class="nfc3d-controls">
      <span class="sr-only">Controles del visor de la tarjeta</span>
      <div class="nfc3d-segment" role="group" aria-label="Vista de la tarjeta">
        <button
          v-for="b in visibleButtons"
          :key="b"
          type="button"
          class="nfc3d-btn"
          :aria-pressed="current === b"
          @click="setMode(b)"
        >
          {{ BUTTON_LABELS[b] }}
        </button>
      </div>
    </figcaption>
    <p class="sr-only" aria-live="polite">{{ liveText }}</p>
  </figure>
</template>

<style scoped>
.nfc3d {
  --nfc-fg: var(--c-on-ink);
  --nfc-fg-2: var(--c-on-ink-2);
  --nfc-fg-3: var(--c-on-ink-3);
  --nfc-line: var(--c-ink-line);
  --nfc-chip: var(--c-ink-2);
  display: flex;
  flex-direction: column;
  height: 100%;
  margin: 0;
}
.nfc3d.is-paper {
  --nfc-fg: var(--c-fg);
  --nfc-fg-2: var(--c-fg-2);
  --nfc-fg-3: var(--c-fg-3);
  --nfc-line: var(--c-line-2);
  --nfc-chip: var(--c-surface);
}

.nfc3d-stage {
  position: relative;
  flex: 1 1 auto;
  min-height: 0;
  overflow: hidden;
}

.nfc3d-canvas {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  display: block;
  opacity: 0;
  transition: opacity 700ms var(--ease-out);
  /* Deja el desplazamiento vertical al navegador; el arrastre horizontal gira la tarjeta */
  touch-action: pan-y;
  cursor: grab;
}
.nfc3d-canvas:active { cursor: grabbing; }
.nfc3d-canvas.is-ready { opacity: 1; }

/* ── Alternativa estática ── */
.nfc3d-poster {
  position: absolute;
  inset: 0;
  display: grid;
  place-items: center;
  container-type: size;
  transition: opacity 600ms var(--ease-out);
}
.nfc3d-poster.is-hidden { opacity: 0; pointer-events: none; }
.nfc3d-poster-card {
  position: relative;
  width: min(70cqw, 80cqh * 0.6308, 330px);
  aspect-ratio: 54 / 85.6;
  border-radius: 5.9% / 3.7%;
  overflow: hidden;
  background: #eef0f2;
  transform: perspective(1400px) rotateY(-9deg) rotateX(2deg);
  box-shadow:
    0 1px 0 rgba(255, 255, 255, 0.35) inset,
    0 30px 60px -28px rgba(0, 0, 0, 0.6),
    0 12px 24px -16px rgba(0, 0, 0, 0.4);
}
.nfc3d-poster-card::after {
  /* Brillo del laminado */
  content: '';
  position: absolute;
  inset: 0;
  background: linear-gradient(115deg, rgba(255, 255, 255, 0.22) 0%, rgba(255, 255, 255, 0) 38%);
  pointer-events: none;
}
.nfc3d-back {
  display: flex;
  height: 100%;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 7%;
  background: linear-gradient(160deg, #fafbfc, #eceff3);
  color: #08111f;
  padding: 10%;
}
.nfc3d-qr { width: 58%; padding: 5%; background: #fff; border-radius: 8%; box-shadow: 0 8px 20px -10px rgba(8, 17, 31, 0.3); }
.nfc3d-back-annot { font-size: 0.72rem; color: #5f6b7c; }
.nfc3d-back-cta { font-weight: 600; font-size: 0.95rem; letter-spacing: -0.01em; }

/* ── Etiquetas de capas ── */
.nfc3d-labels { position: absolute; inset: 0; pointer-events: none; }
.nfc3d-label {
  position: absolute;
  left: 0;
  top: 0;
  display: flex;
  align-items: center;
  opacity: 0;
  visibility: hidden;
  will-change: transform, opacity;
}
.nfc3d-label-rule {
  position: absolute;
  left: 0;
  top: 0;
  width: var(--rule, 32px);
  height: 1px;
  background: color-mix(in srgb, var(--nfc-fg) 45%, transparent);
}
.nfc3d-label-text {
  position: absolute;
  left: calc(var(--rule, 32px) + 8px);
  top: 0;
  transform: translateY(-50%);
  display: grid;
  grid-template-columns: auto;
  white-space: nowrap;
  line-height: 1.25;
  text-shadow: 0 1px 2px rgba(3, 6, 12, 0.9), 0 0 12px rgba(3, 6, 12, 0.8);
}
.is-paper .nfc3d-label-text { text-shadow: 0 0 10px var(--c-paper); }
.nfc3d-label-title { font-size: 0.86rem; font-weight: 600; color: var(--nfc-fg); }
.nfc3d-label-num,
.nfc3d-legend-num {
  display: grid;
  place-items: center;
  width: 20px;
  height: 20px;
  border-radius: 50%;
  font-size: 0.7rem;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  background: var(--nfc-fg);
  color: var(--c-ink);
}
.nfc3d-label-num { display: none; position: absolute; left: 0; top: 0; transform: translate(-50%, -50%); }
.is-compact .nfc3d-label-num { display: grid; }
.is-compact .nfc3d-label-rule,
.is-compact .nfc3d-label-text { display: none; }
.is-paper .nfc3d-label-num, .is-paper .nfc3d-legend-num { color: var(--c-surface); }

.nfc3d-legend {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 8px 14px;
  padding-top: 12px;
  font-size: 0.78rem;
  line-height: 1.35;
  color: var(--nfc-fg-3);
}
.nfc3d-legend li { display: flex; align-items: flex-start; gap: 8px; }
.nfc3d-legend strong { display: block; font-weight: 600; color: var(--nfc-fg); }
.nfc3d-label-detail { font-size: 0.74rem; color: var(--nfc-fg-3); }

.nfc3d-hint {
  position: absolute;
  bottom: 6px;
  left: 50%;
  transform: translateX(-50%);
  font-size: 0.74rem;
  color: var(--nfc-fg-3);
  pointer-events: none;
  white-space: nowrap;
}

/* ── Controles ── */
.nfc3d-controls { display: flex; justify-content: center; padding-top: 14px; }
.nfc3d-segment {
  display: inline-flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 2px;
  padding: 3px;
  border: 1px solid var(--nfc-line);
  border-radius: 12px;
  background: color-mix(in srgb, var(--nfc-chip) 70%, transparent);
}
.nfc3d-btn {
  min-height: 40px;
  min-width: 44px;
  padding: 0 0.85rem;
  border-radius: 9px;
  font-size: 0.82rem;
  font-weight: 500;
  color: var(--nfc-fg-2);
  transition: background-color 200ms var(--ease-out), color 200ms var(--ease-out);
}
.nfc3d-btn:hover { color: var(--nfc-fg); }
.nfc3d-btn[aria-pressed='true'] { background: var(--nfc-fg); color: var(--c-ink); }
.is-paper .nfc3d-btn[aria-pressed='true'] { color: var(--c-surface); }
.nfc3d-btn:focus-visible { outline: 2px solid var(--c-signal); outline-offset: 2px; }
@media (max-width: 380px) {
  .nfc3d-btn { padding: 0 0.6rem; font-size: 0.78rem; }
}
</style>
