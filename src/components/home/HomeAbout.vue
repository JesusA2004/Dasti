<script setup lang="ts">
import { ArrowUpRight } from '@lucide/vue'
import VisualCoverage from '@/components/home/visuals/VisualCoverage.vue'
import SitePhoto from '@/components/ui/SitePhoto.vue'

/**
 * Acerca de DASTI: quién es, dónde está y cómo atiende. Banda suave color hoja
 * (natural, cálida) con el esquema de cobertura dibujado y una foto de ambiente
 * junto a las formas de atención (ilustrativa: no es un cliente ni el equipo).
 */
const modes = [
  {
    title: 'Remoto',
    desc: 'Diagnóstico, configuración y soporte sin necesidad de desplazamiento. Rápido y eficiente.',
  },
  {
    title: 'Videollamada',
    desc: 'Reunión virtual para consultas, presentación de propuestas y seguimiento de proyectos.',
  },
  {
    title: 'Presencial',
    desc: 'Visita técnica cuando el proyecto lo requiere. Instalaciones, diagnósticos físicos y capacitaciones.',
  },
]
</script>

<template>
  <section class="stage about-band" aria-labelledby="about-home-title">
    <div class="shell section">
      <div class="grid items-center gap-14 lg:grid-cols-12 lg:gap-12">
        <div class="lg:col-span-6">
          <h2 id="about-home-title" v-reveal="'clip'" class="display-2 text-balance text-fg">
            Una empresa de TI en Morelos, <span class="serif">con atención en todo México.</span>
          </h2>
          <p v-reveal="{ variant: 'up', delay: 120 }" class="lead mt-6 max-w-xl">
            DASTI es una empresa ubicada en Morelos enfocada en desarrollar, implementar y administrar soluciones en
            Tecnologías de la Información para empresas que buscan mejorar su operación, infraestructura, comunicación y
            procesos internos.
          </p>
          <RouterLink v-reveal="{ variant: 'up', delay: 200 }" to="/nosotros" class="btn btn-ink mt-10">
            Conocer DASTI
            <span class="btn-orb"><ArrowUpRight :size="16" /></span>
          </RouterLink>
        </div>

        <figure v-reveal="'fade'" class="mx-auto w-full max-w-[520px] lg:col-span-6 lg:col-start-7">
          <VisualCoverage />
          <figcaption class="mt-3 text-center text-sm text-fg-3">
            Base en Cuernavaca. Esquema de cobertura, no a escala.
          </figcaption>
        </figure>
      </div>

      <!-- Cómo te atendemos: foto + tres formas -->
      <div class="mt-16 grid gap-10 lg:mt-24 lg:grid-cols-12 lg:items-center lg:gap-12">
        <div class="lg:col-span-5">
          <SitePhoto photo="equipoPizarron" ratio="4/3" sizes="(min-width: 1024px) 38vw, 100vw" />
        </div>
        <div class="lg:col-span-6 lg:col-start-7">
          <h3 v-reveal="'fade'" class="title-4 text-fg">Cómo te atendemos</h3>
          <dl class="mt-5 border-t border-[color:var(--about-line)]">
            <div
              v-for="(m, i) in modes"
              :key="m.title"
              v-reveal="{ variant: 'up', delay: 80 + i * 70 }"
              class="grid gap-1 border-b border-[color:var(--about-line)] py-5 sm:grid-cols-[9rem_1fr] sm:gap-6"
            >
              <dt class="font-semibold text-fg">{{ m.title }}</dt>
              <dd class="text-[0.94rem] leading-relaxed text-fg-2">{{ m.desc }}</dd>
            </div>
          </dl>
        </div>
      </div>
    </div>
  </section>
</template>

<style scoped>
.about-band {
  background: var(--c-leaf-soft);
  --about-line: color-mix(in srgb, var(--c-leaf) 22%, transparent);
}
</style>
