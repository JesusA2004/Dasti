<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { ArrowDownRight, ArrowUpRight, Check, Code2, Lightbulb, Mail, MessageCircle, Monitor, Store, Wifi, Wrench, Zap } from '@lucide/vue'
import { serviceCategories } from '@/data/services'
import SitePhoto from '@/components/ui/SitePhoto.vue'
import type { PhotoKey } from '@/data/photos'
import { toneStyle, type AreaTone } from '@/components/services/areaTones'

/**
 * Configurador «¿Qué área necesitas mejorar?».
 * Contenido original conservado (7 áreas) más punto de venta (8). Patrón de pestañas accesible:
 * flechas / Inicio / Fin mueven el foco y seleccionan; el indicador se
 * desliza entre opciones (sólo transform). Cada área enlaza a su detalle
 * en /servicios y a su servicio equivalente en el cotizador (ancla #q-<id>).
 * Cada opción tiene su color de área y una foto de ambiente (ilustrativa);
 * al cambiar de opción la foto y el fondo cambian con un fundido suave.
 */

/** Color y foto por opción (mismos colores que /servicios, ver areaTones.ts). */
const looks: Record<string, { tone: AreaTone; photo: PhotoKey }> = {
  software: { tone: 'sky', photo: 'desarrolloEscritorio' },
  redes: { tone: 'leaf', photo: 'redAccessPoint' },
  correos: { tone: 'coral', photo: 'planeacionManos' },
  equipos: { tone: 'wood', photo: 'escritorioLuz' },
  automatizacion: { tone: 'sun', photo: 'avisoTelefono' },
  puntoventa: { tone: 'basil', photo: 'puntoDeVenta' },
  soporte: { tone: 'wood', photo: 'videollamada' },
  asesoria: { tone: 'neutral', photo: 'presentacion' },
}

