<script setup lang="ts">
import { ref } from 'vue'
import { ArrowDown, ArrowUpRight } from '@lucide/vue'
import ProjectsBigCta from '@/components/projects/ProjectsBigCta.vue'
import ProjectChapter from '@/components/projects/ProjectChapter.vue'
import ProjectSystemChapter from '@/components/projects/ProjectSystemChapter.vue'
import SystemsCatalog from '@/components/projects/SystemsCatalog.vue'
import { dastiSystems } from '@/data/dastiSystems'
import StoryMarquee from '@/components/home/story/StoryMarquee.vue'
import { projects } from '@/data/projects'
import { useGsap } from '@/composables/useGsap'

/**
 * /proyectos — trabajo real de DASTI, contado por capítulos.
 * - Portada tipográfica con un índice de los proyectos (líneas finas).
 * - Cada sitio publicado: su ventana de navegador se abre con el scroll y la
 *   captura se recorre por dentro; el celular entra deslizándose.
 * - Franja de texto gigante entre los sitios y el sistema.
 * - Sistema privado (SIESA): tabla ilustrativa animada, sin enlace ni
 *   pantallas reales.
 * - Sistemas DASTI: los 16 sistemas propios con pantalla 3D ilustrativa.
 */
const webCount = projects.filter((p) => p.kind === 'web').length
const systemCount = projects.filter((p) => p.kind === 'sistema').length
const sites = projects.filter((p) => p.kind === 'web')
const systems = projects.filter((p) => p.kind === 'sistema')
const total = projects.length
const indexOf = (slug: string) => projects.findIndex((p) => p.slug === slug)

const marqueeRows = [
  ['CYR Agroquímica', 'SPP Seguridad Privada', 'RSA Ingeniería', 'SIESA'],
  ['Catálogos en línea', 'Sitios corporativos', 'Acceso para clientes', 'Sistemas a la medida'],
]

const hero = ref<HTMLElement>()
/* Al bajar, los dos renglones del título se separan hacia los lados */
useGsap(hero, ({ gsap, isDesktop }) => {
  // Celular / tableta: el mismo gesto, más corto para que el título no se salga
  const m = isDesktop ? 1 : 0.6
  const st = { trigger: hero.value, start: 'top top', end: 'bottom top', scrub: 0.5 }
  gsap.to('.ph-l1', { xPercent: -8 * m, ease: 'none', scrollTrigger: st })
  gsap.to('.ph-l2', { xPercent: 6 * m, ease: 'none', scrollTrigger: st })
  gsap.from('.ph-row', { y: 30, opacity: 0, duration: 0.8, stagger: 0.07, delay: 0.35 })
})
</script>

