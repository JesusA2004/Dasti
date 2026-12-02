<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, shallowRef } from 'vue'
import { ChevronLeft, ChevronRight } from '@lucide/vue'
import SitePhoto from '@/components/ui/SitePhoto.vue'
import { catalogModelsFor, categoryById } from '@/data/nfcCatalog'
import type { ShowcaseController } from './nfcShowcaseScene'

/**
 * NfcShowcase3D — vitrina en 3D: varias tarjetas NFC reales, cada una en su
 * soporte de madera, sobre una mesa brillante.
 *
 * - Arrastrar (ratón o dedo) gira el tornamesa con inercia y se asienta en la
 *   tarjeta más cercana; tocar una tarjeta la trae al frente y la levanta un poco.
 *   Botones ‹ › y flechas del teclado hacen lo mismo. Sin nadie tocando, avanza
 *   sola de una en una.
 * - Sin zoom con la rueda y `touch-action: pan-y`: la página sigue desplazándose.
 * - three se importa sólo cuando la vitrina se acerca al viewport; se pausa fuera
 *   de pantalla o con la pestaña oculta y se libera todo al desmontar.
 * - Sin WebGL o con movimiento reducido se muestra la foto real del producto.
 */
const props = withDefaults(
  defineProps<{
    /** Ids del catálogo (`whatsapp-01`…), en el orden del tornamesa. */
    ids?: string[]
    /** Tarjeta que empieza al frente (id). */
    start?: string
    /** Carga inmediata (sin esperar a que esté cerca del viewport). */
    eager?: boolean
  }>(),
  {
    ids: () => ['whatsapp-01', 'wifi-01', 'google-maps-01', 'instagram-01', 'tiktok-01', 'facebook-01', 'menu-digital-01'],
    start: undefined,
    eager: false,
  },
)

const all = catalogModelsFor('all')
const cards = computed(() =>
  props.ids
    .map((id) => all.find((m) => m.id === id))
    .filter((m) => !!m)
    .map((m) => ({
      id: m.id,
      texture: m.texture,
      name: `Diseño para ${categoryById(m.categoryId)?.name ?? ''}`,
      headline: m.headline,
    })),
)
const startIndex = Math.max(0, props.start ? props.ids.indexOf(props.start) : 0)

const root = ref<HTMLElement>()
const stageEl = ref<HTMLElement>()
const canvasEl = ref<HTMLCanvasElement>()
const controller = shallowRef<ShowcaseController | null>(null)
const fallback = ref(false)
const ready = ref(false)
const interacted = ref(false)
const current = ref(startIndex)
const liveText = ref('')

const currentCard = computed(() => cards.value[current.value] ?? cards.value[0])
const groupLabel = computed(
  () =>
    `Tarjetas NFC de DASTI en 3D, cada una en su soporte de madera: ${cards.value.map((c) => c.name.replace('Diseño para ', '')).join(', ')}.`,
)

function announce(i: number) {
  const c = cards.value[i]
  if (c) liveText.value = `${c.name}. Tarjeta ${i + 1} de ${cards.value.length}.`
}

function markInteracted() {
  interacted.value = true
}

function step(dir: 1 | -1) {
  markInteracted()
  controller.value?.step(dir)
}

function onKey(e: KeyboardEvent) {
  if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
    e.preventDefault()
    step(e.key === 'ArrowLeft' ? -1 : 1)
  }
}

/* ── Ciclo de vida ── */
let nearIO: IntersectionObserver | null = null
let visIO: IntersectionObserver | null = null
let ro: ResizeObserver | null = null
let unmounted = false
let onScreen = false
let loading = false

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

function toFallback() {
  controller.value?.dispose()
  controller.value = null
  ready.value = false
  fallback.value = true
}

async function init() {
  if (loading || controller.value || !canvasEl.value || !stageEl.value) return
  loading = true
  try {
    const { createShowcaseScene } = await import('./nfcShowcaseScene')
    if (unmounted || !canvasEl.value) return
    const ctrl = await createShowcaseScene({
      canvas: canvasEl.value,
      textures: cards.value.map((c) => c.texture),
      lite: isLite(),
      startIndex,
      onFocus: (i, byUser) => {
        current.value = i
        if (byUser) announce(i)
      },
      onInteract: markInteracted,
      onReady: () => (ready.value = true),
      onContextLost: () => toFallback(),
    })
    if (unmounted) {
      ctrl.dispose()
      return
    }
    controller.value = ctrl
    const r = stageEl.value.getBoundingClientRect()
    ctrl.resize(r.width, r.height)
    ro = new ResizeObserver(([entry]) => {
      if (entry) controller.value?.resize(entry.contentRect.width, entry.contentRect.height)
    })
    ro.observe(stageEl.value)
    visIO = new IntersectionObserver(([entry]) => {
      onScreen = !!entry?.isIntersecting
      syncVisibility()
    })
    visIO.observe(stageEl.value)
  } catch (err) {
    if (import.meta.env.DEV) console.warn('[NfcShowcase3D] WebGL no disponible, se usa la foto.', err)
    toFallback()
  } finally {
    loading = false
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
  controller.value?.dispose()
  controller.value = null
})
</script>

