<script setup lang="ts">
import { computed, ref } from 'vue'
import { useSectionProgress } from '@/composables/useSectionProgress'

/**
 * Qué hace DASTI, en una frase y tres verbos.
 * La frase se "revela" palabra por palabra con el scroll (una sola variable
 * CSS, sin renders por palabra). Los tres verbos son una secuencia real:
 * lo que se desarrolla se implementa y después se administra. Cada etapa
 * lleva una marca de color de la paleta natural (azul, hoja, madera).
 */
const statement =
  'Desarrollamos el software que tu operación necesita, implementamos la infraestructura que lo sostiene y la administramos para que siga funcionando cada día.'
const words = statement.split(' ')

const sectionRef = ref<HTMLElement>()
const progress = useSectionProgress(sectionRef, 0.9, 0.5)
const progressStyle = computed(() => ({ '--p': progress.value.toFixed(3), '--n': words.length }))

const stages = [
  {
    verb: 'Desarrollamos',
    desc: 'Construimos lo que tu empresa necesita y no encuentra hecho.',
    items: [
      { name: 'Software a medida', to: '/servicios#cat-01' },
      { name: 'Sitios web', to: '/servicios#cat-01' },
      { name: 'Automatización e integraciones', to: '/servicios#cat-05' },
      { name: 'Chatbots y asistentes', to: '/servicios#cat-05' },
    ],
  },
  {
    verb: 'Implementamos',
    desc: 'Instalamos y configuramos la base física y digital de tu operación.',
    items: [
      { name: 'Redes y WiFi mesh', to: '/servicios#cat-03' },
      { name: 'Correo con dominio propio', to: '/servicios#cat-02' },
      { name: 'Equipos e impresoras', to: '/servicios#cat-04' },
    ],
  },
  {
    verb: 'Administramos',
    desc: 'Damos seguimiento para que todo siga funcionando después de la entrega.',
    items: [
      { name: 'Cuentas de correo', to: '/servicios#cat-02' },
      { name: 'Soporte y mantenimiento', to: '/servicios#cat-04' },
      { name: 'Asesoría en TI', to: '/servicios#cat-06' },
    ],
  },
]
</script>

<template>
  <section id="propuesta" ref="sectionRef" class="section" aria-labelledby="manifesto-title">
    <div class="shell">
      <div class="grid gap-6 lg:grid-cols-12 lg:gap-10">
        <p class="text-[0.96rem] font-medium text-fg-3 lg:col-span-3 lg:pt-3">Qué hace DASTI</p>
        <h2 id="manifesto-title" class="lg:col-span-9" :style="progressStyle">
          <span class="sr-only">{{ statement }}</span>
          <span aria-hidden="true" class="manifesto-text">
            <span v-for="(word, i) in words" :key="i" class="manifesto-word" :style="{ '--i': i }">{{ word }}{{ ' ' }}</span>
          </span>
        </h2>
      </div>

      <ol class="stages mt-16 grid gap-10 sm:mt-20 md:grid-cols-3 md:gap-8 lg:mt-28 lg:grid-cols-12" aria-label="Cómo trabajamos">
        <li
          v-for="(s, i) in stages"
          :key="s.verb"
          v-reveal="{ variant: 'fade', delay: i * 120 }"
          class="stage-col"
          :class="i === 0 ? 'lg:col-span-4 lg:col-start-4' : i === 1 ? 'lg:col-span-3' : 'lg:col-span-2'"
        >
          <span class="stage-marker" aria-hidden="true" />
          <span class="mono tabular text-[0.82rem] text-fg-3">0{{ i + 1 }}</span>
          <h3 class="title-4 mt-3 text-fg">{{ s.verb }}</h3>
          <p class="mt-2 max-w-[30ch] text-[0.98rem] leading-relaxed text-fg-2">{{ s.desc }}</p>
          <ul class="mt-5 space-y-0.5">
            <li v-for="item in s.items" :key="item.name">
              <RouterLink :to="item.to" class="stage-link u-line">{{ item.name }}</RouterLink>
            </li>
          </ul>
        </li>
      </ol>
    </div>
  </section>
</template>

<style scoped>
.manifesto-text {
  display: block;
  font-family: var(--font-display);
  font-weight: 500;
  font-size: clamp(1.6rem, 3.5vw, 3.1rem);
  line-height: 1.12;
  letter-spacing: -0.035em;
  color: var(--c-fg);
  text-wrap: pretty;
}
.manifesto-word {
  opacity: clamp(0.18, calc(var(--p, 1) * (var(--n) + 4) - var(--i)), 1);
  transition: opacity 0.25s linear;
}

/* Secuencia: una hairline común con un marcador por etapa */
.stage-col {
  position: relative;
  padding-top: 26px;
  border-top: 1px solid var(--c-line-2);
}
.stage-marker {
  position: absolute;
  left: 0;
  width: 28px;
  height: 3px;
  top: -2px;
  border-radius: 2px;
  background: var(--c-fg);
}
.stage-col:nth-child(1) { --tone: var(--c-accent); }
.stage-col:nth-child(2) { --tone: var(--c-leaf); }
.stage-col:nth-child(3) { --tone: var(--c-wood); }
.stage-col .stage-marker { background: var(--tone); }

.stage-link {
  display: inline-flex;
  align-items: center;
  min-height: 32px;
  font-size: 0.98rem;
  color: var(--c-fg-2);
  transition: color 0.2s ease;
}
.stage-link::after { bottom: 4px; }
.stage-link:hover { color: var(--c-fg); }

@media (prefers-reduced-motion: reduce) {
  .manifesto-word { opacity: 1; }
}
</style>
