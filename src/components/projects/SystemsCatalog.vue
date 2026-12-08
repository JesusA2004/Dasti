<script setup lang="ts">
import { ref } from 'vue'
import { ArrowUpRight } from '@lucide/vue'
import SystemMock from './SystemMock.vue'
import { dastiSystems, statusLabel } from '@/data/dastiSystems'
import { useGsap } from '@/composables/useGsap'

/**
 * Portafolio de sistemas propios de DASTI (/proyectos).
 * Escritorio: la pantalla 3D se queda fija a la izquierda y cambia con el
 * renglón que pasa por el centro (o el que el mouse recorre).
 * Celular: cada sistema lleva su pantalla debajo y se endereza al llegar.
 */
const items = dastiSystems
const active = ref(0)
const root = ref<HTMLElement>()
const sticky = ref<HTMLElement>()

let last = { x: -1, y: -1 }
const track = (e: PointerEvent) => (last = { x: e.clientX, y: e.clientY })
const hover = (e: PointerEvent, i: number) => {
  if (e.pointerType !== 'mouse') return
  if (Math.abs(e.clientX - last.x) + Math.abs(e.clientY - last.y) < 2) return
  active.value = i
}

useGsap(root, ({ ScrollTrigger }) => {
  const center = () => {
    const el = sticky.value
    if (!el) return
    const navH = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--nav-h')) || 72
    el.style.top = `${Math.max(navH + 16, (window.innerHeight - el.offsetHeight) / 2 + navH / 2)}px`
  }
  center()
  ScrollTrigger.addEventListener('refresh', center)
  root.value!.querySelectorAll<HTMLElement>('.sc-row').forEach((row, i) => {
    ScrollTrigger.create({ trigger: row, start: 'top center', end: 'bottom center', onToggle: (st) => st.isActive && (active.value = i) })
  })
  return () => ScrollTrigger.removeEventListener('refresh', center)
})
</script>

<template>
  <section id="sistemas" ref="root" class="sc" aria-labelledby="sc-title" @pointermove.passive="track">
    <div class="shell">
      <div class="sc-head">
        <h2 id="sc-title" v-reveal="'clip'" class="sc-title">Sistemas DASTI</h2>
        <p v-reveal="{ variant: 'up', delay: 80 }" class="sc-lead">
          Software propio que instalamos y adaptamos a cada empresa. Unos ya trabajan con clientes y otros los estamos construyendo.
        </p>
      </div>

      <div class="sc-grid">
        <div class="sc-stage" aria-hidden="true">
          <div ref="sticky" class="sc-sticky">
            <div class="sc-screens">
              <div v-for="(s, i) in items" :key="s.id" class="sc-screen" :class="{ 'is-on': active === i, 'is-past': i < active }">
                <SystemMock :system="s" :on="active === i" />
              </div>
            </div>
            <p class="sc-count">{{ String(active + 1).padStart(2, '0') }} / {{ String(items.length).padStart(2, '0') }}</p>
          </div>
        </div>

        <ol class="sc-list">
          <li v-for="(s, i) in items" :key="s.id" class="sc-row" :class="{ 'is-active': active === i }" @pointermove="hover($event, i)">
            <p class="sc-status" :class="`is-${s.status}`">{{ statusLabel[s.status] }}</p>
            <h3 class="sc-name">{{ s.name }}</h3>
            <p class="sc-line">{{ s.line }}</p>
            <p v-if="s.next" class="sc-next">{{ s.next }}</p>
            <RouterLink :to="`/sistemas/${s.id}`" class="sc-link" @focus="active = i">Ver el sistema<span class="sr-only">: {{ s.name }}</span> <ArrowUpRight :size="15" aria-hidden="true" /></RouterLink>
            <div class="sc-inline" aria-hidden="true"><SystemMock :system="s" :on="active === i" /></div>
          </li>
        </ol>
      </div>
      <p class="sc-fine">Las pantallas son ilustrativas, con datos de ejemplo.</p>
    </div>
  </section>
</template>

