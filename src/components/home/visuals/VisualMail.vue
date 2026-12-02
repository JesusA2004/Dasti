<script setup lang="ts">
import './visuals.css'
import { useAmbient } from './useAmbient'

/**
 * Correo con dominio propio: el mensaje sale de tu cuenta, se comprueba que
 * de verdad es de tu empresa (SPF, DKIM y DMARC) y llega a la bandeja de
 * entrada; quien intenta hacerse pasar por ti es bloqueado.
 */
const { el, paused } = useAmbient()
const inbox = [
  { from: 'ventas@tuempresa.mx', subj: 'Tu cotización', hl: true },
  { from: 'Proveedor', subj: 'Factura de octubre', hl: false },
  { from: 'Cliente', subj: 'Gracias por la entrega', hl: false },
]
</script>

<template>
  <svg ref="el" class="vz" :data-paused="paused" viewBox="0 0 560 420" role="img" aria-label="Diagrama: el correo sale de tu cuenta con dominio propio, se comprueba que es de tu empresa y llega a la bandeja de entrada del cliente, no a spam. Un correo que se hace pasar por tu empresa se bloquea">
    <!-- Recorrido -->
    <path d="M160 150 H214" class="f-none s-accent flow" stroke-width="1.6" />
    <path d="M346 150 H392" class="f-none s-accent flow" stroke-width="1.6" />
    <path d="M160 330 H280 V262" class="f-none s-fg3" stroke-width="1.2" stroke-dasharray="3 6" />

    <!-- Tú escribes -->
    <g class="in">
      <rect x="20.5" y="96.5" width="140" height="108" rx="10" class="f-surface s-line" stroke-width="1" />
      <text x="34" y="122" font-size="11" class="f-fg3">Tú escribes desde</text>
      <text x="34" y="140" font-size="11.5" class="t-mid f-fg">ventas@</text>
      <text x="34" y="156" font-size="11.5" class="t-mid f-fg">tuempresa.mx</text>
      <rect x="34.5" y="170.5" width="24" height="17" rx="3" class="f-none s-accent" stroke-width="1.3" />
      <path d="M35 171.5 l11.5 9 l11.5 -9" class="f-none s-accent" stroke-width="1.3" stroke-linejoin="round" />
    </g>

    <!-- Comprobación -->
    <g class="in" style="--d: 200ms">
      <rect x="214.5" y="70.5" width="132" height="190" rx="12" class="f-surface s-line" stroke-width="1" />
      <path d="M280 92 l26 10 v20 c0 20 -12 32 -26 38 c-14 -6 -26 -18 -26 -38 v-20 z" class="f-accent-soft s-accent" stroke-width="1.4" stroke-linejoin="round" />
      <path d="M268 126 l8 8 l16 -17" class="f-none s-accent" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" />
      <text x="280" y="190" text-anchor="middle" font-size="11.5" class="t-mid f-fg">Se comprueba</text>
      <text x="280" y="206" text-anchor="middle" font-size="11.5" class="t-mid f-fg">que es tuyo</text>
      <text x="280" y="234" text-anchor="middle" font-size="9.5" class="f-fg3">Registros SPF, DKIM</text>
      <text x="280" y="247" text-anchor="middle" font-size="9.5" class="f-fg3">y DMARC del dominio</text>
    </g>

    <!-- Bandeja -->
    <g class="in" style="--d: 400ms">
      <rect x="392.5" y="70.5" width="148" height="190" rx="12" class="f-surface s-line" stroke-width="1" />
      <text x="406" y="94" font-size="11.5" class="t-mid f-fg">Bandeja de entrada</text>
      <path d="M392.5 106.5 H540.5" class="s-hair" stroke-width="1" />
      <g v-for="(m, i) in inbox" :key="m.subj">
        <rect v-if="m.hl" x="398" :y="112 + i * 48" width="137" height="42" rx="6" class="f-accent-soft" />
        <text x="408" :y="130 + i * 48" font-size="10" class="t-mid f-fg">{{ m.from }}</text>
        <text x="408" :y="145 + i * 48" font-size="10" class="f-fg3">{{ m.subj }}</text>
      </g>
    </g>
    <text x="466.5" y="284" text-anchor="middle" font-size="10.5" class="f-fg2 in" style="--d: 600ms">Llega aquí, no a spam</text>

    <!-- Sobre en camino -->
    <g class="letter">
      <rect x="-9" y="-6.5" width="18" height="13" rx="2" class="f-surface s-accent" stroke-width="1.3" />
      <path d="M-8.5 -6 l8.5 6.5 l8.5 -6.5" class="f-none s-accent" stroke-width="1.2" stroke-linejoin="round" />
    </g>

    <!-- Suplantación -->
    <g class="in" style="--d: 500ms">
      <rect x="20.5" y="298.5" width="140" height="64" rx="10" class="f-paper" />
      <text x="34" y="322" font-size="10.5" class="f-fg3">Alguien se hace</text>
      <text x="34" y="337" font-size="10.5" class="f-fg3">pasar por tu empresa</text>
      <text x="34" y="352" font-size="10" class="f-fg3">ventas@tuempresa-mx.co</text>
    </g>
    <g class="in" style="--d: 700ms">
      <rect x="296.5" y="310.5" width="168" height="40" rx="8" class="f-surface s-line" stroke-width="1" />
      <circle cx="316" cy="330.5" r="8" class="f-none s-fg3" stroke-width="1.3" />
      <path d="M310.5 336 l11 -11" class="s-fg3" stroke-width="1.3" />
      <text x="332" y="334.5" font-size="11" class="t-mid f-fg2">Ese correo se bloquea</text>
      <path d="M280 330 H296" class="s-fg3" stroke-width="1.2" stroke-dasharray="3 6" />
    </g>
  </svg>
</template>

<style scoped>
/* Un sobre viaja de tu cuenta a la bandeja pasando por la comprobación */
.letter {
  animation: letter-go 4.2s var(--ease-in-out) infinite;
  transform: translate(466px, 196px);
}
@keyframes letter-go {
  0% { transform: translate(160px, 150px); opacity: 0; }
  8% { opacity: 1; }
  30% { transform: translate(214px, 150px); opacity: 1; }
  36% { opacity: 0; transform: translate(222px, 150px); }
  58% { opacity: 0; transform: translate(338px, 150px); }
  64% { opacity: 1; transform: translate(346px, 150px); }
  88% { transform: translate(392px, 150px); opacity: 1; }
  100% { transform: translate(400px, 150px); opacity: 0; }
}
</style>
