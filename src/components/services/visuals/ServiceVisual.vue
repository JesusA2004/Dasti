<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, type Component } from 'vue'
import type { ServiceVisual } from '@/data/services'
import { prefersReducedMotion, useGsap } from '@/composables/useGsap'
import InterfaceVisual from './InterfaceVisual.vue'
import MailAuthVisual from './MailAuthVisual.vue'
import NetworkVisual from './NetworkVisual.vue'
import DiagnosticVisual from './DiagnosticVisual.vue'
import FlowVisual from './FlowVisual.vue'
import AdvisoryVisual from './AdvisoryVisual.vue'
import PosVisual from './PosVisual.vue'

/**
 * Diagrama vivo de un área de servicio, dibujado en SVG (sin fotos de stock).
 *
 * Movimiento:
 * - Entrada: los trazos se dibujan al entrar en vista (v-reveal).
 * - Ambiente: flujo tranquilo por las líneas, piezas que flotan, un
 *   dispositivo que se desplaza. Corre solo y se PAUSA fuera de pantalla
 *   (clase .is-live + pauseAnimations() para SMIL).
 * - Scroll: capas .sv-par se desplazan con la página (sólo escritorio con
 *   puntero fino, vía useGsap/ScrollTrigger, revertido al desmontar).
 * - prefers-reduced-motion: todo queda estático en su estado final.
 *
 * Las marcas 1/2/3 del dibujo se explican en la leyenda HTML (legible en
 * móvil y para lectores de pantalla).
 */
const props = withDefaults(defineProps<{ kind: ServiceVisual; tone?: 'paper' | 'ink' }>(), { tone: 'paper' })

const registry: Record<ServiceVisual, { comp: Component; label: string; notes: string[] }> = {
  interface: {
    comp: InterfaceVisual,
    label: 'Dibujo de un sistema administrativo con menú, resumen y gráfica de ventas, junto a una página web vista en el celular.',
    notes: ['Cada persona ve sólo lo que le toca', 'Reportes que se generan solos', 'Tu página se ve bien en el celular'],
  },
  mail: {
    comp: MailAuthVisual,
    label: 'Dibujo de un correo que sale con el nombre de tu empresa, se verifica y llega a la bandeja de entrada en lugar de spam; abajo, una cuenta para cada área.',
    notes: ['Correos con el nombre de tu empresa', 'Llegan a la bandeja de entrada y no a spam', 'Una cuenta para cada área'],
  },
  network: {
    comp: NetworkVisual,
    label: 'Dibujo de la red de una oficina: internet llega al router y se reparte a tres antenas en recepción, oficinas y bodega; una persona camina con su celular sin perder señal.',
    notes: ['Una red para tu equipo y otra para visitas', 'Buena señal en toda la oficina', 'Caminas y la conexión no se corta'],
  },
  diagnostic: {
    comp: DiagnosticVisual,
    label: 'Dibujo de una laptop en revisión con la lista de lo que se hace: disco más rápido, más memoria, sistema optimizado, limpieza e impresora compartida.',
    notes: ['Revisamos tu equipo por dentro y por fuera', 'Lo hacemos más rápido sin comprar uno nuevo', 'Impresoras listas para todo el equipo'],
  },
  flow: {
    comp: FlowVisual,
    label: 'Dibujo de un proceso automático: los mensajes de WhatsApp y de tu web se revisan, se guardan en tu sistema, avisan a tu equipo y generan un reporte.',
    notes: ['Los datos llegan solos de WhatsApp o de tu web', 'Tus sistemas se pasan la información', 'Reportes y avisos sin hacerlos a mano'],
  },
  advisory: {
    comp: AdvisoryVisual,
    label: 'Dibujo de una ruta: de una tecnología desordenada, pasando por revisar, detectar lo que falta, priorizar y orientar, hasta un plan ordenado.',
    notes: ['Vemos cómo está tu tecnología hoy', 'Detectamos lo que falta', 'Te decimos qué hacer primero'],
  },
  pos: {
    comp: PosVisual,
    label: 'Dibujo de un punto de venta: en una tableta se tocan los productos de la mesa 4, se arma el pedido y al cobrar sale el ticket de la impresora; abajo, el corte de caja del día y una tarjeta de cliente que junta sellos, marcada como próximamente.',
    notes: ['Cobras rápido y el ticket sale al momento', 'El corte de caja del día, sin hacer cuentas a mano', 'Próximamente: tus clientes juntan puntos'],
  },
}

