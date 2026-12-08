<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, useId } from 'vue'
import { ArrowUpRight } from '@lucide/vue'
import { photos, type PhotoKey } from '@/data/photos'
import { prefersReducedMotion, useGsap } from '@/composables/useGsap'

/**
 * «Así trabajamos», contado como un video corto: una foto a pantalla
 * completa por paso, con acercamiento lento, y una sola palabra enorme.
 * Barras de avance arriba, como historias.
 * - Escritorio: la sección se queda fija; la foto empieza como una ventana
 *   que se abre y luego el scroll pasa las escenas.
 * - Celular/tableta: corre solo en bucle (como un GIF) mientras está en
 *   pantalla. Tocar avanza a la siguiente escena.
 * - Movimiento reducido: escenas quietas; se cambian tocando.
 */
/** title: encabezado. scenes: hasta 5 escenas (palabra enorme, una línea y foto). cta: botón final. */
interface Scene { word: string; line: string; photo: PhotoKey }
const props = withDefaults(
  defineProps<{ title?: string; scenes?: Scene[]; cta?: { label: string; to: string } | null }>(),
  {
    title: 'Así trabajamos contigo.',
    scenes: () => [
      { word: 'Escuchamos.', line: 'Vemos cómo trabajas hoy y qué quieres lograr.', photo: 'ideasPizarron' },
      { word: 'Diseñamos.', line: 'Una propuesta a tu medida y tu presupuesto.', photo: 'presentacion' },
      { word: 'Instalamos.', line: 'Lo ponemos a funcionar como se acordó.', photo: 'equipoTrabajando' },
      { word: 'Acompañamos.', line: 'Capacitación y soporte después de entregar.', photo: 'videollamada' },
    ],
    cta: () => ({ label: 'Agendar consulta', to: '/contacto' }),
  },
)
const root = ref<HTMLElement>()
const scene = ref(0)
const autoPct = ref(0)
const scrubbing = ref(false)

const scenes = props.scenes
const shots = scenes.map((s) => photos[s.photo])
const titleId = `pv-${useId()}`

/* Reproducción automática (celular / tableta) */
const DURATION = 2800
let raf = 0
let start = 0
let visible = false
let io: IntersectionObserver | null = null
function tick(now: number) {
  raf = requestAnimationFrame(tick)
  if (!visible || scrubbing.value) return
  const t = (now - start) / DURATION
  if (t >= 1) {
    scene.value = (scene.value + 1) % scenes.length
    start = now
    autoPct.value = 0
  } else autoPct.value = t
}
function next() {
  if (scrubbing.value) return
  scene.value = (scene.value + 1) % scenes.length
  start = performance.now()
  autoPct.value = 0
}
onMounted(() => {
  if (!root.value) return
  io = new IntersectionObserver(([e]) => {
    visible = !!e?.isIntersecting
    start = performance.now() - autoPct.value * DURATION
  })
  io.observe(root.value)
  if (!prefersReducedMotion()) raf = requestAnimationFrame(tick)
})
onBeforeUnmount(() => {
  cancelAnimationFrame(raf)
  io?.disconnect()
})

/* Escritorio: fija + ventana que se abre + escenas con el scroll */
useGsap(root, ({ gsap, isDesktop }) => {
  if (!root.value) return
  scrubbing.value = true
  root.value.classList.add('is-scrub')
  const tl = gsap.timeline({
    scrollTrigger: {
      trigger: root.value,
      start: 'top top',
      end: isDesktop ? '+=320%' : '+=260%',
      pin: true,
      anticipatePin: 1,
      scrub: 0.5,
      onUpdate: (st) => {
        const p = Math.max(0, (st.progress - 0.2) / 0.8)
        const f = Math.min(scenes.length - 0.0001, p * scenes.length)
        scene.value = Math.floor(f)
        autoPct.value = f - Math.floor(f)
      },
    },
  })
  tl.fromTo('.pv-frame', { clipPath: 'inset(30% 30% 18% 30% round 6px)' }, { clipPath: 'inset(0% 0% 0% 0% round 0px)', ease: 'power2.inOut', duration: 0.2 })
    .to('.pv-intro', { opacity: 0, y: -60, duration: 0.1 }, 0.08)
    .fromTo('.pv-ui', { opacity: 0 }, { opacity: 1, duration: 0.05 }, 0.17)
    .to({}, { duration: 0.8 })
})

const progressOf = (i: number) => (i < scene.value ? 1 : i === scene.value ? autoPct.value : 0)
</script>

