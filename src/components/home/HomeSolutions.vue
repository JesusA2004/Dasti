<script setup lang="ts">
import { computed, nextTick, ref, type Component } from 'vue'
import { useGsap } from '@/composables/useGsap'
import { ArrowDown, ArrowUpRight, Check } from '@lucide/vue'
import { serviceCategories } from '@/data/services'
import VisualAdmin from '@/components/home/visuals/VisualAdmin.vue'
import VisualWeb from '@/components/home/visuals/VisualWeb.vue'
import VisualMail from '@/components/home/visuals/VisualMail.vue'
import VisualNetwork from '@/components/home/visuals/VisualNetwork.vue'
import VisualDevices from '@/components/home/visuals/VisualDevices.vue'
import VisualFlow from '@/components/home/visuals/VisualFlow.vue'
import VisualAdvisory from '@/components/home/visuals/VisualAdvisory.vue'
import VisualPos from '@/components/home/visuals/VisualPos.vue'
import SitePhoto from '@/components/ui/SitePhoto.vue'
import CountUp from '@/components/ui/CountUp.vue'
import type { PhotoKey } from '@/data/photos'
import { toneStyle, type Tone } from '@/components/home/tones'

/**
 * Qué hacemos. Cada área se explica con su propia figura dibujada en código
 * (interfaz, wireframe o diagrama) acompañada de una fotografía de ambiente:
 * la foto da calidez, el dibujo explica. Cada área tiene su color (tones.ts),
 * que tiñe pestaña, figura y fondo. Las fotos son ilustrativas, no clientes.
 * Los textos salen de src/data/services.ts; aquí sólo se eligen y se agrupan.
 *
 * Accesibilidad: patrón tablist/tab/tabpanel con foco itinerante (flechas,
 * Inicio, Fin) y una región aria-live que anuncia el área mostrada.
 */
const cat = (n: string) => {
  const c = serviceCategories.find((x) => x.number === n)
  if (!c) throw new Error(`Categoría ${n} no encontrada`)
  return c
}
const dev = cat('01')
const mail = cat('02')
const net = cat('03')
const hw = cat('04')
const auto = cat('05')
const adv = cat('06')
const pos = cat('07')

interface Area {
  key: string
  tab: string
  hint: string
  fig: string
  title: string
  desc: string
  points: string[]
  href: string
  visual: Component
  tone: Tone
  photo: PhotoKey
}

