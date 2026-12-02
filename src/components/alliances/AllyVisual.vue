<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { Check, FileText, Receipt } from '@lucide/vue'
import { useSectionProgress } from '@/composables/useSectionProgress'

/**
 * Dibujo que explica lo que hace cada aliado. Dos capas de movimiento:
 * - Scroll: el proceso avanza con la página (trazos que se dibujan, piezas
 *   que se acomodan, casillas que se marcan, pasos que se conectan).
 * - Ambiente: un bucle tranquilo mientras está a la vista (comprobantes que
 *   viajan, el ciclo mensual que gira, la boquilla que trabaja). Se pausa fuera
 *   de pantalla. Con movimiento reducido todo queda completo y quieto.
 *
 * Todo el texto es HTML (legible de 360 a 2560 px); los dibujos son SVG
 * sin texto. Colores: --ally / --ally-soft (área del aliado) y tokens del tema.
 */
const props = defineProps<{ kind: 'printer' | 'ledger' }>()

const root = ref<HTMLElement>()
const p = useSectionProgress(root, 0.95, 0.62)
const live = ref(false)
let io: IntersectionObserver | null = null
onMounted(() => {
  if (!root.value || !('IntersectionObserver' in window)) return
  io = new IntersectionObserver(([e]) => (live.value = e.isIntersecting))
  io.observe(root.value)
})
onBeforeUnmount(() => io?.disconnect())

const clamp = (v: number) => Math.max(0, Math.min(1, v))
/** Avance de un tramo [a, b] del progreso total */
const seg = (a: number, b: number) => clamp((p.value - a) / (b - a))

/* ── Contabilidad ── */
const docsIn = computed(() => seg(0, 0.25))
const wire1 = computed(() => seg(0.15, 0.4))
const cycle = computed(() => seg(0.3, 0.65))
const wire2 = computed(() => seg(0.55, 0.75))
const outputs = [
  { label: 'REPSE', sub: 'Registro y obligaciones informativas' },
  { label: 'Declaraciones', sub: 'Mensuales y anual' },
  { label: 'Nóminas', sub: 'Y seguridad social' },
]
const checks = computed(() => outputs.map((_, i) => seg(0.62 + i * 0.1, 0.74 + i * 0.1)))
const ticks = Array.from({ length: 12 }, (_, i) => {
  const a = (i / 12) * Math.PI * 2 - Math.PI / 2
  return { x1: 60 + Math.cos(a) * 44, y1: 60 + Math.sin(a) * 44, x2: 60 + Math.cos(a) * 49, y2: 60 + Math.sin(a) * 49 }
})

/* ── Impresora ── */
const LAYERS = 18
const layerW = (i: number) => 64 + Math.sin((i / (LAYERS - 1)) * Math.PI * 0.92 + 0.15) * 52
const built = computed(() => seg(0.05, 0.85) * LAYERS)
const layers = computed(() =>
  Array.from({ length: LAYERS }, (_, i) => {
    const w = layerW(i)
    const k = clamp(built.value - i)
    return { x: 180 - w / 2, y: 206 - i * 7, w, k }
  }),
)
const printing = computed(() => built.value > 0.05 && built.value < LAYERS)
const nozzle = computed(() => {
  const i = Math.min(LAYERS - 1, Math.floor(built.value))
  const frac = built.value - Math.floor(built.value)
  const w = layerW(i)
  const done = built.value >= LAYERS
  const x = done ? 180 : 180 - w / 2 + (i % 2 === 0 ? frac : 1 - frac) * w
  return { x, y: 206 - i * 7 - 6 - (done ? 12 : 0) }
})

/* ── Pasos (comunes) ── */
const steps = computed(() =>
  props.kind === 'printer'
    ? ['Nos envías tu idea o tu modelo', 'Lo imprimimos capa por capa', 'Lo recibes en cualquier parte de la República']
    : ['Compartes tus comprobantes y movimientos', 'Tu contabilidad se lleva al día, cada mes', 'Declaraciones, REPSE y nóminas en orden'],
)
const stepOn = computed(() => steps.value.map((_, i) => seg(0.2 + i * 0.25, 0.3 + i * 0.25)))
const stepLine = computed(() => seg(0.25, 0.8))

