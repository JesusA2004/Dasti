<script setup lang="ts">
import './visuals.css'
import { useAmbient } from './useAmbient'

/**
 * Software a medida: de hojas sueltas a un solo sistema. A la izquierda,
 * archivos dispersos; a la derecha, el panel donde todo queda ordenado.
 * Interfaz ilustrativa, no corresponde a un cliente.
 */
const { el, paused } = useAmbient()
const roles = [
  { who: 'Dirección', sees: 'Ve todo' },
  { who: 'Ventas', sees: 'Sus clientes' },
  { who: 'Almacén', sees: 'Inventario' },
]
const bars = [44, 60, 36, 70, 54]
</script>

<template>
  <svg ref="el" class="vz" :data-paused="paused" viewBox="0 0 560 420" role="img" aria-label="Ilustración: hojas de cálculo y notas sueltas se convierten en un solo sistema con clientes, reporte semanal automático y permisos por área">
    <!-- Hojas sueltas -->
    <g v-for="(s, i) in [{ x: 26, y: 112, r: -6 }, { x: 46, y: 160, r: 4 }, { x: 30, y: 214, r: -2 }]" :key="i" class="in" :style="{ '--d': `${i * 90}ms` }">
      <g class="float" :style="{ '--fd': `${i * -1.6}s` }">
        <g :transform="`rotate(${s.r} ${s.x + 60} ${s.y + 44})`">
          <rect :x="s.x + 0.5" :y="s.y + 0.5" width="120" height="88" rx="6" class="f-surface s-line" stroke-width="1" />
          <path :d="`M${s.x + 10} ${s.y + 24} H${s.x + 110} M${s.x + 10} ${s.y + 42} H${s.x + 110} M${s.x + 10} ${s.y + 60} H${s.x + 110} M${s.x + 44} ${s.y + 12} V${s.y + 76} M${s.x + 78} ${s.y + 12} V${s.y + 76}`" class="s-hair" stroke-width="1" />
          <rect :x="s.x + 12" :y="s.y + 30" width="26" height="6" rx="2" class="f-skel" />
          <rect :x="s.x + 48" :y="s.y + 48" width="24" height="6" rx="2" class="f-skel" />
        </g>
      </g>
    </g>
    <text x="26" y="342" font-size="11.5" class="f-fg2 in" style="--d: 300ms">Hojas de Excel, correos</text>
    <text x="26" y="358" font-size="11.5" class="f-fg2 in" style="--d: 300ms">y notas sueltas</text>

    <!-- Paso al sistema -->
    <path d="M176 214 H206" class="f-none s-accent flow" stroke-width="1.6" />
    <path d="M202 209 l6 5 l-6 5" class="f-none s-accent in" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" style="--d: 400ms" />

    <!-- Panel -->
    <g class="in" style="--d: 200ms">
      <rect x="216.5" y="30.5" width="323" height="359" rx="12" class="f-surface s-line" stroke-width="1" />
      <path d="M216.5 60.5 H539.5" class="s-hair" stroke-width="1" />
      <circle cx="234" cy="45.5" r="3.5" class="f-skel" />
      <circle cx="246" cy="45.5" r="3.5" class="f-skel" />
      <circle cx="258" cy="45.5" r="3.5" class="f-skel" />
      <text x="378" y="49.5" text-anchor="middle" font-size="10.5" class="f-fg3">tuempresa.mx/sistema</text>

      <text x="234" y="90" font-size="15" class="t-strong f-fg">Todo en un solo lugar</text>
      <rect x="434.5" y="75.5" width="90" height="24" rx="6" class="f-none s-line" stroke-width="1" />
      <text x="479.5" y="91.5" text-anchor="middle" font-size="10.5" class="t-mid f-fg2">Bajar en Excel</text>

      <!-- Clientes -->
      <text x="234" y="122" font-size="11" class="t-mid f-fg">Clientes</text>
      <path d="M234 130.5 H524" class="s-hair" stroke-width="1" />
    </g>
    <rect x="228" y="134" width="302" height="24" rx="5" class="f-accent-soft row-hl" />
    <g class="in" style="--d: 320ms">
      <g v-for="r in 3" :key="r">
        <circle cx="244" :cy="146 + (r - 1) * 26" r="6" class="f-skel" />
        <rect x="258" :y="143 + (r - 1) * 26" :width="[86, 70, 96][r - 1]" height="6" rx="3" class="f-skel" />
        <rect x="390" :y="143 + (r - 1) * 26" :width="[52, 64, 40][r - 1]" height="6" rx="3" class="f-skel-soft" />
      </g>
    </g>

    <!-- Reporte -->
    <g class="in" style="--d: 420ms">
      <rect x="232.5" y="226.5" width="150" height="146" rx="9" class="f-paper" />
      <text x="246" y="248" font-size="11" class="t-mid f-fg">Reporte de la semana</text>
      <text x="246" y="263" font-size="10" class="f-fg3">Se arma solo</text>
      <path d="M246 352.5 H370" class="s-hair" stroke-width="1" />
    </g>
    <rect
      v-for="(h, i) in bars"
      :key="i"
      :x="252 + i * 23"
      :y="352 - h"
      width="14"
      :height="h"
      rx="3"
      class="grow"
      :class="i === 3 ? 'f-accent' : 'f-skel'"
      :style="{ '--d': `${560 + i * 60}ms` }"
    />

    <!-- Permisos -->
    <g class="in" style="--d: 500ms">
      <text x="398" y="248" font-size="11" class="t-mid f-fg">Quién ve qué</text>
      <g v-for="(r, i) in roles" :key="r.who">
        <path :d="`M398 ${262.5 + i * 36} H524`" class="s-hair" stroke-width="1" />
        <text x="398" :y="284 + i * 36" font-size="10.5" class="t-mid f-fg2">{{ r.who }}</text>
        <text x="524" :y="284 + i * 36" text-anchor="end" font-size="10.5" class="f-fg3">{{ r.sees }}</text>
      </g>
    </g>
  </svg>
</template>

<style scoped>
/* El resaltado recorre las filas: alguien está trabajando en el sistema */
.row-hl {
  animation: row-walk 7.5s var(--ease-in-out) infinite;
}
@keyframes row-walk {
  0%, 28% { transform: translate3d(0, 0, 0); }
  33%, 61% { transform: translate3d(0, 26px, 0); }
  66%, 94% { transform: translate3d(0, 52px, 0); }
  100% { transform: translate3d(0, 0, 0); }
}
</style>
