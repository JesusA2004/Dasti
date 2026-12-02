<script setup lang="ts">
import '@/components/home/visuals/visuals.css'
import { useAmbient } from '@/components/home/visuals/useAmbient'
import SitePhoto from '@/components/ui/SitePhoto.vue'

/**
 * Formas de atención (remoto, videollamada, presencial) y facturación CFDI.
 * Cada forma tiene un pictograma dibujado con un movimiento tranquilo que
 * explica la idea: datos que viajan, una llamada en curso, el camino a tu
 * oficina. Se pausa fuera de pantalla (useAmbient).
 */
const { el, paused } = useAmbient()

const modes = [
  {
    key: 'remote',
    title: 'Remoto',
    desc: 'Diagnóstico, configuración y soporte sin necesidad de desplazamiento. Rápido y eficiente.',
  },
  {
    key: 'video',
    title: 'Videollamada',
    desc: 'Reunión virtual para consultas, presentación de propuestas y seguimiento de proyectos.',
  },
  {
    key: 'onsite',
    title: 'Presencial',
    desc: 'Visita técnica cuando el proyecto lo requiere: instalaciones, diagnósticos físicos y capacitaciones.',
  },
]
</script>

<template>
  <section class="stage bg-leaf-soft" aria-labelledby="modes-title">
    <div ref="el" class="shell section-sm">
      <div class="grid gap-10 lg:grid-cols-12 lg:items-center lg:gap-10">
        <SitePhoto v-reveal="'fade'" photo="videollamada" ratio="4/3" sizes="(min-width: 1024px) 40vw, 100vw" class="lg:col-span-5" />
        <div class="lg:col-span-6 lg:col-start-7">
          <h2 id="modes-title" v-reveal="'clip'" class="display-2 text-balance text-fg">
            Te atendemos <span class="serif">como te quede mejor.</span>
          </h2>
          <p v-reveal="{ variant: 'up', delay: 100 }" class="lead mt-6">
            La mayoría de los servicios pueden resolverse de forma remota o por videollamada. Cuando hace falta
            estar ahí, vamos a tu oficina.
          </p>
        </div>
      </div>

      <ul class="mt-12 grid gap-px overflow-hidden rounded-[var(--r-lg)] border border-line bg-line md:grid-cols-3">
        <li v-for="(m, i) in modes" :key="m.key" v-reveal="{ variant: 'fade', delay: i * 90 }" class="bg-surface p-6 sm:p-8">
          <svg class="vz h-[5.75rem] w-auto" :data-paused="paused" viewBox="0 0 180 92" aria-hidden="true">
            <!-- Remoto: tu equipo y el nuestro, unidos por una línea con flujo -->
            <template v-if="m.key === 'remote'">
              <rect x="4.5" y="22.5" width="52" height="36" rx="4" class="f-paper2 s-line" stroke-width="1.2" />
              <rect x="12" y="30" width="22" height="4" rx="2" class="f-skel" />
              <rect x="12" y="38" width="36" height="4" rx="2" class="f-skel-soft" />
              <path d="M0 66h61" class="s-line" stroke-width="1.2" />
              <rect x="123.5" y="22.5" width="52" height="36" rx="4" class="f-paper2 s-line" stroke-width="1.2" />
              <rect x="131" y="30" width="18" height="4" rx="2" class="f-accent" />
              <rect x="131" y="38" width="32" height="4" rx="2" class="f-skel-soft" />
              <path d="M119 66h61" class="s-line" stroke-width="1.2" />
              <path d="M62 40H118" class="f-none s-line" stroke-width="1.2" />
              <path d="M62 40H118" class="f-none s-accent flow flow-slow" stroke-width="1.6" stroke-linecap="round" />
              <text x="30" y="84" text-anchor="middle" font-size="10.5" class="f-fg3">Tu equipo</text>
              <text x="150" y="84" text-anchor="middle" font-size="10.5" class="f-fg3">DASTI</text>
            </template>
            <!-- Videollamada: pantalla con dos personas -->
            <template v-else-if="m.key === 'video'">
              <rect x="30.5" y="4.5" width="119" height="74" rx="6" class="f-paper2 s-line" stroke-width="1.2" />
              <rect x="38" y="12" width="50" height="50" rx="4" class="f-surface" />
              <rect x="92" y="12" width="50" height="50" rx="4" class="f-surface" />
              <circle cx="63" cy="32" r="8" class="f-skel" />
              <path d="M49 56a14 11 0 0 1 28 0" class="f-skel" />
              <circle cx="117" cy="32" r="13" class="f-accent-soft breathe" />
              <circle cx="117" cy="32" r="8" class="f-accent" />
              <path d="M103 56a14 11 0 0 1 28 0" class="f-accent" opacity="0.85" />
              <rect x="74" y="68" width="32" height="5" rx="2.5" class="f-skel" />
            </template>
            <!-- Presencial: el camino desde nuestra base hasta tu oficina -->
            <template v-else>
              <path d="M26 62 C 60 62, 70 28, 104 30 S 140 50, 150 50" class="f-none s-line" stroke-width="1.2" />
              <path d="M26 62 C 60 62, 70 28, 104 30 S 140 50, 150 50" class="f-none s-accent flow flow-slow" stroke-width="1.6" stroke-linecap="round" />
              <circle cx="26" cy="62" r="5" class="f-accent" />
              <text x="26" y="84" text-anchor="middle" font-size="10.5" class="f-fg3">DASTI</text>
              <rect x="142.5" y="24.5" width="30" height="40" rx="3" class="f-surface s-line" stroke-width="1.2" />
              <rect x="149" y="31" width="6" height="6" rx="1" class="f-skel" />
              <rect x="160" y="31" width="6" height="6" rx="1" class="f-skel" />
              <rect x="149" y="42" width="6" height="6" rx="1" class="f-skel" />
              <rect x="160" y="42" width="6" height="6" rx="1" class="f-skel" />
              <rect x="154" y="53" width="7" height="11" rx="1" class="f-accent-soft" />
              <text x="157" y="84" text-anchor="middle" font-size="10.5" class="f-fg3">Tu oficina</text>
            </template>
          </svg>
          <h3 class="title-4 mt-7 text-fg">{{ m.title }}</h3>
          <p class="mt-2 text-[0.94rem] leading-relaxed text-fg-2">{{ m.desc }}</p>
        </li>
      </ul>

      <!-- Facturación -->
      <div v-reveal="'up'" class="crop-marks mt-6 grid gap-8 border border-line bg-surface p-6 sm:p-8 md:grid-cols-[auto_1fr] md:items-center md:gap-10">
        <svg class="vz h-[6.5rem] w-[5.5rem]" viewBox="0 0 88 104" aria-hidden="true">
          <path d="M8.5 4.5h52l19 19v76h-71z" class="f-paper2 s-line" stroke-width="1.2" />
          <path d="M60.5 4.5v19h19" class="f-none s-line" stroke-width="1.2" />
          <rect x="18" y="20" width="26" height="5" rx="2.5" class="f-fg3" />
          <rect x="18" y="38" width="52" height="4" rx="2" class="f-skel" />
          <rect x="18" y="47" width="44" height="4" rx="2" class="f-skel-soft" />
          <rect x="18" y="56" width="48" height="4" rx="2" class="f-skel-soft" />
          <path d="M18 72.5h52" class="s-line" stroke-width="1" />
          <rect x="44" y="80" width="26" height="6" rx="3" class="f-accent" />
        </svg>
        <div>
          <h3 class="title-4 text-fg">¿Necesitas factura?</h3>
          <p class="mt-2 max-w-[62ch] text-[0.97rem] leading-relaxed text-fg-2">
            DASTI puede emitir CFDI (Comprobante Fiscal Digital por Internet) cuando tú o tu empresa lo requieran.
            Solicita factura al comprar o te damos tu ticket de compra.
          </p>
        </div>
      </div>
    </div>
  </section>
</template>
