<script setup lang="ts">
import { computed, ref } from 'vue'
import { usePhotoParallax } from '@/composables/usePhotoParallax'
import { ArrowUpRight, Bot, Code2, ExternalLink, Globe, Mail, Monitor, Network } from '@lucide/vue'
import LargeProjectsCTA from '@/components/LargeProjectsCTA.vue'
import MediaFrame from '@/components/ui/MediaFrame.vue'
import SitePhoto from '@/components/ui/SitePhoto.vue'
import AmbientField from '@/components/ui/AmbientField.vue'
import { projectTone } from '@/components/pages/areaColors'
import { projectCategories, projects } from '@/data/projects'

/**
 * /proyectos — portafolio honesto. Mientras un caso tenga status 'pending'
 * se lista como «en preparación» (sin maquetas ni imágenes ficticias): sólo el
 * tipo de proyecto. Los casos 'published' muestran su imagen (MediaFrame) y
 * enlace. El filtro por categoría funciona sobre ambos.
 * Las fotos de ambiente (equipoTrabajando, ideasPizarron) son ilustrativas:
 * nunca se presentan como proyectos ni clientes.
 */
const activeCategory = ref('Todos')

const filtered = computed(() =>
  activeCategory.value === 'Todos' ? projects : projects.filter((p) => p.category === activeCategory.value),
)
const countFor = (cat: string) => (cat === 'Todos' ? projects.length : projects.filter((p) => p.category === cat).length)
const publishedCount = projects.filter((p) => p.status === 'published').length

const clean = (d: string) => d.replace(/\s*Detalles próximamente\.?/i, '').trim()

const categoryIcons: Record<string, typeof Code2> = {
  Desarrollo: Code2,
  Infraestructura: Network,
  Correos: Mail,
  Equipos: Monitor,
  'Automatización': Bot,
  Web: Globe,
}

const liveText = computed(() => {
  const n = filtered.value.length
  const what = n === 1 ? 'proyecto' : 'proyectos'
  return activeCategory.value === 'Todos' ? `Mostrando ${n} ${what}` : `Mostrando ${n} ${what} de ${activeCategory.value}`
})

const root = ref<HTMLElement>()
usePhotoParallax(root, 12)

const rules = [
  { title: 'Con autorización', desc: 'Publicamos un caso sólo cuando el cliente lo aprueba.' },
  { title: 'Datos protegidos', desc: 'Nombres, cifras y datos sensibles se ocultan en cada captura.' },
  { title: 'Trabajo real', desc: 'Nada de maquetas ni ejemplos ficticios: sólo lo que entregamos.' },
]
</script>