const entry = computed(() => registry[props.kind])

const root = ref<HTMLElement>()
const live = ref(false)
let io: IntersectionObserver | null = null

const setSmil = (on: boolean) => {
  const svg = root.value?.querySelector('svg') as SVGSVGElement | null
  if (!svg || typeof svg.pauseAnimations !== 'function') return
  if (on) svg.unpauseAnimations()
  else svg.pauseAnimations()
}

onMounted(() => {
  if (prefersReducedMotion()) {
    setSmil(false)
    return
  }
  setSmil(false)
  io = new IntersectionObserver(
    ([e]) => {
      live.value = e.isIntersecting
      setSmil(e.isIntersecting)
    },
    { rootMargin: '80px 0px' },
  )
  if (root.value) io.observe(root.value)
})
onBeforeUnmount(() => io?.disconnect())

/* Parallax moderado ligado al scroll (en celular / tableta, la mitad de recorrido) */
useGsap(root, ({ gsap, isDesktop }) => {
  if (!root.value) return
  const layers = root.value.querySelectorAll<SVGGElement>('.sv-par')
  const amp = isDesktop ? 14 : 7
  layers.forEach((el) => {
    const depth = Number(el.dataset.depth ?? 1)
    gsap.fromTo(
      el,
      { y: amp * depth },
      { y: -amp * depth, ease: 'none', scrollTrigger: { trigger: root.value, start: 'top bottom', end: 'bottom top', scrub: 0.6 } },
    )
  })
})
</script>

<template>
  <figure ref="root" class="sv-root m-0" :class="[tone === 'ink' ? 'sv-ink' : 'sv-paper', live ? 'is-live' : '']">
    <div v-reveal="'fade'" class="sv-canvas">
      <component :is="entry.comp" :label="entry.label" />
    </div>
    <figcaption class="sv-legend">
      <span v-for="(note, i) in entry.notes" :key="note" class="sv-legend-item">
        <span class="sv-legend-key" aria-hidden="true">{{ i + 1 }}</span>
        {{ note }}
      </span>
    </figcaption>
  </figure>
</template>

