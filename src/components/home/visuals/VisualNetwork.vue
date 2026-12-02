<script setup lang="ts">
import { useId } from 'vue'
import './visuals.css'
import { useAmbient } from './useAmbient'

/**
 * Red e internet en toda la oficina: el internet entra por el módem, se
 * reparte con varios puntos de WiFi que funcionan como una sola red, y una
 * persona recorre el espacio sin que la señal se corte (sistema mesh).
 */
const { el, paused } = useAmbient()
const clip = `vz-plan-${useId()}`
const aps = [
  { x: 255, y: 112 },
  { x: 448, y: 112 },
  { x: 350, y: 300 },
]
</script>

<template>
  <svg ref="el" class="vz" :data-paused="paused" viewBox="0 0 560 420" role="img" aria-label="Diagrama: el internet entra por el módem y se reparte con tres puntos de WiFi que cubren recepción, oficinas y almacén como una sola red; una persona camina por la oficina y la señal no se corta">
    <defs>
      <clipPath :id="clip">
        <rect x="160" y="24" width="380" height="372" rx="8" />
      </clipPath>
    </defs>

    <!-- Entrada de internet -->
    <g class="in">
      <text x="20" y="96" font-size="11" class="f-fg3">Llega el internet</text>
      <rect x="20.5" y="108.5" width="110" height="52" rx="9" class="f-surface s-line" stroke-width="1" />
      <text x="34" y="130" font-size="11.5" class="t-mid f-fg">Módem</text>
      <text x="34" y="147" font-size="10" class="f-fg3">y protección</text>
      <rect x="20.5" y="270.5" width="120" height="58" rx="9" class="f-paper" />
      <text x="32" y="293" font-size="10.5" class="t-mid f-fg2">WiFi aparte</text>
      <text x="32" y="309" font-size="10.5" class="f-fg3">para visitas</text>
    </g>

    <!-- Plano -->
    <g class="in" style="--d: 120ms">
      <rect x="160.5" y="24.5" width="379" height="371" rx="8" class="f-surface s-line" stroke-width="1" />
    </g>
    <g :clip-path="`url(#${clip})`">
      <circle v-for="(ap, i) in aps" :key="`c${i}`" :cx="ap.x" :cy="ap.y" r="104" class="f-accent-soft breathe" :style="{ '--fd': `${i * -1.6}s` }" />
    </g>
    <g class="in" style="--d: 160ms">
      <path d="M350 24 V112 M350 146 V200 M160 200 H226 M268 200 H414 M456 200 H540" class="s-line" stroke-width="2" />
      <text x="174" y="46" font-size="11" class="t-mid f-fg2">Recepción</text>
      <text x="364" y="46" font-size="11" class="t-mid f-fg2">Oficinas</text>
      <text x="174" y="222" font-size="11" class="t-mid f-fg2">Almacén</text>
    </g>

    <!-- Cable al primer punto + enlaces entre puntos -->
    <path d="M130.5 134 H190 a12 12 0 0 1 12 -12 H243" class="f-none s-accent flow flow-slow" stroke-width="1.4" />
    <path d="M268 112 H435 M262 124 L342 288 M440 124 L358 288" class="f-none s-accent flow flow-slow" stroke-width="1" opacity="0.45" />

    <!-- Puntos de WiFi -->
    <g v-for="(ap, i) in aps" :key="`ap${i}`" class="in" :style="{ '--d': `${300 + i * 110}ms` }">
      <circle :cx="ap.x" :cy="ap.y" r="12" class="f-surface s-accent" stroke-width="1.4" />
      <path
        :d="`M${ap.x - 5} ${ap.y - 1} a7 7 0 0 1 10 0 M${ap.x - 2.6} ${ap.y + 1.8} a3.6 3.6 0 0 1 5.2 0`"
        class="f-none s-accent"
        stroke-width="1.4"
        stroke-linecap="round"
      />
      <circle :cx="ap.x" :cy="ap.y + 4.6" r="1.3" class="f-accent" />
    </g>

    <!-- Recorrido de una persona -->
    <g class="walker">
      <circle r="9" class="f-surface s-fg3" stroke-width="1.2" />
      <rect x="-3.5" y="-5.5" width="7" height="11" rx="1.6" class="f-fg" />
    </g>

    <g class="in" style="--d: 600ms">
      <rect x="302.5" y="344.5" width="226" height="40" rx="8" class="f-paper" />
      <text x="316" y="361" font-size="10.5" class="t-mid f-fg">Caminas por la oficina</text>
      <text x="316" y="375" font-size="10.5" class="f-fg3">y la señal no se corta</text>
    </g>
  </svg>
</template>

<style scoped>
.walker {
  transform: translate(205px, 160px);
  animation: walk 14s linear infinite;
}
@keyframes walk {
  0% { transform: translate(205px, 160px); }
  20% { transform: translate(350px, 130px); }
  36% { transform: translate(470px, 166px); }
  58% { transform: translate(398px, 330px); }
  76% { transform: translate(250px, 300px); }
  88% { transform: translate(247px, 200px); }
  100% { transform: translate(205px, 160px); }
}
</style>
