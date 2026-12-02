<script setup lang="ts">
import SvMark from './SvMark.vue'

/** Software y web: un sistema administrativo dibujado + la página en el celular. */
defineProps<{ label: string }>()
const menu = ['Inicio', 'Clientes', 'Pedidos', 'Reportes', 'Usuarios']
const bars = [34, 46, 40, 58, 52, 64, 50, 70, 62, 76, 68, 84]
const cards = ['Clientes', 'Pedidos', 'Pendientes']
</script>

<template>
  <svg viewBox="0 0 560 360" role="img" :aria-label="label">
    <!-- Ventana del sistema -->
    <g class="sv-par" data-depth="0.4">
      <rect x="12" y="12" width="420" height="316" rx="10" class="sv-box" />
      <path d="M12 42 H432" class="sv-line" />
      <rect v-for="i in 3" :key="`d${i}`" :x="16 + i * 12" y="23" width="8" height="8" rx="2" class="sv-fill" />
      <text x="78" y="31" class="sv-cap">Sistema de tu empresa</text>

      <!-- Menú -->
      <path d="M112 42 V328" class="sv-line" />
      <g v-for="(m, i) in menu" :key="m" class="sv-pop" :style="{ '--sd': `${200 + i * 60}ms` }">
        <rect v-if="i === 3" x="20" :y="58 + i * 30" width="86" height="24" rx="5" class="sv-zone" />
        <text x="28" :y="74 + i * 30" :class="i === 3 ? 'sv-l sv-t-acc' : 'sv-l-2'">{{ m }}</text>
      </g>
      <rect x="12" y="148" width="3" height="24" class="sv-fill-acc" />

      <!-- Resumen -->
      <g v-for="(k, i) in cards" :key="k">
        <rect :x="126 + i * 100" y="56" width="90" height="56" rx="6" class="sv-box" />
        <text :x="136 + i * 100" y="76" class="sv-cap">{{ k }}</text>
        <rect
          :x="136 + i * 100"
          y="90"
          :width="[52, 66, 40][i]"
          height="8"
          rx="4"
          :class="i === 1 ? 'sv-fill-acc' : 'sv-fill'"
          class="sv-grow"
          :style="{ '--sd': `${380 + i * 80}ms` }"
        />
      </g>

      <!-- Gráfica -->
      <rect x="126" y="124" width="290" height="104" rx="6" class="sv-box" />
      <text x="138" y="143" class="sv-cap">Ventas de la semana</text>
      <path d="M138 214 H404" class="sv-line" />
      <g v-for="(h, i) in bars" :key="`b${i}`" class="sv-pop" :style="{ '--sd': `${500 + i * 40}ms` }">
        <rect
          :x="140 + i * 22"
          :y="212 - h * 0.7"
          width="12"
          :height="h * 0.7"
          rx="2"
          :class="[i === bars.length - 1 ? 'sv-fill-acc' : 'sv-fill', i >= bars.length - 3 ? 'sv-breathe sv-bar' : '']"
          :style="{ '--ad': `${i * 0.4}s` }"
        />
      </g>
      <!-- Línea de tendencia que fluye -->
      <path d="M146 196 C 200 186, 240 176, 290 168 S 380 150, 400 146" class="sv-flow" />

      <!-- Tabla -->
      <g v-for="r in 3" :key="`r${r}`">
        <path :d="`M126 ${232 + r * 28} H416`" class="sv-line" />
        <rect x="130" :y="242 + (r - 1) * 28" width="70" height="7" rx="3.5" class="sv-fill" />
        <rect x="220" :y="242 + (r - 1) * 28" width="110" height="7" rx="3.5" class="sv-fill-soft" />
        <rect x="360" :y="240 + (r - 1) * 28" width="44" height="11" rx="3" :class="r === 1 ? 'sv-box-acc' : 'sv-box'" />
      </g>
    </g>

    <!-- Celular: la página web -->
    <g class="sv-par" data-depth="1.3">
      <g class="sv-float">
        <rect x="408" y="118" width="136" height="232" rx="18" class="sv-box" />
        <rect x="452" y="128" width="48" height="6" rx="3" class="sv-fill" />
        <rect x="420" y="146" width="112" height="70" rx="6" class="sv-box-acc" />
        <text x="430" y="170" class="sv-l">Tu negocio,</text>
        <text x="430" y="186" class="sv-l">a un clic</text>
        <rect x="430" y="198" width="40" height="8" rx="3" class="sv-fill" />
        <rect x="420" y="228" width="112" height="7" rx="3.5" class="sv-fill" />
        <rect x="420" y="242" width="92" height="7" rx="3.5" class="sv-fill-soft" />
        <rect x="420" y="256" width="102" height="7" rx="3.5" class="sv-fill-soft" />
        <rect x="420" y="286" width="112" height="30" rx="6" class="sv-fill-acc" />
        <text x="476" y="305" text-anchor="middle" class="sv-l sv-on-acc">Contáctanos</text>
      </g>
    </g>

    <SvMark :x="104" :y="58" label="1" />
    <SvMark :x="404" :y="128" label="2" :delay="1000" />
    <SvMark :x="540" :y="112" label="3" :delay="1100" />
  </svg>
</template>

<style scoped>
.sv-bar { transform-origin: bottom center !important; }
</style>
