<script setup lang="ts">
import { ArrowUpRight } from '@lucide/vue'
import { alliances, upcomingAlliances } from '@/data/alliances'
import AllianceCard from '@/components/alliances/AllianceCard.vue'
import UpcomingAllyCard from '@/components/alliances/UpcomingAllyCard.vue'
import { ref } from 'vue'
import { useGsap } from '@/composables/useGsap'

const root = ref<HTMLElement>()

/* Las tarjetas se reparten como cartas desde un mazo al llegar a la sección */
useGsap(root, ({ gsap, isDesktop }) => {
  const cards = gsap.utils.toArray<HTMLElement>('.ally-deal')
  if (!cards.length) return
  const mid = (cards.length - 1) / 2
  gsap.from(cards, {
    x: (i: number) => (isDesktop ? (mid - i) * 105 : (mid - i) * 30) + '%',
    y: isDesktop ? 60 : 80,
    rotate: (i: number) => (i - mid) * 14,
    opacity: 0,
    duration: 1.1,
    stagger: 0.12,
    ease: 'power3.out',
    scrollTrigger: { trigger: cards[0], start: 'top 85%' },
  })
})

/* Inclinación 3D que sigue al cursor (sólo mouse) */
function tilt(e: PointerEvent) {
  if (e.pointerType !== 'mouse') return
  const el = e.currentTarget as HTMLElement
  const r = el.getBoundingClientRect()
  const x = (e.clientX - r.left) / r.width - 0.5
  const y = (e.clientY - r.top) / r.height - 0.5
  el.style.transform = `perspective(900px) rotateY(${x * 10}deg) rotateX(${-y * 10}deg) translateY(-4px)`
}
function untilt(e: PointerEvent) {
  ;(e.currentTarget as HTMLElement).style.transform = ''
}

/**
 * Alianzas (sección tranquila). Mismo sistema visual que el resto del sitio:
 * color de área por aliado y su relación con DASTI siempre visible.
 */
</script>

<template>
  <section ref="root" class="section-sm" aria-labelledby="alliances-home-title">
    <div class="shell">
      <div class="grid gap-10 border-t border-line pt-12 lg:grid-cols-12 lg:gap-12 lg:pt-16">
        <div class="lg:col-span-4">
          <h2 id="alliances-home-title" v-reveal="'clip'" class="display-3 text-balance text-fg">
            Nuestros aliados.
          </h2>
          <p v-reveal="{ variant: 'up', delay: 100 }" class="mt-5 max-w-md text-[1.06rem] leading-relaxed text-fg-2">
            Para lo que va más allá de la tecnología te presentamos a empresas con las que formamos alianza. Cada una
            atiende y cotiza directamente.
          </p>
          <RouterLink v-reveal="{ variant: 'up', delay: 180 }" to="/alianzas" class="btn btn-line mt-8">
            Ver alianzas
            <span class="btn-orb"><ArrowUpRight :size="16" /></span>
          </RouterLink>
        </div>

        <ul class="grid gap-4 sm:grid-cols-3 lg:col-span-8">
          <li v-for="a in alliances" :key="a.slug" class="ally-deal flex">
            <div class="ally-tilt flex w-full" @pointermove="tilt" @pointerleave="untilt">
              <AllianceCard :alliance="a" compact />
            </div>
          </li>
          <li v-for="(u, i) in upcomingAlliances" :key="u.id" v-reveal="{ variant: 'up', delay: (alliances.length + i) * 90 }" class="flex sm:col-span-3">
            <UpcomingAllyCard :item="u" />
          </li>
        </ul>
      </div>
    </div>
  </section>
</template>

<style scoped>
.ally-tilt { transition: transform 0.35s var(--ease-out); transform-style: preserve-3d; will-change: transform; }
@media (prefers-reduced-motion: reduce) { .ally-tilt { transition: none; transform: none !important; } }
</style>
