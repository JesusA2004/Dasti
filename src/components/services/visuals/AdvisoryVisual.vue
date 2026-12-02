<script setup lang="ts">
import SvMark from './SvMark.vue'

/** Asesoría: de una tecnología desordenada a un plan ordenado, en cuatro pasos. */
defineProps<{ label: string }>()
const scattered = [
  { x: 14, y: 58, r: -14 }, { x: 50, y: 46, r: 9 }, { x: 30, y: 92, r: 22 },
  { x: 70, y: 84, r: -8 }, { x: 12, y: 128, r: 6 }, { x: 54, y: 124, r: -20 }, { x: 88, y: 52, r: 30 },
]
const steps = [
  { x: 146, name: 'Revisar', above: true },
  { x: 196, name: 'Detectar', above: false },
  { x: 246, name: 'Priorizar', above: true },
  { x: 296, name: 'Orientar', above: false },
]
</script>

<template>
  <svg viewBox="0 0 420 210" role="img" :aria-label="label">
    <!-- Hoy: piezas sueltas que se mueven solas -->
    <g class="sv-par" data-depth="1.2">
      <g v-for="(s, i) in scattered" :key="i" :transform="`rotate(${s.r} ${s.x + 10} ${s.y + 10})`">
        <rect :x="s.x" :y="s.y" width="20" height="20" rx="4" class="sv-box sv-drift" :style="{ '--ad': `${i * -0.9}s` }" />
      </g>
    </g>
    <text x="12" y="182" class="sv-l">Hoy</text>
    <text x="12" y="198" class="sv-cap">cada cosa por su lado</text>

    <!-- Ruta -->
    <path d="M118 104 H330" class="sv-acc sv-draw" pathLength="1" style="--sd: 200ms" />
    <path d="M118 104 H330" class="sv-flow" />
    <g v-for="(s, i) in steps" :key="s.name" class="sv-pop" :style="{ '--sd': `${400 + i * 180}ms` }">
      <circle :cx="s.x" cy="104" r="12" class="sv-box" style="stroke: var(--sv-accent)" />
      <text :x="s.x" y="108.5" text-anchor="middle" class="sv-l sv-t-acc" style="font-size: 12px">{{ i + 1 }}</text>
      <path :d="s.above ? `M${s.x} 92 V78` : `M${s.x} 116 V130`" class="sv-line" />
      <text :x="s.x" :y="s.above ? 70 : 146" text-anchor="middle" class="sv-l">{{ s.name }}</text>
    </g>

    <!-- Plan -->
    <g class="sv-par" data-depth="0.5">
      <g v-for="r in 3" :key="`r${r}`">
        <rect
          v-for="c in 3"
          :key="`c${c}`"
          :x="320 + c * 24"
          :y="46 + r * 24"
          width="20"
          height="20"
          rx="4"
          :class="r === 1 ? 'sv-box-acc' : 'sv-box'"
          class="sv-pop"
          :style="{ '--sd': `${1100 + (r * 3 + c) * 40}ms` }"
        />
      </g>
    </g>
    <text x="344" y="182" class="sv-l">Tu plan</text>
    <text x="344" y="198" class="sv-cap">en orden</text>

    <SvMark :x="188" :y="64" label="1" :delay="700" />
    <SvMark :x="238" :y="142" label="2" :delay="900" />
    <SvMark :x="338" :y="58" label="3" :delay="1500" />
  </svg>
</template>
