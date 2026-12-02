<script setup lang="ts">
import SvMark from './SvMark.vue'

/**
 * Punto de venta: una tableta de mesa (restaurante) donde se tocan productos,
 * el pedido se arma, el ticket sale de la impresora y el corte de caja se
 * resume solo. Abajo, la tarjeta de cliente del programa de lealtad
 * (anunciado como «Próximamente», con borde punteado y conexión punteada).
 *
 * Ambiente (sólo con .is-live): toques sobre los productos, el ticket que se
 * imprime y sellos que se suman a la tarjeta. Sin movimiento: estado final.
 */
defineProps<{ label: string }>()

const tiles = [
  { x: 34, y: 70, name: 'Café' },
  { x: 100, y: 70, name: 'Jugo' },
  { x: 166, y: 70, name: 'Pan' },
  { x: 34, y: 124, name: 'Molletes' },
  { x: 100, y: 124, name: 'Tacos' },
  { x: 166, y: 124, name: 'Postre' },
]
/* Orden de los toques en el bucle (índices de tiles) */
const taps = [0, 3, 2]
const order = ['Café', 'Molletes', 'Pan', 'Jugo']
const hours = [18, 26, 40, 34, 22, 30, 44]
const stamps = 8
const filled = 6
</script>

<template>
  <svg viewBox="0 0 640 400" role="img" :aria-label="label">
    <defs>
      <clipPath id="pv-paper-clip">
        <rect x="420" y="56" width="116" height="200" />
      </clipPath>
    </defs>

    <!-- Tableta del punto de venta -->
    <g class="sv-par" data-depth="0.4">
      <rect x="12" y="28" width="380" height="236" rx="16" class="sv-box" />
      <rect x="22" y="38" width="360" height="216" rx="9" class="sv-line" />
      <text x="34" y="60" class="sv-cap">Mesa 4</text>
      <text x="240" y="60" class="sv-cap">Pedido</text>

      <g v-for="(t, i) in tiles" :key="t.name" class="sv-pop" :style="{ '--sd': `${180 + i * 60}ms` }">
        <rect :x="t.x" :y="t.y" width="58" height="46" rx="7" :class="taps.includes(i) ? 'sv-box-acc' : 'sv-box'" />
        <rect :x="t.x + 8" :y="t.y + 9" width="14" height="4" rx="2" :class="taps.includes(i) ? 'sv-fill-acc' : 'sv-fill'" />
        <text :x="t.x + 6" :y="t.y + 35" class="pv-tile-t">{{ t.name }}</text>
      </g>
      <!-- Toques (ambiente) -->
      <circle
        v-for="(ti, k) in taps"
        :key="`tap${k}`"
        :cx="tiles[ti].x + 40"
        :cy="tiles[ti].y + 26"
        r="14"
        class="pv-tap"
        :style="{ animationDelay: `${k * 1.6}s` }"
      />

      <g class="sv-pop" style="--sd: 620ms">
        <rect x="34" y="184" width="190" height="34" rx="8" class="sv-fill-acc" />
        <text x="129" y="205.5" text-anchor="middle" class="sv-l sv-on-acc">Cobrar</text>
      </g>
      <text x="34" y="240" class="sv-cap">Comanda enviada a cocina</text>

      <!-- Pedido -->
      <path d="M230 50 V244" class="sv-line" />
      <g v-for="(o, i) in order" :key="o" class="sv-pop" :style="{ '--sd': `${400 + i * 110}ms` }">
        <text x="240" :y="88 + i * 24" class="sv-l-2">{{ o }}</text>
        <rect x="330" :y="81 + i * 24" width="38" height="7" rx="3.5" class="sv-fill-soft" />
      </g>
      <path d="M240 186 H368" class="sv-line" />
      <text x="240" y="210" class="sv-l">Total</text>
      <rect x="318" y="201" width="50" height="10" rx="5" class="sv-fill-acc sv-grow" style="--sd: 900ms" />
    </g>

    <!-- Del botón Cobrar a la impresora -->
    <path d="M392 150 C 404 150, 404 46, 418 46" class="sv-acc sv-draw" pathLength="1" style="--sd: 700ms" />
    <path d="M392 150 C 404 150, 404 46, 418 46" class="sv-flow" />

    <!-- Impresora y ticket -->
    <g class="sv-par" data-depth="1">
      <g clip-path="url(#pv-paper-clip)">
        <g class="pv-paper">
          <path d="M434 56 H522 V226 l-7.3 6 l-7.3 -6 l-7.3 6 l-7.3 -6 l-7.3 6 l-7.3 -6 l-7.3 6 l-7.3 -6 l-7.3 6 l-7.3 -6 l-7.3 6 l-7.3 -6 V56 Z" class="sv-box" />
          <text x="478" y="88" text-anchor="middle" class="pv-tick-t">Mesa 4</text>
          <path d="M444 98 H512" class="sv-faint" />
          <g v-for="r in 4" :key="`tk${r}`">
            <rect x="444" :y="104 + (r - 1) * 16" width="34" height="6" rx="3" class="sv-fill" />
            <rect x="490" :y="104 + (r - 1) * 16" width="22" height="6" rx="3" class="sv-fill-soft" />
          </g>
          <path d="M444 172 H512" class="sv-faint" />
          <rect x="444" y="180" width="30" height="8" rx="4" class="sv-fill" />
          <rect x="484" y="180" width="28" height="8" rx="4" class="sv-fill-acc" />
          <text x="478" y="212" text-anchor="middle" class="pv-tick-t">¡Gracias!</text>
        </g>
      </g>
      <g class="sv-pop" style="--sd: 300ms">
        <rect x="418" y="28" width="120" height="34" rx="8" class="sv-box" />
        <path d="M430 56 H526" class="sv-line" stroke-width="2" />
        <circle cx="526" cy="40" r="3" class="sv-fill-acc" />
        <text x="430" y="45" class="pv-tick-t">Impresora</text>
      </g>
    </g>

    <!-- Corte de caja -->
    <g class="sv-par" data-depth="0.8">
      <g class="sv-pop" style="--sd: 1000ms">
        <rect x="12" y="284" width="300" height="106" rx="10" class="sv-box" />
        <text x="28" y="308" class="sv-l">Corte de caja</text>
        <text x="296" y="308" text-anchor="end" class="sv-cap">Hoy</text>
        <path d="M28 372 H150" class="sv-line" />
        <rect
          v-for="(h, i) in hours"
          :key="`h${i}`"
          :x="30 + i * 17"
          :y="370 - h"
          width="11"
          :height="h"
          rx="2"
          :class="i === hours.length - 1 ? 'sv-fill-acc' : 'sv-fill'"
          class="sv-pop"
          :style="{ '--sd': `${1100 + i * 50}ms` }"
        />
        <text x="172" y="334" class="sv-cap">Ventas</text>
        <rect x="236" y="327" width="60" height="8" rx="4" class="sv-fill" />
        <text x="172" y="356" class="sv-cap">Artículos</text>
        <rect x="236" y="349" width="44" height="8" rx="4" class="sv-fill-soft" />
        <path d="M174 371 l4 4 l8 -8" class="sv-acc" />
        <text x="192" y="377" class="sv-l-2">La caja cuadra</text>
      </g>
    </g>

    <!-- Conexión punteada: la lealtad funcionará con tu punto de venta -->
    <path d="M300 264 C 300 276, 420 272, 420 284" class="sv-faint" />

    <!-- Tarjeta de cliente (Próximamente) -->
    <g class="sv-par" data-depth="1.3">
      <g class="sv-pop" style="--sd: 1250ms">
        <g class="sv-float">
          <rect x="336" y="284" width="292" height="106" rx="12" class="pv-soon-card" />
          <text x="352" y="308" class="sv-l">Tarjeta de cliente</text>
          <rect x="512" y="294" width="96" height="22" rx="11" class="pv-soon-tag" />
          <text x="560" y="309" text-anchor="middle" class="pv-soon-t">Próximamente</text>
          <g v-for="s in stamps" :key="`s${s}`">
            <circle :cx="366 + (s - 1) * 31" cy="340" r="10" class="sv-line" />
            <circle
              v-if="s <= filled"
              :cx="366 + (s - 1) * 31"
              cy="340"
              r="7"
              class="sv-fill-acc"
              :class="s > filled - 2 ? 'pv-stamp' : ''"
              :style="{ animationDelay: `${(s - filled + 1) * 0.9}s` }"
            />
          </g>
          <text x="352" y="376" class="sv-cap">Con cada compra tu cliente junta puntos</text>
        </g>
      </g>
    </g>

    <SvMark :x="384" :y="28" label="1" />
    <SvMark :x="306" :y="284" label="2" :delay="1150" />
    <SvMark :x="628" :y="284" label="3" :delay="1350" />
  </svg>