const label = computed(() =>
  props.kind === 'printer'
    ? 'Dibujo de una impresora 3D: la boquilla deposita el material capa por capa hasta formar una pieza.'
    : 'Esquema: tus comprobantes pasan a una contabilidad que se lleva cada mes y de ahí salen REPSE, declaraciones y nóminas en orden.',
)
</script>

<template>
  <figure ref="root" class="ally-viz" :class="{ 'is-live': live }" :aria-label="label">
    <!-- ─────────── Contabilidad ─────────── -->
    <div v-if="kind === 'ledger'" class="ledger" aria-hidden="true">
      <!-- 1 · Comprobantes -->
      <div class="node docs" :style="{ opacity: 0.5 + docsIn * 0.5, transform: `translate3d(0, ${(1 - docsIn) * 14}px, 0)` }">
        <div class="doc-stack">
          <span class="doc d3"><Receipt :size="16" /></span>
          <span class="doc d2"><FileText :size="16" /></span>
          <span class="doc d1">
            <FileText :size="16" />
            <i class="bar w70" /><i class="bar w50" /><i class="bar w60 tone" />
          </span>
          <span class="doc traveler"><FileText :size="14" /></span>
        </div>
        <span class="node-label">Tus comprobantes</span>
      </div>

      <!-- cable 1 -->
      <div class="wire">
        <span class="wire-line" :style="{ '--k': wire1 }" />
        <span class="wire-dot" />
      </div>

      <!-- 2 · Ciclo mensual -->
      <div class="node cycle" :style="{ opacity: 0.55 + cycle * 0.45 }">
        <div class="ring-box">
          <svg viewBox="0 0 120 120" class="cycle-ring">
            <circle cx="60" cy="60" r="38" class="ring-track" />
            <circle cx="60" cy="60" r="38" pathLength="1" class="ring-arc" :style="{ strokeDashoffset: 1 - cycle }" />
            <line v-for="(t, i) in ticks" :key="i" :x1="t.x1" :y1="t.y1" :x2="t.x2" :y2="t.y2" class="tick" :class="{ on: i / 12 < cycle }" />
            <g class="orbit"><circle cx="60" cy="22" r="4.2" class="orbit-dot" /></g>
          </svg>
          <span class="ring-center">
            <span class="ring-big">Cada</span>
            <span class="ring-small">mes</span>
          </span>
        </div>
        <span class="node-label">Contabilidad al día</span>
      </div>

      <!-- cable 2 -->
      <div class="wire">
        <span class="wire-line" :style="{ '--k': wire2 }" />
        <span class="wire-dot d2" />
      </div>

      <!-- 3 · Obligaciones en orden -->
      <ul class="node outs">
        <li v-for="(o, i) in outputs" :key="o.label" class="out" :class="{ done: checks[i] >= 1 }" :style="{ '--i': i, opacity: 0.6 + checks[i] * 0.4, transform: `translate3d(${(1 - checks[i]) * 10}px, 0, 0)` }">
          <span class="box">
            <svg viewBox="0 0 20 20"><path d="M5 10.5 L8.6 14 L15 6.5" pathLength="1" class="check" :style="{ strokeDashoffset: 1 - checks[i] }" /></svg>
          </span>
          <span class="min-w-0">
            <span class="out-label">{{ o.label }}</span>
            <span class="out-sub">{{ o.sub }}</span>
          </span>
        </li>
      </ul>
    </div>

    <!-- ─────────── Impresora 3D ─────────── -->
    <div v-else class="printer" aria-hidden="true">
      <svg viewBox="0 0 360 250" class="printer-svg">
        <g class="frame">
          <rect x="46" y="20" width="10" height="210" rx="3" />
          <rect x="304" y="20" width="10" height="210" rx="3" />
          <rect x="40" y="14" width="280" height="12" rx="4" />
          <rect x="36" y="214" width="288" height="16" rx="4" class="bed" />
        </g>
        <rect x="52" :y="nozzle.y - 34" width="256" height="6" rx="3" class="gantry" />
        <g>
          <rect
            v-for="(l, i) in layers"
            :key="i"
            :x="l.x"
            :y="l.y"
            :width="l.w"
            height="6.2"
            rx="3"
            class="layer"
            :style="{ transform: `scaleX(${l.k})`, transformOrigin: `${i % 2 === 0 ? l.x : l.x + l.w}px ${l.y}px`, opacity: l.k > 0 ? 0.55 + (i % 3) * 0.15 : 0 }"
          />
        </g>
        <g :style="{ transform: `translate(${nozzle.x}px, ${nozzle.y}px)` }">
          <g class="head" :class="{ working: printing }">
            <rect x="-20" y="-36" width="40" height="26" rx="6" class="head-body" />
            <rect x="-12" y="-30" width="10" height="4" rx="2" class="head-vent" />
            <path d="M-7 -10 L7 -10 L3 -1 L-3 -1 Z" class="head-tip" />
            <circle cx="0" cy="2" r="3.4" class="hot" :class="{ on: printing }" />
          </g>
        </g>
        <path :d="`M300 6 C 260 6, ${nozzle.x + 30} ${nozzle.y - 70}, ${nozzle.x} ${nozzle.y - 36}`" class="filament" />
      </svg>
    </div>

    <!-- ─────────── Pasos ─────────── -->
    <figcaption class="steps">
      <span class="steps-line" :style="{ '--k': stepLine }" aria-hidden="true" />
      <span v-for="(s, i) in steps" :key="s" class="step" :style="{ opacity: 0.6 + stepOn[i] * 0.4, transform: `translate3d(0, ${(1 - stepOn[i]) * 8}px, 0)` }">
        <span class="step-num" :class="{ on: stepOn[i] >= 1 }" aria-hidden="true">
          <Check v-if="stepOn[i] >= 1" :size="14" :stroke-width="2.6" />
          <template v-else>{{ i + 1 }}</template>
        </span>
        <span class="step-text">{{ s }}</span>
      </span>
    </figcaption>
  </figure>