const areas: Area[] = [
  {
    key: 'software',
    tab: 'Software a medida',
    hint: 'Un sistema hecho para tu operación',
    fig: 'De hojas sueltas a un solo sistema',
    title: dev.services[0].title,
    desc: dev.services[0].desc,
    points: dev.services[0].included.slice(0, 4),
    href: `/servicios#cat-${dev.number}`,
    visual: VisualAdmin,
    tone: 'sky',
    photo: 'desarrolloEscritorio',
  },
  {
    key: 'web',
    tab: 'Sitios web',
    hint: 'Se ven bien en cualquier pantalla',
    fig: 'El mismo sitio, bien acomodado en cada pantalla',
    title: dev.services[1].title,
    desc: dev.services[1].desc,
    points: dev.services[1].included.slice(0, 4),
    href: `/servicios#cat-${dev.number}`,
    visual: VisualWeb,
    tone: 'sky',
    photo: 'disenoWeb',
  },
  {
    key: 'correo',
    tab: 'Correo corporativo',
    hint: 'Con el nombre de tu empresa',
    fig: 'Tu correo llega a la bandeja, no a spam',
    title: mail.services[0].title,
    desc: mail.services[0].desc,
    points: mail.services[0].included.slice(0, 4),
    href: `/servicios#cat-${mail.number}`,
    visual: VisualMail,
    tone: 'coral',
    photo: 'planeacionManos',
  },
  {
    key: 'redes',
    tab: 'Redes y WiFi mesh',
    hint: 'Señal estable en todo el espacio',
    fig: 'WiFi que llega a cada rincón',
    title: net.title,
    desc: `${net.services[0].desc} ${net.services[1].desc}`,
    points: [net.services[0].included[0], net.services[0].included[2], net.services[1].included[1], net.services[1].included[2]],
    href: `/servicios#cat-${net.number}`,
    visual: VisualNetwork,
    tone: 'leaf',
    photo: 'redAccessPoint',
  },
  {
    key: 'equipos',
    tab: 'Equipos y soporte',
    hint: 'Mantenimiento, mejoras y compra',
    fig: 'Tu computadora, otra vez rápida',
    title: hw.title,
    desc: hw.services[0].desc,
    points: [hw.services[0].included[0], hw.services[0].included[1], hw.services[1].included[1], hw.services[2].included[0]],
    href: `/servicios#cat-${hw.number}`,
    visual: VisualDevices,
    tone: 'wood',
    photo: 'escritorioLuz',
  },
  {
    key: 'automatizacion',
    tab: 'Automatización',
    hint: 'Procesos que corren solos',
    fig: 'Lo repetitivo se hace solo',
    title: auto.title,
    desc: `${auto.services[0].desc} ${auto.services[1].desc}`,
    points: [auto.services[0].included[0], auto.services[1].included[1], auto.services[0].included[2], auto.services[2].included[1]],
    href: `/servicios#cat-${auto.number}`,
    visual: VisualFlow,
    tone: 'sun',
    photo: 'avisoTelefono',
  },
  {
    key: 'punto-de-venta',
    tab: 'Punto de venta',
    hint: 'Restaurantes, ferreterías y tiendas',
    fig: 'Cobras, sale el ticket y el corte se hace solo',
    title: pos.services[0].title,
    desc: pos.services[0].desc,
    points: pos.services[0].included.slice(0, 4),
    href: `/servicios#cat-${pos.number}`,
    visual: VisualPos,
    tone: 'basil',
    photo: 'puntoDeVenta',
  },
  {
    key: 'asesoria',
    tab: 'Asesoría en TI',
    hint: 'Qué conviene hacer primero',
    fig: 'Primero lo urgente, luego lo demás',
    title: adv.services[0].title,
    desc: adv.services[0].desc,
    points: adv.services[0].included.slice(0, 4),
    href: `/servicios#cat-${adv.number}`,
    visual: VisualAdvisory,
    tone: 'neutral',
    photo: 'panelReportes',
  },
]

/* Vista general: las siete áreas del catálogo (src/data/services.ts).
   Punto de venta ocupa una fila completa (`wide`) para que la cuadrícula cierre
   pareja y para anunciar ahí el programa de lealtad (`soon`). */
const overview: { number: string; title: string; line: string; tone: Tone; icon: Component; services: string[]; tab: number; wide?: boolean; soon?: string }[] = [
  { number: dev.number, title: 'Software a medida y desarrollo web', line: dev.desc, tone: 'sky', icon: dev.icon, services: ['Sistemas a la medida', 'Sitios web', 'Paneles y reportes'], tab: 0 },
  { number: mail.number, title: 'Correos corporativos', line: mail.desc, tone: 'coral', icon: mail.icon, services: ['Correo con tu dominio', 'Cuentas por área', 'Protección contra suplantación'], tab: 2 },
  { number: net.number, title: 'Redes y WiFi', line: net.desc, tone: 'leaf', icon: net.icon, services: ['Red cableada', 'WiFi en todo el espacio', 'Red aparte para visitas'], tab: 3 },
  { number: hw.number, title: 'Equipos y soporte técnico', line: hw.desc, tone: 'wood', icon: hw.icon, services: hw.services.map((x) => x.title), tab: 4 },
  { number: auto.number, title: 'Automatización de procesos', line: auto.desc, tone: 'sun', icon: auto.icon, services: auto.services.map((x) => x.title), tab: 5 },
  { number: adv.number, title: 'Asesoría en TI', line: adv.desc, tone: 'neutral', icon: adv.icon, services: adv.services.map((x) => x.title), tab: 7 },
  {
    number: pos.number,
    title: 'Punto de venta para tu negocio',
    line: pos.desc,
    tone: 'basil',
    icon: pos.icon,
    services: pos.services[0].idealFor.slice(0, 3),
    tab: 6,
    wide: true,
    soon: 'Programa de lealtad para tus clientes',
  },
]

