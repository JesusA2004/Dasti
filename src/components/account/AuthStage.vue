<script setup lang="ts">
import { computed, ref } from 'vue'
import { BadgePercent, Check, LockKeyhole, Package, ShoppingBag, Truck } from '@lucide/vue'
import AmbientField from '@/components/ui/AmbientField.vue'
import { usePointerVars } from '@/composables/usePointerVars'
import { photos, type PhotoKey } from '@/data/photos'

/**
 * Escenario de acceso a todo lo ancho, en dos mitades:
 * - Formulario: sobre un fondo vivo (manchas azules que se desplazan despacio
 *   y motas de AmbientField). En pantallas angostas va dentro de una tarjeta.
 * - Fotografía: ocupa la otra mitad hasta el borde de la ventana, con un
 *   titular corto y tres frases sobre lo que se puede hacer. Fichas de cristal
 *   con iconos flotan encima y siguen un poco al puntero en escritorio.
 *   En móvil la foto queda debajo del formulario.
 * Con movimiento reducido todo queda quieto.
 */
const props = withDefaults(
  defineProps<{
    photo?: PhotoKey
    asideTitle?: string
    asidePoints?: string[]
  }>(),
  {
    photo: 'nfcSoportes',
    asideTitle: 'Tus compras con DASTI, siempre a la mano.',
    asidePoints: () => [
      'Sigue cada pedido desde que lo pagas hasta que llega.',
      'Usa los descuentos para clientes con cuenta.',
      'Consulta tu ticket y tus datos de facturación.',
    ],
  },
)

const p = computed(() => photos[props.photo])
const loaded = ref(false)

const stage = ref<HTMLElement>()
usePointerVars(stage, { query: '(pointer: fine) and (min-width: 1024px)' })

const chips = [
  { icon: LockKeyhole, x: 8, y: 12, z: 1.3, d: 0 },
  { icon: ShoppingBag, x: 80, y: 9, z: 0.9, d: -3 },
  { icon: Truck, x: 86, y: 38, z: 1.15, d: -6 },
  { icon: BadgePercent, x: 14, y: 40, z: 0.8, d: -2 },
  { icon: Package, x: 52, y: 20, z: 0.6, d: -5 },
]
</script>

<template>
  <div ref="stage" class="stage-auth">
    <!-- Formulario -->
    <section class="stage-auth__form">
      <div class="bg" aria-hidden="true">
        <span class="blob b1" />
        <span class="blob b2" />
        <span class="blob b3" />
        <AmbientField tones="accent,accent,sky-soft" :density="2" :strength="0.85" />
      </div>
      <div class="stage-auth__center">
        <div class="glass">
          <div class="glass__sheen" aria-hidden="true" />
          <slot />
        </div>
        <slot name="below" />
      </div>
    </section>

    <!-- Fotografía -->
    <aside class="stage-auth__visual" aria-label="Lo que puedes hacer aquí">
      <div class="visual">
        <img
          :src="p.src"
          :srcset="p.srcset"
          sizes="(min-width: 1024px) 55vw, 100vw"
          alt=""
          :width="p.width"
          :height="p.height"
          decoding="async"
          class="visual__img"
          :class="{ 'is-loaded': loaded }"
          :style="{ objectPosition: p.focus ?? '50% 50%' }"
          @load="loaded = true"
        />
        <div class="visual__shade" aria-hidden="true" />
        <span
          v-for="(c, i) in chips"
          :key="i"
          class="chip-f"
          aria-hidden="true"
          :style="{ left: `${c.x}%`, top: `${c.y}%`, '--z': c.z, '--delay': `${c.d}s` }"
        >
          <span class="chip-f__in"><component :is="c.icon" :size="20" :stroke-width="1.8" /></span>
        </span>
        <div class="visual__copy">
          <p class="visual__title">{{ asideTitle }}</p>
          <ul class="visual__list">
            <li v-for="pt in asidePoints" :key="pt">
              <span class="visual__tick" aria-hidden="true"><Check :size="14" :stroke-width="2.4" /></span>
              {{ pt }}
            </li>
          </ul>
        </div>
      </div>
    </aside>
  </div>
