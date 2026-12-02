<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { useSectionProgress } from '@/composables/useSectionProgress'
import type { GroupArt } from '@/components/alliances/allyLook'

/**
 * Dibujo pequeño que explica un grupo de servicios de un aliado y se arma con
 * el scroll (trazos que se dibujan, piezas que entran en orden). Mientras está
 * en pantalla conserva un movimiento muy leve; con movimiento reducido se
 * muestra completo y quieto. Es ilustrativo: no representa datos reales.
 *
 * - stamp:    documento que se sella + calendario por cuatrimestre (REPSE)
 * - ledger:   comprobantes que entran a la calculadora + barras de cada mes (contabilidad)
 * - calendar: mes que se va marcando + recibos de nómina que salen (fiscal y nóminas)
 * - parts:    engrane que se traza + pieza que crece capa por capa (impresión 3D)
 * - laser:    cabezal que graba un logotipo línea por línea sobre madera (grabado láser)
 * - brand:    llavero que se traza y recibe tu marca (personalización)
 */
const props = defineProps<{ kind: GroupArt; label: string }>()

const root = ref<HTMLElement>()
const progress = useSectionProgress(root, 0.92, 0.42)
const live = ref(false)
let io: IntersectionObserver | null = null

onMounted(() => {
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches || !root.value) return
  io = new IntersectionObserver(([e]) => (live.value = e.isIntersecting), { threshold: 0.15 })
  io.observe(root.value)
})
onBeforeUnmount(() => io?.disconnect())

/** Avance de un tramo [a, b] del progreso total (0 → 1). */
const s = (a: number, b: number) => Math.min(1, Math.max(0, (progress.value - a) / (b - a)))
const draw = (a: number, b: number) => ({ strokeDashoffset: 1 - s(a, b) })
const fade = (a: number, b: number) => ({ opacity: s(a, b) })

/* ── stamp ── */
const stampY = computed(() => -46 * (1 - s(0.32, 0.5)) - 26 * s(0.58, 0.72))
const quarters = ['Ene – Abr', 'May – Ago', 'Sep – Dic']

/* ── ledger ── (alturas ilustrativas) */
const bars = [34, 42, 38, 50, 47, 58, 54, 63, 60, 70, 68, 78]
const months = ['E', 'F', 'M', 'A', 'M', 'J', 'J', 'A', 'S', 'O', 'N', 'D']
const trend = bars.map((h, i) => `${118 + i * 13.2},${160 - h - 6}`).join(' ')

/* ── calendar ── */
const cells = Array.from({ length: 35 }, (_, k) => ({ k, x: 30 + (k % 7) * 19.4, y: 78 + Math.floor(k / 7) * 19 }))
const marked = 17

/* ── parts ── engrane de 10 dientes */
const gear = (() => {
  const cx = 82, cy = 112, r1 = 34, r2 = 44, n = 10
  const pts: string[] = []
  for (let i = 0; i < n; i++) {
    const a0 = (i / n) * Math.PI * 2
    const w = (Math.PI * 2) / n
    const p = (a: number, r: number) => `${(cx + Math.cos(a) * r).toFixed(1)},${(cy + Math.sin(a) * r).toFixed(1)}`
    pts.push(p(a0, r1), p(a0 + w * 0.18, r2), p(a0 + w * 0.48, r2), p(a0 + w * 0.66, r1))
  }
  return `M${pts.join(' L')} Z`
})()
const layers = Array.from({ length: 9 }, (_, i) => i)