</template>

<style>
/* Punto de venta (prefijo pv-; global como el resto de diagramas sv-) */
.pv-tile-t { fill: var(--sv-fg-2); font-family: var(--font-sans); font-size: 12px; font-weight: 500; }
.pv-tick-t { fill: var(--sv-fg-2); font-family: var(--font-sans); font-size: 12px; font-weight: 500; }
.pv-soon-card {
  fill: var(--sv-surface);
  stroke: var(--sv-accent);
  stroke-width: 1.2;
  stroke-dasharray: 5 4;
}
.pv-soon-tag { fill: var(--sv-accent-soft); stroke: var(--sv-accent); stroke-width: 1; }
.pv-soon-t { fill: var(--sv-fg); font-family: var(--font-sans); font-size: 11px; font-weight: 600; }

/* Toque sobre un producto */
.pv-tap {
  fill: var(--sv-accent);
  opacity: 0;
  transform-box: fill-box;
  transform-origin: center;
  pointer-events: none;
}
.sv-root.is-live .pv-tap { animation: pv-tap 4.8s ease-out infinite; }
@keyframes pv-tap {
  0% { opacity: 0.35; transform: scale(0.2); }
  14% { opacity: 0; transform: scale(1.4); }
  100% { opacity: 0; transform: scale(1.4); }
}

/* El ticket sale de la impresora, se queda un momento y vuelve a empezar */
.pv-paper { transform-box: view-box; }
.sv-root.is-live .pv-paper { animation: pv-print 7.5s cubic-bezier(0.3, 0.6, 0.3, 1) infinite; }
@keyframes pv-print {
  0% { transform: translateY(-176px); opacity: 1; }
  38% { transform: translateY(0); opacity: 1; }
  86% { transform: translateY(0); opacity: 1; }
  96% { transform: translateY(0); opacity: 0; }
  100% { transform: translateY(-176px); opacity: 0; }
}

/* Sellos que se suman a la tarjeta */
.pv-stamp { transform-box: fill-box; transform-origin: center; }
.sv-root.is-live .pv-stamp { animation: pv-stamp 5.4s var(--ease-out) infinite; }
@keyframes pv-stamp {
  0%, 30% { transform: scale(0); opacity: 0; }
  40% { transform: scale(1.15); opacity: 1; }
  48%, 92% { transform: scale(1); opacity: 1; }
  100% { transform: scale(0); opacity: 0; }
}

@media (prefers-reduced-motion: reduce) {
  .pv-tap { display: none; }
  .pv-paper, .pv-stamp { animation: none !important; transform: none !important; opacity: 1 !important; }
}
</style>
