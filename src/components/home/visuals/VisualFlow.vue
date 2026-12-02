<script setup lang="ts">
import './visuals.css'
import { useAmbient } from './useAmbient'

/**
 * Automatización: un formulario lleno se guarda solo y de ahí salen el aviso,
 * la actualización de otro sistema y el reporte semanal, sin recapturar.
 */
const { el, paused } = useAmbient()
const outputs = [
  { y: 40, title: 'Te llega un aviso', sub: 'Por WhatsApp o correo' },
  { y: 172, title: 'Se actualizan', sub: 'tus otros sistemas' },
  { y: 304, title: 'Cada lunes', sub: 'tu reporte, ya listo' },
]
</script>

<template>
  <svg ref="el" class="vz" :data-paused="paused" viewBox="0 0 560 420" role="img" aria-label="Diagrama de automatización: un cliente llena un formulario, la información se guarda sola en tu sistema y de ahí te llega un aviso, se actualizan tus otros sistemas y cada lunes recibes un reporte">
    <!-- Conectores (fluyen solos) -->
    <g class="f-none s-accent" stroke-width="1.5">
      <path d="M150 210 H196" class="flow" />
      <path v-for="(o, i) in outputs" :key="`p${i}`" :d="`M336 210 C 366 210, 362 ${o.y + 38}, 392 ${o.y + 38}`" class="flow" :style="{ animationDelay: `${i * -0.5}s` }" />
    </g>

    <!-- Formulario -->
    <g class="in">
      <rect x="20.5" y="150.5" width="130" height="120" rx="10" class="f-surface s-line" stroke-width="1" />
      <text x="34" y="174" font-size="11.5" class="t-mid f-fg">Un cliente llena</text>
      <text x="34" y="190" font-size="11.5" class="t-mid f-fg">tu formulario</text>
      <rect x="34.5" y="204.5" width="102" height="16" rx="4" class="f-paper" />
      <rect x="34.5" y="226.5" width="102" height="16" rx="4" class="f-paper" />
      <rect x="34" y="249" width="48" height="13" rx="3" class="f-accent" />
    </g>

    <!-- Se guarda -->
    <g class="in" style="--d: 300ms">
      <rect x="196.5" y="164.5" width="140" height="92" rx="10" class="f-surface s-accent" stroke-width="1.3" />
      <ellipse cx="226" cy="194" rx="14" ry="5" class="f-none s-accent" stroke-width="1.3" />
      <path d="M212 194 V214 a14 5 0 0 0 28 0 V194 M212 204 a14 5 0 0 0 28 0" class="f-none s-accent" stroke-width="1.3" />
      <text x="250" y="198" font-size="11.5" class="t-mid f-fg">Se guarda</text>
      <text x="250" y="214" font-size="11.5" class="t-mid f-fg">solo</text>
      <text x="212" y="242" font-size="10" class="f-fg3">Revisado y sin duplicados</text>
    </g>

    <!-- Resultados -->
    <g v-for="(o, i) in outputs" :key="o.title" class="in" :style="{ '--d': `${500 + i * 140}ms` }">
      <rect x="392.5" :y="o.y + 0.5" width="148" height="76" rx="10" class="f-surface s-line" stroke-width="1" />
      <text x="408" :y="o.y + 33" font-size="11.5" class="t-mid f-fg">{{ o.title }}</text>
      <text x="408" :y="o.y + 51" font-size="10.5" class="f-fg3">{{ o.sub }}</text>
    </g>

    <!-- Nota -->
    <g class="in" style="--d: 1000ms">
      <path d="M20.5 330.5 H336.5" class="s-hair" stroke-width="1" />
      <text x="20" y="360" font-size="12" class="t-mid f-fg">Nadie vuelve a capturar</text>
      <text x="20" y="378" font-size="12" class="t-mid f-fg">lo mismo dos veces.</text>
    </g>
  </svg>
</template>
