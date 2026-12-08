<script setup lang="ts">
import { computed, ref } from 'vue'
import { Check, Lock } from '@lucide/vue'
import type { Project } from '@/data/projects'
import { useGsap } from '@/composables/useGsap'

/**
 * Sistema privado contado con tipografía y una tabla ilustrativa animada
 * (/proyectos). Nunca se enlaza ni se muestra una pantalla real.
 * - Al bajar, las entregas pendientes se marcan como entregadas y las
 *   existencias bajan, para explicar qué hace el sistema.
 * - Escritorio: la tabla se queda fija un momento mientras ocurre.
 * - Movimiento reducido: se ve el estado final, sin animación.
 */
const props = defineProps<{ project: Project; index: number; total: number }>()
const root = ref<HTMLElement>()
const n = String(props.index + 1).padStart(2, '0')
const of = String(props.total).padStart(2, '0')

/** Datos de ejemplo (ilustrativos). `at`: avance en que se entrega. */
const rows = [
  { who: 'Personal de turno A', item: 'Camisa', size: 'M', when: '02 dic', at: 0.12 },
  { who: 'Personal de turno B', item: 'Pantalón', size: '32', when: '02 dic', at: 0.28 },
  { who: 'Nuevo ingreso', item: 'Chamarra', size: 'G', when: '05 dic', at: 0.44 },
  { who: 'Personal de almacén', item: 'Botas', size: '27', when: '06 dic', at: 0.6 },
  { who: 'Personal de turno C', item: 'Botas', size: '26', when: '09 dic', at: 0.76 },
]
const stockBase: Record<string, number> = { Camisa: 38, Pantalón: 26, Chamarra: 9, Botas: 5 }
const stockMax = 40

const progress = ref(1)
const delivered = (at: number) => progress.value >= at
const stock = computed(() =>
  Object.entries(stockBase).map(([item, base]) => {
    const left = base - rows.filter((r) => r.item === item && delivered(r.at)).length
    return { item, left, low: left <= 4 }
  }),
)

useGsap(root, ({ gsap, ScrollTrigger, isDesktop }) => {
  const table = root.value!.querySelector<HTMLElement>('.ps-grid')
  if (!table) return
  progress.value = 0
  const canPin = isDesktop && table.offsetHeight < window.innerHeight - 120
  ScrollTrigger.create({
    trigger: table,
    start: canPin ? 'center 55%' : 'top 70%',
    end: canPin ? '+=110%' : 'bottom 35%',
    pin: canPin,
    scrub: true,
    onUpdate: (st) => (progress.value = st.progress),
  })
  gsap.fromTo(
    '.ps-row',
    { opacity: 0, y: 24 },
    { opacity: 1, y: 0, duration: 0.7, stagger: 0.07, ease: 'power3.out', scrollTrigger: { trigger: '.ps-table', start: 'top 85%' } },
  )
})
</script>

<template>
  <article :id="project.slug" ref="root" class="ps" :aria-labelledby="`${project.slug}-title`">
    <div class="shell">
      <div class="ps-head">
        <p class="ps-meta">
          <span class="tabular">{{ n }} / {{ of }}</span>
          <span class="font-semibold text-fg">{{ project.client }}</span>
          <span>{{ project.sector }}</span>
        </p>
      </div>

      <div class="ps-grid">
        <div class="ps-text">
          <h2 :id="`${project.slug}-title`" v-reveal="'clip'" class="ps-title">{{ project.title }}</h2>
          <p v-reveal="{ variant: 'up', delay: 60 }" class="ps-summary">{{ project.summary }}</p>
          <ul class="ps-list">
            <li v-for="(d, i) in project.delivered" :key="d" v-reveal="{ variant: 'up', delay: 100 + i * 60 }">
              <Check :size="17" class="shrink-0 text-accent" aria-hidden="true" /> {{ d }}
            </li>
          </ul>
          <p v-reveal="{ variant: 'up', delay: 200 }" class="ps-lock">
            <Lock :size="16" class="mt-0.5 shrink-0" aria-hidden="true" />
            Es un sistema privado de uso interno, por eso no lo enlazamos ni mostramos pantallas reales.
          </p>
        </div>

        <figure class="ps-figure" :aria-label="`Representación ilustrativa del sistema de ${project.client}`">
          <div class="ps-table" role="table" aria-label="Entregas de uniformes (datos de ejemplo)">
            <div class="ps-tr ps-th" role="row">
              <span role="columnheader">Colaborador</span>
              <span role="columnheader">Prenda</span>
              <span role="columnheader" class="ps-hide">Fecha</span>
              <span role="columnheader" class="text-right">Estado</span>
            </div>
            <div v-for="r in rows" :key="r.who" class="ps-tr ps-row" :class="{ 'is-done': delivered(r.at) }" role="row">
              <span role="cell" class="truncate">{{ r.who }}</span>
              <span role="cell" class="whitespace-nowrap text-fg-2">{{ r.item }} · {{ r.size }}</span>
              <span role="cell" class="ps-hide tabular text-fg-2">{{ delivered(r.at) ? r.when : '—' }}</span>
              <span role="cell" class="text-right">
                <span class="ps-state">{{ delivered(r.at) ? 'Entregado' : 'Por entregar' }}</span>
              </span>
            </div>
          </div>

          <div class="ps-stock">
            <p class="ps-stock-h">Existencias</p>
            <ul>
              <li v-for="s in stock" :key="s.item" :class="{ 'is-low': s.low }">
                <span class="ps-stock-name">{{ s.item }}</span>
                <span class="ps-bar" aria-hidden="true"><i :style="{ transform: `scaleX(${s.left / stockMax})` }" /></span>
                <span class="ps-stock-n tabular">{{ s.left }}</span>
                <span class="ps-stock-tag">{{ s.low ? 'Reponer' : '' }}</span>
              </li>
            </ul>
          </div>

          <figcaption class="ps-cap">Representación ilustrativa con datos de ejemplo. Es un sistema privado: no mostramos el real.</figcaption>
        </figure>
      </div>
    </div>
  </article>
