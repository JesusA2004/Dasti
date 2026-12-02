<script setup lang="ts">
import { ArrowUpRight } from '@lucide/vue'
import AllianceCard from '@/components/alliances/AllianceCard.vue'
import SitePhoto from '@/components/ui/SitePhoto.vue'
import { alliances } from '@/data/alliances'
</script>

<template>
  <div class="pt-[96px]">
    <section class="shell pb-12 pt-10 sm:pt-16" aria-labelledby="alliances-title">
      <div class="grid gap-10 lg:grid-cols-12 lg:items-end">
        <h1 id="alliances-title" class="display-1 text-fg lg:col-span-7">
          <span class="sr-only">Alianzas estratégicas de DASTI: </span>
          <span class="line-mask"><span style="--d: 120ms">Especialistas</span></span>
          <span class="line-mask"><span style="--d: 220ms" class="serif">que complementan.</span></span>
        </h1>
        <div class="animate-rise lg:col-span-5" style="--d: 360ms">
          <p class="lead">Colaboramos con especialistas independientes que complementan las necesidades de las empresas.</p>
          <p class="mt-4 border-l border-line-2 pl-4 text-sm leading-relaxed text-fg-3">
            Nuestros aliados son empresas independientes de DASTI. Sus servicios no forman parte del catálogo de DASTI y se
            contratan directamente con cada aliado, bajo sus propias condiciones y responsabilidad.
          </p>
        </div>
      </div>
    </section>

    <div class="shell pb-10">
      <SitePhoto photo="presentacion" ratio="21/9" eager sizes="90vw" class="ally-photo" />
    </div>

    <section class="shell pb-24" aria-label="Aliados">
      <ul class="grid gap-6" :class="alliances.length > 1 ? 'lg:grid-cols-2' : ''">
        <li v-for="(a, i) in alliances" :key="a.slug" v-reveal="{ variant: 'up', delay: i * 100 }" class="flex min-h-[28.75rem]">
          <AllianceCard :alliance="a" />
        </li>
      </ul>

      <div class="mt-16 grid gap-6 border-t border-line pt-10 lg:grid-cols-12 lg:items-center">
        <p class="text-[0.97rem] leading-relaxed text-fg-2 lg:col-span-8">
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
