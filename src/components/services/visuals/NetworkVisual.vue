<script setup lang="ts">
import SvMark from './SvMark.vue'

/** Redes: internet → router → switch → antenas por zona; una persona camina sin perder señal. */
defineProps<{ label: string }>()
const aps = [
  { x: 100, name: 'Recepción' },
  { x: 280, name: 'Oficinas' },
  { x: 460, name: 'Bodega' },
]
const walk = 'M70 300 C 180 334, 380 334, 488 300'
</script>

<template>
  <svg viewBox="0 0 560 372" role="img" :aria-label="label">
    <!-- Cobertura (respira lentamente) -->
    <g class="sv-par" data-depth="0.5">
      <circle
        v-for="(ap, i) in aps"
        :key="`c${ap.name}`"
        :cx="ap.x"
        cy="222"
        r="86"
        class="sv-zone sv-breathe"
        :style="{ '--ad': `${i * 1.6}s` }"
      />
    </g>

    <!-- Núcleo -->
    <rect x="236" y="6" width="88" height="26" rx="6" class="sv-box" />
    <text x="280" y="23" text-anchor="middle" class="sv-l-2">Internet</text>
    <path d="M280 32 V58" class="sv-line sv-draw" pathLength="1" />
    <rect x="220" y="58" width="120" height="30" rx="6" class="sv-box" />
    <text x="280" y="77" text-anchor="middle" class="sv-l-2">Router</text>
    <path d="M280 88 V114" class="sv-line sv-draw" pathLength="1" style="--sd: 150ms" />
    <rect x="220" y="114" width="120" height="30" rx="6" class="sv-box" />
    <text x="280" y="133" text-anchor="middle" class="sv-l-2">Switch</text>
    <!-- Dos redes separadas -->
    <g class="sv-pop" style="--sd: 400ms">
      <path d="M340 129 H352" class="sv-line" />
      <rect x="352" y="116" width="82" height="26" rx="6" class="sv-box-acc" />
      <text x="393" y="133" text-anchor="middle" class="sv-l-2">Tu equipo</text>
      <rect x="440" y="116" width="70" height="26" rx="6" class="sv-box" />
      <text x="475" y="133" text-anchor="middle" class="sv-l-2">Visitas</text>
    </g>
    <path
      d="M280 144 V166 M100 166 H460 M100 166 V196 M280 166 V196 M460 166 V196"
      class="sv-acc sv-draw"
      pathLength="1"
      style="--sd: 300ms"
    />
    <!-- Datos que fluyen hacia cada zona -->
    <path d="M280 32 V196" class="sv-flow" />
    <path d="M280 166 H100 V196" class="sv-flow" />
    <path d="M280 166 H460 V196" class="sv-flow" />

    <!-- Antenas -->
    <g v-for="(ap, i) in aps" :key="ap.name" class="sv-pop" :style="{ '--sd': `${500 + i * 120}ms` }">
      <rect :x="ap.x - 44" y="196" width="88" height="28" rx="6" class="sv-box-acc" />
      <text :x="ap.x" y="214" text-anchor="middle" class="sv-l">{{ ap.name }}</text>
    </g>

    <!-- Equipos fijos -->
    <g v-for="ap in aps" :key="`d${ap.name}`">
      <rect :x="ap.x - 42" y="248" width="26" height="17" rx="2" class="sv-box" />
      <path :d="`M${ap.x - 46} 268 H${ap.x - 12}`" class="sv-line" />
      <rect :x="ap.x + 18" y="246" width="12" height="20" rx="3" class="sv-box" />
    </g>

    <!-- Caminas con el celular -->
    <path :d="walk" class="sv-faint" />
    <path :d="walk" class="sv-acc sv-draw" pathLength="1" style="--sd: 900ms; opacity: 0.5" />
    <g>
      <rect x="-6" y="-10" width="12" height="20" rx="3" class="sv-fill-acc" />
      <animateMotion :path="walk" dur="7s" repeatCount="indefinite" keyPoints="0;1;0" keyTimes="0;0.5;1" calcMode="spline" keySplines="0.45 0 0.55 1;0.45 0 0.55 1" />
    </g>
    <text x="280" y="352" text-anchor="middle" class="sv-cap">Caminas por la oficina y la señal te sigue</text>

    <SvMark :x="510" :y="116" label="1" />
    <SvMark :x="324" :y="196" label="2" :delay="1000" />
    <SvMark :x="500" :y="300" label="3" :delay="1600" />
  </svg>
</template>