</template>

<style scoped>
.stage-auth {
  --px: 0;
  --py: 0;
  /* Llega hasta arriba, detrás de la barra de navegación (la página deja 64px) */
  margin-top: -64px;
  min-height: 100svh;
  display: grid;
  background: var(--c-paper);
}
@media (min-width: 1024px) {
  .stage-auth { grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); }
}
@media (min-width: 1280px) {
  .stage-auth { grid-template-columns: minmax(0, 0.92fr) minmax(0, 1.08fr); }
}

/* ── Mitad del formulario ── */
.stage-auth__form {
  position: relative;
  isolation: isolate;
  overflow: hidden;
  display: grid;
  place-items: center;
  padding: 100px 16px 40px;
}
@media (min-width: 640px) {
  .stage-auth__form { padding: 120px 32px 56px; }
}
@media (min-width: 1024px) {
  .stage-auth__form { min-height: 100svh; padding: 112px clamp(32px, 5vw, 96px) 64px; }
}

.bg { position: absolute; inset: 0; z-index: -1; pointer-events: none; }
.blob {
  position: absolute;
  border-radius: 50%;
  filter: blur(70px);
  will-change: transform;
  animation: drift 26s ease-in-out infinite alternate;
}
.b1 { width: 40vmax; height: 40vmax; left: -14vmax; top: -16vmax; background: var(--c-accent); opacity: 0.22; }
.b2 { width: 34vmax; height: 34vmax; right: -14vmax; top: 10vmax; background: var(--c-sky); opacity: 0.9; animation-duration: 32s; animation-delay: -8s; }
.b3 { width: 26vmax; height: 26vmax; left: 4vmax; bottom: -14vmax; background: var(--c-accent-soft); opacity: 0.9; animation-duration: 36s; animation-delay: -4s; }
:root[data-theme='dark'] .b1 { opacity: 0.3; }
:root[data-theme='dark'] .b2,
:root[data-theme='dark'] .b3 { opacity: 0.45; }
@keyframes drift {
  0% { transform: translate3d(0, 0, 0) scale(1); }
  50% { transform: translate3d(4vmax, 3vmax, 0) scale(1.08); }
  100% { transform: translate3d(-3vmax, 5vmax, 0) scale(0.96); }
}

.stage-auth__center { position: relative; width: 100%; max-width: 30rem; }

/* Tarjeta: visible en pantallas angostas; en la mitad de escritorio el
   formulario se apoya directo sobre el fondo, sin caja flotante. */
