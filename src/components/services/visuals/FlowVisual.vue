<script setup lang="ts">
import SvMark from './SvMark.vue'

/** Automatización: llega un mensaje → se revisa → se guarda y avisa → reporte. */
defineProps<{ label: string }>()
const cols = [
  { x: 12, label: 'Llega' },
  { x: 182, label: 'Se revisa' },
  { x: 344, label: 'Se guarda y avisa' },
  { x: 520, label: 'Resultado' },
]
const edges = [
  'M132 70 C 160 70, 156 125, 182 125',
  'M132 190 C 160 190, 156 125, 182 125',
  'M306 125 C 326 125, 322 70, 344 70',
  'M306 125 C 326 125, 322 190, 344 190',
  'M484 70 C 504 70, 500 125, 520 125',
  'M484 190 C 504 190, 500 125, 520 125',
]
</script>

<template>
  <svg viewBox="0 0 640 250" role="img" :aria-label="label">
    <text v-for="c in cols" :key="c.label" :x="c.x" y="22" class="sv-cap">{{ c.label }}</text>

    <!-- Conexiones: se trazan al entrar y luego fluyen -->
    <path
      v-for="(d, i) in edges"
      :key="`e${i}`"
      :d="d"
      class="sv-acc sv-draw"
      pathLength="1"
      :style="{ '--sd': `${300 + Math.floor(i / 2) * 400}ms` }"
    />
    <path v-for="(d, i) in edges" :key="`f${i}`" :d="d" class="sv-flow" :style="{ animationDelay: `${(i % 2) * -1.3}s` }" />

    <!-- Entradas -->
    <g class="sv-par" data-depth="0.8">
      <g class="sv-pop" style="--sd: 100ms">
        <rect x="12" y="50" width="120" height="40" rx="8" class="sv-box" />
        <path d="M26 62 h16 a3 3 0 0 1 3 3 v8 a3 3 0 0 1 -3 3 h-9 l-5 4 v-4 h-2 a3 3 0 0 1 -3 -3 v-8 a3 3 0 0 1 3 -3 z" class="sv-line" />
        <text x="54" y="75" class="sv-l">WhatsApp</text>
      </g>
      <g class="sv-pop" style="--sd: 180ms">
        <rect x="12" y="170" width="120" height="40" rx="8" class="sv-box" />
        <rect x="24" y="182" width="20" height="16" rx="2" class="sv-line" />
        <path d="M28 188 h12 M28 193 h8" class="sv-line" />
        <text x="54" y="195" class="sv-l">Tu sitio web</text>
      </g>
    </g>

    <!-- Revisión -->
    <g class="sv-pop" style="--sd: 500ms">
      <rect x="182" y="103" width="124" height="44" rx="8" class="sv-box-acc" />
      <text x="244" y="130" text-anchor="middle" class="sv-l">¿Datos completos?</text>
    </g>

    <!-- Acciones -->
    <g class="sv-par" data-depth="1.2">
      <g class="sv-pop" style="--sd: 900ms">
        <rect x="344" y="50" width="140" height="40" rx="8" class="sv-box" />
        <text x="358" y="75" class="sv-l">Queda registrado</text>
      </g>
      <g class="sv-pop" style="--sd: 980ms">
        <rect x="344" y="170" width="140" height="40" rx="8" class="sv-box" />
        <text x="358" y="195" class="sv-l">Avisa a tu equipo</text>
      </g>
    </g>

    <!-- Resultado -->
    <g class="sv-pop" style="--sd: 1300ms">
      <g class="sv-float">
        <rect x="520" y="97" width="114" height="56" rx="8" class="sv-box" />
        <rect x="532" y="110" width="14" height="18" rx="2" class="sv-line" />
        <path d="M535 124 v-3 M539 124 v-6 M543 124 v-4" class="sv-acc" />
        <text x="554" y="124" class="sv-l">Reporte</text>
        <text x="532" y="143" class="sv-cap">automático</text>
      </g>
    </g>

    <path d="M12 236 H634" class="sv-faint" />
    <text x="12" y="229" class="sv-cap">Nadie tuvo que capturar nada a mano</text>

    <SvMark :x="126" :y="50" label="1" />
    <SvMark :x="478" :y="50" label="2" :delay="1100" />
    <SvMark :x="628" :y="97" label="3" :delay="1400" />
  </svg>
</template>
