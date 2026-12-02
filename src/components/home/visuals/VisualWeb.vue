<script setup lang="ts">
import './visuals.css'
import { useAmbient } from './useAmbient'

/**
 * Sitio web responsivo: el mismo sitio reacomodado en computadora, tablet y
 * celular, con el formulario de contacto como objetivo.
 */
const { el, paused } = useAmbient()
</script>

<template>
  <svg ref="el" class="vz" :data-paused="paused" viewBox="0 0 560 420" role="img" aria-label="Ilustración de un sitio web que se acomoda a computadora, tablet y celular, con formulario de contacto">
    <!-- Computadora -->
    <g class="in">
      <g class="float" style="--fd: 0s">
        <rect x="20.5" y="50.5" width="300" height="214" rx="10" class="f-surface s-line" stroke-width="1" />
        <path d="M20.5 70.5 H320.5" class="s-hair" stroke-width="1" />
        <circle cx="34" cy="60.5" r="3" class="f-skel" />
        <circle cx="44" cy="60.5" r="3" class="f-skel" />
        <circle cx="54" cy="60.5" r="3" class="f-skel" />
        <rect x="34" y="82" width="34" height="8" rx="2" class="f-fg" />
        <rect x="196" y="84" width="22" height="4" rx="2" class="f-skel" />
        <rect x="226" y="84" width="22" height="4" rx="2" class="f-skel" />
        <rect x="256" y="84" width="22" height="4" rx="2" class="f-skel" />
        <rect x="286" y="80" width="22" height="12" rx="3" class="f-accent" />
        <rect x="34" y="110" width="150" height="11" rx="2" class="f-fg" />
        <rect x="34" y="126" width="110" height="11" rx="2" class="f-fg" />
        <rect x="34" y="146" width="130" height="4" rx="2" class="f-skel" />
        <rect x="34" y="154" width="112" height="4" rx="2" class="f-skel" />
        <rect x="34" y="168" width="46" height="14" rx="3" class="f-accent" />
        <rect x="198.5" y="106.5" width="108" height="78" rx="6" class="f-paper" />
        <path d="M210 172 l22 -24 l16 14 l12 -10 l34 20" class="s-line f-none" stroke-width="1.2" />
        <g v-for="i in 3" :key="`dc${i}`">
          <rect :x="34 + (i - 1) * 92" y="200" width="84" height="50" rx="5" class="f-paper" />
          <rect :x="42 + (i - 1) * 92" y="210" width="16" height="16" rx="4" class="f-skel" />
          <rect :x="42 + (i - 1) * 92" y="234" width="52" height="4" rx="2" class="f-skel" />
        </g>
      </g>
    </g>

    <!-- Tablet -->
    <g class="in" style="--d: 120ms">
      <g class="float" style="--fd: -2s">
        <rect x="342.5" y="70.5" width="128" height="194" rx="10" class="f-surface s-line" stroke-width="1" />
        <rect x="354" y="84" width="26" height="7" rx="2" class="f-fg" />
        <rect x="440" y="83" width="18" height="10" rx="3" class="f-accent" />
        <rect x="354" y="106" width="96" height="9" rx="2" class="f-fg" />
        <rect x="354" y="119" width="70" height="9" rx="2" class="f-fg" />
        <rect x="354" y="136" width="90" height="4" rx="2" class="f-skel" />
        <rect x="354" y="148" width="38" height="12" rx="3" class="f-accent" />
        <g v-for="i in 2" :key="`tc${i}`">
          <rect :x="354 + (i - 1) * 54" y="172" width="50" height="40" rx="5" class="f-paper" />
          <rect :x="360 + (i - 1) * 54" y="180" width="12" height="12" rx="3" class="f-skel" />
        </g>
        <rect x="354" y="218" width="104" height="34" rx="5" class="f-paper" />
      </g>
    </g>

    <!-- Celular -->
    <g class="in" style="--d: 240ms">
      <g class="float" style="--fd: -4s">
        <rect x="486.5" y="118.5" width="62" height="146" rx="10" class="f-surface s-line" stroke-width="1" />
        <rect x="507" y="124" width="20" height="3" rx="1.5" class="f-skel" />
        <rect x="495" y="136" width="16" height="6" rx="2" class="f-fg" />
        <path d="M530 137 h10 M530 140.5 h10 M530 144 h10" class="s-fg3" stroke-width="1.2" />
        <rect x="495" y="154" width="44" height="7" rx="2" class="f-fg" />
        <rect x="495" y="165" width="32" height="7" rx="2" class="f-fg" />
        <rect x="495" y="178" width="44" height="10" rx="3" class="f-accent" />
        <rect x="495" y="196" width="44" height="26" rx="4" class="f-paper" />
        <rect x="495" y="228" width="44" height="26" rx="4" class="f-paper" />
      </g>
    </g>

    <!-- Nombres de pantalla -->
    <g class="in" style="--d: 360ms">
      <path d="M20.5 288 V296 M320.5 288 V296 M20.5 292 H320.5" class="s-line" stroke-width="1" />
      <text x="170.5" y="314" text-anchor="middle" font-size="11.5" class="f-fg2">Computadora</text>
      <path d="M342.5 288 V296 M470.5 288 V296 M342.5 292 H470.5" class="s-line" stroke-width="1" />
      <text x="406.5" y="314" text-anchor="middle" font-size="11.5" class="f-fg2">Tablet</text>
      <path d="M486.5 288 V296 M548.5 288 V296 M486.5 292 H548.5" class="s-line" stroke-width="1" />
      <text x="517.5" y="314" text-anchor="middle" font-size="11.5" class="f-fg2">Celular</text>
    </g>

    <!-- Formulario -->
    <g class="in" style="--d: 480ms">
      <rect x="20.5" y="340.5" width="528" height="58" rx="10" class="f-paper" />
      <text x="36" y="366" font-size="11.5" class="t-mid f-fg">Tus clientes te escriben</text>
      <text x="36" y="382" font-size="10.5" class="f-fg3">desde cualquier pantalla</text>
      <rect x="206.5" y="357.5" width="110" height="24" rx="5" class="f-surface s-line" stroke-width="1" />
      <text x="216" y="373.5" font-size="10" class="f-fg3">Tu nombre</text>
      <rect x="324.5" y="357.5" width="110" height="24" rx="5" class="f-surface s-line" stroke-width="1" />
      <text x="334" y="373.5" font-size="10" class="f-fg3">Tu mensaje</text>
      <rect x="444" y="357" width="92" height="25" rx="5" class="f-accent" />
      <text x="490" y="373.5" text-anchor="middle" font-size="10.5" class="t-mid" fill="#fff">Enviar</text>
    </g>
  </svg>
</template>
