<script setup lang="ts">
import { ArrowUpRight, Lock } from '@lucide/vue'
import ProjectFrame from '@/components/projects/ProjectFrame.vue'
import { projects } from '@/data/projects'

/**
 * Proyectos reales en la home: los sitios publicados (captura + enlace) y el
 * sistema privado explicado sin capturas reales.
 */
/** sitesOnly: sólo los sitios (en el inicio); el sistema privado va en /proyectos y /soluciones */
const props = withDefaults(defineProps<{ sitesOnly?: boolean }>(), { sitesOnly: false })
const sites = projects.filter((p) => p.kind === 'web')
const systems = props.sitesOnly ? [] : projects.filter((p) => p.kind === 'sistema')
</script>

<template>
  <section class="section" aria-labelledby="projects-home-title">
    <div class="shell">
      <div class="grid gap-6 lg:grid-cols-12 lg:items-end">
        <h2 id="projects-home-title" v-reveal="'clip'" class="display-2 text-balance text-fg lg:col-span-7">
          Proyectos que ya <span class="serif">están funcionando.</span>
        </h2>
        <div class="lg:col-span-5">
          <p v-reveal="{ variant: 'up', delay: 80 }" class="text-[1.04rem] leading-relaxed text-fg-2">
            Sitios web que puedes visitar hoy y sistemas que nuestros clientes usan a diario.
          </p>
          <RouterLink v-reveal="{ variant: 'up', delay: 140 }" to="/proyectos" class="btn btn-line mt-6">
            Ver todos los proyectos
            <span class="btn-orb"><ArrowUpRight :size="16" /></span>
          </RouterLink>
        </div>
      </div>

      <ul class="mt-12 grid gap-x-6 gap-y-10 md:grid-cols-2 xl:grid-cols-3">
        <li v-for="(p, i) in sites" :key="p.slug" v-reveal="{ variant: 'up', delay: i * 90 }">
          <a :href="p.link" target="_blank" rel="noopener noreferrer" class="proj group block">
            <ProjectFrame :project="p" compact />
            <span class="mt-5 flex items-start justify-between gap-4">
              <span>
                <span class="block text-[1.12rem] font-semibold tracking-[-0.015em] text-fg">{{ p.client }}</span>
                <span class="mt-1 block text-[0.96rem] text-fg-2">{{ p.title }}</span>
              </span>
              <ArrowUpRight :size="18" class="mt-1 shrink-0 text-fg-3 transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-fg" aria-hidden="true" />
            </span>
          </a>
        </li>
      </ul>

      <div
        v-for="p in systems"
        :key="p.slug"
        v-reveal="'up'"
        class="mt-14 grid gap-8 rounded-[var(--r-xl)] bg-paper-2 p-5 sm:p-8 lg:grid-cols-12 lg:items-center lg:gap-12"
      >
        <div class="lg:col-span-6"><ProjectFrame :project="p" compact /></div>
        <div class="lg:col-span-6">
          <p class="text-[0.95rem] text-fg-3"><span class="font-semibold text-fg">{{ p.client }}</span> · Sistema a la medida</p>
          <h3 class="display-3 mt-3 text-balance text-fg">{{ p.title }}</h3>
          <p class="mt-4 text-[1.04rem] leading-relaxed text-fg-2">{{ p.summary }}</p>
          <p class="mt-5 flex items-start gap-2 text-[0.92rem] text-fg-3">
            <Lock :size="15" class="mt-0.5 shrink-0" aria-hidden="true" /> Sistema privado: no mostramos pantallas reales.
          </p>
        </div>
      </div>
    </div>
  </section>
</template>

<style scoped>
.proj :deep(.pf-browser) { transition: transform 0.5s var(--ease-out), box-shadow 0.4s ease; }
.proj:hover :deep(.pf-browser) { transform: translateY(-4px); }
</style>