<template>
  <figure ref="root" class="showcase" role="group" :aria-label="groupLabel">
    <div
      ref="stageEl"
      class="showcase-stage"
      :tabindex="fallback ? undefined : 0"
      :aria-label="fallback ? undefined : 'Vitrina de tarjetas. Usa las flechas izquierda y derecha para cambiar de tarjeta.'"
      :aria-busy="!fallback && !ready"
      @keydown="onKey"
    >
      <canvas v-if="!fallback" ref="canvasEl" class="showcase-canvas" :class="{ 'is-ready': ready }" aria-hidden="true" />
      <div v-else class="showcase-fallback">
        <SitePhoto photo="nfcRedes" ratio="4/5" sizes="(min-width: 1024px) 34vw, 90vw" caption="Tarjetas DASTI en sus soportes de madera." />
      </div>
      <p v-if="!fallback && ready" class="showcase-hint" :class="{ 'is-gone': interacted }" aria-hidden="true">
        Arrastra para girar o toca una tarjeta
      </p>
    </div>

    <figcaption v-if="!fallback" class="showcase-bar">
      <button type="button" class="showcase-arrow" aria-label="Tarjeta anterior" :disabled="!ready" @click="step(-1)">
        <ChevronLeft :size="20" aria-hidden="true" />
      </button>
      <p class="showcase-caption">
        <span class="showcase-name">{{ currentCard?.name }}</span>
        <span v-if="currentCard?.headline" class="showcase-headline">«{{ currentCard.headline }}»</span>
      </p>
      <button type="button" class="showcase-arrow" aria-label="Tarjeta siguiente" :disabled="!ready" @click="step(1)">
        <ChevronRight :size="20" aria-hidden="true" />
      </button>
    </figcaption>
    <p class="sr-only" aria-live="polite">{{ liveText }}</p>
  </figure>
</template>

<style scoped>
.showcase {
  display: flex;
  flex-direction: column;
  height: 100%;
  margin: 0;
}
.showcase-stage {
  position: relative;
  flex: 1 1 auto;
  min-height: 0;
  border-radius: var(--r-lg, 18px);
  outline: none;
}
.showcase-stage:focus-visible { box-shadow: 0 0 0 2px var(--c-signal); }

.showcase-canvas {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  display: block;
  opacity: 0;
  transition: opacity 700ms var(--ease-out);
  /* El desplazamiento vertical es del navegador; el arrastre horizontal gira la vitrina */
  touch-action: pan-y;
  cursor: grab;
  -webkit-tap-highlight-color: transparent;
  /* Orillas que se desvanecen: la mesa y los reflejos no terminan en un corte recto */
  -webkit-mask-image: linear-gradient(to bottom, #000 78%, transparent), linear-gradient(to right, transparent, #000 6%, #000 94%, transparent);
  -webkit-mask-composite: source-in;
  mask-image: linear-gradient(to bottom, #000 78%, transparent), linear-gradient(to right, transparent, #000 6%, #000 94%, transparent);
  mask-composite: intersect;
}
.showcase-canvas.is-ready { opacity: 1; }

.showcase-fallback {
  display: flex;
  height: 100%;
  justify-content: center;
}
.showcase-fallback :deep(.site-photo) {
  display: flex;
  flex-direction: column;
  height: 100%;
  max-width: 100%;
}
.showcase-fallback :deep(.site-photo__frame) { flex: 1 1 auto; min-height: 0; max-width: 100%; }

.showcase-hint {
  position: absolute;
  left: 50%;
  top: 4px;
  transform: translateX(-50%);
  padding: 0.35rem 0.8rem;
  border-radius: 99px;
  background: color-mix(in srgb, var(--c-surface) 82%, transparent);
  color: var(--c-fg-2);
  font-size: 0.85rem;
  white-space: nowrap;
  pointer-events: none;
  transition: opacity 600ms var(--ease-out), transform 600ms var(--ease-out);
}
.showcase-hint.is-gone { opacity: 0; transform: translate(-50%, -6px); }

.showcase-bar {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0.75rem;
  padding-top: 0.75rem;
}
.showcase-arrow {
  display: grid;
  place-items: center;
  flex: none;
  width: 48px;
  height: 48px;
  border-radius: 99px;
  border: 1px solid var(--c-line-2);
  background: var(--c-surface);
  color: var(--c-fg);
  transition: background-color 200ms var(--ease-out), border-color 200ms var(--ease-out), transform 150ms var(--ease-out);
}
.showcase-arrow:hover:not(:disabled) { border-color: var(--c-wood); }
.showcase-arrow:active:not(:disabled) { transform: scale(0.94); }
.showcase-arrow:disabled { opacity: 0.4; cursor: default; }
.showcase-arrow:focus-visible { outline: 2px solid var(--c-signal); outline-offset: 2px; }

.showcase-caption {
  display: flex;
  flex-direction: column;
  align-items: center;
  min-width: 0;
  width: 15rem;
  text-align: center;
  line-height: 1.3;
}
.showcase-name { font-weight: 600; color: var(--c-fg); }
.showcase-headline {
  max-width: 100%;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 0.86rem;
  color: var(--c-fg-3);
}
@media (max-width: 380px) {
  .showcase-caption { width: auto; flex: 1 1 auto; }
}
</style>
