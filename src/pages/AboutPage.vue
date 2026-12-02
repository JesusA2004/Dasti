<script setup lang="ts">
import { ref } from 'vue'
import { ArrowUpRight } from '@lucide/vue'
import { usePhotoParallax } from '@/composables/usePhotoParallax'
import CountUp from '@/components/ui/CountUp.vue'
import FaqSection from '@/components/FaqSection.vue'
import AboutAcronym from '@/components/pages/about/AboutAcronym.vue'
import AboutProcess from '@/components/pages/about/AboutProcess.vue'
import AboutModes from '@/components/pages/about/AboutModes.vue'
import VisualCoverage from '@/components/home/visuals/VisualCoverage.vue'
import SitePhoto from '@/components/ui/SitePhoto.vue'
import AmbientField from '@/components/ui/AmbientField.vue'
import { areaTone } from '@/components/pages/areaColors'
import { serviceCategories } from '@/data/services'

/**
 * /nosotros — quiénes somos, qué significa DASTI, cómo trabajamos, dónde
 * atendemos, formas de atención y facturación. Fotografía de ambiente con luz
 * natural (ilustrativa: no es el equipo ni clientes de DASTI) + diagramas
 * dibujados. Sin datos inventados (equipo, años, clientes).
 */
const root = ref<HTMLElement>()
usePhotoParallax(root, 14)

const values = [
  { title: 'Soluciones adaptadas', desc: 'No aplicamos plantillas genéricas. Analizamos tu operación y proponemos lo que realmente se necesita.' },
  { title: 'Comunicación clara', desc: 'Explicamos cada etapa en lenguaje entendible, sin tecnicismos innecesarios y con total transparencia.' },
  { title: 'Experiencia integral', desc: 'Cubrimos software, infraestructura, redes, equipos, soporte técnico y automatización.' },
  { title: 'Tecnología funcional', desc: 'Cada solución parte de una necesidad concreta. La tecnología debe ser útil, no sólo moderna.' },
]

const zones = [
  {
    name: 'Cuernavaca y zona metropolitana',
    label: 'Zona principal',
    desc: 'Sede principal. Proyectos presenciales y remotos en Cuernavaca, Morelos y su zona metropolitana.',
    mode: 'Presencial y remoto',
  },
  {
    name: 'CDMX y Estado de México',
    label: 'Zona extendida',
    desc: 'Software, correo y automatización de forma remota. Presencial según el alcance del proyecto.',
    mode: 'Principalmente remoto',
  },
  {
    name: 'Puebla y estados cercanos',
    label: 'Cobertura regional',
    desc: 'Servicios remotos sin restricción. Presencial en proyectos que justifican el desplazamiento.',
    mode: 'Principalmente remoto',
  },
]
</script>

