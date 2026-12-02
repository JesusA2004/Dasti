<script setup lang="ts">
import { ref } from 'vue'
import { useGsap } from '@/composables/useGsap'

/**
 * Qué significa DASTI. Las letras del nombre, en grande, y debajo de cada una
 * la palabra que representa. Con el scroll, una línea une cada letra con su
 * palabra y las letras se asientan con un ligero desfase (sólo transform).
 * Sin JS o con movimiento reducido: todo visible y en su sitio.
 */
const parts = [
  { letter: 'D', word: 'Desarrollo', note: 'Construimos software, sitios y automatizaciones.' },
  { letter: 'A', word: 'Aplicación', note: 'Los instalamos y ponemos a trabajar en tu empresa.' },
  { letter: 'S', word: 'Soluciones', note: 'Cada uno parte de un problema concreto de tu operación.' },
  { letter: 'TI', word: 'Tecnologías de la Información', note: 'Software, redes, correo, equipos y soporte.' },
]

const root = ref<HTMLElement>()

useGsap(root, ({ gsap }) => {
  const q = gsap.utils.selector(root.value!)
  gsap.fromTo(
    q('[data-rule]'),
    { scaleX: 0 },
    {
      scaleX: 1,
      ease: 'none',
      stagger: 0.18,
      scrollTrigger: { trigger: root.value, start: 'top 80%', end: 'center 55%', scrub: 0.5 },
    },
  )
  gsap.fromTo(
    q('[data-letter]'),
    { yPercent: (i: number) => 6 + i * 5 },
    {
      yPercent: 0,
      ease: 'none',
      scrollTrigger: { trigger: root.value, start: 'top 95%', end: 'center 55%', scrub: 0.6 },
    },
  )
})
</script>

<template>
  <section class="section" aria-labelledby="meaning-title">
    <div class="shell">
      <div class="grid gap-6 lg:grid-cols-12 lg:gap-10">
        <h2 id="meaning-title" v-reveal="'clip'" class="display-2 text-balance text-fg lg:col-span-7">
          Un nombre que dice <span class="serif">lo que hacemos.</span>
        </h2>
        <p v-reveal="{ variant: 'up', delay: 100 }" class="text-[1rem] leading-relaxed text-fg-2 lg:col-span-4 lg:col-start-9 lg:self-end">
          DASTI son las iniciales de Desarrollo y Aplicación de Soluciones en Tecnologías de la Información. Cada letra
          es una parte del trabajo.
        </p>
      </div>

      <ol ref="root" class="acro mt-14 grid grid-cols-2 gap-x-5 gap-y-12 sm:mt-20 lg:grid-cols-[1fr_1fr_1fr_1.35fr] lg:gap-x-8">
        <li v-for="p in parts" :key="p.letter" class="min-w-0">
          <span class="block" aria-hidden="true">
            <span data-letter class="acro-letter block">{{ p.letter }}</span>
          </span>
          <span data-rule class="acro-rule mt-4 block h-px bg-fg/70" aria-hidden="true" />
          <span class="mt-5 block">
            <span class="title-4 block text-fg">
              <span class="sr-only">{{ p.letter }}: </span>{{ p.word }}
            </span>
            <span class="mt-2 block max-w-[30ch] text-[0.98rem] leading-relaxed text-fg-2">{{ p.note }}</span>
          </span>
        </li>
      </ol>
    </div>
  </section>
</template>

<style scoped>
.acro-letter {
  font-family: var(--font-display);
  font-weight: 600;
  font-size: clamp(4.6rem, 15vw, 13rem);
  line-height: 0.86;
  letter-spacing: -0.06em;
  color: var(--c-fg);
  padding-bottom: 0.04em;
}
.acro li:last-child .acro-letter { color: var(--c-accent); }
.acro-rule { transform-origin: left center; }
</style>
