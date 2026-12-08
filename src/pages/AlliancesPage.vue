<script setup lang="ts">
import { ref } from 'vue'
import { ArrowUpRight } from '@lucide/vue'
import AllyReel from '@/components/alliances/AllyReel.vue'
import { alliances, upcomingAlliances } from '@/data/alliances'
import { relationLabel } from '@/components/alliances/allyLook'
import { useGsap } from '@/composables/useGsap'

/**
 * /alianzas — empresas aliadas de DASTI.
 * - Portada tipográfica en blanco y negro (DASTI).
 * - Carrete: un panel por aliado con SU identidad; en escritorio corre de lado.
 * - Alianzas por anunciar y cierre para proponer una alianza.
 */
const hero = ref<HTMLElement>()
/* Los nombres de los aliados se acomodan uno tras otro bajo el título */
useGsap(hero, ({ gsap }) => {
  gsap.from('.ah-name', { yPercent: 110, duration: 0.9, stagger: 0.09, delay: 0.4, ease: 'power3.out' })
})
</script>

<template>
  <div class="pt-[96px]">
    <section ref="hero" aria-labelledby="alliances-title">
      <div class="shell pb-[clamp(48px,7vw,96px)] pt-10 sm:pt-16">
        <h1 id="alliances-title" class="ah-title">
          <span class="sr-only">Alianzas de DASTI: </span>
          <span class="line-mask"><span style="--d: 120ms">Lo que no hacemos,</span></span>
          <span class="line-mask"><span style="--d: 220ms">lo hace alguien de confianza.</span></span>
        </h1>
        <div class="mt-10 grid gap-8 border-t border-fg pt-8 lg:mt-14 lg:grid-cols-12">
          <div class="animate-rise lg:col-span-6" style="--d: 360ms">
            <p class="lead">
              Empresas con las que formamos alianza: contabilidad, impresión 3D y grabado láser, y atracciones y decoración para tus
              eventos.
            </p>
            <p class="mt-4 text-[0.98rem] leading-relaxed text-fg-2">
              Cada una atiende, cotiza y cobra directamente. Tú hablas con ellos; nosotros te los presentamos.
            </p>
          </div>
          <ul class="ah-names lg:col-span-5 lg:col-start-8" aria-label="Aliados">
            <li v-for="a in alliances" :key="a.slug" class="ah-row">
              <RouterLink :to="a.route" class="ah-link">
                <span class="ah-clip"><span class="ah-name">{{ a.displayName }}</span></span>
                <span class="ah-spec">{{ a.specialty }}</span>
              </RouterLink>
            </li>
          </ul>
        </div>
      </div>
    </section>

    <AllyReel :items="alliances" />

    <section class="shell py-[clamp(56px,8vw,112px)]" aria-label="Más alianzas">
      <ul v-if="upcomingAlliances.length" class="mb-16 border-t border-fg">
        <li v-for="u in upcomingAlliances" :key="u.id" v-reveal="'up'" class="grid gap-3 border-b border-line-2 py-8 lg:grid-cols-12">
          <p class="text-[0.95rem] text-fg-2 lg:col-span-3">Próximamente · {{ relationLabel(u.relation) }}</p>
          <div class="lg:col-span-9">
            <h2 class="text-[1.6rem] font-semibold leading-tight tracking-[-0.03em] text-fg">{{ u.name ?? u.specialty }}</h2>
            <p v-if="u.name" class="mt-1 text-[1rem] font-medium text-fg-2">{{ u.specialty }}</p>
            <p class="mt-2 max-w-2xl text-[1rem] leading-relaxed text-fg-2">{{ u.summary }}</p>
          </div>
        </li>
      </ul>

      <div class="grid gap-6 border-t border-line-2 pt-10 lg:grid-cols-12 lg:items-center">
        <p v-reveal="'up'" class="text-[clamp(1.2rem,1rem+0.8vw,1.7rem)] font-medium leading-snug tracking-[-0.02em] text-fg lg:col-span-8">
          ¿Tienes un negocio que complemente lo que hacemos y te interesa trabajar con nosotros?
        </p>
        <div v-reveal="{ variant: 'up', delay: 80 }" class="lg:col-span-4 lg:text-right">
          <RouterLink to="/contacto" class="btn btn-black">
            Proponer una alianza
            <span class="btn-orb"><ArrowUpRight :size="16" /></span>
          </RouterLink>
        </div>
      </div>
    </section>
  </div>
</template>

<style scoped>
.ah-title {
  max-width: 16ch;
  font-family: var(--font-display);
  font-weight: 600;
  font-size: clamp(2.7rem, 1rem + 6vw, 7.6rem);
  line-height: 0.95;
  letter-spacing: -0.055em;
  color: var(--c-fg);
}
.ah-names { border-top: 1px solid var(--c-line-2); }
@media (min-width: 1024px) { .ah-names { border-top: 0; } }
.ah-row { border-bottom: 1px solid var(--c-line-2); }
.ah-link { display: flex; align-items: baseline; justify-content: space-between; gap: 16px; min-height: 56px; padding-block: 10px; color: var(--c-fg); }
.ah-clip { display: block; overflow: hidden; padding-bottom: 0.08em; }
.ah-name {
  display: block;
  font-family: var(--font-display);
  font-weight: 600;
  font-size: clamp(1.5rem, 1rem + 1.4vw, 2.3rem);
  letter-spacing: -0.04em;
  line-height: 1.05;
  transition: translate 0.45s var(--ease-out);
}
.ah-spec { font-size: 0.92rem; color: var(--c-fg-2); text-align: right; }
.ah-link:hover .ah-name { translate: 8px 0; }
.ah-link:focus-visible { outline: 2px solid var(--c-accent); outline-offset: 2px; }
@media (prefers-reduced-motion: reduce) { .ah-name { transition: none; } }
</style>
