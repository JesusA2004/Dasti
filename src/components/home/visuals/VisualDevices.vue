<script setup lang="ts">
import './visuals.css'
import { useAmbient } from './useAmbient'

/**
 * Equipos y soporte: una computadora que vuelve a ser rápida. La pantalla
 * compara cuánto tarda en encender antes y después del mantenimiento;
 * a la derecha, lo que se le hizo, con las piezas dibujadas.
 */
const { el, paused } = useAmbient()
const done = ['Disco SSD en lugar del anterior', 'Más memoria RAM', 'Limpieza interna', 'Sistema optimizado']
</script>

<template>
  <svg ref="el" class="vz" :data-paused="paused" viewBox="0 0 560 420" role="img" aria-label="Ilustración: una computadora que tarda mucho en encender y, después del cambio a disco SSD, más memoria y mantenimiento, enciende mucho más rápido">
    <!-- Monitor -->
    <g class="in">
      <rect x="20.5" y="40.5" width="300" height="200" rx="12" class="f-surface s-line" stroke-width="1" />
      <rect x="34.5" y="54.5" width="272" height="172" rx="6" class="f-paper" />
      <path d="M150 241 L142 278 H200 L192 241" class="f-surface s-line" stroke-width="1" />
      <path d="M118 278.5 H224" class="s-line" stroke-width="2" stroke-linecap="round" />

      <text x="52" y="84" font-size="12.5" class="t-strong f-fg">Encendiendo tu equipo</text>
      <text x="52" y="122" font-size="11" class="t-mid f-fg2">Antes</text>
      <rect x="52" y="130" width="236" height="10" rx="3" class="f-skel-soft" />
      <text x="52" y="176" font-size="11" class="t-mid f-fg2">Después</text>
      <rect x="52" y="184" width="236" height="10" rx="3" class="f-skel-soft" />
    </g>
    <rect x="52" y="130" width="236" height="10" rx="3" class="f-skel boot boot-slow" />
    <rect x="52" y="184" width="236" height="10" rx="3" class="f-accent boot boot-fast" />
    <text x="288" y="212" text-anchor="end" font-size="10.5" class="f-accent t-mid in" style="--d: 400ms">Lista en mucho menos tiempo</text>

    <!-- Piezas -->
    <g class="in" style="--d: 200ms">
      <g class="float" style="--fd: -1s">
        <rect x="356.5" y="48.5" width="74" height="48" rx="5" class="f-surface s-accent" stroke-width="1.3" />
        <rect x="368" y="60" width="28" height="24" rx="2" class="f-accent-soft" />
        <path d="M404 64 h16 M404 72 h16 M404 80 h10" class="s-line" stroke-width="1.4" />
        <text x="393.5" y="114" text-anchor="middle" font-size="10" class="f-fg3">Disco SSD</text>
      </g>
      <g class="float" style="--fd: -3.5s">
        <rect x="446.5" y="62.5" width="94" height="24" rx="3" class="f-surface s-line" stroke-width="1" />
        <rect v-for="c in 5" :key="c" :x="454 + (c - 1) * 17" y="68" width="11" height="12" rx="1.5" class="f-skel" />
        <path d="M452 86.5 V92 M535 86.5 V92" class="s-line" stroke-width="1" />
        <text x="493.5" y="114" text-anchor="middle" font-size="10" class="f-fg3">Memoria RAM</text>
      </g>
    </g>

    <!-- Lo que se hizo -->
    <g class="in" style="--d: 320ms">
      <text x="356" y="152" font-size="12" class="t-strong f-fg">Lo que hicimos</text>
      <g v-for="(d, i) in done" :key="d">
        <path :d="`M356 ${164.5 + i * 32} H540`" class="s-hair" stroke-width="1" />
        <path :d="`M358 ${181 + i * 32} l3.5 3.5 l7 -7.5`" class="f-none s-accent" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" />
        <text x="378" :y="185 + i * 32" font-size="11" class="f-fg2">{{ d }}</text>
      </g>
    </g>

    <!-- Impresora en red -->
    <g class="in" style="--d: 500ms">
      <rect x="20.5" y="318.5" width="520" height="70" rx="10" class="f-paper" />
      <rect x="40.5" y="338.5" width="46" height="24" rx="4" class="f-surface s-line" stroke-width="1" />
      <rect x="48.5" y="328.5" width="30" height="12" rx="2" class="f-surface s-line" stroke-width="1" />
      <rect x="48.5" y="358.5" width="30" height="14" rx="2" class="f-surface s-line" stroke-width="1" />
      <text x="104" y="348" font-size="11.5" class="t-mid f-fg">Impresoras conectadas</text>
      <text x="104" y="364" font-size="10.5" class="f-fg3">Toda la oficina imprime desde su lugar</text>
    </g>
    <path d="M322 353 H520" class="f-none s-accent flow flow-slow" stroke-width="1.2" opacity="0.6" />
  </svg>
</template>

<style scoped>
.boot {
  transform-box: fill-box;
  transform-origin: 0 50%;
}
/* Antes: tarda casi todo el ciclo. Después: se llena rápido y espera. */
.boot-slow { animation: boot-slow 6s linear infinite; }
.boot-fast { animation: boot-fast 6s var(--ease-out) infinite; }
@keyframes boot-slow {
  0% { transform: scaleX(0); }
  92% { transform: scaleX(1); }
  100% { transform: scaleX(1); }
}
@keyframes boot-fast {
  0% { transform: scaleX(0); }
  22% { transform: scaleX(1); }
  100% { transform: scaleX(1); }
}
</style>
