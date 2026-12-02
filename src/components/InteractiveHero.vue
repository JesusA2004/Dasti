<script setup lang="ts">
import { ref } from 'vue'
import { ArrowDown, ArrowUpRight } from '@lucide/vue'
import SystemDiagram from '@/components/hero/SystemDiagram.vue'
import SystemList from '@/components/hero/SystemList.vue'
import { usePointerVars } from '@/composables/usePointerVars'
import { useGsap } from '@/composables/useGsap'
import SitePhoto from '@/components/ui/SitePhoto.vue'
import AmbientField from '@/components/ui/AmbientField.vue'

/**
 * Hero DASTI — claro y cálido.
 * Composición (≥1280px) en diagonal: mensaje arriba a la izquierda, una fotografía grande
 * de ambiente (luz natural) arriba a la derecha y, encima de su esquina, el
 * plano vivo de los sistemas que DASTI conecta alrededor de "Tu empresa"
 * (cada parte con el color de su área). La foto es ilustrativa: no es un cliente.
 * Escritorio: profundidad del plano ligada al cursor (sólo puntero fino ≥1024px).
 * Móvil: versión ligera en forma de línea vertical (sólo animación CSS).
 */
const heroRef = ref<HTMLElement>()
usePointerVars(heroRef, { query: '(min-width: 1024px) and (pointer: fine)' })

/*
 * Movimiento con el scroll (sólo escritorio, scrub ligado a la página):
 * la foto baja despacio y el plano sube un poco más rápido (dos capas), y sus
 * partes se separan ligeramente de "Tu empresa", como un sistema que se abre.
 */
useGsap(heroRef, ({ gsap, isDesktop }) => {
  if (!isDesktop || !heroRef.value) return
  const scrollTrigger = { trigger: heroRef.value, start: 'top top', end: 'bottom top', scrub: 0.6 }
  gsap.to('.js-photo', { y: 70, ease: 'none', scrollTrigger })
  gsap.to('.js-diagram', { y: -50, ease: 'none', scrollTrigger })
  gsap.to('.js-hero-copy', { y: -30, opacity: 0.4, ease: 'none', scrollTrigger })
  gsap.to('.js-node-l', { x: -18, ease: 'none', scrollTrigger })
  gsap.to('.js-node-r', { x: 18, ease: 'none', scrollTrigger })
  gsap.to('.js-core', { scale: 0.96, ease: 'none', scrollTrigger })
})

const sentences = [
  { text: 'Tu empresa evoluciona.', light: false },
  { text: 'Su tecnología también debería hacerlo.', light: true },
]
let n = 0
const headline = sentences.map((s) => ({
  light: s.light,
  words: s.text.split(' ').map((w) => ({ w, d: 80 + n++ * 55 })),
}))

const scrollNext = () => {
  const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  document.querySelector('#servicios-home')?.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth' })
}
</script>

<template>
  <section class="hero relative pt-[68px]" aria-labelledby="hero-title">
    <!-- Ambiente: motas que flotan despacio con los colores de las áreas -->
    <AmbientField class="hero-ambient" :density="2.2" />
    <div ref="heroRef" class="shell relative pb-10 pt-8 sm:pt-12 xl:pb-16 xl:pt-12">
      <div class="grid gap-10 md:gap-12 xl:grid-cols-12 xl:gap-x-8 xl:gap-y-0">
        <!-- Mensaje -->
        <div class="js-hero-copy relative z-[2] flex flex-col xl:col-span-5 xl:pt-6 xl:pr-4">
          <h1 id="hero-title" class="text-fg">
            <span class="hero-kicker animate-rise" style="--d: 40ms">Desarrollo y aplicación de soluciones en TI<span class="sr-only">. </span></span>
            <span class="hero-title block">
            <span v-for="(s, si) in headline" :key="si" class="block" :class="{ 'serif hero-light': s.light }">
              <template v-for="(word, wi) in s.words" :key="wi">
                <span class="word"><span :style="{ '--d': `${word.d}ms` }">{{ word.w }}</span></span>{{ ' ' }}
              </template>
            </span>
            </span>
          </h1>

          <p class="animate-rise mt-6 max-w-[34rem] text-[1.02rem] leading-relaxed text-fg-2 sm:mt-7 sm:text-[1.1rem]" style="--d: 520ms">
            Diseñamos, implementamos y administramos la tecnología que tu empresa necesita para operar mejor:
            software, web, correo, redes, equipos y automatización, con un solo equipo responsable.
          </p>

          <div class="animate-rise mt-7 flex flex-col gap-3 min-[420px]:flex-row min-[420px]:flex-wrap sm:mt-9" style="--d: 640ms">
            <RouterLink to="/contacto" class="btn btn-ink">
              Hablemos de tu proyecto
              <span class="btn-orb"><ArrowUpRight :size="16" /></span>
            </RouterLink>
            <RouterLink to="/cotizador" class="btn btn-line">
              Cotizar solución
              <span class="btn-orb"><ArrowUpRight :size="16" /></span>
            </RouterLink>
          </div>
          <!-- Pie -->
          <div class="hero-foot hidden flex-col gap-2 xl:mt-auto xl:flex xl:pt-10">
            <p class="text-[0.92rem] leading-snug text-fg-3">
              Estamos en Cuernavaca, Morelos. Te atendemos en persona en la región y a distancia en todo México.
            </p>
            <button
              type="button"
              class="flex min-h-[44px] shrink-0 items-center gap-2 self-start text-[0.92rem] font-medium text-fg-2 transition-colors hover:text-fg"
              @click="scrollNext"
            >
              Ver qué hacemos
              <ArrowDown :size="14" />
            </button>
          </div>
        </div>

        <!-- Fotografía de ambiente (LCP) y, encima de su borde inferior, el plano vivo -->
        <div class="xl:col-span-7">
          <div class="js-photo">
            <SitePhoto
              photo="oficinaLuz"
              ratio="3/2"
              sizes="(min-width: 1280px) 56vw, 100vw"
              :eager="true"
              class="hero-photo"
            />
          </div>

          <div class="hero-plan-col relative z-[3]">
            <div class="js-diagram hero-plan hidden md:block">
              <p class="plan-title">Lo que conectamos en tu empresa</p>
              <SystemDiagram />
            </div>
            <div class="mt-8 md:hidden">
              <p class="mb-4 text-[1.01rem] font-medium text-fg">Lo que conectamos en tu empresa</p>
              <SystemList />
            </div>
            <p class="mt-6 text-[0.92rem] leading-snug text-fg-3 xl:hidden">
              Estamos en Cuernavaca, Morelos. Te atendemos en persona en la región y a distancia en todo México.
            </p>
          </div>
        </div>

      </div>
    </div>
  </section>
