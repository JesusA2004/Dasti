<script setup lang="ts">
import { ref } from 'vue'
import { ArrowUpRight } from '@lucide/vue'
import WorkScreen from './WorkScreen.vue'
import { projects } from '@/data/projects'
import { useGsap } from '@/composables/useGsap'

/**
 * Proyectos y sistemas en el inicio.
 * Escritorio: a la izquierda una pantalla fija (sticky) que cambia según el
 * renglón activo de la lista de la derecha (por scroll o al pasar el cursor):
 * capturas reales de los sitios y pantallas ilustrativas de los sistemas.
 * Celular: cada renglón lleva su pantalla debajo y se anima al entrar.
 */
type Kind = 'web' | 'inventario' | 'pos' | 'nfc' | 'lealtad' | 'uniformes'
interface Item {
  id: string
  kind: Kind
  type: string
  title: string
  line: string
  url: string
  href: string
  external?: boolean
  shot?: { src: string; srcset: string; alt: string }
}

const sites: Item[] = projects
  .filter((p) => p.kind === 'web' && p.link && p.shots)
  .map((p) => ({
    id: p.slug,
    kind: 'web',
    type: 'Sitio web',
    title: p.client,
    line: p.title,
    url: p.link!.replace(/^https?:\/\//, '').replace(/\/$/, ''),
    href: p.link!,
    external: true,
    shot: { src: p.shots!.desktopSm, srcset: `${p.shots!.desktopSm} 800w, ${p.shots!.desktop} 1440w`, alt: `Página de inicio del sitio de ${p.client}` },
  }))

const systems: Item[] = [
  { id: 'inventario', kind: 'inventario', type: 'Sistema', title: 'Control de inventario', line: 'Existencias, entradas y salidas al día, con aviso cuando algo se acaba.', url: 'inventario.tuempresa.mx', href: '/servicios#cat-07' },
  { id: 'pos', kind: 'pos', type: 'Sistema', title: 'Punto de venta', line: 'Cobra rápido, imprime el ticket y cierra caja sin cuentas a mano.', url: 'caja.tunegocio.mx', href: '/servicios#cat-07' },
  { id: 'nfc', kind: 'nfc', type: 'Sistema', title: 'Sistema de tarjetas NFC', line: 'Cada cliente cambia a dónde lleva su tarjeta, sin reimprimirla.', url: 'redirecciones.dasti.cloud', href: '/productos/tarjetas-nfc' },
  { id: 'lealtad', kind: 'lealtad', type: 'Sistema', title: 'Programa de lealtad', line: 'Tus clientes juntan puntos con cada compra y los cambian por premios.', url: 'lealtad.tunegocio.mx', href: '/servicios#cat-07' },
  { id: 'siesa', kind: 'uniformes', type: 'Sistema · SIESA', title: 'Control de uniformes', line: 'Prendas, tallas y entregas de cada colaborador en un solo lugar.', url: 'Sistema privado', href: '/proyectos' },
]
const items = [...sites, ...systems]
const active = ref(0)
const root = ref<HTMLElement>()

const sticky = ref<HTMLElement>()

/* El sistema activo es el renglón que cruza el centro de la pantalla.
   El cursor solo cambia la pantalla si de verdad se mueve sobre otro renglón
   (no cuando la lista pasa por debajo de un mouse quieto al hacer scroll). */
let lastMove = { x: -1, y: -1 }
const onHover = (e: PointerEvent, i: number) => {
  if (e.pointerType !== 'mouse') return
  if (Math.abs(e.clientX - lastMove.x) + Math.abs(e.clientY - lastMove.y) < 2) return
  active.value = i
}
const trackMouse = (e: PointerEvent) => (lastMove = { x: e.clientX, y: e.clientY })

useGsap(root, ({ gsap, ScrollTrigger, isDesktop }) => {
  // Celular / tableta: cada pantalla entra inclinada en 3D y se endereza con el scroll
  if (!isDesktop) {
    root.value!.querySelectorAll<HTMLElement>('.wk-inline').forEach((el) => {
      gsap.fromTo(
        el,
        { rotateX: 24, rotateZ: -2, y: 70, scale: 0.88, opacity: 0.35, transformPerspective: 900, transformOrigin: '50% 100%' },
        { rotateX: 0, rotateZ: 0, y: 0, scale: 1, opacity: 1, ease: 'none', scrollTrigger: { trigger: el, start: 'top bottom', end: 'center 62%', scrub: 0.5 } },
      )
    })
    root.value!.querySelectorAll<HTMLElement>('.wk-name').forEach((el) => {
      gsap.from(el, { yPercent: 50, opacity: 0, duration: 0.8, ease: 'power3.out', scrollTrigger: { trigger: el, start: 'top 90%' } })
    })
  }
  // Centra la pantalla fija a media altura de la ventana
  const centerSticky = () => {
    const el = sticky.value
    if (!el) return
    const navH = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--nav-h')) || 72
    el.style.top = `${Math.max(navH + 16, (window.innerHeight - el.offsetHeight) / 2 + navH / 2)}px`
  }
  centerSticky()
  ScrollTrigger.addEventListener('refresh', centerSticky)
  root.value!.querySelectorAll<HTMLElement>('.wk-row').forEach((row, i) => {
    ScrollTrigger.create({
      trigger: row,
      start: 'top center',
      end: 'bottom center',
      onToggle: (st) => st.isActive && (active.value = i),
    })
  })
  return () => ScrollTrigger.removeEventListener('refresh', centerSticky)
})
</script>

<template>
  <section ref="root" class="wk" @pointermove.passive="trackMouse" aria-labelledby="wk-title">
    <div class="shell">
      <div class="wk-head">
        <h2 id="wk-title" v-reveal="'clip'" class="wk-title">Proyectos y sistemas hechos por DASTI.</h2>
        <RouterLink to="/proyectos#sistemas" class="wk-all">Ver los 16 sistemas</RouterLink>
      </div>

      <div class="wk-grid">
        <!-- Pantalla fija (escritorio) -->
        <div class="wk-stage" aria-hidden="true">
          <div ref="sticky" class="wk-sticky">
            <div class="wk-screens">
              <div v-for="(it, i) in items" :key="it.id" class="wk-screen" :class="{ 'is-on': active === i, 'is-past': i < active }">
                <WorkScreen :kind="it.kind" :url="it.url" :shot="it.shot" :on="active === i" />
              </div>
            </div>
            <p class="wk-count">{{ String(active + 1).padStart(2, '0') }} / {{ String(items.length).padStart(2, '0') }}</p>
          </div>
        </div>

        <!-- Lista -->
        <ol class="wk-list">
          <li v-for="(it, i) in items" :key="it.id" class="wk-row" :class="{ 'is-active': active === i }" @pointermove="onHover($event, i)">
            <p class="wk-type">{{ it.type }}</p>
            <h3 class="wk-name">{{ it.title }}</h3>
            <p class="wk-line">{{ it.line }}</p>
            <a v-if="it.external" :href="it.href" target="_blank" rel="noopener noreferrer" class="wk-link" @focus="active = i">
              Visitar {{ it.url }} <ArrowUpRight :size="15" aria-hidden="true" /><span class="sr-only">(se abre en otra pestaña)</span>
            </a>
            <RouterLink v-else :to="it.href" class="wk-link" @focus="active = i">
              {{ it.id === 'siesa' ? 'Ver el caso' : 'Ver cómo funciona' }} <ArrowUpRight :size="15" aria-hidden="true" />
            </RouterLink>
            <!-- Celular: la pantalla va con su renglón -->
            <div class="wk-inline" aria-hidden="true">
              <WorkScreen :kind="it.kind" :url="it.url" :shot="it.shot" :on="active === i" />
            </div>
          </li>
        </ol>
      </div>
      <p class="wk-fine">Los sistemas se muestran con datos de ejemplo. Los sitios son capturas reales.</p>
    </div>
  </section>
</template>

<style scoped>
.wk { background: #fff; color: #000; padding-block: clamp(80px, 11vw, 160px); }
:global([data-theme='dark'] .wk) { background: var(--c-paper); color: var(--c-fg); }
.wk-head { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: end; gap: 16px; margin-bottom: clamp(32px, 5vw, 72px); }
.wk-title { font-family: var(--font-display); font-weight: 600; font-size: clamp(2rem, 1rem + 3.4vw, 4.6rem); line-height: 1; letter-spacing: -0.05em; max-width: 15ch; }
.wk-all, .wk-link { display: inline-flex; align-items: center; gap: 6px; min-height: 44px; font-weight: 600; text-decoration: underline; text-underline-offset: 6px; text-decoration-thickness: 1.5px; }
.wk-all:hover, .wk-link:hover { color: var(--c-accent); }

.wk-grid { display: grid; gap: 40px; }
.wk-stage { display: none; }
.wk-list { border-top: 1px solid currentColor; }
.wk-row { padding-block: 28px; border-bottom: 1px solid color-mix(in srgb, currentColor 18%, transparent); }
.wk-type { font-size: 0.9rem; color: var(--c-fg-3); }
.wk-name { margin-top: 4px; font-family: var(--font-display); font-weight: 600; font-size: clamp(1.7rem, 1rem + 2vw, 2.8rem); line-height: 1.02; letter-spacing: -0.045em; }
.wk-line { margin-top: 8px; max-width: 42ch; line-height: 1.5; color: var(--c-fg-2); }
.wk-link { margin-top: 6px; }
.wk-inline { margin-top: 18px; }
.wk-fine { margin-top: 28px; font-size: 0.88rem; color: var(--c-fg-3); }
/* Celular: como en escritorio, el renglón que pasa por en medio se enciende */
@media (max-width: 1023px) {
  .wk-name, .wk-line, .wk-type { transition: color 0.35s ease, opacity 0.35s ease; }
  .wk-row:not(.is-active) .wk-name { color: color-mix(in srgb, currentColor 32%, transparent); }
  .wk-row:not(.is-active) .wk-line, .wk-row:not(.is-active) .wk-type { opacity: 0.45; }
  .wk-inline { will-change: transform; }
}

@media (min-width: 1024px) {
  .wk-grid { grid-template-columns: minmax(0, 1.35fr) minmax(0, 1fr); gap: clamp(40px, 5vw, 96px); }
  .wk-stage { display: block; }
  .wk-sticky { position: sticky; top: calc(var(--nav-h) + 6vh); }
  .wk-screens { position: relative; aspect-ratio: 16 / 11.2; }
  .wk-screen {
    position: absolute; inset: 0;
    opacity: 0; transform: translateY(60px) scale(0.94) rotateX(8deg);
    transform-origin: 50% 100%;
    transition: opacity 0.5s ease, transform 0.8s var(--ease-out);
    pointer-events: none;
  }
  .wk-screen.is-past { transform: translateY(-40px) scale(0.96); }
  .wk-screen.is-on { opacity: 1; transform: none; }
  .wk-screens { perspective: 1400px; }
  .wk-count { margin-top: 16px; font-variant-numeric: tabular-nums; color: var(--c-fg-3); font-size: 0.95rem; }
  .wk-inline { display: none; }
  .wk-row { min-height: 46vh; padding-block: 36px; display: flex; flex-direction: column; justify-content: center; }
  .wk-row .wk-name, .wk-row .wk-line, .wk-row .wk-type { transition: color 0.3s ease, opacity 0.3s ease; }
  .wk-row:not(.is-active) .wk-name { color: color-mix(in srgb, currentColor 25%, transparent); }
  .wk-row:not(.is-active) .wk-line, .wk-row:not(.is-active) .wk-type, .wk-row:not(.is-active) .wk-link { opacity: 0.35; }
}
@media (prefers-reduced-motion: reduce) {
  .wk-screen { transition: none; transform: none !important; }
}
</style>
