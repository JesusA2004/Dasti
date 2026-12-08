<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { ArrowUpRight } from '@lucide/vue'
import { useGsap, prefersReducedMotion } from '@/composables/useGsap'
import type { VoxelSceneController } from '@/components/three/voxelScene'

/**
 * Hero del inicio: escena 3D a pantalla completa (voxelScene.ts). Bloques
 * azules, tinta y blancos llegan volando y arman «DASTI». El cursor los empuja;
 * un clic manda una onda. En escritorio la escena queda fija con el scroll
 * mientras la cámara orbita y al final los bloques salen hacia la cámara.
 * Sin WebGL se ve la palabra en tipografía. Con movimiento reducido: quieta.
 */
const stage = ref<HTMLElement>()
const canvas = ref<HTMLCanvasElement>()
const has3d = ref(true)
const ready = ref(false)
let scene: VoxelSceneController | null = null
let io: IntersectionObserver | null = null
let ro: ResizeObserver | null = null
let disposed = false

onMounted(async () => {
  if (!canvas.value) return
  const probe = document.createElement('canvas')
  if (!(probe.getContext('webgl2') || probe.getContext('webgl'))) {
    has3d.value = false
    return
  }
  try {
    const { createVoxelScene } = await import('@/components/three/voxelScene')
    if (disposed || !canvas.value) return
    const lite = window.matchMedia('(max-width: 767px), (pointer: coarse)').matches
    scene = await createVoxelScene(canvas.value, { lite, reduced: prefersReducedMotion() })
    if (disposed) return scene.dispose()
    ready.value = true
    io = new IntersectionObserver(([e]) => scene?.setActive(!!e?.isIntersecting))
    io.observe(canvas.value)
    ro = new ResizeObserver(() => scene?.resize())
    ro.observe(canvas.value)
  } catch {
    has3d.value = false
  }
})
onBeforeUnmount(() => {
  disposed = true
  io?.disconnect()
  ro?.disconnect()
  scene?.dispose()
  scene = null
})

/* Scroll: la escena se queda fija y su avance mueve la cámara y la salida */
useGsap(stage, ({ gsap, isDesktop }) => {
  // Fijo en todas las pantallas (en celular un poco más corto)
  if (!stage.value) return
  const tl = gsap.timeline({
    scrollTrigger: {
      trigger: stage.value,
      start: 'top top',
      end: isDesktop ? '+=110%' : '+=45%',
      pin: true,
      anticipatePin: 1,
      scrub: 0.5,
      // Celular: sólo gira la cámara (los cubos no salen volando), así la
      // portada se va con su contenido y no deja un hueco en blanco
      onUpdate: (st) => scene?.setProgress(isDesktop ? st.progress : st.progress * 0.5),
    },
  })
  if (isDesktop) {
    tl.to('.js-copy', { y: -70, opacity: 0, ease: 'power1.in', duration: 0.4 }, 0.3)
      .to('.js-acro', { opacity: 0, y: -30, duration: 0.25 }, 0.12)
  } else {
    tl.to('.js-acro', { opacity: 0, y: -20, duration: 0.5 }, 0.2).to({}, { duration: 0.5 })
  }
})

const onPulse = (e: PointerEvent) => scene?.pulse(e.clientX, e.clientY)

/* DASTI = Desarrollo de Aplicación y Soluciones en Tecnologías de la Información */
const acronym = [
  { word: 'Desarrollo', parts: [{ b: 'D', t: 'esarrollo de' }] },
  { word: 'Aplicación', parts: [{ b: 'A', t: 'plicación y' }] },
  { word: 'Soluciones', parts: [{ b: 'S', t: 'oluciones en' }] },
  { word: 'TI', parts: [{ b: 'T', t: 'ecnologías de la ' }, { b: 'I', t: 'nformación' }] },
]

const sentences = [
  { text: 'Tu empresa evoluciona.', light: false },
  { text: 'Su tecnología también debería hacerlo.', light: true },
]
let n = 0
const headline = sentences.map((s) => ({
  light: s.light,
  words: s.text.split(' ').map((w) => ({ w, d: 500 + n++ * 55 })),
}))
</script>