.glass {
  position: relative;
  border-radius: 24px;
  padding: clamp(22px, 5vw, 36px);
  background: color-mix(in srgb, var(--c-surface) 78%, transparent);
  -webkit-backdrop-filter: blur(22px) saturate(1.4);
  backdrop-filter: blur(22px) saturate(1.4);
  border: 1px solid color-mix(in srgb, var(--c-surface) 60%, var(--c-line-2));
  box-shadow: var(--shadow-float), 0 1px 0 color-mix(in srgb, var(--c-surface) 80%, transparent) inset;
  animation: card-in 0.8s var(--ease-out) both;
}
@media (min-width: 1024px) {
  .glass {
    padding: 0;
    background: none;
    -webkit-backdrop-filter: none;
    backdrop-filter: none;
    border: 0;
    box-shadow: none;
  }
  .glass__sheen { display: none; }
}
@keyframes card-in {
  from { opacity: 0; transform: translate3d(0, 28px, 0) scale(0.98); }
}
.glass__sheen {
  position: absolute;
  inset: -1px;
  border-radius: inherit;
  padding: 1.5px;
  background: conic-gradient(from var(--ang, 0deg), transparent 0 60%, var(--c-accent) 75%, var(--c-sky) 85%, transparent 95%);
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

/* ── Mitad de la fotografía ── */
.stage-auth__visual { padding: 0 16px 48px; }
@media (min-width: 640px) {
  .stage-auth__visual { padding: 0 32px 64px; }
}
@media (min-width: 1024px) {
  .stage-auth__visual {
    position: sticky;
    top: 0;
    height: 100svh;
    /* Deja libre la barra de navegación y llega al borde derecho */
    padding: 76px 12px 12px 0;
  }
}

.visual {
  position: relative;
  overflow: hidden;
  isolation: isolate;
  height: 100%;
  min-height: 340px;
  border-radius: var(--r-stage, 28px);
  background: var(--c-ink);
  display: flex;
  align-items: flex-end;
}
@media (max-width: 1023px) {
  .visual { aspect-ratio: 4 / 3; min-height: 0; }
}
@media (max-width: 479px) {
  .visual { aspect-ratio: auto; min-height: 420px; }
}
.visual__img {
  position: absolute;
  inset: 0;
  z-index: -2;
  width: 100%;
  height: 100%;
  object-fit: cover;
  opacity: 0;
  transform: scale(1.04);
  transition: opacity 0.8s ease, transform 1.6s var(--ease-out);
}
.visual__img.is-loaded { opacity: 1; transform: scale(1); }
:root[data-theme='dark'] .visual__img { filter: brightness(0.88); }
/* Azul DASTI profundo desde abajo para que el texto se lea sobre la foto */
.visual__shade {
  position: absolute;
  inset: 0;
  z-index: -1;
  background: linear-gradient(180deg, transparent 30%, color-mix(in srgb, var(--c-ink) 70%, transparent) 62%, color-mix(in srgb, var(--c-ink) 94%, transparent) 100%);
}

.visual__copy {
  width: 100%;
  padding: clamp(22px, 4vw, 56px);
  color: #fff;
}
.visual__title {
  max-width: 20ch;
  font-size: clamp(1.45rem, 1rem + 1.6vw, 2.6rem);
  font-weight: 600;
  line-height: 1.12;
  letter-spacing: -0.03em;
  text-wrap: balance;
}
.visual__list { margin-top: clamp(16px, 2vw, 26px); display: grid; gap: 10px; max-width: 44ch; }
.visual__list li {
  display: flex;
  gap: 10px;
  align-items: flex-start;
  font-size: clamp(0.92rem, 0.85rem + 0.25vw, 1.05rem);
  line-height: 1.45;
  color: color-mix(in srgb, #fff 88%, transparent);
}
.visual__tick {
  flex: none;
  display: grid;
  place-items: center;
  width: 22px;
  height: 22px;
  margin-top: 1px;
  border-radius: 7px;
  background: color-mix(in srgb, #fff 18%, transparent);
  color: #fff;
}

/* Fichas de cristal flotando sobre la foto (parallax por capa con el puntero) */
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
  border: 1px solid color-mix(in srgb, #fff 45%, transparent);
  background: color-mix(in srgb, #fff 22%, transparent);
  -webkit-backdrop-filter: blur(10px);
  backdrop-filter: blur(10px);
  box-shadow: 0 10px 30px -12px rgba(7, 20, 38, 0.45);
  color: #fff;
  animation: float 9s ease-in-out infinite;
  animation-delay: var(--delay);
}
@keyframes float {
  0%, 100% { transform: translate3d(0, 0, 0) rotate(-6deg); }
  50% { transform: translate3d(0, -16px, 0) rotate(5deg); }
}
@media (max-width: 1023px) {
  .chip-f:nth-of-type(n + 4) { display: none; }
  .chip-f__in { width: 42px; height: 42px; border-radius: 13px; }
}

@media (prefers-reduced-motion: reduce) {
  .blob, .chip-f__in, .glass, .glass:focus-within .glass__sheen { animation: none; }
  .chip-f { transition: none; transform: none; }
  .visual__img { transition: none; transform: none; }
}
</style>
