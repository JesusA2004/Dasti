<script setup lang="ts">
/** Palomita que se dibuja (confirmación breve). Con movimiento reducido aparece completa. */
withDefaults(defineProps<{ size?: number }>(), { size: 20 })
</script>

<template>
  <svg class="check" :width="size" :height="size" viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <circle class="check__ring" cx="12" cy="12" r="10.5" stroke="currentColor" stroke-width="1.6" />
    <path class="check__tick" d="M7.2 12.4l3.2 3.1 6.4-6.8" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" />
  </svg>
</template>

<style scoped>
.check__ring { stroke-dasharray: 66; stroke-dashoffset: 66; animation: draw 0.45s var(--ease-out) forwards; }
.check__tick { stroke-dasharray: 16; stroke-dashoffset: 16; animation: draw 0.3s var(--ease-out) 0.32s forwards; }
@keyframes draw { to { stroke-dashoffset: 0; } }
@media (prefers-reduced-motion: reduce) {
  .check__ring, .check__tick { animation: none; stroke-dashoffset: 0; }
}
</style>
