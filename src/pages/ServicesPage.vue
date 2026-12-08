<script setup lang="ts">
import { nextTick, onBeforeUnmount, onMounted, ref } from 'vue'
import { ArrowDownRight, ArrowUpRight } from '@lucide/vue'
import ServiceBlock from '@/components/services/ServiceBlock.vue'
import ServiceVisual from '@/components/services/visuals/ServiceVisual.vue'
import SolutionConfigurator from '@/components/SolutionConfigurator.vue'
import SitePhoto from '@/components/ui/SitePhoto.vue'
import AmbientField from '@/components/ui/AmbientField.vue'
import StoryMarquee from '@/components/home/story/StoryMarquee.vue'
import { serviceCategories } from '@/data/services'
import { areaByCat, photoBySlug } from '@/components/services/areaTones'
import { useGsap } from '@/composables/useGsap'

/**
 * /servicios — catálogo comercial.
 * - Anclas estables: #cat-01 … #cat-07 (enlazadas desde inicio y pie) y
 *   #svc-<slug> para cada servicio.
 * - Índice fijo en escritorio con estado activo por scroll; carril
 *   horizontal fijo en móvil/tableta.
 * - Paleta DASTI: blanco, negro y grises; azul sólo como chispa (enlaces,
 *   el flujo que corre en los diagramas). Sin bandas de color ni tarjetas:
 *   cada área se separa con una línea fina y tipografía grande.
 * - Movimiento: la foto del hero se abre como cortina, los números cuentan,
 *   el número gigante de cada área entra deslizándose con el scroll y las
 *   fotos se abren desde el centro (escritorio). Con movimiento reducido
 *   todo queda quieto y visible.
 */
const total = serviceCategories.length
/* Los servicios anunciados como «Próximamente» no cuentan como contratables */
const totalServices = serviceCategories.reduce((n, c) => n + c.services.filter((s) => !s.comingSoon).length, 0)

const marqueeRows = [
  ['Software a la medida', 'Sitios web', 'Correo con tu dominio', 'Redes y WiFi'],
  ['Equipos y soporte', 'Automatización', 'Punto de venta', 'Asesoría en TI'],
]

const activeCat = ref(serviceCategories[0].number)
const activeSvc = ref<string | null>(null)
const chipRail = ref<HTMLElement>()
let io: IntersectionObserver | null = null

const pageRoot = ref<HTMLElement>()
const area = (n: string) => areaByCat[n] ?? areaByCat['06']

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

