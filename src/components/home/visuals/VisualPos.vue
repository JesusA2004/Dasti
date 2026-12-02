<script setup lang="ts">
import './visuals.css'
import { useAmbient } from './useAmbient'

/**
 * Punto de venta configurado para el giro (aquí, una ferretería): buscas el
 * artículo por nombre o código, ves cuántos quedan, cobras y sale el ticket;
 * al cerrar, el corte de caja ya está hecho. Abajo, la tarjeta de cliente del
 * programa de lealtad, marcada como «Próximamente» (borde punteado).
 */
const { el, paused } = useAmbient()
const giros = [
  { x: 20, w: 100, label: 'Restaurante' },
  { x: 128, w: 92, label: 'Ferretería', on: true },
  { x: 228, w: 64, label: 'Tienda' },
]
const items = [
  { name: 'Tornillo para madera', stock: 0.82 },
  { name: 'Cinta de aislar', stock: 0.6 },
  { name: 'Brocha de 2 pulgadas', stock: 0.14, low: true },
  { name: 'Pintura vinílica', stock: 0.48 },
]
const stamps = 8
const filled = 6
</script>

<template>
  <svg
    ref="el"
    class="vz vz-pos"
    :data-paused="paused"
    viewBox="0 0 560 420"
    role="img"
    aria-label="Dibujo de un punto de venta para ferretería: buscas el artículo por nombre o código, ves cuántos quedan en existencia, cobras y sale el ticket; el corte de caja se hace al cerrar. Abajo, una tarjeta de cliente que junta sellos, marcada como próximamente"
  >
    <defs>
      <clipPath id="vz-pos-paper">
        <rect x="380" y="92" width="150" height="160" />
      </clipPath>
    </defs>

    <!-- Giro del negocio -->
    <g class="in">
      <g v-for="g in giros" :key="g.label">
        <rect
          :x="g.x + 0.5"
          y="16.5"
          :width="g.w"
          height="26"
          rx="13"
          :class="g.on ? 'f-accent-soft s-accent' : 'f-surface s-line'"
          stroke-width="1"
        />
        <text :x="g.x + g.w / 2" y="34" text-anchor="middle" font-size="11.5" :class="g.on ? 't-mid f-fg' : 'f-fg3'">{{ g.label }}</text>
      </g>
    </g>

    <!-- Pantalla del punto de venta -->
    <g class="in" style="--d: 120ms">
      <rect x="20.5" y="60.5" width="330" height="252" rx="12" class="f-surface s-line" stroke-width="1" />
      <rect x="36.5" y="76.5" width="298" height="30" rx="7" class="f-paper2 s-hair" stroke-width="1" />
      <circle cx="52" cy="91" r="5.5" class="f-none s-fg3" stroke-width="1.3" />
      <path d="M56 95 l4 4" class="f-none s-fg3" stroke-width="1.3" stroke-linecap="round" />
      <text x="68" y="95" font-size="11" class="f-fg3">Busca por nombre o código</text>
      <g class="s-fg3" stroke-width="1.2">
        <path d="M300 84 V98 M303 84 V98 M307 84 V98 M309 84 V98 M313 84 V98 M316 84 V98" />
      </g>
      <!-- Lector: barrido sobre el código -->
      <path d="M296 91 H320" class="s-accent scan-line" stroke-width="1.4" />

      <text x="36" y="128" font-size="10.5" class="f-fg3">Artículo</text>
      <text x="334" y="128" text-anchor="end" font-size="10.5" class="f-fg3">Existencias</text>
    </g>

    <g v-for="(it, i) in items" :key="it.name" class="in" :style="{ '--d': `${260 + i * 110}ms` }">
      <rect v-if="i === 0" x="28.5" :y="136.5 + i * 34" width="314" height="30" rx="6" class="f-accent-soft" />
      <text x="36" :y="156 + i * 34" font-size="11.5" class="t-mid f-fg">{{ it.name }}</text>
      <rect x="262" :y="148 + i * 34" width="72" height="6" rx="3" class="f-skel-soft" />
      <rect x="262" :y="148 + i * 34" :width="72 * it.stock" height="6" rx="3" :class="it.low ? 'f-fg3' : 'f-accent'" />
      <text v-if="it.low" x="254" :y="156 + i * 34" text-anchor="end" font-size="10.5" class="t-mid f-fg2">Quedan pocas</text>
    </g>

    <g class="in" style="--d: 700ms">
      <rect x="36" y="276" width="298" height="26" rx="7" class="f-accent" />
      <text x="185" y="293.5" text-anchor="middle" font-size="12" class="t-strong pos-on-accent">Cobrar</text>
    </g>

    <!-- Cobrar → impresora -->
    <path d="M334 289 C 358 289, 352 76, 372 76" class="f-none s-accent flow" stroke-width="1.5" />

    <!-- Impresora y ticket -->
    <g class="in" style="--d: 400ms">
      <g clip-path="url(#vz-pos-paper)">
        <g class="pos-paper">
          <path d="M400 92 H510 V232 l-9.2 7 l-9.2 -7 l-9.2 7 l-9.2 -7 l-9.2 7 l-9.2 -7 l-9.2 7 l-9.2 -7 l-9.2 7 l-9.2 -7 l-9.2 7 l-9.2 -7 V92 Z" class="f-surface s-line" stroke-width="1" />
          <text x="455" y="118" text-anchor="middle" font-size="11" class="t-mid f-fg2">Ferretería</text>
          <g v-for="r in 4" :key="`tk${r}`">
            <rect x="412" :y="130 + (r - 1) * 15" width="50" height="5" rx="2.5" class="f-skel" />
            <rect x="476" :y="130 + (r - 1) * 15" width="22" height="5" rx="2.5" class="f-skel-soft" />
          </g>
          <path d="M412 196.5 H498" class="s-line" stroke-width="1" stroke-dasharray="3 4" />
          <rect x="412" y="204" width="34" height="7" rx="3.5" class="f-skel" />
          <rect x="466" y="204" width="32" height="7" rx="3.5" class="f-accent" />
        </g>
      </g>
      <rect x="372.5" y="60.5" width="166" height="34" rx="9" class="f-surface s-line" stroke-width="1" />
      <path d="M392 88 H520" class="s-line" stroke-width="2" />
      <text x="386" y="80" font-size="11" class="f-fg3">Sale tu ticket</text>
      <circle cx="522" cy="76" r="3" class="f-accent" />
    </g>

    <!-- Corte de caja -->
    <g class="in" style="--d: 900ms">
      <rect x="372.5" y="262.5" width="166" height="50" rx="10" class="f-surface s-line" stroke-width="1" />
      <path d="M388 288 l4 4 l8 -8" class="f-none s-accent" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" />
      <text x="408" y="284" font-size="11.5" class="t-mid f-fg">Corte de caja</text>
      <text x="408" y="300" font-size="10.5" class="f-fg3">Listo al cerrar</text>
    </g>

    <!-- Lealtad: funcionará con tu punto de venta -->
    <path d="M185 313 V334" class="f-none s-fg3" stroke-width="1.2" stroke-dasharray="3 5" />
    <g class="in" style="--d: 1100ms">
      <g class="float" style="--fd: -2s">
        <rect x="20.5" y="334.5" width="518" height="72" rx="12" class="f-surface s-accent" stroke-width="1.2" stroke-dasharray="5 4" />
        <text x="38" y="362" font-size="12" class="t-mid f-fg">Tarjeta de cliente</text>
        <text x="38" y="384" font-size="10.5" class="f-fg3">Con cada compra junta puntos</text>
        <g v-for="s in stamps" :key="`s${s}`">
          <circle :cx="232 + (s - 1) * 26" cy="370" r="9" class="f-none s-line" stroke-width="1" />
          <circle
            v-if="s <= filled"
            :cx="232 + (s - 1) * 26"
            cy="370"
            r="6"
            class="f-accent"
            :class="s > filled - 2 ? 'pos-stamp' : ''"
            :style="{ animationDelay: `${(s - filled + 1) * 0.9}s` }"
          />
        </g>
        <rect x="444.5" y="358.5" width="82" height="22" rx="11" class="f-accent-soft s-accent" stroke-width="1" />
        <text x="485.5" y="373.5" text-anchor="middle" font-size="10.5" class="t-strong f-fg">Próximamente</text>
      </g>
    </g>
  </svg>