const categories = [
  {
    id: 'software',
    icon: Code2,
    label: 'Software',
    title: 'Desarrollo de software a medida',
    desc: 'Creamos sistemas propios, paneles administrativos y plataformas web adaptadas exactamente a tus procesos y necesidades de negocio.',
    services: ['Sistemas y paneles a medida', 'Plataformas web corporativas', 'Landing pages profesionales', 'Integraciones y APIs'],
    cta: 'Ver desarrollo',
    to: '/servicios#cat-01',
    quote: 'software',
    related: ['software-a-medida', 'desarrollo-web'],
  },
  {
    id: 'redes',
    icon: Wifi,
    label: 'Redes',
    title: 'Infraestructura y conectividad',
    desc: 'Diseñamos e implementamos redes empresariales estables con cobertura total, segmentación por área y sistemas mesh con roaming automático.',
    services: ['Redes cableadas e inalámbricas', 'Sistemas mesh empresariales', 'Roaming sin cortes', 'Segmentación por área'],
    cta: 'Ver redes',
    to: '/servicios#cat-03',
    quote: 'network',
    related: ['redes-e-infraestructura', 'sistemas-mesh'],
  },
  {
    id: 'correos',
    icon: Mail,
    label: 'Correos',
    title: 'Correos corporativos administrados',
    desc: 'Correos con tu propio dominio, organizados por área, con seguridad técnica avanzada (SPF, DKIM, DMARC). Imagen profesional desde el primer mensaje.',
    services: ['Cuentas @tuempresa.com', 'SPF · DKIM · DMARC', 'Organización por área', 'Administración continua'],
    cta: 'Ver correos',
    to: '/servicios#cat-02',
    quote: 'email',
    related: ['correos-corporativos'],
  },
  {
    id: 'equipos',
    icon: Monitor,
    label: 'Equipos',
    title: 'Suministro y soporte de equipos',
    desc: 'Seleccionamos, configuramos y entregamos equipos nuevos o actualizamos los existentes. Impresoras, periféricos y soporte técnico multimarca.',
    services: ['Equipos nuevos configurados', 'Actualización SSD y RAM', 'Impresoras multimarca', 'Soporte técnico preventivo'],
    cta: 'Ver equipos',
    to: '/servicios#cat-04',
    quote: 'equipment',
    related: ['actualizacion-de-equipos', 'suministro-de-equipos', 'impresoras-y-perifericos'],
  },
  {
    id: 'automatizacion',
    icon: Zap,
    label: 'Automatización',
    title: 'Automatización e integración',
    desc: 'Conectamos plataformas, eliminamos tareas repetitivas y construimos flujos automáticos con chatbots e integración entre sistemas.',
    services: ['Automatización de procesos', 'Integración entre sistemas', 'Chatbots y asistentes', 'Reportes automáticos'],
    cta: 'Ver automatización',
    to: '/servicios#cat-05',
    quote: 'automation',
    related: ['automatizacion-de-procesos', 'integracion-de-sistemas', 'chatbots'],
  },
  {
    id: 'puntoventa',
    icon: Store,
    label: 'Punto de venta',
    title: 'Sistemas de punto de venta',
    desc: 'Cobro con ticket, inventario y cortes de caja en un sistema configurado para tu giro: restaurantes, ferreterías, tiendas y otros negocios de mostrador. Pronto, también un programa de lealtad para tus clientes.',
    services: ['Ventas y cobro con ticket', 'Inventario y existencias', 'Cortes de caja y reportes', 'Programa de lealtad (próximamente)'],
    cta: 'Ver punto de venta',
    to: '/servicios#cat-07',
    quote: 'software',
    related: ['punto-de-venta', 'programa-lealtad'],
  },
  {
    id: 'soporte',
    icon: Wrench,
    label: 'Soporte',
    title: 'Soporte técnico especializado',
    desc: 'Diagnóstico, mantenimiento preventivo y correctivo, optimización de equipos y atención técnica continua para mantener tu infraestructura funcionando.',
    services: ['Diagnóstico y mantenimiento', 'Optimización de equipos', 'Resolución de fallas', 'Atención remota y presencial'],
    cta: 'Ver soporte',
    to: '/servicios#svc-soporte-tecnico',
    quote: 'support',
    related: ['soporte-tecnico'],
  },
  {
    id: 'asesoria',
    icon: Lightbulb,
    label: 'Asesoría',
    title: 'Asesoramiento en TI',
    desc: 'Orientación tecnológica sin compromiso. Evaluamos tu situación actual y te mostramos qué soluciones realmente necesitas, sin sobreventas.',
    services: ['Evaluación tecnológica', 'Plan de mejora', 'Presencia digital', 'Sin compromiso de compra'],
    cta: 'Solicitar asesoría',
    to: '/contacto',
    quote: null,
    related: ['asesoria-ti', 'presencia-digital'],
  },
] as const

type CategoryId = (typeof categories)[number]['id']

const activeId = ref<CategoryId>('software')
const activeIndex = computed(() => categories.findIndex((c) => c.id === activeId.value))
const activeData = computed(() => categories[activeIndex.value])
/** Servicios del catálogo relacionados con el área (enlaces a /servicios#svc-<slug>). */
const allServices = serviceCategories.flatMap((c) => c.services)
const related = computed(() =>
  (activeData.value.related as readonly string[]).map((slug) => allServices.find((s) => s.slug === slug)).filter((s) => !!s),
)
const activeStyle = computed(() => toneStyle(looks[activeId.value].tone))
const selectCategory = (id: CategoryId) => {
  activeId.value = id
}

/* ── Teclado (patrón tablist con activación automática) ── */
const tabEls = ref<HTMLElement[]>([])
const onKeydown = (e: KeyboardEvent) => {
  const last = categories.length - 1
  let next = activeIndex.value
  if (e.key === 'ArrowDown' || e.key === 'ArrowRight') next = next === last ? 0 : next + 1
  else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') next = next === 0 ? last : next - 1
  else if (e.key === 'Home') next = 0
  else if (e.key === 'End') next = last
  else return
  e.preventDefault()
  selectCategory(categories[next].id)
  tabEls.value[next]?.focus()
}