</template>

<style scoped>
.hero { background: var(--c-paper); overflow-x: clip; }
/* Luz ambiental muy suave detrás del titular (más presente en oscuro) */
.hero::before {
  content: '';
  position: absolute;
  inset: 0;
  pointer-events: none;
  background:
    radial-gradient(60% 50% at 18% 30%, color-mix(in srgb, var(--c-accent) 7%, transparent), transparent 70%),
    radial-gradient(40% 40% at 85% 75%, color-mix(in srgb, var(--c-coral) 5%, transparent), transparent 70%);
}
:global([data-theme='dark'] .hero::before) {
  background:
    radial-gradient(60% 55% at 15% 25%, rgba(91, 142, 255, 0.16), transparent 70%),
    radial-gradient(45% 45% at 88% 80%, rgba(63, 208, 190, 0.08), transparent 70%);
}

.hero-title {
  font-family: var(--font-display);
  font-weight: 600;
  font-size: clamp(2.3rem, 1.2rem + 3.6vw, 4.4rem);
  line-height: 0.98;
  letter-spacing: -0.045em;
  text-wrap: balance;
}
.hero-light { margin-top: 0.06em; }
.hero-kicker {
  display: inline-flex;
  margin-bottom: 1.25rem;
  padding: 6px 12px;
  border-radius: 8px;
  background: var(--c-sky-soft);
  color: var(--c-accent);
  font-size: clamp(0.85rem, 0.8rem + 0.2vw, 0.98rem);
  font-weight: 600;
  letter-spacing: -0.005em;
  line-height: 1.3;
}

/* Entrada palabra por palabra: cada palabra sube desde su propia máscara */
.word {
  display: inline-block;
  overflow: hidden;
  vertical-align: top;
  padding-bottom: 0.1em;
  margin-bottom: -0.1em;
}
.word > span {
  display: inline-block;
  animation: line-up 1s var(--ease-out) both;
  animation-delay: var(--d, 0ms);
}

.hero-photo :deep(.site-photo__frame) {
  border-radius: var(--r-xl);
  box-shadow: var(--shadow-float);
}

/* Plano: hoja crema con borde fino, encima de la foto */
.hero-plan {
  padding: 18px 22px 10px;
  border-radius: var(--r-xl);
  border: 1px solid var(--c-line);
  background: var(--c-paper);
  box-shadow: var(--shadow-float);
}
.plan-title {
  font-size: 0.96rem;
  font-weight: 500;
  color: var(--c-fg-2);
}

/* Tablet y escritorio: el plano sube sobre la parte baja de la foto */
@media (min-width: 768px) {
  .hero-plan-col { margin-top: -120px; padding-inline: 5% 0; }
}
@media (min-width: 1280px) {
  .hero-plan-col { margin-top: -120px; padding-inline: 0 14%; }
}

@media (max-width: 380px) {
  .hero-title { font-size: 2.15rem; }
}
</style>
