<script setup lang="ts">
import { ref } from 'vue'
import { ArrowUpRight } from '@lucide/vue'
import AllianceCard from '@/components/alliances/AllianceCard.vue'
import UpcomingAllyCard from '@/components/alliances/UpcomingAllyCard.vue'
import SitePhoto from '@/components/ui/SitePhoto.vue'
import AmbientField from '@/components/ui/AmbientField.vue'
import { alliances, upcomingAlliances } from '@/data/alliances'
import { usePhotoParallax } from '@/composables/usePhotoParallax'

/**
 * /alianzas — empresas del grupo DASTI y aliados independientes.
 * Cada tarjeta dice con claridad su relación con DASTI (allyLook.relationLabel).
 */
const root = ref<HTMLElement>()
usePhotoParallax(root)
</script>

<template>
  <div ref="root" class="pt-[96px]">
    <section class="relative" aria-labelledby="alliances-title">
      <AmbientField tones="accent,wood,leaf" :density="1.6" :links="false" />
      <div class="shell relative pb-12 pt-10 sm:pt-16">
        <div class="grid gap-10 lg:grid-cols-12 lg:items-end">
          <h1 id="alliances-title" class="display-1 text-fg lg:col-span-7">
            <span class="sr-only">Alianzas de DASTI: </span>
            <span class="line-mask"><span style="--d: 120ms">Empresas aliadas,</span></span>
            <span class="line-mask"><span style="--d: 220ms" class="serif">lo que tu empresa necesita.</span></span>
          </h1>
          <div class="animate-rise lg:col-span-5" style="--d: 360ms">
            <p class="lead">
              Empresas del grupo DASTI, con nuestro respaldo, y despachos independientes que recomendamos para lo que va
              más allá de la tecnología.
            </p>
            <p class="mt-4 border-l-2 border-line-2 pl-4 text-[0.98rem] leading-relaxed text-fg-2">
              En cada tarjeta te decimos qué relación tiene con DASTI. Los aliados independientes prestan sus servicios
              directamente, bajo sus propias condiciones y responsabilidad.
            </p>
          </div>
        </div>
      </div>
    </section>

    <div class="shell pb-12">
      <SitePhoto photo="presentacion" ratio="21/9" eager sizes="90vw" class="ally-photo" caption="Imagen ilustrativa." />
    </div>

    <section class="shell pb-24" aria-label="Aliados">
      <ul class="grid gap-6 lg:grid-cols-2">
        <li v-for="(a, i) in alliances" :key="a.slug" v-reveal="{ variant: 'up', delay: i * 100 }" class="flex">
          <AllianceCard :alliance="a" />
        </li>
        <li v-for="(u, i) in upcomingAlliances" :key="u.id" v-reveal="{ variant: 'up', delay: (alliances.length + i) * 100 }" class="flex lg:col-span-2">
          <UpcomingAllyCard :item="u" />
        </li>
      </ul>

      <div class="mt-16 grid gap-6 border-t border-line pt-10 lg:grid-cols-12 lg:items-center">
        <p class="text-[1.06rem] leading-relaxed text-fg-2 lg:col-span-8">
          ¿Tu empresa ofrece servicios complementarios a la tecnología y te interesa colaborar con DASTI?
        </p>
        <div class="lg:col-span-4 lg:text-right">
          <RouterLink to="/contacto" class="btn btn-line">
            Proponer una alianza
            <span class="btn-orb"><ArrowUpRight :size="16" /></span>
          </RouterLink>
        </div>
      </div>
    </section>
  </div>
</template>

<style scoped>
@media (max-width: 767px) {
  .ally-photo :deep(.site-photo__frame) { aspect-ratio: 4 / 3 !important; }
}
</style>
