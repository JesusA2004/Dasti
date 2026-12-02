<script setup lang="ts">
import { nextTick, onBeforeUnmount, onMounted, ref } from 'vue'
import { ArrowDownRight, ArrowUpRight } from '@lucide/vue'
import ServiceBlock from '@/components/services/ServiceBlock.vue'
import ServiceVisual from '@/components/services/visuals/ServiceVisual.vue'
import SolutionConfigurator from '@/components/SolutionConfigurator.vue'
import SitePhoto from '@/components/ui/SitePhoto.vue'
import AmbientField from '@/components/ui/AmbientField.vue'
import { serviceCategories } from '@/data/services'
import { areaByCat, photoBySlug, toneStyle } from '@/components/services/areaTones'
import { usePhotoParallax } from '@/composables/usePhotoParallax'

/**
 * /servicios — catálogo comercial.
 * - Anclas estables: #cat-01 … #cat-07 (enlazadas desde inicio y pie) y
 *   #svc-<slug> para cada servicio.
 * - Índice fijo en escritorio con estado activo por scroll; carril
 *   horizontal fijo en móvil/tableta.
 * - Cada área tiene un diagrama propio (ServiceVisual) y una composición
 *   distinta según `layout`.
 * - Cada área tiene su color natural (areaTones.ts): banda suave de fondo,
 *   marcadores del índice y acentos del diagrama; y fotografía de ambiente
 *   junto al diagrama (ilustrativa, no son clientes).
 */
const total = serviceCategories.length
/* Los servicios anunciados como «Próximamente» no cuentan como contratables */
const totalServices = serviceCategories.reduce((n, c) => n + c.services.filter((s) => !s.comingSoon).length, 0)

const activeCat = ref(serviceCategories[0].number)
const activeSvc = ref<string | null>(null)
const chipRail = ref<HTMLElement>()
let io: IntersectionObserver | null = null

const pageRoot = ref<HTMLElement>()
usePhotoParallax(pageRoot)
const area = (n: string) => areaByCat[n] ?? areaByCat['06']
const areaStyle = (n: string) => toneStyle(area(n).tone)

const reduced = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

/** Desplazamiento suave dentro de la página sin pasar por el router (respeta scroll-margin). */
const jumpTo = (id: string) => {
  const el = document.getElementById(id)
  if (!el) return
  el.scrollIntoView({ behavior: reduced() ? 'auto' : 'smooth', block: 'start' })
  history.replaceState(history.state, '', `#${id}`)
  el.setAttribute('tabindex', '-1')
  el.focus({ preventScroll: true })
}

const syncChip = () => {
  const rail = chipRail.value
  const chip = rail?.querySelector<HTMLElement>(`[data-chip="${activeCat.value}"]`)
  if (!rail || !chip) return
  const left = chip.offsetLeft - 16
  const right = chip.offsetLeft + chip.offsetWidth + 16 - rail.clientWidth
  if (rail.scrollLeft > left) rail.scrollTo({ left, behavior: 'smooth' })
  else if (rail.scrollLeft < right) rail.scrollTo({ left: right, behavior: 'smooth' })
}

onMounted(() => {
  io = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        if (!e.isIntersecting) continue
        const el = e.target as HTMLElement
        if (el.dataset.cat) {
          activeCat.value = el.dataset.cat
          activeSvc.value = null
          nextTick(syncChip)
        } else if (el.dataset.svc) {
          activeSvc.value = el.dataset.svc
          activeCat.value = el.closest<HTMLElement>('[data-cat]')?.dataset.cat ?? activeCat.value
        }
      }
    },
    { rootMargin: '-38% 0px -58% 0px' },
  )
  document.querySelectorAll<HTMLElement>('[data-cat], [data-svc]').forEach((el) => io?.observe(el))
})
onBeforeUnmount(() => io?.disconnect())
</script>