useGsap(pageRoot, ({ gsap, isDesktop }) => {
  const root = pageRoot.value!

  /* Foto del hero: se abre como cortina de abajo hacia arriba */
  const heroPhoto = root.querySelector<HTMLElement>('.hero-photo')
  if (heroPhoto) {
    gsap.fromTo(
      heroPhoto,
      { clipPath: 'inset(100% 0% 0% 0%)' },
      { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.5, ease: 'expo.out', delay: 0.25, clearProps: 'clipPath' },
    )
  }

  /* Cifras que cuentan al aparecer */
  root.querySelectorAll<HTMLElement>('[data-count]').forEach((el) => {
    const to = Number(el.dataset.count)
    const o = { v: 0 }
    el.textContent = '0'
    gsap.to(o, {
      v: to,
      duration: 1.6,
      ease: 'power2.out',
      scrollTrigger: { trigger: el, start: 'top 92%' },
      onUpdate: () => (el.textContent = String(Math.round(o.v))),
    })
  })

  /* Clave de áreas: los renglones suben uno tras otro */
  gsap.from(root.querySelectorAll('.area-key > li'), {
    y: 24,
    opacity: 0,
    duration: 0.8,
    stagger: 0.06,
    ease: 'power3.out',
    scrollTrigger: { trigger: root.querySelector('.area-key'), start: 'top 95%' },
  })

  /* Celular / tableta: los mismos gestos, con recorridos más cortos */
  const m = isDesktop ? 1 : 0.5

  /* Hero: la foto sube un poco más lento que el texto al salir */
  if (heroPhoto) {
    gsap.to(heroPhoto, {
      yPercent: -10 * m,
      ease: 'none',
      scrollTrigger: { trigger: root.querySelector('.svc-hero'), start: 'top top', end: 'bottom top', scrub: true },
    })
  }

  /* Número gigante de cada área: entra deslizándose con el scroll */
  root.querySelectorAll<HTMLElement>('.cat').forEach((sec) => {
    const big = sec.querySelector('.cat-big')
    if (big) {
      gsap.fromTo(
        big,
        { xPercent: 55 * m, opacity: 0 },
        { xPercent: 0, opacity: 1, ease: 'none', scrollTrigger: { trigger: sec, start: 'top 95%', end: isDesktop ? 'top 35%' : 'top 55%', scrub: 0.6 } },
      )
    }
    const rule = sec.querySelector('.cat-rule')
    if (rule) {
      gsap.fromTo(
        rule,
        { scaleX: 0 },
        { scaleX: 1, ease: 'none', scrollTrigger: { trigger: sec, start: 'top 95%', end: isDesktop ? 'top 50%' : 'top 65%', scrub: 0.6 } },
      )
    }
  })

  /* Fotos y diagramas: se abren desde el centro mientras entran */
  root.querySelectorAll<HTMLElement>('.clip-photo, .svc-photo').forEach((el) => {
    gsap.fromTo(
      el,
      { clipPath: isDesktop ? 'inset(12% 10% 12% 10%)' : 'inset(8% 6% 8% 6%)' },
      { clipPath: 'inset(0% 0% 0% 0%)', ease: 'none', scrollTrigger: { trigger: el, start: 'top 98%', end: isDesktop ? 'top 45%' : 'top 60%', scrub: 0.6 } },
    )
  })
})
</script>