/* ── Indicador deslizante (sólo transform) ── */
const rail = ref<HTMLElement>()
const vertical = ref(false)
const indicator = ref({ x: 0, y: 0, w: 0, h: 0, ready: false })
let mq: MediaQueryList | null = null
let ro: ResizeObserver | null = null

const measure = () => {
  const el = tabEls.value[activeIndex.value]
  if (!el) return
  indicator.value = { x: el.offsetLeft, y: el.offsetTop, w: el.offsetWidth, h: el.offsetHeight, ready: true }
  // En móvil, mantiene visible la opción activa dentro del carril horizontal
  if (!vertical.value && rail.value) {
    const r = rail.value
    const left = el.offsetLeft - 16
    const right = el.offsetLeft + el.offsetWidth + 16 - r.clientWidth
    if (r.scrollLeft > left) r.scrollTo({ left, behavior: 'smooth' })
    else if (r.scrollLeft < right) r.scrollTo({ left: right, behavior: 'smooth' })
  }
}
const onMq = () => {
  vertical.value = !!mq?.matches
  nextTick(measure)
}

watch(activeIndex, () => nextTick(measure))

onMounted(() => {
  mq = window.matchMedia('(min-width: 1024px)')
  vertical.value = mq.matches
  mq.addEventListener('change', onMq)
  if (typeof ResizeObserver !== 'undefined' && rail.value) {
    ro = new ResizeObserver(() => measure())
    ro.observe(rail.value)
  }
  nextTick(measure)
})
onBeforeUnmount(() => {
  mq?.removeEventListener('change', onMq)
  ro?.disconnect()
})

const indicatorStyle = computed(() => {
  const { x, y, w, h } = indicator.value
  return vertical.value
    ? { height: `${h}px`, transform: `translate3d(0, ${y}px, 0)` }
    : { width: '100px', transform: `translate3d(${x}px, 0, 0) scaleX(${w / 100})` }
})
</script>