/* Datos reales del catálogo, contados al entrar en pantalla */
const facts = [
  { n: serviceCategories.length, label: 'áreas de servicio', sub: 'Software, correo, redes, equipos, automatización, asesoría y punto de venta' },
  { n: serviceCategories.reduce((t, c) => t + c.services.filter((x) => !x.comingSoon).length, 0), label: 'servicios', sub: 'Que puedes contratar por separado o juntos' },
  { n: 3, label: 'formas de atenderte', sub: 'A distancia, por videollamada o en persona' },
]

const active = ref(0)
const current = computed(() => areas[active.value])
const tabRefs = ref<HTMLButtonElement[]>([])
const listRef = ref<HTMLElement>()

function select(i: number, focus = false) {
  active.value = (i + areas.length) % areas.length
  nextTick(() => {
    const btn = tabRefs.value[active.value]
    if (!btn) return
    if (focus) btn.focus({ preventScroll: true })
    // En móvil la lista es horizontal: centra la pestaña sin mover la página
    const list = listRef.value
    if (list && list.scrollWidth > list.clientWidth) {
      list.scrollTo({ left: btn.offsetLeft - (list.clientWidth - btn.offsetWidth) / 2, behavior: 'smooth' })
    }
  })
}

function showDemo(i: number) {
  select(i)
  const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  document.getElementById('sol-demo')?.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' })
}

// Movimiento con la página: la figura sube un poco más lento que el texto
const sectionRef = ref<HTMLElement>()
const figRef = ref<HTMLElement>()
useGsap(sectionRef, ({ gsap, isDesktop }) => {
  if (!isDesktop || !figRef.value) return
  gsap.fromTo(
    figRef.value,
    { y: 48 },
    { y: -24, ease: 'none', scrollTrigger: { trigger: figRef.value, start: 'top bottom', end: 'bottom top', scrub: 0.5 } },
  )
})

function onKey(e: KeyboardEvent) {
  const map: Record<string, number> = {
    ArrowDown: active.value + 1,
    ArrowRight: active.value + 1,
    ArrowUp: active.value - 1,
    ArrowLeft: active.value - 1,
    Home: 0,
    End: areas.length - 1,
  }
  if (e.key in map) {
    e.preventDefault()
    select(map[e.key], true)
  }
}
</script>