</template>

<style scoped>
.ally-viz { margin: 0; }

/* ═════════ Contabilidad ═════════ */
.ledger {
  display: grid;
  grid-template-columns: 1fr;
  justify-items: center;
  gap: 0.25rem;
}
@media (min-width: 640px) {
  .ledger {
    grid-template-columns: minmax(0, 0.9fr) minmax(24px, 0.4fr) minmax(0, 1fr) minmax(24px, 0.4fr) minmax(0, 1.7fr);
    align-items: center;
    gap: 0;
  }
}
.node { display: flex; flex-direction: column; align-items: center; gap: 0.7rem; transition: opacity 0.25s linear; }
.node-label { font-size: 0.95rem; font-weight: 600; color: var(--c-fg); text-align: center; letter-spacing: -0.01em; }

/* Comprobantes */
.doc-stack { position: relative; width: 96px; height: 112px; }
.doc {
  position: absolute;
  display: flex;
  flex-direction: column;
  gap: 6px;
  width: 74px;
  height: 92px;
  padding: 10px;
  border-radius: 10px;
  background: var(--c-surface);
  border: 1px solid var(--c-line-2);
  color: var(--c-fg-3);
  box-shadow: var(--shadow-soft);
}
.d3 { left: 18px; top: 0; transform: rotate(7deg); opacity: 0.7; }
.d2 { left: 10px; top: 8px; transform: rotate(-4deg); opacity: 0.85; }
.d1 { left: 2px; top: 18px; color: var(--ally); }
.bar { display: block; height: 4px; border-radius: 2px; background: color-mix(in srgb, var(--c-fg) 18%, transparent); }
.bar.tone { background: var(--ally); }
.w70 { width: 70%; } .w50 { width: 50%; } .w60 { width: 60%; margin-top: auto; }
.traveler {
  width: 34px;
  height: 40px;
  padding: 0;
  left: 40px;
  top: 40px;
  display: grid;
  place-items: center;
  color: var(--ally);
  border-color: color-mix(in srgb, var(--ally) 45%, var(--c-line-2));
  opacity: 0;
}

