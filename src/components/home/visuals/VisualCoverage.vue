<script setup lang="ts">
import { ref } from 'vue'
import './visuals.css'
import { useAmbient } from './useAmbient'
import { useGsap } from '@/composables/useGsap'

/**
 * Cobertura de DASTI en esquema (no a escala), con las zonas que ya publica
 * el sitio: Morelos · Cuernavaca (principal), CDMX y Estado de México
 * (extendida), Puebla y estados cercanos (regional) y atención remota.
 * Los anillos se trazan con el scroll; el centro late con calma.
 */
const { el, paused } = useAmbient()
const svg = ref<HTMLElement>()

useGsap(svg, ({ gsap }) => {
  const rings = svg.value?.querySelectorAll('[data-ring]')
  if (!rings?.length) return
  gsap.fromTo(
    rings,
    { strokeDashoffset: 1 },
    {
      strokeDashoffset: 0,
      ease: 'none',
      stagger: 0.25,
      scrollTrigger: { trigger: svg.value, start: 'top 85%', end: 'center 60%', scrub: 0.6 },
    },
  )
})

const cx = 260
const cy = 268
const places = [
  { name: 'Ciudad de México', x: 262, y: 116, anchor: 'middle' },
  { name: 'Estado de México', x: 132, y: 154, anchor: 'middle' },
  { name: 'Puebla', x: 418, y: 214, anchor: 'middle' },
]
</script>

<template>
  <div ref="svg">
    <svg ref="el" class="vz" :data-paused="paused" viewBox="0 0 520 540" role="img" aria-label="Esquema de cobertura: base en Cuernavaca, Morelos, con visitas en Morelos; Ciudad de México, Estado de México y Puebla según el proyecto; y atención a distancia sin restricción geográfica">
      <!-- Remoto -->
      <circle :cx="cx" :cy="cy" r="236" class="f-none s-fg3" stroke-width="1" stroke-dasharray="2 7" />
      <!-- Regional / extendida -->
      <circle :cx="cx" :cy="cy" r="160" pathLength="1" data-ring class="f-none s-line" stroke-width="1.2" stroke-dasharray="1" />
      <!-- Morelos -->
      <circle :cx="cx" :cy="cy" r="78" class="f-accent-soft" />
      <circle :cx="cx" :cy="cy" r="78" pathLength="1" data-ring class="f-none s-accent" stroke-width="1.4" stroke-dasharray="1" />

      <!-- Ciudades de la zona extendida -->
      <g v-for="p in places" :key="p.name">
        <circle :cx="p.x" :cy="p.y + 14" r="4" class="f-surface s-fg3" stroke-width="1.3" />
        <text :x="p.x" :y="p.y" :text-anchor="p.anchor" font-size="14" class="t-mid f-fg2">{{ p.name }}</text>
      </g>

      <!-- Base -->
      <circle :cx="cx" :cy="cy" r="30" class="f-accent-soft breathe" />
      <circle :cx="cx" :cy="cy" r="6" class="f-accent" />
      <text :x="cx" :y="cy + 26" text-anchor="middle" font-size="14" class="t-strong f-fg">Cuernavaca</text>
      <text :x="cx" :y="cy + 44" text-anchor="middle" font-size="11.5" class="f-fg3">Morelos</text>

      <!-- Rótulos de anillo -->
      <rect :x="cx - 74" :y="cy + 66" width="148" height="24" rx="6" class="f-paper" />
      <text :x="cx" :y="cy + 82" text-anchor="middle" font-size="12.5" class="t-mid f-accent">Vamos a tu oficina</text>
      <rect :x="cx - 96" :y="cy + 148" width="192" height="24" rx="6" class="f-paper" />
      <text :x="cx" :y="cy + 164" text-anchor="middle" font-size="12.5" class="f-fg2">En persona, según el proyecto</text>
      <rect :x="cx - 106" :y="cy + 224" width="212" height="24" rx="6" class="f-paper" />
      <text :x="cx" :y="cy + 240" text-anchor="middle" font-size="12.5" class="f-fg3">A distancia, desde cualquier lugar</text>
    </svg>
  </div>
</template>