<template>
  <section ref="root" class="pv" :aria-labelledby="titleId">
    <h2 :id="titleId" class="pv-intro">{{ title }}</h2>

    <div class="pv-frame" @click="next">
      <img
        v-for="(s, i) in shots"
        :key="s.id"
        :src="s.src"
        :srcset="s.srcset"
        sizes="100vw"
        :alt="s.alt"
        loading="lazy"
        class="pv-img"
        :class="{ 'is-on': scene === i }"
      />
      <div class="pv-shade" aria-hidden="true" />

      <div class="pv-ui">
        <div class="pv-bars" aria-hidden="true">
          <span v-for="(s, i) in scenes" :key="s.word"><i :style="{ transform: `scaleX(${progressOf(i)})` }" /></span>
        </div>

        <div class="pv-caption shell">
          <p class="pv-step" aria-hidden="true">Paso {{ scene + 1 }} de {{ scenes.length }}</p>
          <div class="pv-words" aria-live="polite">
            <p v-for="(s, i) in scenes" :key="s.word" class="pv-word" :class="{ 'is-on': scene === i }" :aria-hidden="scene !== i">
              {{ s.word }}
            </p>
          </div>
          <p class="pv-line">{{ scenes[scene]?.line }}</p>
          <RouterLink v-if="cta" :to="cta.to" class="btn btn-black pv-cta !bg-white !text-black" @click.stop>
            {{ cta.label }} <span class="btn-orb"><ArrowUpRight :size="16" /></span>
          </RouterLink>
        </div>
      </div>
    </div>
  </section>
</template>

<style scoped>
.pv { position: relative; background: #fff; overflow: hidden; padding: 72px 12px 24px; }
:global([data-theme='dark'] .pv) { background: var(--c-paper); }

.pv-intro {
  font-family: var(--font-display);
  font-weight: 600;
  font-size: clamp(2.2rem, 1rem + 5vw, 6.4rem);
  line-height: 0.96;
  letter-spacing: -0.05em;
  color: var(--c-fg);
  text-align: center;
  padding: 0 8px 28px;
}

.pv-frame {
  position: relative;
  height: min(82svh, 760px);
  min-height: 460px;
  overflow: hidden;
  border-radius: 6px;
  background: #000;
  color: #fff;
  cursor: pointer;
}
.pv-img {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
  opacity: 0;
  transform: scale(1.02);
  transition: opacity 0.7s ease;
}
.pv-img.is-on { opacity: 1; animation: kenburns 7s linear both; }
@keyframes kenburns { from { transform: scale(1.02) translate3d(0, 0, 0); } to { transform: scale(1.14) translate3d(-1.5%, -1%, 0); } }
.pv-shade { position: absolute; inset: 0; background: linear-gradient(180deg, rgba(0, 0, 0, 0.35) 0%, transparent 28%, transparent 45%, rgba(0, 0, 0, 0.75) 100%); }

.pv-ui { position: absolute; inset: 0; }
.pv-bars { position: absolute; left: 16px; right: 16px; top: 16px; display: grid; grid-auto-flow: column; grid-auto-columns: 1fr; gap: 6px; }
.pv-bars span { height: 3px; border-radius: 2px; background: rgba(255, 255, 255, 0.3); overflow: hidden; }
.pv-bars i { display: block; height: 100%; background: #fff; transform-origin: left; }

.pv-caption { position: absolute; left: 0; right: 0; bottom: clamp(20px, 5vh, 56px); }
.pv-step { font-size: 0.95rem; font-weight: 500; opacity: 0.8; }
.pv-words { position: relative; height: 1em; font-size: clamp(3.2rem, 1rem + 9vw, 11rem); margin-top: 0.1em; }
.pv-word {
  position: absolute;
  left: 0;
  bottom: 0;
  font-family: var(--font-display);
  font-weight: 600;
  line-height: 0.9;
  letter-spacing: -0.06em;
  white-space: nowrap;
  opacity: 0;
  transform: translateY(40%);
  clip-path: inset(0 0 100% 0);
  transition: opacity 0.4s ease, transform 0.7s var(--ease-out), clip-path 0.7s var(--ease-out);
}
.pv-word.is-on { opacity: 1; transform: none; clip-path: inset(-10% 0 -20% 0); }
.pv-line { margin-top: 14px; font-size: clamp(1rem, 0.9rem + 0.3vw, 1.2rem); opacity: 0.9; max-width: 40ch; }
.pv-cta { margin-top: 20px; }

/* Escritorio con animación: pantalla completa y fija */
.pv.is-scrub { height: 100svh; min-height: min(680px, 100svh); padding: 0; }
.pv.is-scrub .pv-intro { position: absolute; left: 0; right: 0; top: calc(var(--nav-h) + 4vh); z-index: 2; padding: 0; }
.pv.is-scrub .pv-frame { position: absolute; inset: 0; height: auto; border-radius: 0; cursor: default; }
.pv.is-scrub .pv-bars { top: calc(var(--nav-h) + 14px); left: max(20px, 5vw); right: max(20px, 5vw); }

@media (prefers-reduced-motion: reduce) {
  .pv-img.is-on { animation: none; }
  .pv-word { transition: none; }
}
</style>