/* ── laser ── logotipo circular grabado en barrido (raster), renglón por renglón */
const LC = { x: 99, y: 120, r: 34 }
const rows = Array.from({ length: 10 }, (_, i) => {
  const y = LC.y - LC.r + 4 + i * 6.6
  const h = Math.sqrt(Math.max(0, LC.r * LC.r - (y - LC.y) ** 2))
  return { i, y, x1: LC.x - h, x2: LC.x + h }
})
const laserT = computed(() => s(0.12, 0.84))
const laserHead = computed(() => {
  const t = laserT.value * rows.length
  const row = rows[Math.min(rows.length - 1, Math.floor(t))]!
  const f = t >= rows.length ? 1 : t % 1
  return { x: row.x1 + (row.x2 - row.x1) * f, y: row.y }
})
const rowFill = (i: number) => Math.min(1, Math.max(0, laserT.value * rows.length - i))
const laserChips = ['Logotipos', 'Nombres', 'Placas']
</script>

<template>
  <figure ref="root" class="gart" :class="[`gart--${kind}`, { 'is-live': live }]" :aria-label="label">
    <svg viewBox="0 0 280 200" aria-hidden="true">
      <!-- ───────── REPSE: documento sellado + cuatrimestres ───────── -->
      <template v-if="props.kind === 'stamp'">
        <rect x="22" y="26" width="128" height="156" rx="12" class="paper" />
        <line v-for="i in 5" :key="i" x1="40" :x2="i === 1 ? 104 : 132" :y1="48 + i * 16" :y2="48 + i * 16"
          pathLength="1" class="ink" :class="{ 'ink--strong': i === 1 }" :style="draw(0.02 + i * 0.05, 0.2 + i * 0.05)" />
        <g class="seal" :style="{ opacity: s(0.5, 0.58), transform: `scale(${0.6 + 0.4 * s(0.5, 0.6)})` }">
          <circle cx="112" cy="152" r="19" class="seal-ring" />
          <circle cx="112" cy="152" r="13" class="seal-core" />
          <path d="M105 152l5 5 9-10" pathLength="1" class="check" :style="draw(0.56, 0.68)" />
        </g>
        <g class="stamp" :style="{ transform: `translateY(${stampY}px)`, opacity: s(0.26, 0.34) }">
          <rect x="104" y="96" width="16" height="22" rx="5" class="stamp-handle" />
          <rect x="94" y="116" width="36" height="12" rx="4" class="stamp-base" />
        </g>
        <text x="172" y="44" class="t-title">Cada cuatrimestre</text>
        <g v-for="(q, i) in quarters" :key="q" :style="fade(0.08 + i * 0.06, 0.2 + i * 0.06)">
          <rect x="172" :y="60 + i * 38" width="92" height="28" rx="8" class="slot" />
          <rect x="172" :y="60 + i * 38" width="92" height="28" rx="8" class="slot-fill"
            :style="{ transform: `scaleX(${s(0.62 + i * 0.1, 0.74 + i * 0.1)})` }" />
          <text x="184" :y="78.5 + i * 38" class="t-small">{{ q }}</text>
          <circle cx="252" :cy="74 + i * 38" r="6" class="dot" :style="fade(0.72 + i * 0.1, 0.76 + i * 0.1)" />
        </g>
      </template>

      <!-- ───────── Contabilidad: comprobantes → calculadora → barras ───────── -->
      <template v-else-if="props.kind === 'ledger'">
        <g class="receipts">
          <rect v-for="i in 3" :key="i" :x="30 + (i - 1) * 6" y="20" width="34" height="42" rx="5" class="paper receipt"
            :style="{ '--i': i, opacity: s(0.02 + i * 0.06, 0.14 + i * 0.06) }" />
        </g>
        <rect x="18" y="74" width="70" height="104" rx="12" class="calc" :style="fade(0, 0.12)" />
        <rect x="28" y="84" width="50" height="20" rx="5" class="calc-screen" :style="fade(0.05, 0.15)" />
        <g :style="fade(0.08, 0.2)">
          <circle v-for="k in 9" :key="k" :cx="35 + ((k - 1) % 3) * 18" :cy="122 + Math.floor((k - 1) / 3) * 18" r="5" class="key" />
        </g>
        <line x1="112" y1="160" x2="272" y2="160" pathLength="1" class="axis" :style="draw(0.05, 0.25)" />
        <rect v-for="(h, i) in bars" :key="i" :x="113 + i * 13.2" :y="160 - h" width="9" :height="h" rx="3" class="bar"
          :style="{ transform: `scaleY(${s(0.16 + i * 0.04, 0.34 + i * 0.04)})` }" />
        <polyline :points="trend" pathLength="1" class="trend" :style="draw(0.66, 0.94)" />
        <text v-for="(m, i) in months" :key="`m${i}`" :x="117.5 + i * 13.2" y="178" text-anchor="middle" class="t-tiny">{{ m }}</text>
        <text x="112" y="40" class="t-title">Cada mes, al día</text>
      </template>

      <!-- ───────── Fiscal y nóminas: mes marcado + recibos ───────── -->
      <template v-else-if="props.kind === 'calendar'">
        <rect x="18" y="26" width="150" height="160" rx="14" class="paper" />
        <rect x="18" y="26" width="150" height="34" rx="14" class="cal-head" />
        <rect x="18" y="46" width="150" height="14" class="cal-head" />
        <text x="32" y="48" class="t-title t-mark">Este mes</text>
        <rect v-for="c in cells" :key="c.k" :x="c.x" :y="c.y" width="14" height="12" rx="3" class="cell"
          :class="{ 'cell--on': c.k < marked }" :style="c.k < marked ? fade(0.1 + c.k * 0.018, 0.16 + c.k * 0.018) : undefined" />
        <g :style="fade(0.46, 0.54)">
          <circle :cx="cells[marked]!.x + 7" :cy="cells[marked]!.y + 6" r="11" class="mark-ring" />
          <path :d="`M${cells[marked]!.x + 2} ${cells[marked]!.y + 6}l4 4 8-8`" pathLength="1" class="check check--g" :style="draw(0.5, 0.62)" />
        </g>
        <rect x="190" y="150" width="78" height="36" rx="10" class="tray" />
        <g v-for="i in 3" :key="`p${i}`" class="slip"
          :style="{ '--i': i, transform: `translateY(${(1 - s(0.36 + i * 0.12, 0.56 + i * 0.12)) * 40 - (i - 1) * 24}px)`, opacity: s(0.36 + i * 0.12, 0.44 + i * 0.12) }">
          <rect x="198" y="112" width="62" height="36" rx="6" class="paper" />
          <line x1="208" y1="123" x2="236" y2="123" class="ink ink--strong" />
          <line x1="208" y1="134" x2="248" y2="134" class="ink" />
          <circle cx="248" cy="123" r="5" class="dot" />
        </g>
        <text x="190" y="36" class="t-title">Recibos de</text>
        <text x="190" y="52" class="t-title">nómina</text>
      </template>

      <!-- ───────── Impresión 3D: engrane + pieza capa por capa ───────── -->
      <template v-else-if="props.kind === 'parts'">
        <g class="gear-wrap">
          <path :d="gear" class="gear-fill" :style="fade(0.4, 0.6)" />
          <path :d="gear" pathLength="1" class="gear-line" :style="draw(0.04, 0.46)" />
          <circle cx="82" cy="112" r="11" pathLength="1" class="gear-line" :style="draw(0.3, 0.5)" />
        </g>
        <line x1="160" y1="172" x2="268" y2="172" class="axis" />
        <rect v-for="i in layers" :key="i" :x="176 + (i % 2) * 2" :y="164 - i * 9" :width="74 - (i % 2) * 4" height="7" rx="2.5" class="layer"
          :style="{ transform: `scaleX(${s(0.24 + i * 0.07, 0.3 + i * 0.07)})` }" />
        <g class="nozzle" :style="{ transform: `translate(${(s(0.24, 0.9) * 9 % 1) * 70}px, ${-Math.min(8, Math.floor(s(0.24, 0.9) * 9)) * 9}px)`, opacity: 1 - s(0.9, 0.96) }">
          <path d="M176 147h18l-6 10h-6z" class="nozzle-body" />
          <circle cx="185" cy="160" r="2.4" class="hot" />
        </g>
        <text x="160" y="40" class="t-title">Pieza por pieza</text>
      </template>

      <!-- ───────── Grabado láser: logotipo grabado en madera ───────── -->
      <template v-else-if="props.kind === 'laser'">
        <rect x="24" y="66" width="150" height="112" rx="12" class="board" :style="fade(0, 0.12)" />
        <path d="M34 92h130M34 118h130M34 150h130" class="grain" :style="fade(0.02, 0.14)" />
        <line
          v-for="row in rows"
          :key="row.i"
          :x1="row.x1"
          :y1="row.y"
          :x2="row.x1 + (row.x2 - row.x1) * rowFill(row.i)"
          :y2="row.y"
          class="burn"
        />
        <circle :cx="LC.x" :cy="LC.y" :r="LC.r + 6" pathLength="1" class="burn-ring" :style="draw(0.8, 0.94)" />
        <!-- cabezal + rayo -->
        <g class="laser-head" :style="{ transform: `translate(${laserHead.x - 99}px, 0)`, opacity: 1 - s(0.9, 0.97) }">
          <rect x="86" y="30" width="26" height="16" rx="4" class="head-body" />
          <rect x="95" y="46" width="8" height="6" rx="1.5" class="head-body" />
        </g>
        <line
          :x1="laserHead.x" y1="52" :x2="laserHead.x" :y2="laserHead.y"
          class="beam" :style="{ opacity: (laserT > 0 && laserT < 1 ? 1 : 0) * (1 - s(0.9, 0.97)) }"
        />
        <circle :cx="laserHead.x" :cy="laserHead.y" r="3.2" class="hot" :style="{ opacity: laserT > 0 && laserT < 1 ? 1 : 0 }" />
        <g class="smoke" :style="{ transform: `translate(${laserHead.x}px, ${laserHead.y}px)`, opacity: laserT > 0 && laserT < 1 ? 1 : 0 }">
          <circle cx="0" cy="-8" r="3" /><circle cx="4" cy="-15" r="2.4" /><circle cx="-2" cy="-21" r="1.8" />
        </g>
        <text x="194" y="76" class="t-title">Tu diseño,</text>
        <text x="194" y="92" class="t-title">grabado</text>
        <g v-for="(c, i) in laserChips" :key="c" :style="fade(0.5 + i * 0.1, 0.62 + i * 0.1)">
          <rect x="194" :y="108 + i * 24" width="70" height="19" rx="9.5" class="chip" />
          <circle cx="205" :cy="117.5 + i * 24" r="3" class="dot" />
          <text x="213" :y="121.5 + i * 24" class="t-tiny t-chip">{{ c }}</text>
        </g>
      </template>

      <!-- ───────── Personalización: llavero con tu marca ───────── -->
      <template v-else>
        <path d="M40 70h96a18 18 0 0 1 18 18v60a18 18 0 0 1-18 18H40a18 18 0 0 1-18-18V88a18 18 0 0 1 18-18z" class="tag-fill" :style="fade(0.3, 0.5)" />
        <path d="M40 70h96a18 18 0 0 1 18 18v60a18 18 0 0 1-18 18H40a18 18 0 0 1-18-18V88a18 18 0 0 1 18-18z" pathLength="1" class="gear-line" :style="draw(0.04, 0.4)" />
        <circle cx="42" cy="90" r="6" pathLength="1" class="gear-line" :style="draw(0.3, 0.42)" />
        <path d="M42 84c-4-26 26-38 40-20" pathLength="1" class="gear-line" :style="draw(0.36, 0.5)" />
        <g class="brand" :style="{ opacity: s(0.48, 0.58), transform: `scale(${0.7 + 0.3 * s(0.48, 0.62)})` }">
          <circle cx="98" cy="118" r="26" class="brand-mark" />
          <text x="98" y="122" text-anchor="middle" class="t-small t-mark">Tu marca</text>
        </g>
        <g v-for="(p, i) in [[170, 60], [252, 84], [196, 168]]" :key="i" class="spark" :style="{ '--i': i, opacity: s(0.62 + i * 0.06, 0.7 + i * 0.06) }">
          <path :d="`M${p[0]} ${p[1]! - 7}v14M${p[0]! - 7} ${p[1]}h14`" class="spark-line" />
        </g>
        <path d="M184 98h44l-5 50h-34z" pathLength="1" class="ink-line" :style="draw(0.5, 0.74)" />
        <path d="M228 108c12 0 12 22 -2 22" pathLength="1" class="ink-line" :style="draw(0.66, 0.8)" />
        <circle cx="206" cy="122" r="8" class="dot" :style="fade(0.78, 0.86)" />
        <text x="160" y="40" class="t-title">Con tu marca</text>
      </template>
    </svg>
  </figure>