<template>
  <div ref="root" class="pt-[96px]">
    <!-- ─── Encabezado ─── -->
    <section class="relative" aria-labelledby="about-title">
      <AmbientField tones="accent,leaf,coral" :density="1.8" />
    <div class="shell relative pb-4 pt-10 sm:pt-16">
      <div class="grid gap-10 lg:grid-cols-12 lg:items-end">
        <h1 id="about-title" class="display-1 text-fg lg:col-span-8">
          <span class="sr-only">DASTI, empresa de tecnología en Cuernavaca, Morelos: </span>
          <span class="line-mask"><span style="--d: 120ms">Desarrollo y</span></span>
          <span class="line-mask"><span style="--d: 220ms">Aplicación de</span></span>
          <span class="line-mask"><span style="--d: 320ms" class="serif">Soluciones en TI.</span></span>
        </h1>
        <div class="animate-rise lg:col-span-4" style="--d: 420ms">
          <p class="lead">
            DASTI es una empresa ubicada en Morelos, con atención principal en Cuernavaca y zona metropolitana.
            Desarrollamos, implementamos y administramos tecnología para empresas que quieren mejorar su operación,
            infraestructura, comunicación y procesos internos.
          </p>
          <div class="mt-7 flex flex-wrap gap-2.5">
            <RouterLink to="/servicios" class="btn btn-ink">
              Ver servicios
              <span class="btn-orb"><ArrowUpRight :size="16" /></span>
            </RouterLink>
            <RouterLink to="/contacto" class="btn btn-line">
              Contactar
              <span class="btn-orb"><ArrowUpRight :size="16" /></span>
            </RouterLink>
          </div>
        </div>
      </div>
    </div>
    </section>

    <div class="shell pt-12 sm:pt-16">
      <div data-par="0.6"><SitePhoto photo="oficinaLuz" ratio="21/9" sizes="90vw" eager class="about-hero-photo" /></div>
    </div>

    <!-- ─── ¿Qué significa DASTI? ─── -->
    <AboutAcronym />

    <!-- ─── Enfoque ─── -->
    <section class="section-sm border-t border-line" aria-labelledby="values-title">
      <div class="shell grid gap-10 lg:grid-cols-12 lg:gap-10">
        <div class="lg:col-span-4">
          <div class="lg:sticky lg:top-28">
            <h2 id="values-title" v-reveal="'clip'" class="display-3 text-balance text-fg">Cómo entendemos la tecnología.</h2>
            <SitePhoto v-reveal="'fade'" photo="equipoPizarron" ratio="4/3" sizes="(min-width: 1024px) 30vw, 100vw" class="mt-8" />
          </div>
        </div>
        <dl class="border-t border-line-2 lg:col-span-7 lg:col-start-6">
          <div
            v-for="(v, i) in values"
            :key="v.title"
            v-reveal="{ variant: 'up', delay: i * 70 }"
            class="grid gap-2 border-b border-line py-7 sm:grid-cols-[13rem_1fr] sm:gap-8"
          >
            <dt class="font-semibold text-fg">{{ v.title }}</dt>
            <dd class="text-[1.03rem] leading-relaxed text-fg-2">{{ v.desc }}</dd>
          </div>
        </dl>
      </div>
    </section>

    <!-- ─── Capacidades ─── -->
    <section class="section-sm" aria-labelledby="capabilities-title">
      <div class="shell">
        <div class="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
          <h2 id="capabilities-title" v-reveal="'clip'" class="display-3 max-w-2xl text-balance text-fg">
            <CountUp :to="serviceCategories.length" :duration="900" /> áreas, <span class="serif">una sola empresa.</span>
          </h2>
          <RouterLink v-reveal="'fade'" to="/servicios" class="btn btn-line self-start md:self-end">
            Ver todos los servicios
            <span class="btn-orb"><ArrowUpRight :size="16" /></span>
          </RouterLink>
        </div>
        <ul class="mt-12 grid gap-x-10 sm:grid-cols-2 lg:grid-cols-3">
          <li v-for="(cat, i) in serviceCategories" :key="cat.number" v-reveal="{ variant: 'up', delay: (i % 3) * 70 }">
            <RouterLink :to="`/servicios#cat-${cat.number}`" class="cap group block border-t border-line-2 py-6">
              <span class="flex items-center justify-between gap-4">
                <span class="flex items-center gap-3">
                  <span class="grid h-10 w-10 shrink-0 place-items-center rounded-[10px]" :class="[areaTone(cat.number).soft, areaTone(cat.number).text]">
                    <component :is="cat.icon" :size="18" aria-hidden="true" />
                  </span>
                  <span class="title-4 text-fg">{{ cat.title }}</span>
                </span>
                <ArrowUpRight :size="16" class="shrink-0 text-fg-3 transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" aria-hidden="true" />
              </span>
              <span class="mt-3 block text-[0.98rem] leading-relaxed text-fg-2">
                {{ cat.services.map((s) => s.title).join(', ') }}.
              </span>
            </RouterLink>
          </li>
        </ul>
      </div>
    </section>

    <!-- ─── Metodología ─── -->
    <div class="pt-10">
      <AboutProcess />
    </div>

    <!-- ─── Cobertura ─── -->
    <section class="section" aria-labelledby="coverage-title">
      <div class="shell grid items-center gap-14 lg:grid-cols-12 lg:gap-12">
        <figure v-reveal="'fade'" class="mx-auto w-full max-w-[32.5rem] lg:col-span-5">
          <VisualCoverage />
          <figcaption class="mt-3 text-center text-sm text-fg-3">Base en Cuernavaca. Esquema de cobertura, no a escala.</figcaption>
        </figure>
        <div class="lg:col-span-6 lg:col-start-7">
          <h2 id="coverage-title" v-reveal="'clip'" class="display-2 text-balance text-fg">¿Dónde atendemos?</h2>
          <p v-reveal="{ variant: 'up', delay: 100 }" class="lead mt-6">
            La mayoría de los servicios pueden realizarse de forma remota o por videollamada. Para lo que requiere
            presencia física, atendemos Morelos y zonas cercanas.
          </p>
          <ul class="mt-10 border-t border-line-2">
            <li
              v-for="(z, i) in zones"
              :key="z.name"
              v-reveal="{ variant: 'up', delay: i * 70 }"
              class="grid gap-2 border-b border-line py-6 sm:grid-cols-[1fr_auto] sm:gap-6"
            >
              <span>
                <span class="block text-sm text-fg-3">{{ z.label }}</span>
                <span class="mt-1 block font-semibold text-fg">{{ z.name }}</span>
                <span class="mt-1.5 block text-[1rem] leading-relaxed text-fg-2">{{ z.desc }}</span>
              </span>
              <span class="chip self-start" :class="i === 0 ? '!border-accent/40 !text-accent' : ''">{{ z.mode }}</span>
            </li>
          </ul>
          <div v-reveal="'up'" class="mt-10 flex flex-wrap gap-2.5">
            <RouterLink to="/contacto" class="btn btn-ink">
              Consultar disponibilidad
              <span class="btn-orb"><ArrowUpRight :size="16" /></span>
            </RouterLink>
            <RouterLink to="/contacto" class="btn btn-line">
              Agendar videollamada
              <span class="btn-orb"><ArrowUpRight :size="16" /></span>
            </RouterLink>
          </div>
        </div>
      </div>
    </section>

    <!-- ─── Formas de atención + CFDI ─── -->
    <AboutModes />

    <!-- ─── FAQ ─── -->
    <FaqSection />
  </div>
</template>

<style scoped>
@media (max-width: 767px) {
  .about-hero-photo :deep(.site-photo__frame) { aspect-ratio: 4 / 3 !important; }
}
</style>