<template>
  <section id="servicios-home" ref="sectionRef" class="section scroll-mt-16" aria-labelledby="solutions-title">
    <div class="shell">
      <!-- Encabezado -->
      <div class="grid gap-8 lg:grid-cols-12 lg:items-end">
        <h2 id="solutions-title" v-reveal="'clip'" class="display-2 text-balance text-fg lg:col-span-7">
          Servicios de TI para tu empresa, <span class="serif">del software a la red de tu oficina.</span>
        </h2>
        <div class="lg:col-span-4 lg:col-start-9">
          <p v-reveal="{ variant: 'up', delay: 100 }" class="text-[1rem] leading-relaxed text-fg-2">
            Desarrollamos el software que tu operación necesita, implementamos la infraestructura que lo sostiene y la
            administramos para que siga funcionando cada día.
          </p>
          <RouterLink v-reveal="{ variant: 'fade', delay: 160 }" to="/servicios" class="u-line mt-5 inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-fg">
            Ver todos los servicios <ArrowUpRight :size="15" aria-hidden="true" />
          </RouterLink>
        </div>
      </div>

      <!-- Cifras reales del catálogo -->
      <dl class="facts mt-12 grid gap-px overflow-hidden rounded-[var(--r-lg)] border border-line bg-line sm:grid-cols-3 lg:mt-14">
        <div v-for="(f, i) in facts" :key="f.label" v-reveal="{ variant: 'up', delay: i * 90 }" class="bg-paper px-5 py-5 sm:px-6 sm:py-6">
          <dt class="sr-only">{{ f.label }}</dt>
          <dd class="flex items-baseline gap-3">
            <span class="font-display text-[clamp(2.4rem,4vw,3.4rem)] font-semibold leading-none tracking-[-0.04em] text-fg"><CountUp :to="f.n" /></span>
            <span class="text-[1.05rem] font-medium leading-tight text-fg" aria-hidden="true">{{ f.label }}</span>
          </dd>
          <dd class="mt-2 text-[0.95rem] leading-snug text-fg-3">{{ f.sub }}</dd>
        </div>
      </dl>

      <!-- Las siete áreas a la vista: color, icono, una línea y sus servicios -->
      <ul class="overview mt-4 grid gap-3 sm:grid-cols-2 lg:mt-5 lg:grid-cols-3 lg:gap-4" aria-label="Áreas de servicio de DASTI">
        <li
          v-for="(o, i) in overview"
          :key="o.number"
          v-reveal="{ variant: 'up', delay: (i % 3) * 80 }"
          class="area"
          :class="{ 'area-wide sm:col-span-2 lg:col-span-3': o.wide }"
          :style="toneStyle(o.tone)"
        >
          <div class="area-main flex items-start gap-4">
            <span class="area-icon" aria-hidden="true"><component :is="o.icon" :size="20" :stroke-width="1.8" /></span>
            <div class="min-w-0">
              <h3 class="text-[1.12rem] font-semibold leading-snug tracking-[-0.015em] text-fg">
                <RouterLink :to="`/servicios#cat-${o.number}`" class="area-link">{{ o.title }}</RouterLink>
              </h3>
              <p class="mt-1.5 text-[0.98rem] leading-relaxed text-fg-2">{{ o.line }}</p>
            </div>
          </div>
          <div class="area-side">
            <ul class="mt-4 flex flex-wrap gap-1.5" :aria-label="o.wide ? 'Para negocios como' : undefined">
              <li v-for="sv in o.services" :key="sv" class="area-chip">{{ sv }}</li>
            </ul>
            <p v-if="o.soon" class="area-soon">
              <span class="area-soon-tag">Próximamente</span>
              <span>{{ o.soon }}: tus clientes juntan puntos con cada compra.</span>
            </p>
            <button type="button" class="area-demo" @click="showDemo(o.tab)">
              Verlo funcionando
              <ArrowDown :size="14" aria-hidden="true" />
            </button>
          </div>
        </li>
      </ul>

      <!-- Detalle interactivo -->
      <h3 id="sol-demo" class="title-4 mt-20 scroll-mt-28 text-fg lg:mt-28">Así se ve funcionando</h3>
      <p class="mt-2 max-w-xl text-[1.01rem] leading-relaxed text-fg-2">Elige un área para ver, con un dibujo sencillo, qué cambia en tu empresa.</p>

      <div class="mt-8 grid gap-6 lg:mt-10 lg:grid-cols-12 lg:gap-10">
        <!-- Pestañas -->
        <div class="min-w-0 lg:col-span-4">
          <div
            ref="listRef"
            role="tablist"
            aria-label="Áreas de servicio"
            class="tablist no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:px-0 lg:relative lg:flex-col lg:gap-0 lg:overflow-visible lg:border-t lg:border-line lg:pb-0"
            :style="{ '--i': active, '--n': areas.length, ...toneStyle(current.tone) }"
            @keydown="onKey"
          >
            <span class="tab-indicator hidden lg:block" aria-hidden="true" />
            <button
              v-for="(a, i) in areas"
              :id="`sol-tab-${a.key}`"
              :key="a.key"
              ref="tabRefs"
              type="button"
              role="tab"
              :aria-selected="active === i"
              :aria-controls="`sol-panel`"
              :tabindex="active === i ? 0 : -1"
              class="tab group"
              :class="{ 'is-active': active === i }"
              :style="toneStyle(a.tone)"
              @click="select(i)"
            >
              <span class="block font-display text-[1.01rem] font-semibold tracking-[-0.01em] lg:text-[1.15rem]">{{ a.tab }}</span>
              <span class="mt-0.5 hidden text-[0.92rem] text-fg-3 lg:block">{{ a.hint }}</span>
            </button>
          </div>
        </div>

        <!-- Figura + detalle -->
        <div
          id="sol-panel"
          role="tabpanel"
          :aria-labelledby="`sol-tab-${current.key}`"
          class="min-w-0 lg:col-span-8"
          :style="toneStyle(current.tone)"
        >
          <p class="sr-only" aria-live="polite">Mostrando {{ current.tab }}</p>

          <figure ref="figRef" class="stage-fig -mx-4 sm:mx-0" :class="{ 'is-neutral': current.tone === 'neutral' }">
            <figcaption class="px-2 text-[1.01rem] font-medium tracking-[-0.01em] text-fg sm:px-0">
              {{ current.fig }}
            </figcaption>
            <div class="fig-grid mt-4 sm:mt-6">
              <div class="relative min-w-0">
                <Transition name="fig" mode="out-in">
                  <component :is="current.visual" :key="current.key" />
                </Transition>
              </div>
              <div class="fig-photo">
                <Transition name="photo">
                  <SitePhoto
                    :key="current.key"
                    :photo="current.photo"
                    ratio="16/10"
                    sizes="(min-width: 1024px) 24vw, (min-width: 640px) 40vw, 100vw"
                  />
                </Transition>
              </div>
            </div>
          </figure>

          <Transition name="detail" mode="out-in">
            <div :key="current.key" class="mt-8 grid gap-8 sm:mt-10 md:grid-cols-2 md:gap-10">
              <div>
                <h4 class="title-4 text-fg">{{ current.title }}</h4>
                <p class="mt-3 text-[1.01rem] leading-relaxed text-fg-2">{{ current.desc }}</p>
                <RouterLink :to="current.href" class="btn btn-line btn-sm mt-6">
                  Ver detalle del servicio
                  <span class="btn-orb"><ArrowUpRight :size="16" /></span>
                </RouterLink>
              </div>
              <div>
                <p class="text-sm font-medium text-fg-3">Qué incluye</p>
                <ul class="mt-3 border-t border-line">
                  <li v-for="p in current.points" :key="p" class="flex items-start gap-3 border-b border-line py-3 text-[0.99rem] text-fg-2">
                    <Check :size="16" class="tone-ink mt-0.5 shrink-0" aria-hidden="true" />
                    {{ p }}
                  </li>
                </ul>
              </div>
            </div>
          </Transition>
        </div>
      </div>
    </div>
  </section>
