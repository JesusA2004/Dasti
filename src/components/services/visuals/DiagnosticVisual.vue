<script setup lang="ts">
import SvMark from './SvMark.vue'

/** Equipos y soporte: una laptop en revisión y la lista de lo que se hace. */
defineProps<{ label: string }>()
const tasks = [
  'Disco más rápido (SSD)',
  'Más memoria RAM',
  'Sistema optimizado',
  'Limpieza por dentro',
  'Impresora compartida',
]
</script>

<template>
  <svg viewBox="0 0 560 300" role="img" :aria-label="label">
    <!-- Laptop -->
    <g class="sv-par" data-depth="1">
      <g class="sv-float">
        <rect x="34" y="40" width="200" height="132" rx="8" class="sv-box" />
        <rect x="46" y="52" width="176" height="108" rx="3" class="sv-fill-soft" />
        <path d="M14 182 H254 L240 196 H28 Z" class="sv-box" />
        <path d="M112 182 h44" class="sv-line" />
        <!-- Piezas que se revisan -->
        <rect x="62" y="70" width="56" height="30" rx="3" class="sv-box-acc" />
        <text x="90" y="89" text-anchor="middle" class="sv-l-2">SSD</text>
        <rect x="130" y="70" width="76" height="12" rx="2" class="sv-box" />
        <rect x="130" y="88" width="76" height="12" rx="2" class="sv-box" />
        <text x="168" y="118" text-anchor="middle" class="sv-cap">Memoria</text>
        <rect x="62" y="130" width="144" height="8" rx="4" class="sv-fill" />
        <!-- Barrido de revisión -->
        <rect x="46" y="58" width="176" height="2" class="sv-fill-acc sv-scan" />
      </g>
    </g>
    <text x="134" y="230" text-anchor="middle" class="sv-l">Revisión de tu equipo</text>
    <text x="134" y="248" text-anchor="middle" class="sv-cap">por dentro y por fuera</text>

    <!-- Lista de trabajo -->
    <path d="M276 30 V270" class="sv-line" />
    <g v-for="(t, i) in tasks" :key="t">
      <path v-if="i > 0" :d="`M300 ${30 + i * 48} H544`" class="sv-line" style="stroke: var(--sv-line)" />
      <g class="sv-pop" :style="{ '--sd': `${300 + i * 140}ms` }">
        <rect x="300" :y="44 + i * 48" width="20" height="20" rx="5" class="sv-box-acc" />
        <path :d="`M305 ${54 + i * 48} l4 4 l7 -8`" class="sv-acc" stroke-linecap="round" stroke-linejoin="round" />
        <text x="334" :y="58 + i * 48" class="sv-l">{{ t }}</text>
      </g>
    </g>

    <SvMark :x="234" :y="40" label="1" />
    <SvMark :x="530" :y="54" label="2" :delay="1000" />
    <SvMark :x="530" :y="246" label="3" :delay="1200" />
  </svg>
</template>