</template>

<style scoped>
.ps { padding-block: clamp(64px, 9vw, 132px); }
.ps-head { padding-top: 18px; border-top: 1px solid var(--c-fg); }
.ps-meta { display: flex; flex-wrap: wrap; gap: 0.35rem 1.4rem; font-size: 0.98rem; color: var(--c-fg-2); }

.ps-grid { display: grid; gap: 48px; margin-top: clamp(24px, 3vw, 40px); }
@media (min-width: 1024px) { .ps-grid { grid-template-columns: minmax(0, 5fr) minmax(0, 7fr); gap: clamp(40px, 5vw, 96px); align-items: start; } }

.ps-title {
  font-family: var(--font-display);
  font-weight: 600;
  font-size: clamp(2.1rem, 1rem + 3vw, 3.9rem);
  line-height: 1;
  letter-spacing: -0.045em;
  color: var(--c-fg);
  text-wrap: balance;
}
.ps-summary { margin-top: 20px; max-width: 46ch; font-size: 1.08rem; line-height: 1.55; color: var(--c-fg-2); }
.ps-list { margin-top: 24px; border-top: 1px solid var(--c-line-2); }
.ps-list li { display: flex; align-items: center; gap: 12px; min-height: 48px; padding-block: 8px; border-bottom: 1px solid var(--c-line); font-size: 1rem; color: var(--c-fg); }
.ps-lock { display: flex; align-items: flex-start; gap: 10px; margin-top: 24px; font-size: 0.95rem; line-height: 1.5; color: var(--c-fg-2); }

/* Tabla ilustrativa: directamente sobre la página, sólo líneas finas */
.ps-figure { margin: 0; }
.ps-table { border-top: 1px solid var(--c-fg); }
.ps-tr {
  display: grid;
  grid-template-columns: minmax(0, 1.4fr) minmax(0, 1fr) 64px 118px;
  align-items: center;
  gap: 14px;
  min-height: 56px;
  border-bottom: 1px solid var(--c-line);
  font-size: 0.98rem;
  color: var(--c-fg);
}
.ps-th { min-height: 44px; font-size: 0.86rem; color: var(--c-fg-3); }
.ps-state {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 0.88rem;
  font-weight: 600;
  color: var(--c-fg-3);
  transition: color 0.35s ease;
}
.ps-state::before {
  content: '';
  width: 8px;
  height: 8px;
  border-radius: 2px;
  border: 1.5px solid currentColor;
  transition: background-color 0.35s ease, transform 0.45s var(--ease-out);
}
.ps-row.is-done .ps-state { color: var(--c-fg); }
.ps-row.is-done .ps-state::before { background: var(--c-accent); border-color: var(--c-accent); transform: rotate(45deg); }

.ps-stock { margin-top: 36px; }
.ps-stock-h { font-size: 0.86rem; color: var(--c-fg-3); padding-bottom: 10px; border-bottom: 1px solid var(--c-fg); }
.ps-stock li {
  display: grid;
  grid-template-columns: 92px minmax(0, 1fr) 36px 64px;
  align-items: center;
  gap: 14px;
  min-height: 46px;
  border-bottom: 1px solid var(--c-line);
  font-size: 0.95rem;
}
.ps-bar { height: 4px; background: var(--c-line); overflow: hidden; border-radius: 2px; }
.ps-bar i { display: block; height: 100%; background: var(--c-fg); transform-origin: left; transition: transform 0.5s var(--ease-out); }
.ps-stock li.is-low .ps-bar i { background: var(--c-accent); }
.ps-stock-n { text-align: right; font-weight: 600; }
.ps-stock-tag { font-size: 0.84rem; font-weight: 600; color: var(--c-accent); }
.ps-cap { margin-top: 16px; font-size: 0.86rem; color: var(--c-fg-3); }

@media (max-width: 560px) {
  .ps-tr { grid-template-columns: minmax(0, 1fr) 104px; gap: 4px 12px; padding-block: 10px; }
  .ps-tr > :nth-child(2) { grid-column: 1; grid-row: 2; font-size: 0.9rem; }
  .ps-tr > :nth-child(4) { grid-column: 2; grid-row: 1 / span 2; }
  .ps-th > :nth-child(2) { display: none; }
  .ps-hide { display: none; }
  .ps-stock li { grid-template-columns: 78px minmax(0, 1fr) 28px 58px; gap: 10px; }
}
@media (prefers-reduced-motion: reduce) {
  .ps-state, .ps-state::before, .ps-bar i { transition: none; }
}
</style>