/* Cables */
.wire { position: relative; width: 2px; height: 34px; }
.wire-line {
  position: absolute;
  inset: 0;
  border-radius: 2px;
  background: var(--ally);
  transform: scaleY(var(--k, 0));
  transform-origin: top;
}
.wire-dot {
  position: absolute;
  left: 50%;
  top: 0;
  width: 8px;
  height: 8px;
  margin-left: -4px;
  border-radius: 3px;
  background: var(--ally);
  opacity: 0;
}
@media (min-width: 640px) {
  .wire { width: 100%; height: 2px; }
  .wire-line { transform: scaleX(var(--k, 0)); transform-origin: left; }
  .wire-dot { top: 50%; left: 0; margin: -4px 0 0; }
}

/* Ciclo mensual */
.ring-box { position: relative; width: 128px; height: 128px; }
.cycle-ring { width: 100%; height: 100%; overflow: visible; }
.ring-track { fill: var(--ally-soft); stroke: var(--c-line-2); stroke-width: 1.5; }
.ring-arc { fill: none; stroke: var(--ally); stroke-width: 4; stroke-linecap: round; stroke-dasharray: 1; transform: rotate(-90deg); transform-origin: 60px 60px; }
.tick { stroke: var(--c-line-2); stroke-width: 2; stroke-linecap: round; transition: stroke 0.3s ease; }
.tick.on { stroke: var(--ally); }
.orbit { transform-origin: 60px 60px; }
.orbit-dot { fill: var(--ally); opacity: 0; }
.ring-center { position: absolute; inset: 0; display: grid; place-content: center; text-align: center; line-height: 1; }
.ring-big { font-family: var(--font-display); font-size: 1.3rem; font-weight: 600; letter-spacing: -0.02em; color: var(--c-fg); }
.ring-small { margin-top: 0.2rem; font-size: 0.8rem; color: var(--c-fg-2); }

/* Obligaciones */
.outs { display: grid; gap: 0.55rem; width: 100%; max-width: 17rem; margin: 0; padding: 0; list-style: none; }
.out {
  display: flex;
  align-items: center;
  gap: 0.7rem;
  padding: 0.6rem 0.75rem;
  border-radius: 12px;
  border: 1px solid var(--c-line);
  background: var(--c-surface);
  transition: border-color 0.3s ease, box-shadow 0.3s ease;
}
.out.done { border-color: color-mix(in srgb, var(--ally) 40%, var(--c-line)); }
.box {
  display: grid;
  place-items: center;
  flex-shrink: 0;
  width: 28px;
  height: 28px;
  border-radius: 8px;
  background: var(--ally-soft);
  border: 1px solid color-mix(in srgb, var(--ally) 40%, transparent);
}
.box svg { width: 20px; height: 20px; }
.check { fill: none; stroke: var(--ally); stroke-width: 2.6; stroke-linecap: round; stroke-linejoin: round; stroke-dasharray: 1; }
.out-label { display: block; font-size: 1rem; font-weight: 600; color: var(--c-fg); line-height: 1.2; }
.out-sub { display: block; font-size: 0.86rem; color: var(--c-fg-2); line-height: 1.3; }

/* Bucle ambiental (sólo a la vista) */
.is-live .traveler { animation: doc-travel 3.6s var(--ease-in-out) infinite; }
.is-live .wire-dot { animation: wire-run 3.6s linear infinite; animation-delay: 0.9s; }
.is-live .wire-dot.d2 { animation-delay: 2.1s; }
.is-live .orbit { animation: orbit-spin 7.2s linear infinite; }
.is-live .orbit-dot { opacity: 1; }
.is-live .out.done { animation: out-glow 3.6s ease-in-out infinite; animation-delay: calc(2.4s + var(--i) * 0.35s); }
@keyframes doc-travel {
  0%, 10% { opacity: 0; transform: translate3d(0, 0, 0) scale(0.9); }
  25% { opacity: 1; }
  55% { opacity: 1; transform: translate3d(46px, -6px, 0) scale(1); }
  70%, 100% { opacity: 0; transform: translate3d(64px, -6px, 0) scale(0.9); }
}
@keyframes wire-run {
  0% { opacity: 0; transform: translate3d(0, 0, 0); }
  15% { opacity: 1; }
  45% { opacity: 1; transform: translate3d(0, 26px, 0); }
  55%, 100% { opacity: 0; transform: translate3d(0, 26px, 0); }
}
@media (min-width: 640px) {
  @keyframes wire-run {
    0% { opacity: 0; left: 0; }
    15% { opacity: 1; }
    45% { opacity: 1; left: calc(100% - 8px); }
    55%, 100% { opacity: 0; left: calc(100% - 8px); }
  }
}
@keyframes orbit-spin { to { transform: rotate(360deg); } }
@keyframes out-glow {
  0%, 70%, 100% { box-shadow: 0 0 0 0 transparent; }
  80% { box-shadow: 0 0 0 4px color-mix(in srgb, var(--ally) 16%, transparent); }
}