</template>

<style>
/* Punto de venta (home): bucles tranquilos; se pausan con data-paused */
.vz-pos .pos-on-accent { fill: var(--c-paper); }
.vz-pos .scan-line {
  transform-box: fill-box;
  animation: pos-scan 2.6s ease-in-out infinite;
}
.vz-pos .pos-paper {
  transform-box: view-box;
  animation: pos-print 7.5s cubic-bezier(0.3, 0.6, 0.3, 1) infinite;
}
.vz-pos .pos-stamp {
  transform-box: fill-box;
  transform-origin: center;
  animation: pos-stamp 5.4s var(--ease-out) infinite;
}
@keyframes pos-scan {
  0%, 100% { transform: translateY(-6px); opacity: 0.2; }
  50% { transform: translateY(6px); opacity: 1; }
}
@keyframes pos-print {
  0% { transform: translateY(-150px); opacity: 1; }
  38% { transform: translateY(0); opacity: 1; }
  86% { transform: translateY(0); opacity: 1; }
  96% { transform: translateY(0); opacity: 0; }
  100% { transform: translateY(-150px); opacity: 0; }
}
@keyframes pos-stamp {
  0%, 30% { transform: scale(0); opacity: 0; }
  40% { transform: scale(1.15); opacity: 1; }
  48%, 92% { transform: scale(1); opacity: 1; }
  100% { transform: scale(0); opacity: 0; }
}
@media (prefers-reduced-motion: reduce) {
  .vz-pos .scan-line, .vz-pos .pos-paper, .vz-pos .pos-stamp { animation: none !important; transform: none !important; opacity: 1 !important; }
}
</style>