</template>

<style scoped>
/* Vista general de áreas: panel pastel del color del área, sin sombras */
.area {
  position: relative;
  display: flex;
  flex-direction: column;
  padding: clamp(18px, 2vw, 26px);
  border-radius: var(--r-lg);
  background: var(--tone-soft);
  border: 1px solid color-mix(in srgb, var(--tone) 16%, transparent);
}
.area-icon {
  display: grid;
  place-items: center;
  flex-shrink: 0;
  width: 44px;
  height: 44px;
  border-radius: 12px;
  background: var(--tone);
  color: var(--c-paper);
}
.area-link { transition: color 0.2s ease; }
.area-link:hover { color: var(--tone); }
.area-link:focus-visible { outline: 2px solid var(--tone); outline-offset: 3px; border-radius: 4px; }
.area-chip {
  padding: 4px 10px;
  border-radius: 8px;
  background: color-mix(in srgb, var(--c-surface) 75%, transparent);
  border: 1px solid color-mix(in srgb, var(--tone) 14%, transparent);
  font-size: 0.86rem;
  line-height: 1.35;
  color: var(--c-fg-2);
}
.area-side { display: flex; flex-direction: column; flex: 1; }
.area-soon {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.4rem 0.6rem;
  margin-top: 0.9rem;
  padding: 0.6rem 0.75rem;
  border-radius: 10px;
  border: 1px dashed color-mix(in srgb, var(--tone) 55%, transparent);
  font-size: 0.93rem;
  line-height: 1.4;
  color: var(--c-fg-2);
}
.area-soon-tag {
  padding: 2px 9px;
  border-radius: 999px;
  background: var(--tone);
  color: var(--c-paper);
  font-size: 0.8rem;
  font-weight: 600;
}
@media (min-width: 1024px) {
  /* Punto de venta: fila completa, texto a la izquierda y giros a la derecha */
  .area-wide { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); column-gap: 2.5rem; align-items: start; }
  .area-wide .area-side > ul { margin-top: 0.2rem; }
}
.area-demo {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  align-self: flex-start;
  min-height: 44px;
  margin-top: auto;
  padding-top: 12px;
  font-size: 0.92rem;
  font-weight: 600;
  color: var(--c-fg);
}
.area-demo:hover { color: var(--tone); }
.area-demo:focus-visible { outline: 2px solid var(--tone); outline-offset: 2px; border-radius: 6px; }