<template>
  <div ref="pageRoot" class="pt-[96px]">
    <!-- ─── Hero: claro y cálido, con foto de ambiente ─── -->
    <section class="relative" aria-labelledby="services-title">
      <AmbientField :density="1.8" />
    <div class="shell relative pb-10 pt-8 sm:pt-12 lg:pb-16">
      <div class="grid gap-10 lg:grid-cols-12 lg:items-center lg:gap-12">
        <div class="lg:col-span-6">
          <h1 id="services-title" class="display-1 text-fg">
            <span class="h1-kw">Servicios de TI para empresas</span>
            <span class="line-mask"><span style="--d: 120ms">Servicios en</span></span>
            <span class="line-mask"><span style="--d: 220ms">Tecnologías de la</span></span>
            <span class="line-mask"><span style="--d: 320ms" class="serif">Información.</span></span>
          </h1>
          <p class="lead animate-rise mt-6 max-w-xl" style="--d: 420ms">
            Software, comunicación, infraestructura, equipos, automatización, asesoría y punto de venta. {{ total }} áreas y
            {{ totalServices }} servicios explicados en claro: qué resuelve cada uno y qué recibes.
          </p>
          <div class="animate-rise mt-7 flex flex-wrap gap-2.5" style="--d: 500ms">
            <a href="#catalogo" class="btn btn-ink" @click.prevent="jumpTo('catalogo')">
              Ver servicios
              <span class="btn-orb"><ArrowDownRight :size="16" /></span>
            </a>
            <RouterLink to="/cotizador" class="btn btn-line">
              Abrir cotizador
              <span class="btn-orb"><ArrowUpRight :size="16" /></span>
            </RouterLink>
          </div>
        </div>
        <div class="animate-rise lg:col-span-6" style="--d: 260ms">
          <div class="hero-photo" data-par="0.8">
            <SitePhoto photo="equipoTrabajando" ratio="4/3" :eager="true" sizes="(min-width: 1024px) 46vw, 100vw" />
          </div>
        </div>
      </div>

      <!-- Clave de color de las áreas (también es atajo a cada una) -->
      <nav class="mt-10 lg:mt-14" aria-label="Áreas de servicio">
        <ul class="area-key grid grid-cols-2 gap-2 sm:grid-cols-4 xl:grid-cols-7">
          <li v-for="cat in serviceCategories" :key="cat.number" :style="areaStyle(cat.number)">
            <a :href="`#cat-${cat.number}`" class="area-key-link" @click.prevent="jumpTo(`cat-${cat.number}`)">
              <span class="area-key-bar" aria-hidden="true" />
              <span class="mono text-[0.8rem] text-fg-3">{{ cat.number }}</span>
              <span class="text-[0.96rem] font-medium leading-tight text-fg">{{ cat.title }}</span>
            </a>
          </li>
        </ul>
      </nav>
    </div>
    </section>

    <!-- ─── Configurador (orientación por área) ─── -->
    <SolutionConfigurator />

    <!-- ─── Catálogo ─── -->
    <div id="catalogo" class="relative scroll-mt-28 pt-4 sm:pt-8">
      <!-- Carril fijo (móvil / tableta) -->
      <nav class="svc-rail sticky z-30 border-b border-line bg-paper lg:hidden" aria-label="Áreas de servicio">
        <div ref="chipRail" class="no-scrollbar flex gap-1 overflow-x-auto px-3 py-2">
          <a
            v-for="cat in serviceCategories"
            :key="cat.number"
            :href="`#cat-${cat.number}`"
            :data-chip="cat.number"
            :style="areaStyle(cat.number)"
            class="rail-chip flex min-h-[44px] shrink-0 items-center gap-2 rounded-[8px] px-3.5 text-[0.9rem] font-medium transition-colors duration-200"
            :class="activeCat === cat.number ? 'is-on' : 'text-fg-2 hover:text-fg'"
            :aria-current="activeCat === cat.number ? 'location' : undefined"
            @click.prevent="jumpTo(`cat-${cat.number}`)"
          >
            <span class="rail-chip-bar" aria-hidden="true" />
            {{ cat.label }}
          </a>
        </div>
      </nav>

      <div class="shell lg:grid lg:grid-cols-12 lg:gap-10 xl:gap-12">
        <!-- Índice fijo (escritorio) -->
        <aside class="hidden lg:col-span-3 lg:block">
          <nav class="sticky top-[112px] pb-10 pt-10" aria-label="Índice de servicios">
            <p class="kicker">En esta página</p>
            <ol class="mt-5 border-l border-line">
              <li v-for="cat in serviceCategories" :key="cat.number" class="relative" :style="areaStyle(cat.number)">
                <span
                  class="idx-bar absolute -left-px top-0 h-full w-[3px]"
                  :class="activeCat === cat.number ? 'is-on' : ''"
                  aria-hidden="true"
                />
                <a
                  :href="`#cat-${cat.number}`"
                  class="flex min-h-[44px] items-center gap-3 pl-4 text-[0.96rem] transition-colors duration-200"
                  :class="activeCat === cat.number ? 'font-medium text-fg' : 'text-fg-3 hover:text-fg'"
                  :aria-current="activeCat === cat.number ? 'location' : undefined"
                  @click.prevent="jumpTo(`cat-${cat.number}`)"
                >
                  <span class="idx-num mono text-[0.8rem]">{{ cat.number }}</span>
                  {{ cat.title }}
                </a>
                <div
                  class="grid transition-[grid-template-rows] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]"
                  :style="{ gridTemplateRows: activeCat === cat.number ? '1fr' : '0fr' }"
                  :inert="activeCat !== cat.number || undefined"
                >
                  <ul class="min-h-0 overflow-hidden">
                    <li v-for="svc in cat.services" :key="svc.slug">
                      <a
                        :href="`#svc-${svc.slug}`"
                        class="block py-1.5 pl-[3.1rem] pr-2 text-[0.88rem] leading-snug transition-colors duration-200"
                        :class="activeSvc === svc.slug ? 'idx-svc-on' : 'text-fg-3 hover:text-fg'"
                        @click.prevent="jumpTo(`svc-${svc.slug}`)"
                      >
                        {{ svc.title }}<span v-if="svc.comingSoon" class="idx-soon"> (próximamente)</span>
                      </a>
                    </li>
                    <li class="h-2" aria-hidden="true" />
                  </ul>
                </div>
              </li>
            </ol>
          </nav>
        </aside>

        <!-- Áreas: cada una en su banda de color suave -->
        <div class="lg:col-span-9">
          <section
            v-for="(cat, ci) in serviceCategories"
            :id="`cat-${cat.number}`"
            :key="cat.number"
            :data-cat="cat.number"
            :aria-labelledby="`cat-title-${cat.number}`"
            :style="areaStyle(cat.number)"
            class="cat band outline-none"
            :class="ci > 0 ? 'mt-5 sm:mt-6' : 'mt-6 lg:mt-10'"
          >
            <header class="grid gap-5 xl:grid-cols-12 xl:items-end">
              <div class="xl:col-span-7">
                <p class="kicker"><span class="cat-num mono">{{ cat.number }}</span>{{ cat.label }}</p>
                <h2 :id="`cat-title-${cat.number}`" v-reveal="'clip'" class="display-2 cat-title mt-4 text-balance text-fg">{{ cat.title }}</h2>
              </div>
              <p v-reveal="{ variant: 'up', delay: 80 }" class="lead max-w-xl xl:col-span-5">{{ cat.desc }}</p>
            </header>

            <!-- FEATURE · diagrama a lo ancho + dos servicios con su foto -->
            <template v-if="cat.layout === 'feature'">
              <div class="viz mt-10 lg:mt-12">
                <ServiceVisual :kind="cat.visual" />
              </div>
              <div class="mt-12 grid gap-12 md:grid-cols-2 md:gap-0">
                <div
                  v-for="(svc, si) in cat.services"
                  :key="svc.slug"
                  :data-svc="svc.slug"
                  class="md:px-8 md:first:pl-0 md:last:pr-0"
                  :class="si > 0 ? 'md:border-l md:border-line' : ''"
                >
                  <ServiceBlock :service="svc" :index="`${cat.number}.${si + 1}`" :columns="false" :photo="photoBySlug[svc.slug]" />
                </div>
              </div>
            </template>

            <!-- STATEMENT · correo: diagrama + foto y servicio -->
            <div v-else-if="cat.layout === 'statement'" class="mt-10 grid gap-10 lg:mt-12 xl:grid-cols-12 xl:gap-10">
              <div class="xl:col-span-7">
                <div class="viz xl:sticky xl:top-32">
                  <ServiceVisual :kind="cat.visual" />
                </div>
              </div>
              <div
                v-for="(svc, si) in cat.services"
                :key="svc.slug"
                :data-svc="svc.slug"
                class="xl:col-span-5"
              >
                <ServiceBlock :service="svc" :index="`${cat.number}.${si + 1}`" :columns="false" :photo="photoBySlug[svc.slug]" photo-ratio="4/3" />
              </div>
            </div>

            <!-- SPLIT · diagrama fijo a un lado, servicios apilados con foto -->
            <div v-else-if="cat.layout === 'split'" class="mt-10 grid gap-10 lg:mt-12 xl:grid-cols-12 xl:gap-10">
              <div class="xl:col-span-7" :class="ci % 2 === 1 ? 'xl:order-2' : ''">
                <div class="viz xl:sticky xl:top-32">
                  <ServiceVisual :kind="cat.visual" />
                </div>
              </div>
              <div class="xl:col-span-5" :class="ci % 2 === 1 ? 'xl:order-1' : ''">
                <div
                  v-for="(svc, si) in cat.services"
                  :key="svc.slug"
                  :data-svc="svc.slug"
                  class="border-line"
                  :class="si > 0 ? 'mt-10 border-t pt-10' : ''"
                >
                  <ServiceBlock :service="svc" :index="`${cat.number}.${si + 1}`" :columns="false" :photo="photoBySlug[svc.slug]" />
                </div>
              </div>
            </div>

            <!-- GRID · diagnóstico + foto, y tabla de cuatro servicios -->
            <template v-else-if="cat.layout === 'grid'">
              <div class="mt-10 grid gap-5 lg:mt-12 xl:grid-cols-2 xl:items-stretch">
                <div class="viz">
                  <ServiceVisual :kind="cat.visual" />
                </div>
                <div class="photo-fill" data-par="0.6">
                  <SitePhoto :photo="area(cat.number).photo" ratio="4/3" sizes="(min-width: 1280px) 34vw, 100vw" />
                </div>
              </div>
              <div class="mt-10 grid border-t border-line sm:grid-cols-2">
                <div
                  v-for="(svc, si) in cat.services"
                  :key="svc.slug"
                  :data-svc="svc.slug"
                  class="border-b border-line py-8 sm:px-7"
                  :class="[si % 2 === 0 ? 'sm:pl-0 sm:border-r' : 'sm:pr-0']"
                >
                  <ServiceBlock :service="svc" :index="`${cat.number}.${si + 1}`" :columns="false" collapsible />
                </div>
              </div>
            </template>

            <!-- INK (ahora banda de sol) · flujo de automatización + foto + tres columnas -->
            <template v-else-if="cat.layout === 'ink'">
              <div class="mt-10 grid gap-5 lg:mt-12 xl:grid-cols-12">
                <div class="viz xl:col-span-8">
                  <ServiceVisual :kind="cat.visual" />
                </div>
                <div class="photo-fill xl:col-span-4" data-par="0.6">
                  <SitePhoto :photo="area(cat.number).photo" ratio="4/3" sizes="(min-width: 1280px) 24vw, 100vw" />
                </div>
              </div>
              <div class="mt-12 grid gap-10 md:grid-cols-3 md:gap-8">
                <div v-for="(svc, si) in cat.services" :key="svc.slug" :data-svc="svc.slug" class="col-top pt-6">
                  <ServiceBlock :service="svc" :index="`${cat.number}.${si + 1}`" :columns="false" collapsible />
                </div>
              </div>
            </template>
          </section>
        </div>
      </div>
    </div>

    <!-- ─── Cierre ─── -->
    <section class="shell pb-24 pt-16 sm:pt-20" aria-labelledby="services-close-title">
      <div class="close grid overflow-hidden lg:grid-cols-12">
        <div class="p-7 sm:p-12 lg:col-span-7 lg:self-center">
          <h2 id="services-close-title" class="display-3 text-balance text-fg">
            ¿No sabes por dónde empezar? <span class="serif">Te orientamos sin compromiso.</span>
          </h2>
          <p class="mt-4 max-w-xl text-[1.03rem] leading-relaxed text-fg-2">
            Calcula una referencia en el cotizador o cuéntanos tu caso y estimamos la inversión contigo.
          </p>
          <div class="mt-7 flex flex-wrap gap-2.5">
            <RouterLink to="/cotizador" class="btn btn-accent">
              Abrir cotizador
              <span class="btn-orb"><ArrowUpRight :size="16" /></span>
            </RouterLink>
            <RouterLink to="/contacto" class="btn btn-line">
              Solicitar asesoría
              <span class="btn-orb"><ArrowUpRight :size="16" /></span>
            </RouterLink>
          </div>
        </div>
        <div class="p-3 pt-0 sm:p-4 sm:pt-0 lg:col-span-5 lg:p-4 lg:pl-0">
          <SitePhoto photo="oficinaLuz" ratio="4/3" sizes="(min-width: 1024px) 36vw, 100vw" />
        </div>
      </div>
    </section>
  </div>
