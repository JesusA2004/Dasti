<script setup lang="ts">
import { computed } from 'vue'

/**
 * Qué tan segura es la contraseña, en palabras sencillas.
 * Sólo orienta: el servidor exige al menos 8 caracteres.
 */
const props = defineProps<{ password: string; id: string }>()

const score = computed(() => {
  const p = props.password
  if (!p) return 0
  if (p.length < 8) return 1
  let s = 2
  if (p.length >= 12) s++
  const kinds = [/[a-z]/, /[A-Z]/, /\d/, /[^A-Za-z0-9]/].filter((r) => r.test(p)).length
  if (kinds >= 3) s++
  return Math.min(s, 4)
})
const LABELS = ['', 'Muy corta: usa al menos 8 caracteres', 'Aceptable', 'Buena', 'Muy buena']
const TONES = ['', 'coral', 'sun', 'accent', 'accent']
</script>

<template>
  <div :id="id" class="pw-meter" :data-tone="TONES[score]">
    <div class="pw-meter__bars" aria-hidden="true">
      <span v-for="n in 4" :key="n" :class="{ 'is-on': n <= score }" />
    </div>
    <p class="mt-1.5 text-xs text-fg-3" aria-live="polite">
      <template v-if="score">Seguridad: <span class="font-medium text-fg-2">{{ LABELS[score] }}</span></template>
      <template v-else>Al menos 8 caracteres. Mezcla letras, números o símbolos.</template>
    </p>
  </div>
</template>

<style scoped>
.pw-meter { --tone: var(--c-line-2); margin-top: 8px; }
.pw-meter[data-tone='coral'] { --tone: var(--c-coral); }
.pw-meter[data-tone='sun'] { --tone: var(--c-sun); }
.pw-meter[data-tone='accent'] { --tone: var(--c-accent); }
.pw-meter__bars { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 4px; }
.pw-meter__bars span {
  height: 4px;
  border-radius: 2px;
  background: var(--c-line-2);
  position: relative;
  overflow: hidden;
}
.pw-meter__bars span::after {
  content: '';
  position: absolute;
  inset: 0;
  background: var(--tone);
  transform: scaleX(0);
  transform-origin: left;
  transition: transform 0.35s var(--ease-out);
}
.pw-meter__bars span.is-on::after { transform: scaleX(1); }
@media (prefers-reduced-motion: reduce) {
  .pw-meter__bars span::after { transition: none; }
}
</style>
