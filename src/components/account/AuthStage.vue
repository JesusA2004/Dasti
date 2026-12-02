<script setup lang="ts">
import { ref } from 'vue'
import { BadgePercent, CircleCheck, LockKeyhole, Package, ShoppingBag, Truck } from '@lucide/vue'
import AmbientField from '@/components/ui/AmbientField.vue'
import { usePointerVars } from '@/composables/usePointerVars'

/**
 * Escenario de acceso: tarjeta de cristal centrada sobre un fondo vivo.
 * - Manchas de color de marca (azul, cielo, coral, hoja) que se desplazan despacio.
 * - Motas del fondo ambiental (AmbientField).
 * - Fichas translúcidas con iconos de la tienda que flotan y siguen un poco
 *   al puntero en escritorio (parallax por capas).
 * Con movimiento reducido todo queda quieto.
 */
const stage = ref<HTMLElement>()
usePointerVars(stage, { query: '(pointer: fine) and (min-width: 1024px)' })

const chips = [
  { icon: LockKeyhole, x: 12, y: 22, z: 1.4, d: 0, tone: 'accent' },
  { icon: ShoppingBag, x: 84, y: 18, z: 0.9, d: -3, tone: 'coral' },
  { icon: Truck, x: 88, y: 70, z: 1.2, d: -6, tone: 'leaf' },
  { icon: BadgePercent, x: 9, y: 74, z: 0.8, d: -2, tone: 'sun' },
  { icon: CircleCheck, x: 24, y: 48, z: 0.6, d: -8, tone: 'accent' },
  { icon: Package, x: 74, y: 44, z: 0.7, d: -5, tone: 'wood' },
]
</script>

<template>
  <div ref="stage" class="stage-auth">
    <div class="bg" aria-hidden="true">
      <span class="blob b1" />
      <span class="blob b2" />
      <span class="blob b3" />
      <span class="blob b4" />
      <AmbientField tones="accent,accent,sky-soft,coral,leaf" :density="2.2" :strength="0.9" />
      <span
        v-for="(c, i) in chips"
        :key="i"
        class="chip-f"
        :class="`tone-${c.tone}`"
        :style="{ left: `${c.x}%`, top: `${c.y}%`, '--z': c.z, '--delay': `${c.d}s` }"
      >
        <span class="chip-f__in"><component :is="c.icon" :size="20" :stroke-width="1.8" /></span>
      </span>
    </div>

    <div class="stage-auth__center">
      <div class="glass">
        <div class="glass__sheen" aria-hidden="true" />
        <slot />
      </div>
      <slot name="below" />
    </div>
  </div>
</template>

<style scoped>
.stage-auth {
  --px: 0;
  --py: 0;
  position: relative;
  isolation: isolate;
  overflow: hidden;
  /* Llega hasta arriba, detrás de la barra de navegación (la página deja 64px) */
  min-height: 100svh;
  margin-top: -64px;
  display: grid;
  place-items: center;
  padding: 104px 16px 64px;
  background: var(--c-paper);
}
@media (min-width: 640px) {
  .stage-auth { padding: 120px 24px 80px; }
}

.bg { position: absolute; inset: 0; z-index: -1; pointer-events: none; }

/* Manchas de color de marca, muy difuminadas */
.blob {
  position: absolute;
  border-radius: 50%;
  filter: blur(70px);
  opacity: 0.55;
  will-change: transform;
  animation: drift 26s ease-in-out infinite alternate;
}
.b1 { width: 46vmax; height: 46vmax; left: -14vmax; top: -16vmax; background: var(--c-accent); opacity: 0.28; }
.b2 { width: 38vmax; height: 38vmax; right: -12vmax; top: 4vmax; background: var(--c-sky); opacity: 0.9; animation-duration: 32s; animation-delay: -8s; }
.b3 { width: 30vmax; height: 30vmax; right: 8vmax; bottom: -16vmax; background: var(--c-coral); opacity: 0.16; animation-duration: 28s; animation-delay: -14s; }
.b4 { width: 26vmax; height: 26vmax; left: 6vmax; bottom: -12vmax; background: var(--c-leaf); opacity: 0.14; animation-duration: 36s; animation-delay: -4s; }
:root[data-theme='dark'] .b1 { opacity: 0.32; }
:root[data-theme='dark'] .b2 { opacity: 0.55; }
:root[data-theme='dark'] .b3 { opacity: 0.2; }
:root[data-theme='dark'] .b4 { opacity: 0.18; }
@keyframes drift {
  0% { transform: translate3d(0, 0, 0) scale(1); }
  50% { transform: translate3d(4vmax, 3vmax, 0) scale(1.08); }
  100% { transform: translate3d(-3vmax, 5vmax, 0) scale(0.96); }
}

