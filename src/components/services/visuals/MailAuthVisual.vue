<script setup lang="ts">
import SvMark from './SvMark.vue'

/** Correo corporativo: tu correo se verifica y llega a la bandeja (no a spam); una cuenta por área. */
defineProps<{ label: string }>()
const accounts = ['direccion', 'ventas', 'soporte', 'administracion']
const route = 'M168 62 H232 M296 62 C 336 62, 346 40, 392 40'
</script>

<template>
  <svg viewBox="0 0 560 360" role="img" :aria-label="label">
    <!-- Remitente -->
    <g class="sv-par" data-depth="0.6">
      <rect x="8" y="30" width="160" height="64" rx="8" class="sv-box" />
      <text x="22" y="54" class="sv-cap">Envías desde</text>
      <text x="22" y="76" class="sv-l">ventas@tuempresa.com</text>
    </g>

    <!-- Ruta del correo -->
    <path d="M168 62 H232" class="sv-acc sv-draw" pathLength="1" style="--sd: 150ms" />
    <path d="M296 62 C 336 62, 346 40, 392 40" class="sv-acc sv-draw" pathLength="1" style="--sd: 500ms" />
    <path d="M296 62 C 336 62, 346 92, 392 92" class="sv-faint" />

    <!-- Verificación -->
    <g class="sv-pop" style="--sd: 320ms">
      <path d="M264 34 l26 9 v18 c0 15 -11 24 -26 30 c-15 -6 -26 -15 -26 -30 v-18 z" class="sv-box-acc" />
      <path d="M254 61 l7 7 l13 -14" class="sv-acc" stroke-linecap="round" stroke-linejoin="round" />
    </g>
    <text x="264" y="112" text-anchor="middle" class="sv-cap">Se comprueba</text>
    <text x="264" y="126" text-anchor="middle" class="sv-cap">que eres tú</text>

    <!-- Destinos -->
    <g class="sv-pop sv-par" data-depth="1.1" style="--sd: 800ms">
      <rect x="392" y="20" width="164" height="40" rx="8" class="sv-box-acc" />
      <path d="M404 34 h18 v12 h-18 z M404 35 l9 6 l9 -6" class="sv-acc" stroke-linejoin="round" />
      <text x="430" y="45" class="sv-l">Bandeja de entrada</text>
    </g>
    <g opacity="0.55">
      <rect x="392" y="74" width="164" height="36" rx="8" class="sv-box" />
      <text x="430" y="96" class="sv-l-2">Spam</text>
      <path d="M406 85 l12 12 M418 85 l-12 12" class="sv-line" />
    </g>

    <!-- Sobre en camino (ambiente) -->
    <g class="sv-envelope">
      <rect x="-9" y="-6.5" width="18" height="13" rx="2" class="sv-fill-acc" />
      <path d="M-9 -5.5 l9 6 l9 -6" fill="none" stroke="var(--sv-surface)" stroke-width="1.2" />
      <animateMotion :path="route" dur="4.2s" repeatCount="indefinite" calcMode="spline" keyTimes="0;1" keySplines="0.45 0 0.55 1" />
    </g>

    <!-- Dominio → cuentas por área -->
    <path d="M88 94 V210" class="sv-faint" />
    <rect x="8" y="210" width="160" height="44" rx="8" class="sv-box" />
    <text x="22" y="237" class="sv-l">tuempresa.com</text>
    <path
      d="M168 232 H198 M198 192 V330 M198 192 H230 M198 238 H230 M198 284 H230 M198 330 H230"
      class="sv-line sv-draw"
      pathLength="1"
      style="--sd: 500ms"
    />
    <path d="M168 232 H198 V284 H230" class="sv-flow" />
    <text x="230" y="168" class="sv-cap">Una cuenta para cada área</text>
    <g v-for="(a, i) in accounts" :key="a" class="sv-pop" :style="{ '--sd': `${700 + i * 90}ms` }">
      <rect x="230" :y="176 + i * 46" width="270" height="32" rx="6" class="sv-box" />
      <circle cx="248" :cy="188 + i * 46" r="4" class="sv-line" />
      <path :d="`M241 ${201 + i * 46} c1 -5 13 -5 14 0`" class="sv-line" />
      <text x="264" :y="196 + i * 46" class="sv-l-2">{{ a }}@tuempresa.com</text>
    </g>

    <SvMark :x="160" :y="30" label="1" />
    <SvMark :x="556" :y="20" label="2" :delay="1000" />
    <SvMark :x="500" :y="176" label="3" :delay="1100" />
  </svg>
</template>
