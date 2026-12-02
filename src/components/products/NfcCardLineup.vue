<script setup lang="ts">
import { computed } from 'vue'
import { catalogModelsFor } from '@/data/nfcCatalog'

/**
 * Tarjetas de un paquete, como se ven en el mostrador: una por cada tarjeta
 * que incluye el paquete (2, 4, 6…), cada una parada en su soporte de madera
 * (igual que en las fotos reales de DASTI) y con un diseño distinto del
 * catálogo. La del paquete (`lead`) va al centro y al frente.
 * Al pasar el cursor por el paquete, las tarjetas se abren un poco.
 */
const props = withDefaults(defineProps<{ count: number; lead?: string; max?: number }>(), { max: 6 })

/* Diseños variados del catálogo para acompañar a la principal */
const pool = ['whatsapp-01', 'google-maps-01', 'wifi-01', 'instagram-01', 'tiktok-01', 'facebook-01', 'menu-digital-01', 'sitio-web-01']
const all = catalogModelsFor('all')
const designs = computed(() => {
  const srcs = pool.map((id) => all.find((m) => m.id === id)?.texture).filter((s): s is string => !!s)
  const rest = srcs.filter((s) => s !== props.lead)
  return props.lead ? [props.lead, ...rest] : rest
})

const n = computed(() => Math.max(1, Math.min(props.max, props.count || 1)))

/* Tamaño según cuántas son: una sola se ve grande; seis, en abanico */
const size = computed(() => ({ 1: 6.4, 2: 5.4, 3: 4.9, 4: 4.5, 5: 4.1, 6: 3.8 })[n.value] ?? 3.8)

/* Orden en el mostrador: la principal al centro, las demás alternando a los lados */
const cards = computed(() => {
  const count = n.value
  const slots = Array.from({ length: count }, (_, i) => i - (count - 1) / 2)
  // posiciones ordenadas de centro hacia afuera
  const byCenter = [...slots].sort((a, b) => Math.abs(a) - Math.abs(b) || a - b)
  const step = count <= 2 ? 1.08 : count <= 4 ? 0.8 : 0.7
  return byCenter.map((d, i) => ({
    src: designs.value[i % designs.value.length]!,
    d,
    style: {
      '--x': `${d * step * size.value}rem`,
      '--s': String(1 - Math.min(0.16, Math.abs(d) * 0.07)),
      '--r': `${d * 2.2}deg`,
      '--y': `${Math.abs(d) * 0.28}rem`,
      '--o': `${d * 0.5}rem`,
      '--i': String(i),
      zIndex: String(20 - Math.round(Math.abs(d) * 2)),
    },
  }))
})
</script>

<template>
  <div class="lineup" :style="{ '--w': `${size}rem` }" aria-hidden="true">
    <div v-for="c in cards" :key="`${c.d}-${c.src}`" class="lineup__item" :style="c.style">
      <img :src="c.src" alt="" class="lineup__card" width="320" height="512" loading="lazy" decoding="async" />
      <span class="lineup__stand"><span class="lineup__slot" /></span>
    </div>
    <span class="lineup__shadow" />
  </div>
</template>

<style scoped>
.lineup {
  position: relative;
  width: 100%;
  height: calc(var(--w) * 1.6 + 1.6rem);
}
.lineup__item {
  position: absolute;
  left: 50%;
  bottom: 0.9rem;
  width: var(--w);
  margin-left: calc(var(--w) / -2);
  transform: translateX(var(--x)) translateY(var(--y)) scale(var(--s)) rotate(var(--r));
  transform-origin: 50% 100%;
  transition: transform 0.55s var(--ease-out, cubic-bezier(0.22, 1, 0.36, 1));
  transition-delay: calc(var(--i) * 25ms);
}
/* Tarjeta: entra un poco en la ranura del soporte */
.lineup__card {
  display: block;
  width: 100%;
  aspect-ratio: 5 / 8;
  object-fit: cover;
  border-radius: calc(var(--w) * 0.07);
  box-shadow: 0 10px 22px -10px rgba(15, 27, 51, 0.45), 0 1px 0 rgba(255, 255, 255, 0.4) inset;
  margin-bottom: calc(var(--w) * -0.22);
  position: relative;
}
/* Soporte de madera barnizada (como en las fotos del producto) */
.lineup__stand {
  position: relative;
  display: block;
  height: calc(var(--w) * 0.34);
  margin-inline: calc(var(--w) * -0.07);
  border-radius: calc(var(--w) * 0.05);
  background:
    repeating-linear-gradient(176deg, rgba(90, 40, 10, 0) 0 5px, rgba(90, 40, 10, 0.16) 5px 6px, rgba(90, 40, 10, 0) 6px 11px),
    linear-gradient(180deg, #D88A45 0%, #B8652A 38%, #9A4E1C 100%);
  box-shadow:
    0 1.5px 0 rgba(255, 214, 170, 0.55) inset,
    0 -2px 0 rgba(70, 30, 8, 0.25) inset,
    0 8px 14px -8px rgba(60, 25, 5, 0.55);
}
/* Cara frontal más clara: el canto del bloque */
.lineup__stand::after {
  content: '';
  position: absolute;
  inset: 34% 0 0;
  border-radius: 0 0 calc(var(--w) * 0.05) calc(var(--w) * 0.05);
  background: linear-gradient(180deg, rgba(255, 210, 160, 0.2), rgba(60, 25, 5, 0.12));
}
.lineup__slot {
  position: absolute;
  left: 8%;
  right: 8%;
  top: 14%;
  height: 2px;
  border-radius: 2px;
  background: rgba(60, 25, 5, 0.45);
}
.lineup__shadow {
  position: absolute;
  left: 12%;
  right: 12%;
  bottom: 0.35rem;
  height: 0.9rem;
  border-radius: 50%;
  background: radial-gradient(closest-side, rgba(15, 27, 51, 0.22), transparent);
  z-index: 0;
}

/* Al pasar por el paquete, el abanico se abre */
:global(.pkg:hover .lineup__item),
:global(.pkg:focus-within .lineup__item) {
  transform: translateX(calc(var(--x) + var(--o))) translateY(calc(var(--y) - 0.3rem)) scale(var(--s)) rotate(calc(var(--r) * 1.6));
}

:root[data-theme='dark'] .lineup__card { box-shadow: 0 12px 24px -10px rgba(0, 0, 0, 0.7); }
:root[data-theme='dark'] .lineup__shadow { background: radial-gradient(closest-side, rgba(0, 0, 0, 0.45), transparent); }

@media (prefers-reduced-motion: reduce) {
  .lineup__item { transition: none; }
}
</style>