<style scoped>
.sc { padding-block: clamp(72px, 10vw, 150px); }
.sc-head { display: grid; gap: 16px; padding-top: 18px; border-top: 1px solid var(--c-fg); margin-bottom: clamp(32px, 5vw, 72px); }
@media (min-width: 1024px) { .sc-head { grid-template-columns: 1fr 1fr; align-items: end; } }
.sc-title { font-family: var(--font-display); font-weight: 600; font-size: clamp(2.4rem, 1rem + 4.4vw, 5.6rem); line-height: 0.95; letter-spacing: -0.055em; color: var(--c-fg); }
.sc-lead { max-width: 44ch; font-size: 1.08rem; line-height: 1.55; color: var(--c-fg-2); }

.sc-grid { display: grid; gap: 40px; }
.sc-stage { display: none; }
.sc-list { border-top: 1px solid var(--c-line-2); }
.sc-row { padding-block: 28px; border-bottom: 1px solid var(--c-line); }
.sc-status { font-size: 0.88rem; color: var(--c-fg-3); }
.sc-status.is-listo { color: var(--c-fg); font-weight: 600; }
.sc-name { margin-top: 4px; font-family: var(--font-display); font-weight: 600; font-size: clamp(1.6rem, 1rem + 1.8vw, 2.6rem); line-height: 1.04; letter-spacing: -0.04em; color: var(--c-fg); text-wrap: balance; }
.sc-line { margin-top: 8px; max-width: 44ch; line-height: 1.5; color: var(--c-fg-2); }
.sc-next { margin-top: 8px; max-width: 44ch; font-size: 0.95rem; line-height: 1.5; color: var(--c-accent); }
.sc-inline { margin-top: 22px; }
.sc-link { display: inline-flex; align-items: center; gap: 6px; min-height: 44px; margin-top: 4px; font-weight: 600; text-decoration: underline; text-underline-offset: 6px; text-decoration-thickness: 1.5px; color: var(--c-fg); }
.sc-link:hover { color: var(--c-accent); }
.sc-fine { margin-top: 24px; font-size: 0.88rem; color: var(--c-fg-3); }

/* Celular: el renglón que pasa por en medio se enciende */
@media (max-width: 1023px) {
  .sc-name, .sc-line { transition: color 0.35s ease, opacity 0.35s ease; }
  .sc-row:not(.is-active) .sc-name { color: color-mix(in srgb, var(--c-fg) 35%, transparent); }
  .sc-row:not(.is-active) .sc-line { opacity: 0.5; }
}

@media (min-width: 1024px) {
  .sc-grid { grid-template-columns: minmax(0, 1.3fr) minmax(0, 1fr); gap: clamp(40px, 5vw, 96px); }
  .sc-stage { display: block; }
  .sc-sticky { position: sticky; top: calc(var(--nav-h) + 6vh); }
  .sc-screens { position: relative; aspect-ratio: 16 / 12; }
  .sc-screen {
    position: absolute; inset: 0;
    opacity: 0; transform: translateY(70px) scale(0.94);
    transition: opacity 0.5s ease, transform 0.8s var(--ease-out);
    pointer-events: none;
  }
  .sc-screen.is-past { transform: translateY(-50px) scale(0.96); }
  .sc-screen.is-on { opacity: 1; transform: none; }
  .sc-count { margin-top: 8px; font-variant-numeric: tabular-nums; color: var(--c-fg-3); font-size: 0.95rem; }
  .sc-inline { display: none; }
  .sc-row { min-height: 42vh; display: flex; flex-direction: column; justify-content: center; }
  .sc-row .sc-name, .sc-row .sc-line, .sc-row .sc-status, .sc-row .sc-next, .sc-row .sc-link { transition: color 0.3s ease, opacity 0.3s ease; }
  .sc-row:not(.is-active) .sc-name { color: color-mix(in srgb, var(--c-fg) 25%, transparent); }
  .sc-row:not(.is-active) .sc-line, .sc-row:not(.is-active) .sc-status, .sc-row:not(.is-active) .sc-next, .sc-row:not(.is-active) .sc-link { opacity: 0.35; }
}
@media (prefers-reduced-motion: reduce) { .sc-screen { transition: none; transform: none !important; } }
</style>
