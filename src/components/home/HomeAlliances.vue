<script setup lang="ts">
import { ArrowUpRight } from '@lucide/vue'
import { alliances, upcomingAlliances } from '@/data/alliances'
import AllianceCard from '@/components/alliances/AllianceCard.vue'
import UpcomingAllyCard from '@/components/alliances/UpcomingAllyCard.vue'

/**
 * Alianzas (sección tranquila). Mismo sistema visual que el resto del sitio:
 * color de área por aliado y su relación con DASTI siempre visible.
 */
</script>

<template>
  <section class="section-sm" aria-labelledby="alliances-home-title">
    <div class="shell">
      <div class="grid gap-10 border-t border-line pt-12 lg:grid-cols-12 lg:gap-12 lg:pt-16">
        <div class="lg:col-span-4">
          <h2 id="alliances-home-title" v-reveal="'clip'" class="display-3 text-balance text-fg">
            Empresas aliadas <span class="serif">para lo que va más allá de la tecnología.</span>
          </h2>
          <p v-reveal="{ variant: 'up', delay: 100 }" class="mt-5 max-w-md text-[1.06rem] leading-relaxed text-fg-2">
            Empresas del grupo DASTI, con nuestro respaldo, y aliados independientes que recomendamos.
          </p>
          <p v-reveal="{ variant: 'up', delay: 140 }" class="mt-4 max-w-md text-[0.95rem] leading-relaxed text-fg-3">
            Los aliados independientes prestan sus servicios directamente, bajo sus propias condiciones y responsabilidad.
          </p>
          <RouterLink v-reveal="{ variant: 'up', delay: 180 }" to="/alianzas" class="btn btn-line mt-8">
            Ver alianzas
            <span class="btn-orb"><ArrowUpRight :size="16" /></span>
          </RouterLink>
        </div>

        <ul class="grid gap-4 sm:grid-cols-2 lg:col-span-8">
          <li v-for="(a, i) in alliances" :key="a.slug" v-reveal="{ variant: 'up', delay: i * 90 }" class="flex">
            <AllianceCard :alliance="a" compact />
          </li>
          <li v-for="(u, i) in upcomingAlliances" :key="u.id" v-reveal="{ variant: 'up', delay: (alliances.length + i) * 90 }" class="flex sm:col-span-2">
            <UpcomingAllyCard :item="u" />
          </li>
        </ul>
      </div>
    </div>
  </section>
</template>