</template>

<style scoped>
.h1-kw {
  display: block;
  margin-bottom: 1.1rem;
  font-size: 1rem;
  font-weight: 600;
  line-height: 1.4;
  letter-spacing: 0;
  color: var(--c-fg-2);
}
.svc-rail {
  top: calc(var(--nav-h) + 4px);
  transition: transform 0.4s var(--ease-out);
}
/* Si la barra de navegación se oculta al bajar, el carril sube con ella */
:global(body:has(header .is-hidden) .svc-rail) { transform: translate3d(0, calc(-1 * (var(--nav-h) + 4px)), 0); }
.cat:focus { outline: none; }
.kicker {
  display: flex;
  align-items: baseline;
  gap: 0.6rem;
  font-size: 0.94rem;
  font-weight: 500;
  color: var(--c-fg-3);
}

/* Foto del hero: rectángulo completo, sombra suave */
.hero-photo :deep(.site-photo__frame) { box-shadow: var(--shadow-soft); }

/* Clave de áreas */
.area-key-link {
  display: flex;
  flex-direction: column;
  gap: 0.35rem;
  height: 100%;
  min-height: 44px;
  padding: 0.85rem 0.95rem 0.95rem;
  border-radius: var(--r-md);
  background: var(--area-soft);
  transition: transform 0.3s var(--ease-out);
}
.area-key-link:hover { transform: translateY(-2px); }
.area-key > li:last-child:nth-child(odd) { grid-column: span 2; }
@media (min-width: 640px) { .area-key > li:last-child:nth-child(odd) { grid-column: auto; } }
.area-key-bar { width: 22px; height: 3px; border-radius: 2px; background: var(--area); margin-bottom: 0.25rem; }

