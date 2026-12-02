<script setup lang="ts">
import './visuals.css'
import { useAmbient } from './useAmbient'

/**
 * Asesoría: revisamos lo que hay, lo decimos en palabras simples y lo
 * convertimos en un plan por pasos. Ejemplo ilustrativo.
 */
const { el, paused } = useAmbient()
const areas = [
  { name: 'Correo', note: 'Cuentas gratuitas', tag: 'Primero', to: 0 },
  { name: 'Internet', note: 'Se corta en el almacén', tag: 'Después', to: 1 },
  { name: 'Equipos', note: 'Funcionan bien', tag: 'Está bien', to: -1 },
  { name: 'Respaldos', note: 'No hay copia', tag: 'Primero', to: 0 },
  { name: 'Reportes', note: 'Se hacen a mano', tag: 'Después', to: 2 },
]
const stages = [
  { n: '1', t: 'Correo con tu dominio', s: 'y copia de seguridad', y: 118 },
  { n: '2', t: 'WiFi en todo el espacio', s: 'sin zonas sin señal', y: 216 },
  { n: '3', t: 'Reportes automáticos', s: 'cuando lo anterior esté listo', y: 314 },
]
const rowY = (i: number) => 118 + i * 50
</script>

<template>
  <svg ref="el" class="vz" :data-paused="paused" viewBox="0 0 560 420" role="img" aria-label="Ilustración: revisión de correo, internet, equipos, respaldos y reportes, con lo que hay que atender primero, y un plan en tres pasos">
    <g class="in">
      <text x="20" y="66" font-size="14" class="t-strong f-fg">Lo que encontramos</text>
      <path d="M20 84.5 H296" class="s-hair" stroke-width="1" />
    </g>

    <g v-for="(a, i) in areas" :key="a.name" class="in" :style="{ '--d': `${100 + i * 80}ms` }">
      <text x="20" :y="rowY(i) - 2" font-size="11.5" class="t-mid f-fg">{{ a.name }}</text>
      <text x="20" :y="rowY(i) + 14" font-size="10.5" class="f-fg3">{{ a.note }}</text>
      <rect
        x="212.5"
        :y="rowY(i) - 11.5"
        width="70"
        height="22"
        rx="6"
        :class="a.tag === 'Primero' ? 'f-accent-soft s-accent' : 'f-none s-line'"
        stroke-width="1"
      />
      <text x="247.5" :y="rowY(i) + 3.5" text-anchor="middle" font-size="10" :class="a.tag === 'Primero' ? 'f-accent t-mid' : 'f-fg2'">{{ a.tag }}</text>
    </g>

    <!-- Del hallazgo al plan -->
    <g class="f-none s-accent" stroke-width="1.2">
      <template v-for="(a, i) in areas" :key="`l${i}`">
        <path
          v-if="a.to >= 0"
          :d="`M284 ${rowY(i)} C 316 ${rowY(i)}, 316 ${stages[a.to].y}, 346 ${stages[a.to].y}`"
          class="flow flow-slow"
          :style="{ animationDelay: `${i * -0.6}s` }"
        />
      </template>
    </g>

    <g class="in" style="--d: 500ms">
      <text x="352" y="66" font-size="14" class="t-strong f-fg">El plan</text>
      <path d="M352 84.5 H540" class="s-hair" stroke-width="1" />
    </g>

    <g v-for="(s, i) in stages" :key="s.n" class="in" :style="{ '--d': `${700 + i * 140}ms` }">
      <rect x="352.5" :y="s.y - 30.5" width="188" height="61" rx="9" class="f-surface s-line" stroke-width="1" />
      <text x="366" :y="s.y + 5" font-size="15" class="t-mono t-strong f-accent">{{ s.n }}</text>
      <text x="386" :y="s.y - 2" font-size="11.5" class="t-mid f-fg">{{ s.t }}</text>
      <text x="386" :y="s.y + 14" font-size="10" class="f-fg3">{{ s.s }}</text>
    </g>
  </svg>
</template>