<template>
  <!-- ─── 1. Escena 3D ─── -->
  <section ref="stage" class="stage3d" :class="{ 'is-ready': ready, 'no-3d': !has3d }" aria-labelledby="hero-title">
    <canvas ref="canvas" class="stage3d-canvas" aria-hidden="true" @pointerdown="onPulse" />
    <p class="stage3d-fallback" aria-hidden="true">DASTI</p>

    <!-- Qué significa DASTI: aparece cuando la palabra termina de armarse -->
    <p class="js-acro acro shell" aria-hidden="true">
      <span v-for="(a, i) in acronym" :key="a.word" class="acro-item" :style="{ '--d': `${1900 + i * 140}ms` }">
        <template v-for="pt in a.parts" :key="pt.b"><b>{{ pt.b }}</b>{{ pt.t }}</template>
      </span>
    </p>

    <div class="js-copy stage3d-copy shell">
      <div class="grid gap-6 lg:grid-cols-12 lg:items-end lg:gap-10">
        <h1 id="hero-title" class="text-fg lg:col-span-7">
          <span class="sr-only">DASTI: Desarrollo de Aplicación y Soluciones en Tecnologías de la Información. </span>
          <span class="hero-title block">
            <span v-for="(s, si) in headline" :key="si" class="block" :class="{ 'hero-light': s.light }">
              <template v-for="(word, wi) in s.words" :key="wi">
                <span class="word"><span :style="{ '--d': `${word.d}ms` }">{{ word.w }}</span></span>{{ ' ' }}
              </template>
            </span>
          </span>
        </h1>
        <div class="animate-rise lg:col-span-5" style="--d: 900ms">
          <p class="max-w-[34rem] text-[1.02rem] leading-relaxed text-fg-2 sm:text-[1.08rem]">
            Diseñamos, implementamos y administramos la tecnología de tu empresa: software, web, correo, redes, equipos
            y automatización, con un solo equipo responsable.
          </p>
          <div class="mt-6 flex flex-col gap-3 min-[420px]:flex-row min-[420px]:flex-wrap">
            <RouterLink to="/contacto" class="btn btn-black">
              Hablemos de tu proyecto
              <span class="btn-orb"><ArrowUpRight :size="16" /></span>
            </RouterLink>
            <RouterLink to="/cotizador" class="btn btn-line bg-paper/70 backdrop-blur">
              Cotizar solución
              <span class="btn-orb"><ArrowUpRight :size="16" /></span>
            </RouterLink>
          </div>
        </div>
      </div>
    </div>

  </section>
</template>

<style scoped>
/* ── Escena 3D ───────────────────────────────────────── */
.stage3d {
  position: relative;
  height: 100svh;
  min-height: 620px;
  max-height: 1200px;
  overflow: hidden;
  background: #fff;
}
:global([data-theme='dark'] .stage3d) { background: var(--c-paper); }
.stage3d-canvas {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  opacity: 0;
  transition: opacity 0.8s ease;
  touch-action: pan-y;
}
.stage3d.is-ready .stage3d-canvas { opacity: 1; }

/* Sin WebGL: la palabra en tipografía */
.stage3d-fallback {
  position: absolute;
  inset: 0 0 34% 0;
  display: none;
  place-items: center;
  font-family: var(--font-display);
  font-weight: 800;
  font-size: clamp(5rem, 22vw, 18rem);
  letter-spacing: -0.06em;
  color: var(--c-fg);
}
.stage3d.no-3d .stage3d-fallback { display: grid; }


.acro {
  position: absolute;
  left: 0;
  right: 0;
  top: 61.5%;
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 0.3rem 0.4em;
  font-size: clamp(1rem, 0.8rem + 0.6vw, 1.5rem);
  color: var(--c-fg-2);
  pointer-events: none;
}
.acro b { color: var(--c-fg); font-weight: 700; }
.acro-item { animation: line-up 0.9s var(--ease-out) both; animation-delay: var(--d); }
@media (max-width: 767px) {
  .acro { top: calc(var(--nav-h) + 29svh); font-size: 0.84rem; padding-inline: 20px; line-height: 1.35; }
}

.stage3d-copy {
  position: absolute;
  left: 0;
  right: 0;
  bottom: clamp(28px, 6vh, 72px);
  pointer-events: none;
}
.stage3d-copy :is(a, button) { pointer-events: auto; }


.hero-title {
  font-family: var(--font-display);
  font-weight: 600;
  font-size: clamp(2.2rem, 1.1rem + 3.4vw, 4.4rem);
  line-height: 0.98;
  letter-spacing: -0.045em;
  text-wrap: balance;
}
.hero-light { color: var(--c-fg-3); }
.word {
  display: inline-block;
  overflow: hidden;
  vertical-align: top;
  padding-bottom: 0.1em;
  margin-bottom: -0.1em;
}
.word > span {
  display: inline-block;
  animation: line-up 1s var(--ease-out) both;
  animation-delay: var(--d, 0ms);
}

/* Móvil: la palabra arriba, el texto abajo */
@media (max-width: 767px) {
  /* Mide lo que su contenido: sin blanco de sobra bajo los botones */
  .stage3d { height: auto; min-height: 0; max-height: none; }
  .stage3d-canvas { height: 40svh; top: calc(var(--nav-h) - 10px); }
  .stage3d-copy { position: relative; bottom: auto; padding-top: calc(40svh + var(--nav-h) - 10px); padding-bottom: 28px; }
}

</style>