<template>
  <div ref="pageRoot" class="svc-page pt-[96px]">
    <!-- ─── Hero ─── -->
    <section class="svc-hero relative" aria-labelledby="services-title">
      <AmbientField :density="1.4" />
      <div class="shell relative pb-12 pt-8 sm:pt-12 lg:pb-20">
        <div class="grid gap-10 lg:grid-cols-12 lg:items-end lg:gap-12">
          <div class="lg:col-span-7">
            <h1 id="services-title" class="hero-title text-fg">
              <span class="h1-kw">Servicios de TI para empresas</span>
              <span class="line-mask"><span style="--d: 120ms">Servicios en</span></span>
              <span class="line-mask"><span style="--d: 220ms">Tecnologías de la</span></span>
              <span class="line-mask"><span style="--d: 320ms">Información.</span></span>
            </h1>
            <p class="lead animate-rise mt-7 max-w-xl" style="--d: 420ms">
              Software, comunicación, infraestructura, equipos, automatización, asesoría y punto de venta. Cada servicio
              explicado en claro: qué resuelve y qué recibes.
            </p>
            <div class="animate-rise mt-8 flex flex-wrap gap-2.5" style="--d: 500ms">
              <a href="#catalogo" class="btn btn-black" @click.prevent="jumpTo('catalogo')">
                Ver servicios
                <span class="btn-orb"><ArrowDownRight :size="16" /></span>
              </a>
              <RouterLink to="/cotizador" class="btn btn-line">
                Abrir cotizador
                <span class="btn-orb"><ArrowUpRight :size="16" /></span>
              </RouterLink>
            </div>
          </div>
          <div class="lg:col-span-5">
            <div class="hero-photo">
              <SitePhoto photo="equipoTrabajando" ratio="4/5" :eager="true" sizes="(min-width: 1024px) 40vw, 100vw" />
            </div>
          </div>
        </div>

        <!-- Cifras -->
        <dl class="hero-stats mt-14 lg:mt-20">
          <div class="hero-stat">
            <dt>áreas de servicio</dt>
            <dd :data-count="total">{{ total }}</dd>
          </div>
          <div class="hero-stat">
            <dt>servicios que puedes contratar</dt>
            <dd :data-count="totalServices">{{ totalServices }}</dd>
          </div>
          <div class="hero-stat">
            <dt>equipo que te atiende de principio a fin</dt>
            <dd :data-count="1">1</dd>
          </div>
        </dl>

        <!-- Atajo a cada área -->
        <nav class="mt-14 lg:mt-16" aria-label="Áreas de servicio">
          <ul class="area-key">
            <li v-for="cat in serviceCategories" :key="cat.number">
              <a :href="`#cat-${cat.number}`" class="area-key-link" @click.prevent="jumpTo(`cat-${cat.number}`)">
                <span class="mono text-[0.8rem] text-fg-3">{{ cat.number }}</span>
                <span class="area-key-title">{{ cat.title }}</span>
                <ArrowDownRight :size="16" class="area-key-arrow" aria-hidden="true" />
              </a>
            </li>
          </ul>
        </nav>
      </div>
    </section>

    <!-- ─── Configurador (orientación por área) ─── -->
    <SolutionConfigurator />

    <!-- ─── Texto que corre con el scroll ─── -->
    <StoryMarquee :rows="marqueeRows" label="Lo que hace DASTI" />

    <!-- ─── Catálogo ─── -->
    <div id="catalogo" class="relative scroll-mt-28 pt-4 sm:pt-8">
      <!-- Carril fijo (móvil / tableta) -->
      <nav class="svc-rail sticky z-30 border-b border-line bg-paper lg:hidden" aria-label="Áreas de servicio">
        <div ref="chipRail" class="no-scrollbar flex gap-1 overflow-x-auto px-3">
          <a
            v-for="cat in serviceCategories"
            :key="cat.number"
            :href="`#cat-${cat.number}`"
            :data-chip="cat.number"
            class="rail-chip flex min-h-[48px] shrink-0 items-center gap-2 px-3 text-[0.92rem] font-medium transition-colors duration-200"
            :class="activeCat === cat.number ? 'is-on' : 'text-fg-3 hover:text-fg'"
            :aria-current="activeCat === cat.number ? 'location' : undefined"
            @click.prevent="jumpTo(`cat-${cat.number}`)"
          >
            <span class="mono text-[0.78rem]">{{ cat.number }}</span>
            {{ cat.label }}
          </a>
        </div>
      </nav>

      <div class="shell lg:grid lg:grid-cols-12 lg:gap-10 xl:gap-12">
        <!-- Índice fijo (escritorio) -->
        <aside class="hidden lg:col-span-3 lg:block">
          <nav class="sticky top-[112px] pb-10 pt-14" aria-label="Índice de servicios">
            <p class="kicker">En esta página</p>
            <ol class="mt-5 border-l border-line">
              <li v-for="cat in serviceCategories" :key="cat.number" class="relative">
                <span
                  class="idx-bar absolute -left-px top-0 h-full w-[2px]"
                  :class="activeCat === cat.number ? 'is-on' : ''"
                  aria-hidden="true"
                />
                <a
                  :href="`#cat-${cat.number}`"
                  class="flex min-h-[44px] items-center gap-3 pl-4 text-[0.96rem] transition-colors duration-200"
                  :class="activeCat === cat.number ? 'is-on-link font-medium text-fg' : 'text-fg-3 hover:text-fg'"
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

        <!-- Áreas: directo sobre la página, separadas por una línea fina -->
        <div class="min-w-0 lg:col-span-9">
          <section
            v-for="(cat, ci) in serviceCategories"
            :id="`cat-${cat.number}`"
            :key="cat.number"
            :data-cat="cat.number"
            :aria-labelledby="`cat-title-${cat.number}`"
            class="cat outline-none"
          >
            <span class="cat-rule" aria-hidden="true" />
            <header class="cat-head">
              <span class="cat-big" aria-hidden="true">{{ cat.number }}</span>
              <div class="min-w-0">
                <p class="kicker">{{ cat.label }}</p>
                <h2 :id="`cat-title-${cat.number}`" v-reveal="'clip'" class="cat-title mt-3 text-balance text-fg">{{ cat.title }}</h2>
                <p v-reveal="{ variant: 'up', delay: 80 }" class="lead mt-5 max-w-xl">{{ cat.desc }}</p>
              </div>
            </header>

            <!-- FEATURE · diagrama a lo ancho + dos servicios con su foto -->
            <template v-if="cat.layout === 'feature'">
              <div class="viz mt-10 lg:mt-14">
                <ServiceVisual :kind="cat.visual" />
              </div>
              <div class="mt-14 grid gap-14 md:grid-cols-2 md:gap-0">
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
            <div v-else-if="cat.layout === 'statement'" class="mt-10 grid gap-12 lg:mt-14 xl:grid-cols-12 xl:gap-12">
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
            <div v-else-if="cat.layout === 'split'" class="mt-10 grid gap-12 lg:mt-14 xl:grid-cols-12 xl:gap-12">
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
                  :class="si > 0 ? 'mt-12 border-t pt-12' : ''"
                >
                  <ServiceBlock :service="svc" :index="`${cat.number}.${si + 1}`" :columns="false" :photo="photoBySlug[svc.slug]" />
                </div>
              </div>
            </div>

            <!-- GRID · diagnóstico + foto, y tabla de cuatro servicios -->
            <template v-else-if="cat.layout === 'grid'">
              <div class="mt-10 grid gap-10 lg:mt-14 xl:grid-cols-2 xl:items-stretch xl:gap-12">
                <div class="viz">
                  <ServiceVisual :kind="cat.visual" />
                </div>
                <div class="photo-fill clip-photo">
                  <SitePhoto :photo="area(cat.number).photo" ratio="4/3" sizes="(min-width: 1280px) 34vw, 100vw" />
                </div>
              </div>
              <div class="mt-12 grid border-t border-line sm:grid-cols-2">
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

            <!-- INK · flujo de automatización + foto + tres columnas -->
            <template v-else-if="cat.layout === 'ink'">
              <div class="mt-10 grid gap-10 lg:mt-14 xl:grid-cols-12 xl:gap-12">
                <div class="viz xl:col-span-8">
                  <ServiceVisual :kind="cat.visual" />
                </div>
                <div class="photo-fill clip-photo xl:col-span-4">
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
    <section class="shell pb-24 pt-20 sm:pt-28" aria-labelledby="services-close-title">
      <div class="close grid gap-10 lg:grid-cols-12 lg:items-end lg:gap-12">
        <div class="lg:col-span-7">
          <h2 id="services-close-title" v-reveal="'clip'" class="close-title text-balance text-fg">
            ¿No sabes por dónde empezar? Te orientamos sin compromiso.
          </h2>
          <p v-reveal="{ variant: 'up', delay: 80 }" class="mt-6 max-w-xl text-[1.06rem] leading-relaxed text-fg-2">
            Calcula una referencia en el cotizador o cuéntanos tu caso y estimamos la inversión contigo.
          </p>
          <div class="mt-8 flex flex-wrap gap-2.5">
            <RouterLink to="/cotizador" class="btn btn-black">
              Abrir cotizador
              <span class="btn-orb"><ArrowUpRight :size="16" /></span>
            </RouterLink>
            <RouterLink to="/contacto" class="btn btn-line">
              Solicitar asesoría
              <span class="btn-orb"><ArrowUpRight :size="16" /></span>
            </RouterLink>
          </div>
        </div>
        <div class="clip-photo lg:col-span-5">
          <SitePhoto photo="oficinaLuz" ratio="4/3" sizes="(min-width: 1024px) 36vw, 100vw" />
        </div>
      </div>
    </section>
  </div>
