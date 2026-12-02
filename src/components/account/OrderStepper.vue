<script setup lang="ts">
import { computed } from 'vue'
import { Check } from '@lucide/vue'

/**
 * Avance compacto de un pedido (5 pasos). La línea se llena al aparecer.
 * El texto accesible dice en qué paso va; los puntos son decorativos.
 */
const props = defineProps<{ step: number; label: string; method?: string; done?: boolean }>()

const steps = computed(() => ['Recibido', 'Diseño', 'Producción', props.method === 'pickup' ? 'Listo' : 'En camino', 'Entregado'])
const pct = computed(() => (Math.max(0, Math.min(props.step, 4)) / 4) * 100)
</script>

<template>
  <div class="stepper" role="img" :aria-label="`Paso ${step + 1} de 5: ${label}`" :style="{ '--pct': pct / 100 }">
    <div class="stepper__track" aria-hidden="true">
      <span class="stepper__fill" />
      <span
        v-for="(s, i) in steps"
        :key="s"
        class="stepper__dot"
        :class="{ 'is-done': i < step || (done && i === step), 'is-current': i === step && !done }"
        :style="{ left: `${(i / 4) * 100}%`, '--i': i }"
      >
        <Check v-if="i < step || (done && i === step)" :size="11" :stroke-width="3" />
      </span>
    </div>
    <ol class="stepper__labels" aria-hidden="true">
      <li v-for="(s, i) in steps" :key="s" :class="{ 'is-current': i === step, 'is-past': i < step }">{{ s }}</li>
    </ol>
  </div>
</template>

<style scoped>
.stepper { padding: 10px 9px 0; }
.stepper__track { position: relative; height: 4px; border-radius: 2px; background: var(--c-line-2); }
.stepper__fill {
  position: absolute;
  inset: 0;
  border-radius: 2px;
  background: var(--c-accent);
  transform-origin: left;
  transform: scaleX(var(--pct));
  animation: fill-in 0.9s var(--ease-out) 0.15s both;
}
@keyframes fill-in { from { transform: scaleX(0); } }
.stepper__dot {
  position: absolute;
  top: 50%;
  width: 18px;
  height: 18px;
  margin: -9px 0 0 -9px;
  display: grid;
  place-items: center;
  border-radius: 999px;
  background: var(--c-surface);
  border: 2px solid var(--c-line-2);
  color: #fff;
}
.stepper__dot.is-done { background: var(--c-accent); border-color: var(--c-accent); animation: pop 0.35s var(--ease-out) both; animation-delay: calc(0.15s + var(--i) * 0.18s); }
.stepper__dot.is-current { border-color: var(--c-accent); box-shadow: 0 0 0 4px var(--c-accent-soft); }
@keyframes pop { from { transform: scale(0.4); opacity: 0; } }
.stepper__labels {
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  margin: 14px -9px 0;
  font-size: 0.74rem;
  color: var(--c-fg-3);
}
.stepper__labels li { text-align: center; }
.stepper__labels li:first-child { text-align: left; }
.stepper__labels li:last-child { text-align: right; }
.stepper__labels li.is-past { color: var(--c-fg-2); }
.stepper__labels li.is-current { color: var(--c-fg); font-weight: 600; }
/* Móvil: sólo la etiqueta del paso actual, alineada bajo su punto */
@media (max-width: 520px) {
  .stepper__labels li:not(.is-current) { visibility: hidden; }
}
@media (prefers-reduced-motion: reduce) {
  .stepper__fill, .stepper__dot.is-done { animation: none; }
}
</style>