</template>

<style scoped>
.gart { margin: 0; width: 100%; }
.gart svg { display: block; width: 100%; height: auto; overflow: visible; }

[pathLength] { stroke-dasharray: 1; }

.paper { fill: var(--c-surface); stroke: var(--c-line-2); stroke-width: 1.2; }
.ink { stroke: var(--c-line-2); stroke-width: 5; stroke-linecap: round; }
.ink--strong { stroke: color-mix(in srgb, var(--g) 55%, var(--c-line-2)); }
.ink-line { fill: none; stroke: var(--c-fg-3); stroke-width: 2; stroke-linecap: round; stroke-linejoin: round; }
.check { fill: none; stroke: var(--c-surface); stroke-width: 3; stroke-linecap: round; stroke-linejoin: round; }
.check--g { stroke: var(--g); }
.dot { fill: var(--g); }

.t-title { font-size: 13px; font-weight: 600; fill: var(--c-fg); letter-spacing: -0.01em; }
.t-small { font-size: 11.5px; font-weight: 500; fill: var(--c-fg-2); }
.t-tiny { font-size: 9.5px; fill: var(--c-fg-3); }
.t-on { fill: var(--c-on-ink); }
.t-mark { fill: #0F1B33; font-weight: 600; }

/* laser */
.board { fill: color-mix(in srgb, var(--c-wood) 22%, var(--c-surface)); stroke: color-mix(in srgb, var(--c-wood) 45%, var(--c-line-2)); stroke-width: 1.2; }
.grain { fill: none; stroke: color-mix(in srgb, var(--c-wood) 18%, transparent); stroke-width: 1; stroke-dasharray: 18 6 40 8; }
.burn { stroke: color-mix(in srgb, var(--c-wood) 55%, #2A1608); stroke-width: 4.6; stroke-linecap: round; }
.burn-ring { fill: none; stroke: color-mix(in srgb, var(--c-wood) 55%, #2A1608); stroke-width: 2; }
.head-body { fill: color-mix(in srgb, var(--g) 35%, var(--c-fg)); }
.beam { stroke: var(--g); stroke-width: 2; filter: drop-shadow(0 0 3px var(--g)); }
.hot { fill: #FFF3C4; filter: drop-shadow(0 0 4px var(--g)) drop-shadow(0 0 8px var(--g)); }
.smoke circle { fill: var(--c-fg-3); opacity: 0.18; }
.is-live .smoke circle { animation: smoke 1.6s ease-out infinite; }
.is-live .smoke circle:nth-child(2) { animation-delay: 0.4s; }
.is-live .smoke circle:nth-child(3) { animation-delay: 0.8s; }
@keyframes smoke { from { transform: translateY(0); opacity: 0.25; } to { transform: translateY(-10px); opacity: 0; } }
.chip { fill: var(--c-surface); stroke: var(--c-line-2); }
.t-chip { fill: var(--c-fg-2); font-weight: 500; }

/* stamp */
.seal { transform-box: fill-box; transform-origin: center; }
.seal-ring { fill: none; stroke: var(--g); stroke-width: 2; stroke-dasharray: 3 3; }
.seal-core { fill: var(--g); }
.stamp-handle { fill: color-mix(in srgb, var(--g) 70%, var(--c-fg)); }
.stamp-base { fill: var(--g); }
.slot { fill: var(--c-surface); stroke: var(--c-line-2); }
.slot-fill { fill: var(--g-soft); transform-box: fill-box; transform-origin: left center; }

/* ledger */
.calc { fill: color-mix(in srgb, var(--g) 16%, var(--c-surface)); stroke: color-mix(in srgb, var(--g) 40%, var(--c-line-2)); }
.calc-screen { fill: var(--c-surface); stroke: var(--c-line-2); }
.key { fill: color-mix(in srgb, var(--g) 45%, var(--c-surface)); }
.receipt { transform-box: fill-box; }
.axis { stroke: var(--c-line-2); stroke-width: 1.5; }
.bar { fill: var(--g); transform-box: fill-box; transform-origin: bottom; opacity: 0.88; }
.trend { fill: none; stroke: var(--c-fg-2); stroke-width: 1.6; stroke-linecap: round; stroke-linejoin: round; }

/* calendar */
.cal-head { fill: var(--g); }
.cell { fill: var(--c-paper-2); stroke: var(--c-line); }
.cell--on { fill: var(--g-soft); stroke: color-mix(in srgb, var(--g) 35%, transparent); }
.mark-ring { fill: var(--c-surface); stroke: var(--g); stroke-width: 2; }
.tray { fill: color-mix(in srgb, var(--g) 22%, var(--c-surface)); stroke: color-mix(in srgb, var(--g) 45%, var(--c-line-2)); }

/* parts */
.gear-wrap { transform-box: fill-box; transform-origin: center; }
.gear-fill { fill: color-mix(in srgb, var(--g) 16%, var(--c-surface)); }
.gear-line { fill: none; stroke: var(--g); stroke-width: 2.2; stroke-linejoin: round; stroke-linecap: round; }
.layer { fill: var(--g); transform-box: fill-box; transform-origin: left center; opacity: 0.9; }
.layer:nth-child(even) { opacity: 0.7; }
.nozzle-body { fill: var(--c-fg-2); }
.hot { fill: var(--g); }

/* brand */
.tag-fill { fill: color-mix(in srgb, var(--g) 16%, var(--c-surface)); }
.brand { transform-box: fill-box; transform-origin: center; }
.brand-mark { fill: var(--g); }
.spark-line { stroke: var(--g); stroke-width: 2.4; stroke-linecap: round; }
.spark { transform-box: fill-box; transform-origin: center; }

/* ── Movimiento leve mientras está en pantalla ── */
.is-live .receipt { animation: drop 3.6s var(--ease-out) infinite; animation-delay: calc(var(--i) * 1.2s); }
.is-live .slip:first-of-type { animation: bob 4s ease-in-out infinite; }
.is-live .seal-ring { animation: spin 14s linear infinite; transform-box: fill-box; transform-origin: center; }
.is-live.gart--parts .gear-wrap { animation: spin 18s linear infinite; }
.is-live .spark { animation: twinkle 2.6s ease-in-out infinite; animation-delay: calc(var(--i) * 0.5s); }
.is-live .hot { animation: hot 1.2s ease-in-out infinite; }

@keyframes drop {
  0%, 60% { translate: 0 0; }
  80% { translate: 0 8px; }
  100% { translate: 0 0; }
}
@keyframes bob { 50% { translate: 0 -3px; } }
@keyframes spin { to { rotate: 360deg; } }
@keyframes twinkle { 50% { scale: 0.6; } }
@keyframes hot { 50% { opacity: 0.4; } }

@media (prefers-reduced-motion: reduce) {
  .gart * { animation: none !important; }
}
</style>