</template>

<style scoped>
/* Fotos con esquinas casi rectas en toda la página */
.svc-page :deep(.site-photo__frame) { border-radius: 4px; }

/* ── Hero ── */
.hero-title {
  font-family: var(--font-display);
  font-weight: 600;
  font-size: clamp(2.4rem, 0.8rem + 5vw, 5.8rem);
  line-height: 0.95;
  letter-spacing: -0.052em;
}
.h1-kw {
  display: block;
  margin-bottom: 1.25rem;
  font-family: var(--font-sans);
  font-size: 1rem;
  font-weight: 600;
  line-height: 1.4;
  letter-spacing: 0;
  color: var(--c-fg-2);
}
.hero-photo { will-change: clip-path; }

.hero-stats {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  border-top: 1px solid var(--c-fg);
}
.hero-stat {
  display: flex;
  flex-direction: column-reverse;
  justify-content: flex-end;
  gap: 0.35rem;
  padding: 1.1rem 0.75rem 0 0;
}
.hero-stat + .hero-stat { border-left: 1px solid var(--c-line); padding-left: 0.75rem; }
.hero-stat dd {
  font-family: var(--font-display);
  font-weight: 600;
  font-size: clamp(2.6rem, 1.4rem + 5vw, 6rem);
  line-height: 0.9;
  letter-spacing: -0.05em;
  color: var(--c-fg);
  font-variant-numeric: tabular-nums;
}
.hero-stat dt { font-size: 0.86rem; line-height: 1.35; color: var(--c-fg-2); max-width: 22ch; }
@media (min-width: 768px) {
  .hero-stat { padding: 1.25rem 1.5rem 0 0; }
  .hero-stat + .hero-stat { padding-left: 1.5rem; }
  .hero-stat dt { font-size: 0.98rem; }
}