/* Banda de color del área */
.band {
  scroll-margin-top: 112px;
  border-radius: var(--r-xl);
  background: var(--area-soft);
  padding: clamp(22px, 4.2vw, 52px);
}
@media (max-width: 639px) {
  /* En móvil la banda llega a los bordes de la pantalla */
  .band { margin-inline: -16px; border-radius: 0; padding: 40px 16px; }
}
.cat-num { color: var(--area); font-weight: 600; }
/* El título del área vive en 7/12 de la columna: escala propia para que palabras
   largas («Infraestructura», «Asesoramiento») no se salgan */
.cat-title { font-size: clamp(2rem, 3.9vw, 3.9rem); hyphens: manual; }
@media (min-width: 1280px) and (max-width: 1599px) { .cat-title { font-size: clamp(2rem, 3.4vw, 3.5rem); } }
/* En oscuro la banda recibe una luz muy suave de su propio color */
:global([data-theme='dark'] .band) {
  background:
    radial-gradient(70% 55% at 100% 0%, color-mix(in srgb, var(--area) 13%, transparent), transparent 70%),
    var(--area-soft);
}
.band :deep(.border-line) { border-color: color-mix(in srgb, var(--area) 18%, var(--c-line)); }
.viz {
  border: 1px solid color-mix(in srgb, var(--area) 16%, var(--c-line));
  border-radius: var(--r-lg);
  background: var(--c-surface);
  padding: clamp(16px, 3vw, 36px);
}
.photo-fill, .photo-fill :deep(.site-photo) { height: 100%; }
@media (min-width: 1280px) {
  .photo-fill :deep(.site-photo__frame) { height: 100%; aspect-ratio: auto !important; min-height: 16.25rem; }
}
.col-top { border-top: 2px solid var(--area); }

/* Índice y carril con el color de cada área */
.idx-bar {
  background: var(--area);
  transform: scaleY(0);
  transform-origin: top;
  transition: transform 0.4s var(--ease-out);
}
.idx-bar.is-on { transform: scaleY(1); }
.idx-num { color: var(--area); font-weight: 600; }
.idx-svc-on { color: var(--c-fg); font-weight: 500; }
.idx-soon { color: var(--c-fg-3); font-weight: 400; font-size: 0.82rem; }
.rail-chip-bar { width: 12px; height: 3px; border-radius: 2px; background: var(--area); }
.rail-chip.is-on { background: var(--area-soft); color: var(--c-fg); }

/* Cierre cálido */
.close {
  border-radius: var(--r-xl);
  background: var(--c-sun-soft);
}
</style>
