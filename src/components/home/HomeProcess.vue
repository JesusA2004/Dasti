<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { ArrowUpRight } from '@lucide/vue'
import { useGsap } from '@/composables/useGsap'
import '@/components/home/visuals/visuals.css'
import { useAmbient } from '@/components/home/visuals/useAmbient'
import SitePhoto from '@/components/ui/SitePhoto.vue'
import type { PhotoKey } from '@/data/photos'
import { toneVars, type Tone } from '@/components/home/tones'

/**
 * Cómo trabajamos. En escritorio, un diagrama fijo evoluciona con el scroll:
 * lo que hay hoy (piezas sueltas) → la propuesta (plano) → la implementación
 * (conexiones reales) → el acompañamiento (ciclo de soporte). Sin pin ni
 * secuestro de scroll: el diagrama es `sticky` y GSAP sólo hace scrub.
 * Sin JS o con movimiento reducido se muestra el estado final completo.
 * En móvil: pasos apilados con una línea de avance vertical.
 * Cada paso lleva una foto de ambiente (ilustrativa, no son clientes) y un
 * color suave: el fondo de la sección cambia de color con el paso activo.
 */
const steps: { number: string; title: string; desc: string; tags: string[]; keyword: string; tone: Tone; photo: PhotoKey }[] = [
  {
    number: '01',
    title: 'Entendemos tu necesidad',
    desc: 'Empezamos con una consulta sin compromiso. Revisamos cómo trabajas hoy, qué está fallando y qué quieres lograr con la tecnología.',
    tags: ['Consulta', 'Diagnóstico', 'Objetivos'],
    keyword: 'Escuchar primero',
    tone: 'sun',
    photo: 'ideasPizarron',
  },
  {
    number: '02',
    title: 'Diseñamos la solución',
    desc: 'Con lo que encontramos, armamos una propuesta técnica a la medida de tu presupuesto y del tamaño de tu empresa. Sin soluciones genéricas ni servicios que no necesitas.',
    tags: ['Propuesta', 'Presupuesto', 'Cronograma'],
    keyword: 'Soluciones a medida',
    tone: 'coral',
    photo: 'presentacion',
  },
  {
    number: '03',
    title: 'Implementamos la tecnología',
    desc: 'Desarrollamos, configuramos e instalamos lo necesario: infraestructura, software, correo o redes, para que todo funcione tal como se propuso.',
    tags: ['Desarrollo', 'Instalación', 'Configuración'],
    keyword: 'Ejecución técnica',
    tone: 'leaf',
    photo: 'equipoTrabajando',
  },
  {
    number: '04',
    title: 'Te acompañamos después',
    desc: 'La entrega no es el final. Capacitamos a tu equipo y damos soporte técnico y seguimiento para que la solución siga funcionando y evolucione con tu operación.',
    tags: ['Soporte', 'Capacitación', 'Seguimiento'],
    keyword: 'Acompañamiento real',
    tone: 'sky',
    photo: 'videollamada',
  },
]

/** Piezas del diagrama: posición final + desplazamiento «desordenado» inicial */
const nodes = [
  { label: 'Equipos', x: 120, y: 130, dx: -26, dy: 34, r: -7 },
  { label: 'Correo', x: 440, y: 130, dx: 18, dy: 52, r: 6 },
  { label: 'Internet', x: 120, y: 390, dx: 40, dy: -22, r: 5 },
  { label: 'Procesos', x: 440, y: 390, dx: -34, dy: -48, r: -6 },
]
const links = ['M214 252 H120 V153', 'M346 252 H440 V153', 'M214 268 H120 V367', 'M346 268 H440 V367']

const root = ref<HTMLElement>()
const { el: ambientEl, paused } = useAmbient()
const diagram = ref<SVGSVGElement>()
const list = ref<HTMLElement>()
const progress = ref<HTMLElement>()
const stepRefs = ref<HTMLElement[]>([])
const active = ref(0)
const enhanced = ref(false)
const bandStyle = computed(() => {
  const t = toneVars[steps[active.value].tone]
  return { '--band': t.soft, '--band-c': t.c }
})