/* ═════════ Impresora ═════════ */
.printer-svg { display: block; width: 100%; max-height: 21rem; margin-inline: auto; overflow: visible; }
.frame rect { fill: color-mix(in srgb, var(--c-fg) 12%, var(--c-surface)); }
.frame .bed { fill: color-mix(in srgb, var(--c-fg) 22%, var(--c-surface)); }
.gantry { fill: color-mix(in srgb, var(--c-fg) 16%, var(--c-surface)); }
.layer { fill: var(--ally); }
.head-body { fill: var(--c-fg); }
.head-vent { fill: color-mix(in srgb, var(--c-paper) 40%, transparent); }
.head-tip { fill: color-mix(in srgb, var(--c-fg) 70%, var(--c-surface)); }
.hot { fill: var(--ally); opacity: 0; transition: opacity 0.3s ease; }
.hot.on { opacity: 1; }
.filament { fill: none; stroke: var(--ally); stroke-width: 1.6; opacity: 0.7; }
.is-live .head.working { animation: head-buzz 0.5s ease-in-out infinite alternate; }
.is-live .hot.on { animation: hot-pulse 1.2s ease-in-out infinite alternate; }
.is-live .filament { animation: fil-sway 3s ease-in-out infinite alternate; }
@keyframes head-buzz { from { transform: translate3d(-0.6px, 0, 0); } to { transform: translate3d(0.6px, 0, 0); } }
@keyframes hot-pulse { from { opacity: 0.55; } to { opacity: 1; } }
@keyframes fil-sway { from { stroke-dashoffset: 0; transform: translate3d(0, 0, 0); } to { transform: translate3d(0, -2px, 0); } }

/* ═════════ Pasos ═════════ */
.steps {
  position: relative;
  display: grid;
  gap: 0.9rem;
  margin-top: 1.75rem;
  padding-top: 1.25rem;
  border-top: 1px solid var(--c-line);
}
.steps-line {
  position: absolute;
  left: calc(0.85rem - 1px);
  top: 2.2rem;
  bottom: 1rem;
  width: 2px;
  border-radius: 2px;
  background: var(--ally);
  transform: scaleY(var(--k, 0));
  transform-origin: top;
}
@media (min-width: 640px) {
  .steps { grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 1rem; }
  .steps-line {
    left: 0.9rem;
    right: calc(33.33% - 0.9rem);
    top: calc(1.25rem + 0.85rem - 1px);
    bottom: auto;
    width: auto;
    height: 2px;
    transform: scaleX(var(--k, 0));
    transform-origin: left;
  }
}
.step { position: relative; display: flex; align-items: flex-start; gap: 0.7rem; }
@media (min-width: 640px) { .step { flex-direction: column; gap: 0.6rem; } }
.step-num {
  position: relative;
  z-index: 1;
  display: grid;
  place-items: center;
  flex-shrink: 0;
  width: 1.75rem;
  height: 1.75rem;
  border-radius: 8px;
  font-family: var(--font-mono);
  font-size: 0.82rem;
  font-weight: 600;
  color: var(--c-fg);
  background: var(--c-surface);
  border: 1.5px solid color-mix(in srgb, var(--ally) 45%, var(--c-line-2));
  transition: background-color 0.3s ease, color 0.3s ease;
}
.step-num.on { background: var(--ally); border-color: var(--ally); color: var(--c-paper); }
.step-text { font-size: 0.98rem; line-height: 1.4; color: var(--c-fg-2); }

@media (prefers-reduced-motion: reduce) {
  .ally-viz * { animation: none !important; }
  .traveler, .wire-dot { opacity: 0 !important; }
}
</style>