<template>
  <div ref="root" class="pt-[96px]">
    <!-- ─── Encabezado ─── -->
    <section class="relative" aria-labelledby="projects-title">
      <AmbientField tones="accent,sun,leaf" :density="1.8" />
    <div class="shell relative pb-12 pt-10 sm:pt-16">
      <div class="grid gap-10 lg:grid-cols-12 lg:items-end">
        <h1 id="projects-title" class="display-1 text-fg lg:col-span-7">
          <span class="sr-only">Proyectos de software, redes y TI de DASTI: </span>
          <span class="line-mask"><span style="--d: 120ms">Proyectos,</span></span>
          <span class="line-mask"><span style="--d: 220ms" class="serif">en preparación.</span></span>
        </h1>
        <p class="lead animate-rise lg:col-span-5" style="--d: 360ms">
          Estamos preparando los casos de estudio de los proyectos que DASTI ha desarrollado e implementado. Los
          publicaremos con nombre, imágenes y resultados conforme cada cliente lo autorice.
        </p>
      </div>

      <SitePhoto photo="equipoTrabajando" ratio="21/9" eager sizes="90vw" class="proj-photo animate-rise mt-12" style="--d: 420ms" />

      <dl class="animate-rise mt-6 grid gap-px overflow-hidden rounded-[var(--r-lg)] border border-line bg-line sm:grid-cols-3" style="--d: 460ms">
        <div v-for="r in rules" :key="r.title" class="bg-paper p-6">
          <dt class="font-semibold text-fg">{{ r.title }}</dt>
          <dd class="mt-1.5 text-[1rem] leading-relaxed text-fg-2">{{ r.desc }}</dd>
        </div>
      </dl>
    </div>
    </section>

    <!-- ─── Casos ─── -->
    <section class="section-sm pt-6" aria-labelledby="cases-title">
      <div class="shell">
        <div class="flex flex-col gap-6 border-b border-line-2 pb-6 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <h2 id="cases-title" v-reveal="'clip'" class="display-3 text-fg">Tipos de proyecto</h2>
            <p class="mt-2 text-sm text-fg-3">
              {{ publishedCount ? `${publishedCount} casos publicados` : 'Aún no hay casos publicados' }}
            </p>
          </div>
          <div
            class="no-scrollbar -mx-4 flex gap-1.5 overflow-x-auto px-4 lg:mx-0 lg:flex-wrap lg:justify-end lg:px-0"
            role="group"
            aria-label="Filtrar proyectos por categoría"
          >
            <button
              v-for="cat in projectCategories"
              :key="cat"
              type="button"
              class="flex min-h-[44px] shrink-0 items-center gap-2 rounded-[10px] border px-4 text-sm font-medium transition-colors duration-200"
              :class="
                activeCategory === cat
                  ? 'border-ink bg-ink text-on-ink dark:border-on-ink dark:bg-on-ink dark:text-ink'
                  : 'border-line-2 text-fg-2 hover:border-fg-3 hover:text-fg'
              "
              :aria-pressed="activeCategory === cat"
              @click="activeCategory = cat"
            >
              {{ cat }}
              <span class="tabular text-xs opacity-60">{{ countFor(cat) }}</span>
            </button>
          </div>
        </div>
        <p class="sr-only" aria-live="polite">{{ liveText }}</p>

        <TransitionGroup
          tag="ul"
          class="relative"
          enter-active-class="transition duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]"
          enter-from-class="opacity-0 translate-y-3"
          leave-active-class="hidden"
        >
          <li v-for="(proj, pi) in filtered" :key="proj.id" v-reveal="{ variant: 'up', delay: (pi % 6) * 70 }" class="border-b border-line">
            <!-- Caso publicado -->
            <article v-if="proj.status === 'published'" class="grid gap-6 py-8 md:grid-cols-12 md:gap-8">
              <div class="aspect-[16/10] overflow-hidden rounded-[var(--r-md)] md:col-span-5">
                <MediaFrame :src="proj.image" :alt="`${proj.name}: captura publicada con autorización del cliente`" :show-caption="false" />
              </div>
              <div class="md:col-span-7">
                <p class="text-sm text-fg-3">{{ proj.category }}</p>
                <h3 class="title-4 mt-2 text-fg">{{ proj.name }}</h3>
                <p class="mt-2 max-w-[60ch] text-[1.03rem] leading-relaxed text-fg-2">{{ proj.description }}</p>
                <p class="mt-3 text-sm text-fg-3">{{ proj.tags.join(', ') }}</p>
                <a v-if="proj.link" :href="proj.link" target="_blank" rel="noopener noreferrer" class="btn btn-line btn-sm mt-6">
                  Ver proyecto
                  <span class="btn-orb"><ExternalLink :size="14" /></span>
                </a>
              </div>
            </article>

            <!-- Caso en preparación -->
            <article v-else class="grid gap-4 py-7 sm:py-8 md:grid-cols-12 md:items-center md:gap-8">
              <div class="flex items-center gap-3 md:col-span-3">
                <span class="grid h-11 w-11 shrink-0 place-items-center rounded-[10px]" :class="[projectTone(proj.category).soft, projectTone(proj.category).text]">
                  <component :is="categoryIcons[proj.category] ?? Code2" :size="18" aria-hidden="true" />
                </span>
                <span class="font-medium text-fg">{{ proj.category }}</span>
              </div>
              <div class="md:col-span-6">
                <h3 class="title-4 text-fg">{{ clean(proj.description) }}</h3>
                <p class="mt-1.5 text-[0.98rem] text-fg-3">{{ proj.tags.join(', ') }}</p>
              </div>
              <div class="flex flex-wrap items-center gap-x-5 gap-y-2 md:col-span-3 md:justify-end">
                <span class="text-sm text-fg-3">En preparación</span>
                <RouterLink to="/contacto" class="u-line inline-flex min-h-[44px] items-center gap-1.5 text-sm font-semibold text-fg">
                  Pedir uno similar
                  <ArrowUpRight :size="15" aria-hidden="true" />
                </RouterLink>
              </div>
            </article>
          </li>
        </TransitionGroup>

        <div v-reveal="'up'" class="mt-14 grid gap-8 overflow-hidden rounded-[var(--r-xl)] bg-wood-soft p-5 sm:p-8 lg:grid-cols-12 lg:items-center lg:gap-10">
          <div data-par="0.5" class="lg:col-span-5"><SitePhoto photo="ideasPizarron" ratio="4/3" sizes="(min-width: 1024px) 34vw, 100vw" /></div>
          <div class="lg:col-span-7">
            <h3 class="title-4 text-fg">Mientras tanto, conoce lo que hacemos</h3>
            <p class="mt-2 max-w-[62ch] text-[1.03rem] leading-relaxed text-fg-2">
              En servicios explicamos cada área con un diagrama: qué resuelve, qué recibes y para quién es. Si tu
              proyecto se parece a alguno de estos tipos, cuéntanos y lo revisamos contigo.
            </p>
            <div class="mt-7 flex flex-wrap gap-2.5">
              <RouterLink to="/servicios" class="btn btn-ink">
                Ver servicios
                <span class="btn-orb"><ArrowUpRight :size="16" /></span>
              </RouterLink>
              <RouterLink to="/contacto" class="btn btn-line">
                Contarnos tu proyecto
                <span class="btn-orb"><ArrowUpRight :size="16" /></span>
              </RouterLink>
            </div>
          </div>
        </div>
      </div>
    </section>

    <LargeProjectsCTA />
  </div>
</template>

<style scoped>
@media (max-width: 767px) {
  .proj-photo :deep(.site-photo__frame) { aspect-ratio: 4 / 3 !important; }
}
</style>