<style>
/* Estilos compartidos por todos los diagramas (prefijo sv-) */
.sv-paper {
  --sv-fg: var(--c-fg);
  --sv-fg-2: var(--c-fg-2);
  --sv-muted: var(--c-fg-3);
  --sv-line: var(--c-line);
  --sv-line-2: var(--c-line-2);
  --sv-surface: var(--c-surface);
  --sv-bg: var(--c-paper-2);
  /* El color del área (--area, ver services/areaTones.ts) recolorea trazos, marcas y zonas */
  --sv-accent: var(--area, var(--c-accent));
  --sv-accent-soft: color-mix(in srgb, var(--area, var(--c-accent)) 14%, transparent);
  --sv-on-accent: #fff;
}
[data-theme="dark"] .sv-paper { --sv-on-accent: #0B1220; }
.sv-ink {
  --sv-fg: var(--c-on-ink);
  --sv-fg-2: var(--c-on-ink-2);
  --sv-muted: var(--c-on-ink-3);
  --sv-line: rgba(255, 255, 255, 0.08);
  --sv-line-2: rgba(255, 255, 255, 0.22);
  --sv-surface: var(--c-ink-2);
  --sv-bg: var(--c-ink);
  --sv-accent: var(--c-signal);
  --sv-accent-soft: rgba(142, 197, 255, 0.12);
  --sv-on-accent: #08111F;
}
.sv-canvas svg { display: block; width: 100%; height: auto; overflow: visible; }

.sv-line { fill: none; stroke: var(--sv-line-2); stroke-width: 1; }
.sv-faint { fill: none; stroke: var(--sv-line-2); stroke-width: 1; stroke-dasharray: 3 4; }
.sv-acc { fill: none; stroke: var(--sv-accent); stroke-width: 1.5; }
.sv-box { fill: var(--sv-surface); stroke: var(--sv-line-2); stroke-width: 1; }
.sv-box-acc { fill: var(--sv-accent-soft); stroke: var(--sv-accent); stroke-width: 1; }
.sv-fill { fill: var(--sv-line-2); }
.sv-fill-soft { fill: var(--sv-line); }
.sv-fill-acc { fill: var(--sv-accent); }
.sv-zone { fill: var(--sv-accent-soft); stroke: none; }
/* Rótulos: Geist, frase corta y en minúsculas (nada de códigos de consola) */
.sv-l { fill: var(--sv-fg); font-family: var(--font-sans); font-size: 13px; font-weight: 500; letter-spacing: -0.01em; }
.sv-l-2 { fill: var(--sv-fg-2); font-family: var(--font-sans); font-size: 12px; }
.sv-cap { fill: var(--sv-muted); font-family: var(--font-sans); font-size: 12px; }
.sv-t-acc { fill: var(--sv-accent); }
.sv-on-acc { fill: var(--sv-on-accent); }
.sv-mark { fill: var(--sv-accent); }
.sv-mark-t { fill: var(--sv-on-accent); font-family: var(--font-sans); font-size: 10.5px; font-weight: 600; }

/* ── Entrada: trazado al revelarse (pathLength="1") ── */
.sv-draw {
  stroke-dasharray: 1;
  stroke-dashoffset: 0;
  transition: stroke-dashoffset 1.3s var(--ease-out);
  transition-delay: var(--sd, 0ms);
}
.sv-pop, .sv-grow {
  transform-box: fill-box;
  transition: opacity 0.6s var(--ease-out), transform 0.8s var(--ease-out);
  transition-delay: var(--sd, 0ms);
}
.sv-grow { transform-origin: left center; }
.sv-pop { transform-origin: center; }
[data-reveal]:not(.is-revealed) .sv-draw { stroke-dashoffset: 1; }
[data-reveal]:not(.is-revealed) .sv-pop { opacity: 0; transform: translateY(6px); }
[data-reveal]:not(.is-revealed) .sv-grow { transform: scaleX(0); }

/* ── Ambiente (sólo con .is-live: en pantalla y sin reduced-motion) ── */
.sv-flow {
  fill: none;
  stroke: var(--sv-accent);
  stroke-width: 2.25;
  stroke-linecap: round;
  stroke-dasharray: 10 22;
  opacity: 0;
  transition: opacity 0.6s ease;
}
.sv-root.is-live .sv-flow { opacity: 0.9; animation: sv-flow 2.6s linear infinite; }
.sv-float, .sv-breathe, .sv-drift, .sv-scan {
  transform-box: fill-box;
  transform-origin: center;
  animation-play-state: paused;
}
.sv-root.is-live .sv-float { animation: sv-float 6s ease-in-out infinite; }
.sv-root.is-live .sv-breathe { animation: sv-breathe 5.5s ease-in-out infinite; animation-delay: var(--ad, 0s); }
.sv-root.is-live .sv-drift { animation: sv-drift 7s ease-in-out infinite; animation-delay: var(--ad, 0s); }
.sv-root.is-live .sv-scan { animation: sv-scan 4.5s ease-in-out infinite; }
@keyframes sv-flow { to { stroke-dashoffset: -64; } }
@keyframes sv-float { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-5px); } }
@keyframes sv-breathe { 0%, 100% { transform: scale(0.96); opacity: 0.75; } 50% { transform: scale(1.02); opacity: 1; } }
@keyframes sv-drift { 0%, 100% { transform: translate(0, 0); } 50% { transform: translate(2px, -3px); } }
@keyframes sv-scan { 0%, 100% { transform: translateY(0); opacity: 0.0; } 15%, 85% { opacity: 0.55; } 50% { transform: translateY(96px); } }

.sv-legend {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem 1.4rem;
  margin-top: 1.1rem;
  font-size: 0.92rem;
  line-height: 1.35;
  color: var(--sv-fg-2);
}
.sv-legend-item { display: inline-flex; align-items: center; gap: 0.55rem; }
.sv-legend-key {
  display: inline-grid;
  place-items: center;
  width: 20px;
  height: 20px;
  flex-shrink: 0;
  border-radius: 5px;
  background: var(--sv-accent);
  color: var(--sv-on-accent);
  font-size: 0.8rem;
  font-weight: 600;
}

@media (prefers-reduced-motion: reduce) {
  .sv-draw { stroke-dashoffset: 0 !important; }
  .sv-pop, .sv-grow { opacity: 1 !important; transform: none !important; }
  .sv-flow { display: none; }
  .sv-float, .sv-breathe, .sv-drift, .sv-scan { animation: none !important; }
}
</style>