/* Atajos a cada área: renglones con línea fina */
.area-key {
  display: grid;
  grid-template-columns: repeat(1, minmax(0, 1fr));
  column-gap: 1.5rem;
}
@media (min-width: 640px) { .area-key { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
@media (min-width: 1024px) { .area-key { grid-template-columns: repeat(4, minmax(0, 1fr)); } }
@media (min-width: 1280px) { .area-key { grid-template-columns: repeat(7, minmax(0, 1fr)); column-gap: 1.25rem; } }
.area-key-link {
  position: relative;
  display: grid;
  grid-template-columns: auto 1fr auto;
  align-items: baseline;
  gap: 0.75rem;
  min-height: 56px;
  padding-block: 0.95rem;
  border-top: 1px solid var(--c-line-2);
}
.area-key-link::before {
  content: '';
  position: absolute;
  left: 0;
  right: 0;
  top: -1px;
  height: 1px;
  background: var(--c-fg);
  transform: scaleX(0);
  transform-origin: left;
  transition: transform 0.5s var(--ease-out);
}
.area-key-link:hover::before, .area-key-link:focus-visible::before { transform: scaleX(1); }
.area-key-title { font-size: 0.98rem; font-weight: 500; line-height: 1.25; color: var(--c-fg); }
.area-key-arrow { color: var(--c-fg-3); transition: transform 0.35s var(--ease-out), color 0.3s; }
.area-key-link:hover .area-key-arrow { color: var(--c-accent); transform: translate(2px, 2px); }
@media (min-width: 1280px) {
  .area-key-link { grid-template-columns: 1fr auto; grid-template-rows: auto auto; align-items: start; gap: 0.5rem; }
  .area-key-title { grid-column: 1 / -1; grid-row: 2; }
  .area-key-arrow { grid-column: 2; grid-row: 1; }
}

/* ── Carril móvil ── */
.svc-rail {
  top: calc(var(--nav-h) + 4px);
  transition: transform 0.4s var(--ease-out);
}
/* Si la barra de navegación se oculta al bajar, el carril sube con ella */
:global(body:has(header .is-hidden) .svc-rail) { transform: translate3d(0, calc(-1 * (var(--nav-h) + 4px)), 0); }
.rail-chip { position: relative; }
.rail-chip::after {
  content: '';
  position: absolute;
  left: 0.75rem;
  right: 0.75rem;
  bottom: 0;
  height: 2px;
  background: var(--c-fg);
  transform: scaleX(0);
  transition: transform 0.35s var(--ease-out);
}
.rail-chip.is-on { color: var(--c-fg); }
.rail-chip.is-on::after { transform: scaleX(1); }

.kicker {
  display: flex;
  align-items: baseline;
  gap: 0.6rem;
  font-size: 0.94rem;
  font-weight: 500;
  color: var(--c-fg-3);
}

/* ── Áreas ── */
.cat {
  position: relative;
  scroll-margin-top: 112px;
  padding-block: clamp(56px, 8vw, 120px) clamp(24px, 3vw, 40px);
  /* El color de «área» ahora es el negro de DASTI: diagramas y marcas en tinta */
  --area: var(--c-fg);
  --area-soft: transparent;
}
.cat:focus { outline: none; }
.cat-rule {
  position: absolute;
  left: 0;
  right: 0;
  top: 0;
  height: 1px;
  background: var(--c-fg);
  transform-origin: left;
}
.cat-head {
  display: grid;
  gap: 0.5rem 2rem;
}
.cat-big {
  display: block;
  font-family: var(--font-display);
  font-weight: 600;
  font-size: clamp(4.5rem, 2rem + 9vw, 10.5rem);
  line-height: 0.8;
  letter-spacing: -0.06em;
  color: color-mix(in srgb, var(--c-fg) 13%, transparent);
  font-variant-numeric: tabular-nums;
  user-select: none;
}
@media (min-width: 1280px) {
  .cat-head { grid-template-columns: auto minmax(0, 1fr); align-items: start; }
}
.cat-title {
  font-family: var(--font-display);
  font-weight: 600;
  font-size: clamp(2.1rem, 1rem + 3.4vw, 4.4rem);
  line-height: 0.98;
  letter-spacing: -0.048em;
  hyphens: manual;
}

/* Diagramas directo sobre la página: tinta + chispa azul en el flujo */
.viz { padding: 0; }
.viz :deep(.sv-flow) { stroke: var(--c-accent); }
.viz :deep(.sv-zone) { fill: color-mix(in srgb, var(--c-fg) 4%, transparent); }

.photo-fill, .photo-fill :deep(.site-photo) { height: 100%; }
@media (min-width: 1280px) {
  .photo-fill :deep(.site-photo__frame) { height: 100%; aspect-ratio: auto !important; min-height: 16.25rem; }
}
.col-top { border-top: 1px solid var(--c-fg); }

/* Índice */
.idx-bar {
  background: var(--c-fg);
  transform: scaleY(0);
  transform-origin: top;
  transition: transform 0.4s var(--ease-out);
}
.idx-bar.is-on { transform: scaleY(1); }
.idx-num { color: var(--c-fg-3); font-weight: 600; }
.is-on-link .idx-num { color: var(--c-accent); }
.idx-svc-on { color: var(--c-fg); font-weight: 500; }
.idx-soon { color: var(--c-fg-3); font-weight: 400; font-size: 0.82rem; }

/* ── Cierre ── */
.close { border-top: 1px solid var(--c-fg); padding-top: clamp(40px, 6vw, 80px); }
.close-title {
  font-family: var(--font-display);
  font-weight: 600;
  font-size: clamp(2rem, 1rem + 3.2vw, 4.2rem);
  line-height: 1;
  letter-spacing: -0.045em;
}

@media (prefers-reduced-motion: reduce) {
  .area-key-link::before, .rail-chip::after, .idx-bar { transition: none; }
}
</style>