<template>
  <div class="pt-[96px]">
    <!-- ─── Portada ─── -->
    <section ref="hero" class="pj-hero" aria-labelledby="projects-title">
      <div class="shell pb-6 pt-10 sm:pt-16">
        <h1 id="projects-title" class="ph-title">
          <span class="sr-only">Proyectos de DASTI: </span>
          <span class="ph-l1 block"><span class="line-mask"><span style="--d: 120ms">Proyectos</span></span></span>
          <span class="ph-l2 block"><span class="line-mask"><span style="--d: 220ms">que ya funcionan.</span></span></span>
        </h1>
        <div class="mt-10 grid gap-6 lg:mt-14 lg:grid-cols-12 lg:items-end">
          <p class="lead animate-rise lg:col-span-6" style="--d: 360ms">
            Sitios web que puedes visitar hoy y sistemas que nuestros clientes usan todos los días.
          </p>
          <p class="animate-rise text-[0.98rem] text-fg-2 lg:col-span-6 lg:text-right" style="--d: 420ms">
            {{ webCount }} sitios web, {{ systemCount }} sistema a la medida y {{ dastiSystems.length }} sistemas propios
          </p>
        </div>

        <nav class="ph-index" aria-label="Índice de proyectos">
          <a v-for="(p, i) in projects" :key="p.slug" :href="`#${p.slug}`" class="ph-row">
            <span class="ph-n tabular">{{ String(i + 1).padStart(2, '0') }}</span>
            <span class="ph-name">{{ p.client }}</span>
            <span class="ph-sector">{{ p.kind === 'web' ? 'Sitio web' : 'Sistema a la medida' }}</span>
            <ArrowDown :size="18" class="ph-arrow" aria-hidden="true" />
          </a>
          <a href="#sistemas" class="ph-row">
            <span class="ph-n tabular">{{ String(projects.length + 1).padStart(2, '0') }}</span>
            <span class="ph-name">Sistemas DASTI</span>
            <span class="ph-sector">{{ dastiSystems.length }} sistemas propios</span>
            <ArrowDown :size="18" class="ph-arrow" aria-hidden="true" />
          </a>
        </nav>
      </div>
    </section>

    <!-- ─── Sitios publicados ─── -->
    <section aria-label="Sitios web publicados">
      <ProjectChapter v-for="p in sites" :key="p.slug" :project="p" :index="indexOf(p.slug)" :total="total" />
    </section>

    <StoryMarquee :rows="marqueeRows" label="Clientes y trabajos de DASTI" />

    <!-- ─── Sistemas privados ─── -->
    <section aria-label="Sistemas a la medida">
      <ProjectSystemChapter v-for="p in systems" :key="p.slug" :project="p" :index="indexOf(p.slug)" :total="total" />
    </section>

    <!-- ─── Sistemas propios de DASTI (portafolio completo) ─── -->
    <SystemsCatalog />

    <!-- ─── Cierre ─── -->
    <section aria-label="Contacto">
      <div class="shell">
        <div class="grid gap-6 border-t border-line-2 pt-10 lg:grid-cols-12 lg:items-center">
          <p v-reveal="'up'" class="text-[clamp(1.2rem,1rem+0.8vw,1.7rem)] font-medium leading-snug tracking-[-0.02em] text-fg lg:col-span-8">
            ¿Quieres algo parecido para tu empresa? Cuéntanos qué necesitas y te decimos cómo lo haríamos.
          </p>
          <div v-reveal="{ variant: 'up', delay: 80 }" class="flex flex-wrap gap-2.5 lg:col-span-4 lg:justify-end">
            <RouterLink to="/contacto" class="btn btn-black">
              Contarnos tu proyecto
              <span class="btn-orb"><ArrowUpRight :size="16" /></span>
            </RouterLink>
          </div>
        </div>
      </div>
    </section>

    <ProjectsBigCta />
  </div>
</template>

<style scoped>
.pj-hero { overflow: hidden; }
.ph-title {
  font-family: var(--font-display);
  font-weight: 600;
  font-size: clamp(3rem, 1rem + 8.4vw, 10.5rem);
  line-height: 0.92;
  letter-spacing: -0.06em;
  color: var(--c-fg);
}
.ph-l2 { padding-left: clamp(0px, 9vw, 180px); }
.ph-l1, .ph-l2 { will-change: transform; }

.ph-index { margin-top: clamp(40px, 6vw, 80px); border-top: 1px solid var(--c-fg); }
.ph-row {
  display: grid;
  grid-template-columns: 44px minmax(0, 1fr) auto 24px;
  align-items: center;
  gap: 16px;
  min-height: 64px;
  padding-block: 10px;
  border-bottom: 1px solid var(--c-line-2);
  color: var(--c-fg);
}
.ph-n { font-size: 0.9rem; color: var(--c-fg-3); }
.ph-name {
  font-family: var(--font-display);
  font-weight: 600;
  font-size: clamp(1.3rem, 1rem + 1.2vw, 2.1rem);
  letter-spacing: -0.035em;
  transition: transform 0.45s var(--ease-out);
}
.ph-sector { font-size: 0.95rem; color: var(--c-fg-2); }
.ph-arrow { color: var(--c-fg-3); transition: transform 0.35s var(--ease-out), color 0.25s ease; }
.ph-row:hover .ph-name { transform: translateX(10px); }
.ph-row:hover .ph-arrow { color: var(--c-accent); transform: translateY(3px); }
.ph-row:focus-visible { outline: 2px solid var(--c-accent); outline-offset: 2px; }
@media (max-width: 560px) {
  .ph-row { grid-template-columns: 32px minmax(0, 1fr) 20px; }
  .ph-sector { display: none; }
}
@media (prefers-reduced-motion: reduce) { .ph-name, .ph-arrow { transition: none; } }
</style>
