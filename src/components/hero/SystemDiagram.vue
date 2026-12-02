<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { ArrowUpRight } from '@lucide/vue'
import { heroSystems } from './heroSystems'
import { toneStyle } from '@/components/home/tones'

/**
 * Diagrama vivo del hero (≥ 768px): las partes de la tecnología de una empresa
 * conectadas a "Tu empresa".
 * - Las líneas se dibujan al cargar y después una luz suave recorre cada una
 *   de forma continua (CSS; se pausa fuera de pantalla o con la pestaña oculta).
 * - Cada parte es un enlace: hover / foco resalta su línea y explica el beneficio.
 * - Clases js-* son los ganchos del movimiento con scroll (InteractiveHero).
 * Coordenadas: lienzo 640 × 560 (ventana visible y 44–516); los nodos HTML usan % del mismo sistema.
 */
const W = 640
/* Ventana visible del lienzo (recorta el margen vertical sobrante) */
const VY = 44
const VH = 472
const CX = 320
const CY = 280

const active = ref<string | null>(null)
const current = computed(() => heroSystems.find((s) => s.id === active.value) ?? null)

const rootRef = ref<HTMLElement>()
const paused = ref(false)
const pos = (x: number, y: number) => ({ left: `${(x / W) * 100}%`, top: `${((y - VY) / VH) * 100}%` })

let io: IntersectionObserver | null = null
let inView = true
const sync = () => {
  paused.value = !inView || document.hidden
}

onMounted(() => {
  document.addEventListener('visibilitychange', sync)
  if (rootRef.value && 'IntersectionObserver' in window) {
    io = new IntersectionObserver((entries) => {
      inView = entries.some((e) => e.isIntersecting)
      sync()
    })
    io.observe(rootRef.value)
  }
})
onUnmounted(() => {
  io?.disconnect()
  document.removeEventListener('visibilitychange', sync)
})
</script>

<template>
  <div ref="rootRef" class="diagram" :class="{ 'has-active': active, 'is-paused': paused }">
    <div class="diagram-tilt">
      <svg class="absolute inset-0 h-full w-full overflow-visible" :viewBox="`0 ${VY} ${W} ${VH}`" fill="none" aria-hidden="true">
        <g v-for="(s, i) in heroSystems" :key="s.id" class="link" :class="{ 'is-on': active === s.id }" :style="{ '--i': i, ...toneStyle(s.tone) }">
          <!-- Línea base: se dibuja al cargar y "respira" muy despacio -->
          <path :d="s.path" pathLength="1" class="trace" />
          <!-- Luz que fluye: halo amplio + núcleo fino con el mismo trazo -->
          <path :d="s.path" pathLength="1" class="flow flow-halo" />
          <path :d="s.path" pathLength="1" class="flow flow-core" />
        </g>
      </svg>

      <!-- Tu empresa -->
      <div class="core-wrap" :style="pos(CX, CY)">
        <div class="core js-core diagram-fade" style="--d: 380ms">
          <span class="block font-display text-[1.2rem] font-semibold tracking-[-0.02em]">Tu empresa</span>
          <span class="core-sub mt-1 block text-[0.85rem] leading-snug">Tu equipo, tus clientes y tu día a día</span>
        </div>
      </div>

      <!-- Partes conectadas -->
      <ul class="contents" aria-label="Lo que DASTI conecta en tu empresa">
        <li
          v-for="(s, i) in heroSystems"
          :key="s.id"
          class="node-wrap"
          :style="pos(s.x, s.y)"
        >
          <div class="diagram-fade" :class="s.x < CX ? 'js-node-l' : 'js-node-r'" :style="{ '--d': `${700 + i * 90}ms` }">
            <RouterLink
              :to="s.to"
              class="node"
              :class="{ 'is-on': active === s.id }"
              :style="{ '--f': `${i * -1.3}s`, ...toneStyle(s.tone) }"
              @pointerenter="active = s.id"
              @pointerleave="active = null"
              @focus="active = s.id"
              @blur="active = null"
            >
              <span class="node-icon" aria-hidden="true"><component :is="s.icon" :size="15" :stroke-width="1.8" /></span>
              <span class="min-w-0">{{ s.label }}</span>
              <span class="sr-only">: {{ s.desc }}</span>
            </RouterLink>
          </div>
        </li>
      </ul>
    </div>

    <!-- Explicación de la parte activa -->
    <div class="readout" aria-hidden="true">
      <Transition
        mode="out-in"
        enter-active-class="transition duration-200 ease-out"
        enter-from-class="opacity-0 translate-y-1"
        leave-active-class="transition duration-100"
        leave-to-class="opacity-0"
      >
        <p v-if="current" :key="current.id" class="flex min-w-0 items-baseline gap-2 text-[0.94rem] leading-snug">
          <span class="shrink-0 font-medium text-fg">{{ current.label }}.</span>
          <span class="text-fg-2">{{ current.desc }}</span>
          <ArrowUpRight :size="14" class="shrink-0 self-center text-fg-3" />
        </p>
        <p v-else key="none" class="text-[0.94rem] leading-snug text-fg-3">
          Pasa el cursor por cada parte para ver cómo te ayudamos.
        </p>
      </Transition>
    </div>
  </div>