/* Fichas de cristal flotando (parallax por capa con el puntero) */
.chip-f {
  position: absolute;
  transform: translate3d(calc(var(--px) * var(--z) * -46px), calc(var(--py) * var(--z) * -46px), 0);
  transition: transform 0.6s var(--ease-out);
}
.chip-f__in {
  display: grid;
  place-items: center;
  width: calc(40px + var(--z) * 14px);
  height: calc(40px + var(--z) * 14px);
  border-radius: 16px;
  border: 1px solid color-mix(in srgb, var(--c-surface) 70%, transparent);
  background: color-mix(in srgb, var(--c-surface) 46%, transparent);
  -webkit-backdrop-filter: blur(10px);
  backdrop-filter: blur(10px);
  box-shadow: var(--shadow-soft);
  color: var(--tone);
  animation: float 9s ease-in-out infinite;
  animation-delay: var(--delay);
}
.tone-accent { --tone: var(--c-accent); }
.tone-coral { --tone: var(--c-coral); }
.tone-leaf { --tone: var(--c-leaf); }
.tone-sun { --tone: var(--c-sun); }
.tone-wood { --tone: var(--c-wood); }
@keyframes float {
  0%, 100% { transform: translate3d(0, 0, 0) rotate(-6deg); }
  50% { transform: translate3d(0, -16px, 0) rotate(5deg); }
}
/* En pantallas angostas las fichas se quedan en los bordes y más pequeñas */
@media (max-width: 639px) {
  .chip-f { opacity: 0.75; }
  .chip-f__in { width: 38px; height: 38px; border-radius: 12px; }
  .chip-f:nth-child(n + 9) { display: none; }
}

.stage-auth__center { position: relative; width: 100%; max-width: 28rem; }

/* Tarjeta de cristal */
.glass {
  position: relative;
  border-radius: 26px;
  padding: clamp(22px, 5vw, 36px);
  background: color-mix(in srgb, var(--c-surface) 74%, transparent);
  -webkit-backdrop-filter: blur(22px) saturate(1.4);
  backdrop-filter: blur(22px) saturate(1.4);
  border: 1px solid color-mix(in srgb, var(--c-surface) 60%, var(--c-line-2));
  box-shadow: var(--shadow-float), 0 1px 0 color-mix(in srgb, var(--c-surface) 80%, transparent) inset;
  animation: card-in 0.8s var(--ease-out) both;
}
@keyframes card-in {
  from { opacity: 0; transform: translate3d(0, 28px, 0) scale(0.98); }
}
/* Brillo del borde que gira cuando hay foco dentro */
.glass__sheen {
  position: absolute;
  inset: -1px;
  border-radius: inherit;
  padding: 1.5px;
  background: conic-gradient(from var(--ang, 0deg), transparent 0 60%, var(--c-accent) 75%, var(--c-coral) 85%, transparent 95%);
  -webkit-mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0);
  -webkit-mask-composite: xor;
  mask-composite: exclude;
  opacity: 0;
  transition: opacity 0.4s ease;
  pointer-events: none;
}
.glass:focus-within .glass__sheen { opacity: 1; animation: spin-ang 4s linear infinite; }
@property --ang { syntax: '<angle>'; inherits: false; initial-value: 0deg; }
@keyframes spin-ang { to { --ang: 360deg; } }

@media (prefers-reduced-motion: reduce) {
  .blob, .chip-f__in, .glass, .glass:focus-within .glass__sheen { animation: none; }
  .chip-f { transition: none; transform: none; }
}
</style>
