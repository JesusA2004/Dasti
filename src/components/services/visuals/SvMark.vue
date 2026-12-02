<script setup lang="ts">
/** Marcador de anotación (A, B, C) dentro de un diagrama; se explica en la leyenda HTML. */
defineProps<{ x: number; y: number; label: string; delay?: number }>()
</script>

<template>
  <g :transform="`translate(${x} ${y})`">
    <g class="sv-pop" :style="{ '--sd': `${delay ?? 900}ms` }">
      <rect x="-9" y="-9" width="18" height="18" rx="4" class="sv-mark" />
      <text x="0" y="0.5" text-anchor="middle" dominant-baseline="middle" class="sv-mark-t">{{ label }}</text>
    </g>
  </g>
</template>
