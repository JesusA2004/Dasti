<script setup lang="ts">
import { ref } from 'vue'
import { ArrowUpRight } from '@lucide/vue'
import { useGsap } from '@/composables/useGsap'
import CountUp from '@/components/ui/CountUp.vue'
import FaqSection from '@/components/FaqSection.vue'
import AboutAcronym from '@/components/pages/about/AboutAcronym.vue'
import AboutProcess from '@/components/pages/about/AboutProcess.vue'
import AboutModes from '@/components/pages/about/AboutModes.vue'
import VisualCoverage from '@/components/home/visuals/VisualCoverage.vue'
import SitePhoto from '@/components/ui/SitePhoto.vue'
import AmbientField from '@/components/ui/AmbientField.vue'
import { serviceCategories } from '@/data/services'

/**
 * /nosotros — quiénes somos, qué significa DASTI, cómo trabajamos, dónde
 * atendemos, formas de atención y facturación. Fotografía de ambiente con luz
 * natural (ilustrativa: no es el equipo ni clientes de DASTI) + diagramas
 * dibujados. Sin datos inventados (equipo, años, clientes).
 *
 * Movimiento: la foto principal empieza como una ventana dentro de la retícula
 * y se abre de orilla a orilla con el scroll (sólo escritorio); el significado
 * de DASTI es el momento fijo de la página (AboutAcronym).
 */
const root = ref<HTMLElement>()
const heroPhoto = ref<HTMLElement>()

useGsap(root, ({ gsap, isDesktop }) => {
  const el = heroPhoto.value
  if (!el) return
  // Celular / tableta: la foto queda a lo ancho y el recorte parte de la orilla de la retícula
  if (!isDesktop) el.classList.add('is-bleed')
  // Misma orilla que la retícula (.shell): margen lateral + padding
  const side = () => {
    const w = document.documentElement.clientWidth
    const shell = Math.min(w, parseFloat(getComputedStyle(document.documentElement).fontSize) * 85)
    return `${(w - shell) / 2 + Math.min(44, Math.max(16, w * 0.04))}px`
  }
  gsap.fromTo(
    el,
    { clipPath: () => `inset(0px ${side()} 0px ${side()} round 6px)` },
    {
      clipPath: 'inset(0px 0px 0px 0px round 0px)',
      ease: 'none',
      scrollTrigger: { trigger: el, start: 'top 85%', end: isDesktop ? 'top 10%' : 'top 30%', scrub: 0.6, invalidateOnRefresh: true },
    },
  )
})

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
      <AmbientField tones="fg-3,accent" :density="1.4" />
    <div class="shell relative pb-4 pt-10 sm:pt-16">
      <div class="grid gap-10 lg:grid-cols-12 lg:items-end">
        <h1 id="about-title" class="display-1 text-fg lg:col-span-8">
          <span class="sr-only">DASTI, empresa de tecnología en Cuernavaca, Morelos: </span>
          <span class="line-mask"><span style="--d: 120ms">Desarrollo de</span></span>
          <span class="line-mask"><span style="--d: 220ms">Aplicación y</span></span>
          <span class="line-mask"><span style="--d: 320ms">Soluciones en TI.</span></span>
        </h1>
        <div class="animate-rise lg:col-span-4" style="--d: 420ms">
          <p class="lead">
            DASTI es una empresa ubicada en Morelos, con atención principal en Cuernavaca y zona metropolitana.
            Desarrollamos, implementamos y administramos tecnología para empresas que quieren mejorar su operación,
            infraestructura, comunicación y procesos internos.
          </p>
          <div class="mt-7 flex flex-wrap gap-2.5">
            <RouterLink to="/servicios" class="btn btn-black">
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

    <div class="pt-12 sm:pt-16">
      <div ref="heroPhoto" class="about-hero-wrap">
        <SitePhoto photo="oficinaLuz" ratio="21/9" sizes="100vw" eager :rounded="false" class="about-hero-photo" />
      </div>
    </div>

    <!-- ─── ¿Qué significa DASTI? ─── -->
    <AboutAcronym />

    <!-- ─── Enfoque ─── -->
    <section class="section-sm border-t border-line" aria-labelledby="values-title">
      <div class="shell grid gap-10 lg:grid-cols-12 lg:gap-10">
        <div class="lg:col-span-4">
          <div class="lg:sticky lg:top-28">
            <h2 id="values-title" v-reveal="'clip'" class="display-3 text-balance text-fg">Cómo entendemos la tecnología.</h2>
            <div v-reveal="'fade'" class="mt-8"><SitePhoto photo="equipoPizarron" ratio="4/3" sizes="(min-width: 1024px) 30vw, 100vw" /></div>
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
            <CountUp :to="serviceCategories.length" :duration="900" /> áreas, una sola empresa.
          </h2>
          <RouterLink v-reveal="'fade'" to="/servicios" class="btn btn-line self-start md:self-end">
            Ver todos los servicios
            <span class="btn-orb"><ArrowUpRight :size="16" /></span>
          </RouterLink>
        </div>
        <ul class="mt-12 grid gap-x-10 sm:grid-cols-2 lg:grid-cols-3">
          <li v-for="(cat, i) in serviceCategories" :key="cat.number" v-reveal="{ variant: 'up', delay: (i % 3) * 70 }">
            <RouterLink :to="`/servicios#cat-${cat.number}`" class="cap group block min-h-[44px] border-t border-line-2 py-6">
              <span class="flex items-center justify-between gap-4">
                <span class="flex items-center gap-3">
                  <component :is="cat.icon" :size="20" :stroke-width="1.6" class="cap-icon shrink-0 text-fg-2" aria-hidden="true" />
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
            <RouterLink to="/contacto" class="btn btn-black">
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
/* Fotos con radio pequeño, como en el resto del sitio */
:deep(.site-photo.is-rounded .site-photo__frame) { border-radius: 6px; }
.about-hero-wrap { overflow: hidden; }
.about-hero-wrap :deep(.site-photo__frame) { border-radius: 0; }
@media (max-width: 1023px) {
  .about-hero-wrap { margin-inline: 16px; border-radius: 6px; }
  .about-hero-wrap.is-bleed { margin-inline: 0; border-radius: 0; }
}
@media (max-width: 767px) {
  .about-hero-photo :deep(.site-photo__frame) { aspect-ratio: 4 / 3 !important; }
}
/* Capacidades: el ícono se colorea sólo al pasar */
.cap-icon { transition: color 0.3s var(--ease-out), transform 0.3s var(--ease-out); }
.cap:hover .cap-icon, .cap:focus-visible .cap-icon { color: var(--c-accent); transform: translateX(2px); }
</style>