</template>

<style scoped>
.diagram { position: relative; width: 100%; }

.diagram-tilt {
  position: relative;
  width: 100%;
  aspect-ratio: 640 / 472;
  transform-style: preserve-3d;
  /* Profundidad sutil con el cursor (usePointerVars escribe --px / --py sólo en escritorio) */
  transform: perspective(1400px) rotateX(calc(var(--py, 0) * -5deg)) rotateY(calc(var(--px, 0) * 6deg));
  transition: transform 0.9s var(--ease-out);
}

/* ── Líneas: cada una con el color de su área ── */
.trace {
  stroke: color-mix(in srgb, var(--tone) 55%, transparent);
  stroke-width: 1.6;
  stroke-linecap: round;
  stroke-dasharray: 1;
  stroke-dashoffset: 1;
  animation:
    trace-draw 1.2s var(--ease-out) forwards,
    breathe 6s ease-in-out infinite alternate;
  animation-delay: calc(520ms + var(--i) * 90ms), calc(2s + var(--i) * -0.9s);
  transition: stroke 0.25s ease, stroke-width 0.25s ease;
}

.flow {
  stroke-linecap: round;
  stroke-dasharray: 0.16 1.84;
  stroke-dashoffset: 0.16;
  opacity: 0;
  animation:
    flow-in 0.8s ease forwards,
    flow-run 5.6s cubic-bezier(0.45, 0, 0.55, 1) infinite;
  animation-delay: calc(1.6s + var(--i) * 0.35s), calc(1.6s + var(--i) * 0.35s);
}
.flow-halo { stroke: color-mix(in srgb, var(--tone) 26%, transparent); stroke-width: 8; }
.flow-core { stroke: var(--tone); stroke-width: 2; }
/* La mitad de las líneas fluye hacia la empresa y la otra mitad hacia afuera */
.link:nth-child(even) .flow { animation-direction: normal, reverse; }

.has-active .link { opacity: 0.28; transition: opacity 0.25s ease; }
.has-active .link.is-on { opacity: 1; }
.link.is-on .trace { stroke: var(--tone); stroke-width: 2.2; }

.is-paused .trace,
.is-paused .flow,
.is-paused .node { animation-play-state: paused; }

/* ── Tarjetas ── */
.core-wrap,
.node-wrap {
  position: absolute;
  transform: translate3d(-50%, -50%, 0);
}
.core-wrap { width: 32%; transform: translate3d(-50%, -50%, 26px); }
.node-wrap { width: 28%; transform: translate3d(-50%, -50%, 12px); }

.core {
  padding: 16px 18px 17px;
  border-radius: 14px;
  background: var(--c-fg);
  color: var(--c-paper);
  box-shadow: var(--shadow-float);
}
.core-sub { color: color-mix(in srgb, var(--c-paper) 68%, transparent); }

.node {
  display: flex;
  align-items: center;
  gap: 10px;
  width: 100%;
  min-height: 50px;
  padding: 7px 11px 7px 7px;
  border-radius: 12px;
  border: 1px solid var(--c-line);
  background: var(--c-surface);
  color: var(--c-fg);
  font-size: 0.86rem;
  font-weight: 500;
  line-height: 1.25;
  letter-spacing: -0.01em;
  box-shadow: var(--shadow-soft);
  transition: border-color 0.2s ease, background-color 0.2s ease;
  animation: float 7s ease-in-out infinite alternate;
  animation-delay: var(--f, 0s);
}
.node-icon {
  display: grid;
  place-items: center;
  flex-shrink: 0;
  width: 32px;
  height: 32px;
  border-radius: 9px;
  background: var(--tone);
  color: var(--c-paper);
}
.node:hover,
.node.is-on { border-color: var(--tone); }
.node:focus-visible { outline: 2px solid var(--tone); outline-offset: 3px; }

.readout {
  display: flex;
  align-items: center;
  min-height: 48px;
  margin-top: 12px;
  padding-top: 12px;
  border-top: 1px solid var(--c-line);
}

@media (hover: none) {
  .readout { display: none; }
}

.diagram-fade {
  animation: fade-in 0.7s var(--ease-out) both;
  animation-delay: var(--d, 0ms);
}

@keyframes trace-draw { to { stroke-dashoffset: 0; } }
@keyframes breathe {
  from { opacity: 1; }
  to { opacity: 0.55; }
}
@keyframes flow-in { to { opacity: 1; } }
@keyframes flow-run {
  0% { stroke-dashoffset: 0.16; }
  72%, 100% { stroke-dashoffset: -1; }
}
@keyframes float {
  from { transform: translate3d(0, -2px, 0); }
  to { transform: translate3d(0, 3px, 0); }
}

@media (prefers-reduced-motion: reduce) {
  .trace { animation: none; stroke-dashoffset: 0; }
  .flow { display: none; }
  .node { animation: none; }
  .diagram-tilt { transform: none; }
}
</style>