<template>
  <section id="configurador" class="section-sm" aria-labelledby="configurator-title">
    <div class="shell">
      <div class="grid gap-6 lg:grid-cols-12 lg:items-end">
        <h2 id="configurator-title" v-reveal="'clip'" class="display-3 text-balance text-fg lg:col-span-6">
          ¿Qué área necesitas mejorar?
        </h2>
        <p v-reveal="{ variant: 'up', delay: 80 }" class="text-[1.04rem] leading-relaxed text-fg-2 lg:col-span-5 lg:col-start-8">
          Selecciona el área de tu empresa y descubre exactamente qué puede hacer DASTI por ti.
        </p>
      </div>

      <div class="cfg panel mt-10 grid overflow-hidden lg:grid-cols-[16.25rem_minmax(0,1fr)]" :style="activeStyle">
        <!-- Áreas -->
        <div class="border-b border-line lg:border-b-0 lg:border-r">
          <div
            ref="rail"
            role="tablist"
            aria-label="Áreas de tu empresa"
            :aria-orientation="vertical ? 'vertical' : 'horizontal'"
            class="cfg-rail no-scrollbar relative flex overflow-x-auto lg:flex-col lg:overflow-visible lg:p-2"
            @keydown="onKeydown"
          >
            <span
              v-if="indicator.ready"
              class="cfg-indicator pointer-events-none absolute"
              :class="vertical ? 'cfg-indicator-v' : 'cfg-indicator-h'"
              :style="indicatorStyle"
              aria-hidden="true"
            />
            <button
              v-for="cat in categories"
              :id="`cfg-tab-${cat.id}`"
              :key="cat.id"
              ref="tabEls"
              type="button"
              role="tab"
              :aria-selected="activeId === cat.id"
              :aria-controls="`cfg-panel`"
              :tabindex="activeId === cat.id ? 0 : -1"
              :style="toneStyle(looks[cat.id].tone)"
              class="cfg-tab relative z-[1] flex shrink-0 items-center gap-3 px-4 text-left text-[0.98rem] font-medium transition-colors duration-200 lg:px-3.5"
              :class="activeId === cat.id ? 'text-fg' : 'text-fg-3 hover:text-fg'"
              @click="selectCategory(cat.id)"
            >
              <component :is="cat.icon" :size="17" class="cfg-tab-icon shrink-0" aria-hidden="true" />
              <span class="whitespace-nowrap">{{ cat.label }}</span>
            </button>
          </div>
        </div>

        <!-- Detalle -->
        <div
          id="cfg-panel"
          role="tabpanel"
          :aria-labelledby="`cfg-tab-${activeId}`"
          tabindex="0"
          class="cfg-detail relative grid min-h-[22.5rem] gap-8 p-5 sm:p-8 lg:p-9 xl:grid-cols-[minmax(0,1fr)_minmax(0,0.82fr)] xl:grid-rows-[auto_1fr] xl:gap-x-10 xl:gap-y-5"
        >
          <Transition name="cfg-swap" mode="out-in">
            <div :key="activeId" class="min-w-0 xl:col-start-1 xl:row-span-2 xl:row-start-1">
              <p class="cfg-label text-[0.94rem] font-medium text-fg-2"><span class="cfg-label-bar" aria-hidden="true" />{{ activeData.label }}</p>
              <h3 class="display-3 mt-4 max-w-[22ch] text-balance text-fg">{{ activeData.title }}</h3>
              <p class="mt-4 max-w-[62ch] text-[1.04rem] leading-relaxed text-fg-2">{{ activeData.desc }}</p>

              <ul class="mt-7 grid gap-x-8 sm:grid-cols-2">
                <li
                  v-for="(svc, i) in activeData.services"
                  :key="svc"
                  class="cfg-item flex items-center gap-3 border-t py-3 text-[0.99rem] text-fg"
                  :style="{ '--i': i }"
                >
                  <Check :size="15" class="cfg-check shrink-0" aria-hidden="true" />
                  {{ svc }}
                </li>
              </ul>

              <div class="mt-8 flex flex-wrap gap-2.5">
                <RouterLink v-if="activeData.quote" :to="`/cotizador#q-${activeData.quote}`" class="btn btn-accent">
                  Cotizar esta área
                  <span class="btn-orb"><ArrowUpRight :size="16" /></span>
                </RouterLink>
                <RouterLink :to="activeData.to" class="btn" :class="activeData.quote ? 'btn-line' : 'btn-accent'">
                  {{ activeData.cta }}
                  <span class="btn-orb"><ArrowUpRight :size="16" /></span>
                </RouterLink>
                <RouterLink to="/contacto" class="btn btn-line btn-plain">
                  <MessageCircle :size="15" aria-hidden="true" />
                  Preguntar
                </RouterLink>
              </div>
            </div>
          </Transition>

          <!-- Foto del área (fundido entre opciones) y enlaces al detalle -->
          <div class="cfg-photos order-first xl:order-none xl:col-start-2 xl:row-start-1" aria-hidden="true">
              <div
                v-for="cat in categories"
                :key="cat.id"
                class="cfg-photo"
                :class="activeId === cat.id ? 'is-on' : ''"
              >
                <SitePhoto :photo="looks[cat.id].photo" ratio="4/3" sizes="(min-width: 1280px) 30vw, (min-width: 1024px) 60vw, 100vw" />
              </div>
          </div>
          <nav class="min-w-0 xl:col-start-2 xl:row-start-2" :aria-label="`Servicios de ${activeData.label} en detalle`">
              <p class="text-[0.9rem] font-medium text-fg-3">Ver en detalle</p>
              <Transition name="cfg-fade" mode="out-in">
                <ul :key="activeId" class="mt-2">
                  <li v-for="svc in related" :key="svc!.slug">
                    <RouterLink
                      :to="`/servicios#svc-${svc!.slug}`"
                      class="group flex min-h-[44px] items-center justify-between gap-3 border-b py-2.5 text-[0.96rem] text-fg"
                    >
                      <span class="u-line">{{ svc!.title }}</span>
                      <ArrowDownRight :size="15" class="cfg-check shrink-0 transition-transform duration-300 group-hover:translate-x-0.5" aria-hidden="true" />
                    </RouterLink>
                  </li>
                </ul>
              </Transition>
            </nav>
        </div>
      </div>
    </div>
  </section>