.tab {
  position: relative;
  flex-shrink: 0;
  min-height: 44px;
  padding: 0.55rem 1rem;
  border-radius: 10px;
  border: 1px solid var(--c-line-2);
  color: var(--c-fg-2);
  text-align: left;
  white-space: nowrap;
  transition: color 0.2s ease, background-color 0.2s ease, border-color 0.2s ease;
}
.tab.is-active {
  background: var(--tone-soft);
  border-color: var(--tone);
  color: var(--c-fg);
}
.tab:focus-visible { outline: 2px solid var(--tone); outline-offset: 2px; }
.tone-ink { color: var(--tone); }

@media (min-width: 1024px) {
  .tab {
    height: 76px;
    padding: 0 0 0 1.4rem;
    border: 0;
    border-bottom: 1px solid var(--c-line);
    border-radius: 0;
    white-space: normal;
    display: flex;
    flex-direction: column;
    justify-content: center;
  }
  .tab:hover { color: var(--c-fg); }
  .tab.is-active {
    background: linear-gradient(90deg, var(--tone-soft), transparent 92%);
    color: var(--c-fg);
    border-color: var(--c-line);
  }
  .tab:focus-visible { outline-offset: -2px; }
  /* Indicador compartido: una sola barra que se desliza entre pestañas y toma el color del área */
  .tab-indicator {
    position: absolute;
    z-index: 1;
    left: 0;
    top: 0;
    width: 3px;
    height: 76px;
    background: var(--tone);
    transform: translate3d(0, calc(var(--i) * 76px), 0);
    transition: transform 0.45s var(--ease-spring), background-color 0.3s ease;
  }
}

/* Marco de la figura: banda suave del color del área. Los dibujos usan
   --c-accent, así que aquí se reasigna al color del área (salvo Asesoría,
   que es neutra y conserva el azul como señal). */
.stage-fig {
  padding: 16px 12px 14px;
  border-radius: 0;
  background: var(--tone-soft);
  border-block: 1px solid color-mix(in srgb, var(--tone) 18%, transparent);
  transition: background-color 0.45s ease;
}
.stage-fig:not(.is-neutral) {
  --c-accent: var(--tone);
  --c-accent-soft: color-mix(in srgb, var(--tone) 16%, transparent);
}
@media (min-width: 640px) {
  .stage-fig {
    padding: clamp(16px, 2.4vw, 28px);
    border-radius: var(--r-xl);
    border: 1px solid color-mix(in srgb, var(--tone) 18%, transparent);
  }
}

.fig-grid { display: grid; gap: 14px; }
.fig-photo { position: relative; display: grid; }
.fig-photo > * { grid-area: 1 / 1; }
@media (min-width: 640px) {
  .fig-grid { grid-template-columns: minmax(0, 1.45fr) minmax(0, 1fr); gap: clamp(14px, 2vw, 24px); align-items: stretch; }
  /* La foto ocupa todo el alto de la figura: rectángulo completo, radio suave */
  .fig-photo :deep(.site-photo) { position: absolute; inset: 0; }
  .fig-photo :deep(.site-photo__frame) { height: 100%; aspect-ratio: auto !important; }
}

/* Cambio de figura: el marco se queda, el contenido se intercambia */
.fig-enter-active { transition: opacity 0.4s var(--ease-out), transform 0.5s var(--ease-out); }
.fig-leave-active { transition: opacity 0.16s ease, transform 0.16s ease; }
.fig-enter-from { opacity: 0; transform: translate3d(0, 10px, 0) scale(0.99); }
.fig-leave-to { opacity: 0; transform: translate3d(0, -6px, 0); }

/* Las fotos se cruzan (encimadas en la misma celda) */
.photo-enter-active { transition: opacity 0.5s var(--ease-out); }
.photo-leave-active { transition: opacity 0.35s ease; }
.photo-enter-from,
.photo-leave-to { opacity: 0; }

.detail-enter-active { transition: opacity 0.35s var(--ease-out) 0.08s, transform 0.45s var(--ease-out) 0.08s; }
.detail-leave-active { transition: opacity 0.14s ease; }
.detail-enter-from { opacity: 0; transform: translate3d(0, 8px, 0); }
.detail-leave-to { opacity: 0; }
</style>
