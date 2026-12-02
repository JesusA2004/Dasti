<script setup lang="ts">
import { ArrowUpRight } from '@lucide/vue'
import { projects } from '@/data/projects'

/**
 * Proyectos. Todos los casos están en preparación (status 'pending'), así que
 * no se muestran maquetas ni imágenes: sólo el tipo de proyecto que DASTI
 * realiza y la regla de publicación (con autorización del cliente).
 */
const pending = projects.filter((p) => p.status === 'pending')
const published = projects.filter((p) => p.status === 'published')
const clean = (d: string) => d.replace(/\s*Detalles próximamente\.?/i, '').trim()
</script>

<template>
  <section class="section" aria-labelledby="projects-home-title">
    <div class="shell">
      <div class="grid gap-12 lg:grid-cols-12 lg:gap-16">
        <div class="lg:col-span-5">
          <div class="lg:sticky lg:top-28">
            <h2 id="projects-home-title" v-reveal="'clip'" class="display-2 text-balance text-fg">
              Proyectos de software, web y redes, <span class="serif">en preparación.</span>
            </h2>
            <p v-reveal="{ variant: 'up', delay: 100 }" class="mt-6 max-w-md text-[1rem] leading-relaxed text-fg-2">
              Publicaremos cada proyecto con nombre, imágenes y resultados cuando el cliente lo autorice, y siempre con su
              información sensible oculta. Mientras tanto, estos son los tipos de proyecto que realizamos.
            </p>
            <RouterLink v-reveal="{ variant: 'up', delay: 160 }" to="/proyectos" class="btn btn-line mt-8">
              Ir a proyectos
              <span class="btn-orb"><ArrowUpRight :size="16" /></span>
            </RouterLink>
          </div>
        </div>

        <div class="lg:col-span-7">
          <p class="flex items-baseline justify-between gap-4 border-b border-line-2 pb-4 text-sm text-fg-3">
            <span>Tipo de proyecto</span>
            <span>{{ published.length ? `${published.length} publicados` : 'Aún sin publicar' }}</span>
          </p>
          <ul>
            <li
              v-for="(p, i) in pending"
              :key="p.id"
              v-reveal="{ variant: 'up', delay: (i % 3) * 70 }"
              class="grid gap-2 border-b border-line py-6 sm:grid-cols-[minmax(0,10rem)_1fr] sm:gap-8 sm:py-7"
            >
              <span class="text-sm font-medium text-fg-3 sm:pt-1">{{ p.category }}</span>
              <span>
                <span class="title-4 block text-fg">{{ clean(p.description) }}</span>
                <span class="mt-2 block text-[0.96rem] text-fg-3">{{ p.tags.join(', ') }}</span>
              </span>
            </li>
          </ul>
        </div>
      </div>
    </div>
  </section>
</template>