let io: IntersectionObserver | null = null
onMounted(() => {
  io = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        if (e.isIntersecting) active.value = Number((e.target as HTMLElement).dataset.index ?? 0)
      }
    },
    { rootMargin: '-45% 0px -45% 0px' },
  )
  stepRefs.value.forEach((el) => io?.observe(el))
})
onUnmounted(() => io?.disconnect())

useGsap(root, ({ gsap, isDesktop }) => {
  // Línea de avance (todas las pantallas): sólo transform
  if (progress.value && list.value) {
    gsap.fromTo(
      progress.value,
      { scaleY: 0 },
      { scaleY: 1, ease: 'none', scrollTrigger: { trigger: list.value, start: 'top 65%', end: 'bottom 55%', scrub: 0.4 } },
    )
  }

  // Fotos de los pasos: parallax moderado (sólo escritorio, sólo transform)
  if (isDesktop) {
    root.value?.querySelectorAll<HTMLElement>('[data-parallax]').forEach((el) => {
      gsap.fromTo(el, { y: 18 }, { y: -18, ease: 'none', scrollTrigger: { trigger: el, start: 'top bottom', end: 'bottom top', scrub: 0.5 } })
    })
  }

  const svg = diagram.value
  const first = stepRefs.value[0]
  const last = stepRefs.value[stepRefs.value.length - 1]
  if (!isDesktop || !svg || !first || !last) return
  enhanced.value = true

  const q = gsap.utils.selector(svg)
  const nodeEls = q('[data-node]')

  // Estado inicial (sólo cuando la animación corre)
  gsap.set(nodeEls, {
    x: (i: number) => nodes[i].dx,
    y: (i: number) => nodes[i].dy,
    rotation: (i: number) => nodes[i].r,
    transformOrigin: '50% 50%',
  })
  gsap.set(q('.ph1'), { opacity: 1 })
  gsap.set(q('.ph2, .ph3, .ph4'), { opacity: 0 })
  gsap.set(q('.ph3-path, .ph4-path'), { strokeDasharray: 1, strokeDashoffset: 1 })

  const tl = gsap.timeline({
    defaults: { ease: 'none' },
    scrollTrigger: {
      trigger: first,
      start: 'center 60%',
      endTrigger: last,
      end: 'center 50%',
      scrub: 0.6,
    },
  })
  // 1 → 2: las piezas se ordenan sobre un plano
  tl.to(nodeEls, { x: 0, y: 0, rotation: 0, duration: 1, ease: 'power2.inOut' }, 0)
    .to(q('.ph2'), { opacity: 1, duration: 0.5 }, 0.35)
    // 2 → 3: conexiones reales y equipos en línea
    .to(q('.ph3-path'), { strokeDashoffset: 0, duration: 0.7 }, 1.05)
    .to(q('.ph3'), { opacity: 1, duration: 0.4 }, 1.45)
    .to(q('.ph2-out'), { opacity: 0, duration: 0.3 }, 1.45)
    .to(q('.ph1'), { opacity: 0, duration: 0.4 }, 1.3)
    // 3 → 4: ciclo de acompañamiento
    .to(q('.ph4-path'), { strokeDashoffset: 0, duration: 0.7 }, 2.05)
    .to(q('.ph4'), { opacity: 1, duration: 0.4 }, 2.45)
    .to({}, { duration: 0.15 }, 2.85)
})
</script>

