<script setup lang="ts">
/**
 * Motivo gráfico de un aliado contable (libro mayor): renglones y columnas
 * en trazo fino con el color de acento del aliado. Sustituye a las
 * fotografías de stock. Decorativo (aria-hidden). Los renglones se trazan una
 * vez al montar (stroke-dashoffset); con movimiento reducido quedan fijos.
 */
withDefaults(defineProps<{ accent: string; rows?: number }>(), { rows: 14 })
</script>

<template>
  <svg class="ledger" viewBox="0 0 600 420" preserveAspectRatio="xMaxYMid slice" aria-hidden="true" focusable="false">
    <g :stroke="accent" fill="none">
      <path
        v-for="r in rows"
        :key="r"
        :d="`M0 ${r * 30}H600`"
        pathLength="1"
        class="lg-row"
        :style="{ '--d': `${r * 45}ms` }"
        stroke-width="0.8"
        :stroke-opacity="r % 4 === 0 ? 0.55 : 0.22"
      />
      <path d="M380 0V420M470 0V420" stroke-width="0.8" stroke-opacity="0.35" />
      <path d="M383 0V420" stroke-width="0.8" stroke-opacity="0.2" />
    </g>
  </svg>
</template>

<style scoped>
.ledger {
  display: block;
  width: 100%;
  height: 100%;
}
.lg-row {
  stroke-dasharray: 1;
  stroke-dashoffset: 1;
  animation: lg-draw 1.4s var(--ease-out) forwards;
  animation-delay: var(--d, 0ms);
}
@keyframes lg-draw { to { stroke-dashoffset: 0; } }
</style>