</template>

<style scoped>
.cfg-rail { scroll-snap-type: x proximity; padding-inline: 8px; }
.cfg-tab { min-height: 52px; scroll-snap-align: start; border-radius: 10px; }
.cfg-tab-icon { color: var(--area); }
@media (min-width: 1024px) {
  .cfg-rail { padding-inline: 8px; }
  .cfg-tab { min-height: 48px; width: 100%; }
}
.cfg-indicator {
  transition: transform 0.42s var(--ease-out), background-color 0.4s ease;
  will-change: transform;
}
.cfg-indicator-v {
  left: 8px;
  right: 8px;
  top: 0;
  border-radius: 10px;
  background: var(--area-soft);
  box-shadow: inset 3px 0 0 var(--area);
}
.cfg-indicator-h {
  left: 0;
  bottom: 0;
  height: 3px;
  transform-origin: left center;
  background: var(--area);
}

/* Fondo suave del área activa */
.cfg-detail {
  background: color-mix(in srgb, var(--area-soft) 70%, var(--c-surface));
  transition: background-color 0.5s ease;
}
.cfg-detail :deep(.border-t), .cfg-detail :deep(.border-b) { border-color: color-mix(in srgb, var(--area) 20%, var(--c-line)); }
.cfg-label { display: inline-flex; align-items: center; gap: 0.55rem; }
.cfg-label-bar { width: 16px; height: 3px; border-radius: 2px; background: var(--area); }
.cfg-check { color: var(--area); }

/* Fotos apiladas: fundido cruzado al cambiar de área */
.cfg-photos {
  position: relative;
  aspect-ratio: 4 / 3;
  border-radius: var(--r-lg);
  overflow: hidden;
  background: var(--c-paper-2);
}
.cfg-photo {
  position: absolute;
  inset: 0;
  opacity: 0;
  transform: scale(1.03);
  transition: opacity 0.6s var(--ease-out), transform 1.1s var(--ease-out);
}
.cfg-photo.is-on { opacity: 1; transform: none; }
@media (max-width: 1279px) {
  .cfg-photos { aspect-ratio: 16 / 9; }
  .cfg-photo :deep(.site-photo__frame) { aspect-ratio: 16 / 9 !important; }
}

/* Cambio de área: el contenido saliente se apaga y el nuevo entra con un desfase mínimo */
.cfg-swap-enter-active { transition: opacity 0.32s var(--ease-out), transform 0.42s var(--ease-out); }
.cfg-swap-leave-active { transition: opacity 0.14s ease, transform 0.14s ease; }
.cfg-swap-enter-from { opacity: 0; transform: translate3d(0, 10px, 0); }
.cfg-swap-leave-to { opacity: 0; transform: translate3d(0, -4px, 0); }
.cfg-fade-enter-active { transition: opacity 0.3s ease; }
.cfg-fade-leave-active { transition: opacity 0.12s ease; }
.cfg-fade-enter-from, .cfg-fade-leave-to { opacity: 0; }
.cfg-swap-enter-active .cfg-item {
  animation: cfg-item 0.5s var(--ease-out) both;
  animation-delay: calc(80ms + var(--i) * 45ms);
}
@keyframes cfg-item {
  from { opacity: 0; transform: translate3d(0, 6px, 0); }
  to { opacity: 1; transform: none; }
}
@media (prefers-reduced-motion: reduce) {
  .cfg-indicator, .cfg-photo, .cfg-detail { transition: none; }
}
</style>