<template>
  <!-- overflow-clip (no hidden): mantiene el `sticky` del diagrama -->
  <section ref="root" class="stage overflow-clip bg-paper-2" :style="bandStyle" aria-labelledby="process-title">
    <!-- Bandas de color por paso: se cruzan con opacidad al cambiar de paso -->
    <div class="pointer-events-none absolute inset-0" aria-hidden="true">
      <span
        v-for="(st, i) in steps"
        :key="st.number"
        class="band"
        :class="{ 'is-on': active === i }"
        :style="{ background: toneVars[st.tone].soft }"
      />
    </div>
    <div class="shell section relative">
      <div class="grid gap-8 lg:grid-cols-12 lg:items-end">
        <h2 id="process-title" v-reveal="'clip'" class="display-2 text-balance text-fg lg:col-span-7">
          Cómo trabajamos, <span class="serif">del diagnóstico al soporte técnico.</span>
        </h2>
        <p v-reveal="{ variant: 'up', delay: 120 }" class="text-[1rem] leading-relaxed text-fg-2 lg:col-span-4 lg:col-start-9">
          Cuatro etapas para que sepas en todo momento qué sigue, qué se entrega y quién te acompaña.
        </p>
      </div>

      <div class="mt-12 grid gap-12 lg:mt-16 lg:grid-cols-12 lg:gap-16">
        <!-- Diagrama -->
        <div class="lg:col-span-6">
          <div class="lg:sticky lg:top-[max(6rem,calc(50vh-17rem))]">
            <figure ref="ambientEl" class="mx-auto max-w-[560px]">
              <svg
                ref="diagram"
                class="vz process-svg"
                :data-paused="paused"
                viewBox="0 0 560 490"
                role="img"
                aria-label="Diagrama del proceso: las áreas de tu empresa se diagnostican, se ordenan en una propuesta, se conectan al implementar y quedan dentro de un ciclo de soporte y seguimiento"
              >
                <!-- 1. Diagnóstico: marco de análisis -->
                <g class="ph1" style="opacity: 0">
                  <path
                    d="M52 115 V95 H72 M488 95 H508 V115 M508 405 V425 H488 M72 425 H52 V405"
                    class="f-none s-fg3"
                    stroke-width="1.2"
                  />
                  <text x="52" y="84" font-size="13" class="t-mid f-fg3">Revisamos lo que hay</text>
                </g>

                <!-- 4. Ciclo de acompañamiento -->
                <rect
                  x="24.5"
                  y="58.5"
                  width="511"
                  height="403"
                  rx="44"
                  pathLength="1"
                  class="ph4-path f-none s-accent"
                  stroke-width="1.4"
                />
                <g class="ph4">
                  <path d="M20 268 l4.5 -8 l4.5 8 M531 252 l4.5 8 l4.5 -8" class="f-none s-accent" stroke-width="1.4" stroke-linejoin="round" />
                  <rect x="228" y="48" width="104" height="22" rx="6" class="f-paper2" />
                  <text x="280" y="63.5" text-anchor="middle" font-size="13" class="t-mid f-accent">Soporte</text>
                  <rect x="214" y="450" width="132" height="22" rx="6" class="f-paper2" />
                  <text x="280" y="465.5" text-anchor="middle" font-size="13" class="t-mid f-accent">Seguimiento</text>
                </g>

                <!-- 2. Plano de la propuesta -->
                <g class="ph2 ph2-out f-none s-fg3" stroke-width="1.1" stroke-dasharray="4 5" style="opacity: 0">
                  <path v-for="d in links" :key="`b${d}`" :d="d" />
                </g>
                <!-- 3. Conexiones implementadas -->
                <path v-for="d in links" :key="`s${d}`" :d="d" pathLength="1" class="ph3-path f-none s-line" stroke-width="1.6" />
                <!-- Flujo continuo por las conexiones (ambiente) -->
                <g class="ph3 f-none s-accent" stroke-width="1.6">
                  <path v-for="(d, i) in links" :key="`f${d}`" :d="d" class="flow" :style="{ animationDelay: `${i * -0.4}s` }" />
                </g>

                <!-- Centro -->
                <g>
                  <rect x="214.5" y="232.5" width="131" height="55" rx="10" class="ph2 f-surface s-line" stroke-width="1" />
                  <g class="ph2 ph2-out" style="opacity: 0">
                    <text x="280" y="257" text-anchor="middle" font-size="14" class="t-mid f-fg">Tu propuesta</text>
                    <text x="280" y="274" text-anchor="middle" font-size="12" class="f-fg3">a tu medida</text>
                  </g>
                  <g class="ph3">
                    <rect x="214.5" y="232.5" width="131" height="55" rx="10" class="f-none s-accent" stroke-width="1.4" />
                    <text x="280" y="257" text-anchor="middle" font-size="14" class="t-mid f-fg">Todo conectado</text>
                    <text x="280" y="274" text-anchor="middle" font-size="12" class="f-fg3">y funcionando</text>
                  </g>
                </g>

                <!-- Áreas de la empresa -->
                <g v-for="n in nodes" :key="n.label" data-node>
                  <rect :x="n.x - 55.5" :y="n.y - 22.5" width="111" height="45" rx="9" class="f-surface s-line" stroke-width="1" />
                  <rect :x="n.x - 55.5" :y="n.y - 22.5" width="111" height="45" rx="9" class="ph3 f-accent-soft" />
                  <text :x="n.x" text-anchor="middle" :y="n.y + 4.5" font-size="15" class="t-mid f-fg">{{ n.label }}</text>
                </g>
              </svg>
              <figcaption class="mt-4 text-center text-sm font-medium text-fg-2" :class="enhanced ? '' : 'lg:hidden'" aria-hidden="true">
                <span class="hidden lg:inline">{{ steps[active].keyword }}</span>
                <span class="lg:hidden">De la consulta al soporte</span>
              </figcaption>
            </figure>
          </div>
        </div>

        <!-- Pasos -->
        <div class="relative lg:col-span-5 lg:col-start-8">
          <ol ref="list" class="relative">
            <!-- Línea de avance -->
            <span class="absolute bottom-6 left-[19px] top-6 w-px bg-line-2" aria-hidden="true" />
            <span ref="progress" class="progress-line absolute bottom-6 left-[19px] top-6 w-[2px]" aria-hidden="true" />

            <li
              v-for="(step, i) in steps"
              :key="step.number"
              ref="stepRefs"
              :data-index="i"
              class="step relative grid grid-cols-[40px_1fr] gap-5 pb-14 last:pb-0 sm:gap-7 lg:flex lg:min-h-[62vh] lg:items-center lg:pb-0"
              :class="{ 'is-active': active === i }"
            >
              <!-- Columna de la línea de avance (el número va junto al título) -->
              <span class="w-10 shrink-0" aria-hidden="true" />
              <div class="step-body min-w-0 lg:ml-7">
                <div data-parallax class="mb-9 max-w-[30rem]">
                  <SitePhoto :photo="step.photo" ratio="16/10" sizes="(min-width: 1024px) 34vw, 100vw" />
                </div>
                <div class="relative">
                  <span
                    class="step-marker absolute left-[-60px] top-0 z-[1] grid h-10 w-10 place-items-center rounded-full border font-mono text-[0.85rem] font-medium tabular sm:left-[-68px]"
                    :style="{ '--tone': toneVars[step.tone].c }"
                  >
                    {{ step.number }}
                  </span>
                  <h3 class="display-3 text-fg">{{ step.title }}</h3>
                </div>
                <p class="mt-4 max-w-md text-[1.04rem] leading-relaxed text-fg-2">{{ step.desc }}</p>
                <p class="mt-6 text-sm font-medium text-fg-3">Lo que obtienes</p>
                <ul class="mt-2.5 flex flex-wrap gap-2">
                  <li v-for="t in step.tags" :key="t" class="chip">{{ t }}</li>
                </ul>
              </div>
            </li>
          </ol>

          <div class="mt-14 grid grid-cols-[40px_1fr] gap-5 sm:gap-7 lg:mt-10 lg:flex">
            <span aria-hidden="true" />
            <RouterLink to="/contacto" class="btn btn-ink self-start lg:ml-[68px]">
              Agendar consulta
              <span class="btn-orb"><ArrowUpRight :size="16" /></span>
            </RouterLink>
          </div>
        </div>
      </div>
    </div>
  </section>
</template>

<style scoped>
.band {
  position: absolute;
  inset: 0;
  opacity: 0;
  transition: opacity 0.9s ease;
}
.band.is-on { opacity: 1; }

/* Las etiquetas del ciclo tapan la línea con el color de la banda activa */
.process-svg .f-paper2 { fill: var(--band); transition: fill 0.9s ease; }

.progress-line {
  transform-origin: 50% 0;
  background: var(--band-c);
  transition: background-color 0.6s ease;
}
.step-marker {
  border-color: var(--c-line-2);
  color: var(--c-fg-3);
  background: var(--band);
  transition: border-color 0.3s ease, color 0.3s ease, background-color 0.9s ease;
}
.step.is-active .step-marker {
  border-color: var(--tone);
  color: var(--c-fg);
  border-width: 2px;
}
@media (min-width: 1024px) {
  .step-body { transition: opacity 0.4s ease; }
  .step:not(.is-active) .step-body { opacity: 0.42; }
}
@media (prefers-reduced-motion: reduce) {
  .step:not(.is-active) .step-body { opacity: 1; }
  .band { transition: none; }
}
</style>
