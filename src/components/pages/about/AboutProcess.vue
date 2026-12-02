<script setup lang="ts">
import { ref } from 'vue'
import { useGsap } from '@/composables/useGsap'
import SitePhoto from '@/components/ui/SitePhoto.vue'

/**
 * Cómo trabajamos (versión de /nosotros). Cuatro pasos reales en secuencia
 * sobre una banda cálida (sun-soft), con una foto de ambiente ilustrativa. Una línea de avance recorre los pasos con el scroll
 * (scaleX/scaleY) y cada pictograma se dibuja (stroke-dashoffset) al llegar.
 * Sin JS: línea completa y pictogramas visibles.
 */
const steps = [
  {
    n: '01',
    title: 'Consulta inicial',
    desc: 'Escuchamos lo que necesitas, sin compromiso. Revisamos cómo trabajas hoy y qué quieres resolver.',
  },
  {
    n: '02',
    title: 'Propuesta y alcance',
    desc: 'Te entregamos por escrito qué se hará, en cuánto tiempo y cuál es el costo estimado.',
  },
  {
    n: '03',
    title: 'Implementación',
    desc: 'Desarrollamos, instalamos y configuramos lo acordado, con orden y cuidando tu operación diaria.',
  },
  {
    n: '04',
    title: 'Entrega y soporte',
    desc: 'Te explicamos cómo usarlo y te acompañamos después para que siga funcionando.',
  },
]

const root = ref<HTMLElement>()

useGsap(root, ({ gsap }) => {
  const q = gsap.utils.selector(root.value!)
  const list = q('[data-steps]')[0]
  const st = { trigger: list, start: 'top 75%', end: 'bottom 60%', scrub: 0.5 }
  gsap.fromTo(q('.fill-h'), { scaleX: 0 }, { scaleX: 1, ease: 'none', scrollTrigger: { ...st, end: 'top 30%' } })
  gsap.fromTo(q('.fill-v'), { scaleY: 0 }, { scaleY: 1, ease: 'none', scrollTrigger: st })
  q('[data-step]').forEach((step) => {
    const paths = step.querySelectorAll('[data-draw]')
    gsap.set(paths, { strokeDasharray: 1, strokeDashoffset: 1 })
    gsap.to(paths, {
      strokeDashoffset: 0,
      duration: 1.1,
      stagger: 0.12,
      ease: 'power2.out',
      scrollTrigger: { trigger: step, start: 'top 78%', once: true },
    })
  })
})
</script>

<template>
  <section ref="root" class="stage bg-sun-soft" aria-labelledby="method-title">
    <div class="shell section relative">
      <div class="grid gap-10 lg:grid-cols-12 lg:items-end lg:gap-10">
        <div class="lg:col-span-5">
          <h2 id="method-title" v-reveal="'clip'" class="display-2 text-balance text-fg">
            Cómo trabajamos, <span class="serif">paso a paso.</span>
          </h2>
          <p v-reveal="{ variant: 'up', delay: 100 }" class="mt-6 max-w-[46ch] text-[1rem] leading-relaxed text-fg-2">
            Un proceso claro desde la primera consulta hasta la entrega, para que siempre sepas qué sigue.
          </p>
        </div>
        <SitePhoto v-reveal="'fade'" photo="planeacionManos" ratio="16/9" sizes="(min-width: 1024px) 56vw, 100vw" class="lg:col-span-7" />
      </div>

      <ol data-steps class="relative mt-14 grid gap-10 sm:mt-20 md:grid-cols-2 lg:grid-cols-4 lg:gap-8">
        <!-- Línea de avance: horizontal en escritorio, vertical en móvil -->
        <span class="track track-h hidden lg:block" aria-hidden="true"><span data-progress class="fill fill-h" /></span>
        <span class="track track-v md:hidden" aria-hidden="true"><span data-progress class="fill fill-v" /></span>

        <li v-for="(s, i) in steps" :key="s.n" data-step class="relative pl-12 md:pl-0">
          <span class="node" aria-hidden="true" />
          <svg class="glyph mt-0 md:mt-10" viewBox="0 0 64 64" fill="none" aria-hidden="true">
            <!-- 01 Conversación -->
            <template v-if="i === 0">
              <path data-draw pathLength="1" d="M8 14h34a4 4 0 0 1 4 4v16a4 4 0 0 1-4 4H22l-8 7v-7h-6a4 4 0 0 1-4-4V18a4 4 0 0 1 4-4z" />
              <path data-draw pathLength="1" d="M50 26h6a4 4 0 0 1 4 4v14a4 4 0 0 1-4 4h-4v6l-7-6H32" class="sig" />
              <path data-draw pathLength="1" d="M14 24h22M14 30h14" />
            </template>
            <!-- 02 Documento de alcance -->
            <template v-else-if="i === 1">
              <path data-draw pathLength="1" d="M16 6h22l12 12v40H16z" />
              <path data-draw pathLength="1" d="M38 6v12h12" />
              <path data-draw pathLength="1" d="M23 28h20M23 35h20M23 42h12" />
              <path data-draw pathLength="1" d="M34 50l4 4 8-9" class="sig" />
            </template>
            <!-- 03 Piezas que se conectan -->
            <template v-else-if="i === 2">
              <rect data-draw pathLength="1" x="6" y="8" width="18" height="14" rx="3" />
              <rect data-draw pathLength="1" x="40" y="8" width="18" height="14" rx="3" />
              <rect data-draw pathLength="1" x="23" y="42" width="18" height="14" rx="3" />
              <path data-draw pathLength="1" d="M15 22v8h34v-8M32 30v12" class="sig" />
            </template>
            <!-- 04 Ciclo de acompañamiento -->
            <template v-else>
              <path data-draw pathLength="1" d="M52 30a20 20 0 0 0-36-10" />
              <path data-draw pathLength="1" d="M12 34a20 20 0 0 0 36 10" />
              <path data-draw pathLength="1" d="M14 10v10h10M50 54V44H40" class="sig" />
              <path data-draw pathLength="1" d="M26 32l4 4 8-8" />
            </template>
          </svg>
          <p class="mono tabular mt-6 text-[0.8rem] text-fg-3">{{ s.n }}</p>
          <h3 class="title-4 mt-2 text-fg">{{ s.title }}</h3>
          <p class="mt-2 max-w-[34ch] text-[0.94rem] leading-relaxed text-fg-2">{{ s.desc }}</p>
        </li>
      </ol>
    </div>
  </section>
</template>

<style scoped>
.glyph {
  width: 3.5rem;
  height: 3.5rem;
  stroke: var(--c-fg-2);
  stroke-width: 1.6;
  stroke-linecap: round;
  stroke-linejoin: round;
}
.glyph .sig { stroke: var(--c-accent); }

.track {
  position: absolute;
  background: var(--c-line-2);
  overflow: hidden;
}
.track-h { left: 0; right: 0; top: 0; height: 1px; }
.track-v { left: 7px; top: 6px; bottom: 6px; width: 1px; }
.fill {
  position: absolute;
  inset: 0;
  background: var(--c-accent);
}
.fill-h { transform-origin: left center; }
.fill-v { transform-origin: center top; }

.node {
  position: absolute;
  left: 2px;
  top: 4px;
  width: 11px;
  height: 11px;
  border-radius: 3px;
  border: 1px solid var(--c-accent);
  background: var(--c-surface);
}
@media (min-width: 768px) {
  .node { display: none; }
}
@media (min-width: 1024px) {
  .node { display: block; left: 0; top: -5px; }
}
</style>
